# ADR-0034: Object-storage tier + lifecycle policy (bank statements) — wiring deferred to Story 9.3

> **Status:** ratified (bank-statement portion ONLY — see Ratification below)
> **Date:** 2026-08-01 (date entered current status)
> **Author:** BigDev (Solo Builder), at Story 9.2 closure
> **Ratifying trustees:** Dhiraj Rahul (Trustee 1) + Kalpana Bharti (Trustee 2) — Trustee Panel session 2026-08-01; logged in `.decision-log.md` Decision 2026-08-01-071
> **Supersedes:** —
> **Superseded by:** —

## Context

adr-index row 129 (`ADR-NNNN-object-storage-tier-policy`, "Story 1.5 + Story 9.2 closure")
reserves the object-storage tier + lifecycle policy for KYC docs, death certificates,
Contribution Note PDFs, and **bank statements**. Story 1.5 committed the PII tier model
(Cloud KMS HSM + Tink envelope encryption); Story 6.5 landed the first blob store
(`ClaimDocumentStorage` port + GCS adapter, object-key-in-Postgres, signed-URL access —
[[project_claim_document_storage_port]]).

Story 9.2 is a **pure parser** (Decision D1): it never fetches, never touches storage,
never touches the DB — it operates on an in-hand buffer/stream. The multipart upload +
virus-scan quarantine + object-storage promotion are the **Story 9.3
`<BankStatementUpload>` transport**. So 9.2 can cheaply record the *tier + lifecycle
policy* bank statements will get, but the *storage wiring* is not 9.2's to build.

Per [[feedback_closure_language_precision]], this ADR distinguishes what is **authored** (the
policy) from what is **resolved via explicit deferral** (the wiring) — the two are never
collapsed.

## Decision

**Bank-statement tier + lifecycle POLICY (authored now):**

- **PII tier:** bank statements are **Tier-1 PII** (they contain member/nominee financial
  identifiers — UTR, VPA, sender name, account). They are stored encrypted at rest under
  the Story 1.5 envelope-encryption model (Cloud KMS + Tink), consistent with claim
  documents (ADR / [[project_claim_document_storage_port]]).
- **Storage abstraction:** reuse the Story 6.5 `ClaimDocumentStorage`-style port pattern —
  object bytes in the blob store (GCS), object-key + PII metadata in Postgres (never the
  raw bytes in a column), signed-URL access. The parsed `BankStatementEntry` rows are
  **derived data** (the matcher's input), NOT the raw file — the raw uploaded statement is
  the blob; the normalized rows persist separately (Story 9.4).
- **Lifecycle:** the raw uploaded statement is retained for the reconciliation audit window
  and then subject to the standard PII retention/erasure policy (DPDPA); it is NOT
  indefinitely retained (contrast the ₹110 signup-fee receipt, AR-67). **The exact retention
  window is set here at the 9.3 storage wiring: 180 days (6 months).** Rationale: the
  reconciliation cycle is a 15-day contribution window (FR-22) whose matcher (9.4) may re-read
  the blob during that window; the statement then supports the disbursement + close-of-cycle
  audit and any short appeal/dispute follow-up. 180 days comfortably covers one full cycle +
  its audit/appeal tail while bounding storage cost and DPDPA exposure (the raw statement is
  Tier-1 PII, so the window is deliberately short — an order of magnitude below the multi-year
  fee-receipt retention). Enforcement is a GCS Object Lifecycle Management delete rule on the
  `BANK_STATEMENT_BUCKET` (age > 180d), the same lifecycle-rule mechanism as the pool-snapshot
  cold-tier; provisioning the bucket + the lifecycle rule is deployment infra (the daily-dump /
  bucket-provisioning pattern), NOT application code — 9.3 SETS the value + the runbook, the
  bucket rule is applied at deploy time.

**Storage WIRING for bank statements — WIRED by Story 9.3 (this closes the deferral).** The
upload endpoint (the dual member/staff `reconciliation` module), the quarantine/virus-scan step
(the injectable `StatementScanner` seam — no-op v1, the 6.5 `OcrProvider` posture; ⭐ real since Story 7.23, see its addendum), the
object-storage promotion (the NEW `BankStatementStorage` port + GCS/local-fs/in-memory adapters,
Decision D3 — a separate port instance + `BANK_STATEMENT_BUCKET`, not a `ClaimDocumentStorage`
reuse), and the AR-45 external-call resilience at the storage-fetch/scanner boundary (the
`ResilientCall` retry+timeout+breaker) are all now BUILT in the Story 9.3 transport, along with the
concrete retention-window value (180d, above). **The signed-URL issuance (`signedReadUrl`,
short-lived, staff-transcriber read) is implemented on the port and all three adapters and is
unit-tested, but has NO live caller in 9.3** — the staff-transcription surface that would call it
(the admin-side manual-entry UI) is out of 9.3's scope (see the 9.3 story's scope table); it is a
reserved seam for that future surface, not a wired path today (corrected at code review, 2026-07-26
— the prior wording overstated this as built end-to-end). The metadata persists as the
`reconciliation.statement-uploaded` events_log event (object key + provenance + counts — never the
entries; the 9.1 events_log-direct precedent, minimizing new schema), NOT a new table. The parsed
rows still persist separately (Story 9.4, unchanged).

### Retention scope, stated precisely (so trustees know exactly what is being retained)

The 180-day window governs **exactly two things, and nothing else**:

1. **The uploaded raw bank-statement file/object itself** — the bytes in the
   `BANK_STATEMENT_BUCKET` blob store, enforced by a GCS Object Lifecycle Management delete rule
   (age > 180 days).
2. **That object's own storage-layer metadata** — the object's key, size, content-type, and
   upload timestamp as tracked by the storage system alongside the blob; this is deleted with the
   object because it cannot outlive it.

**The 180-day window does NOT apply to, and never deletes:**

- **Reconciliation events** — the `reconciliation.statement-uploaded` events_log event (object
  key + provenance + counts) is an ordinary events_log row, governed by the Story 1.3 append-only
  immutability trigger, not the object-lifecycle rule. It is retained under the system's standard
  permanent-audit-trail posture.
- **Contribution history** — `contribution.confirmed` / `contribution.reconciliation-mismatch` /
  `reconciliation.confirmation-reversed` events, and every derived read (contributor list, Yogdaan
  Bahi, status pill) built on them.
- **Audit history** — every `admin_reconciliation.*` / `audit.withCompensatingAudit` line the
  reconciliation flow emits.
- **Normalized transactional records** — the persisted `bank_statement_entries` rows (ADR-0035
  Decision D4). These records form part of the trust's reconciliation ledger and therefore follow
  the trust's financial-record retention policy, rather than the raw bank-statement lifecycle this
  ADR defines. They are deliberately minimal and re-derivable (a matcher-read cache of the raw
  statement, not a replacement for it), but once persisted they are ledger data, not disposable
  intake artifacts — this ADR's 180-day window has no authority over them.

The distinction matters because the raw statement (Tier-1 PII: verbatim sender names, narration,
account-adjacent detail) is deliberately short-lived, while the reconciliation *decision* it
produced — the fact that a contribution was confirmed, against which pool, on what evidence — is
part of the permanent, append-only financial and audit record and is never subject to this or any
other deletion rule.

## Alternatives considered

- **Author the full storage wiring now.** Rejected — it is out of 9.2's `[PRIMITIVE]`
  scope (D1); a pure parser must not grow a storage dependency.
- **Store parsed rows only, discard the raw file.** Rejected — the raw statement is the
  audit anchor for a ₹50L-flow reconciliation; it must be retained for the audit window.
- **Store raw bytes in a Postgres column (base64).** Rejected — the Story 6.5 precedent is
  object-key-in-Postgres + bytes-in-blob-store; base64-in-column is the documented
  anti-pattern.

## Consequences

- **Operational** — 9.3 inherits a documented tier + lifecycle policy to wire against; it
  owns the retention-window value + the quarantine runbook.
- **Security** — Tier-1 encryption + signed-URL access + verbatim-`raw_row` (no
  interpretation) bound the untrusted-statement threat surface (architecture L1316).
- **Cost** — Blob storage per statement per Pariwar per cycle; bounded by the retention
  window (set at 9.3).
- **Failure modes accepted** — Until 9.3 wires storage, there is no persisted raw
  statement; 9.2's parser is exercised over in-hand buffers (golden corpus + 9.3 uploads).
- **Migration / pivot path** — If bank statements later need a different tier/retention,
  this ADR is superseded; the storage port keeps the change to one adapter.

## References

- [Source: architecture.md §Deferred Decisions, L235-236; §1.5 + §5.2, L2940-2994] — object-storage tier property
- [Source: epics.md, Story 9.2 + Story 9.3] — the pure-parser vs transport split
- [Source: docs/adr/ADR-0033-bank-statement-intake-pipeline.md] — the intake pipeline + AR-45 seam
- [Source: docs/knowledge-transfer/adr-index.md, row 129] — the live index row (partial: bank-statement portion)
- Memory: [[project_claim_document_storage_port]] — the blob-store port precedent (Story 6.5)
- Memory: [[feedback_closure_language_precision]] — authored-vs-deferred discipline

## Ratification (2026-08-01)

Ratified by ≥2 trustees (Dhiraj Rahul + Kalpana Bharti) at the 2026-08-01 Trustee Panel session,
as part of the ADR-0032/0033/0034/0035 batch; logged in `.decision-log.md` Decision
`2026-08-01-071`. Consent sheet:
`docs/knowledge-transfer/adr-ratification-consent-sheet-2026-08-01-bank-statement-batch.md`.

**Scope of what is ratified, stated explicitly:** this ratification covers the **bank-statement
portion of this ADR ONLY** — Tier-1 PII classification, the `BankStatementStorage` port, and the
180-day retention window (now precisely scoped, see the amendment below). The KYC-document,
death-certificate, and Contribution-Note-PDF portions of this same reserved ADR slot remain
**unauthored and unratified** — this ratification does not extend to them; they stay owned by
their own future stories.

**One amendment adopted ahead of presentation and applied to this ADR:** the "Retention scope,
stated precisely" subsection was added, and the `bank_statement_entries` exclusion within it was
reworded, on trustee request, to: *"these records form part of the trust's reconciliation ledger
and therefore follow the trust's financial-record retention policy rather than the raw
bank-statement lifecycle this ADR defines"* — replacing an earlier, vaguer "ordinary
data-retention posture" phrasing that the panel found insufficiently legible.

---

## Addendum (Story 7.19, 2026-12-27) — the password of a locked statement

A bank may lock its file. The stored object stays as the bank made it, locked. Its password lives in `statement_file_passwords` (migration 0261), Tier-1 ciphertext, for ONE drive:

- written only when it opened a file, in the transaction that files the upload; never for a drive that is already settled;
- kept once, however many files arrive together with it; and kept again if the daily job deleted it while a file it had opened was being filed;
- read by the upload and the matcher of that drive, only when a file turns out to be locked; never sent anywhere, logged or audited;
- deleted in the transaction that settles the drive, or by a daily job when unused for 180 days: as long as the files themselves are kept.

[`2026-12-27-681`](../../.decision-log.md#decision-2026-12-27-681) (DL4, DL5); the family's words are the Panel's, `2026-12-27-683`. After the deletion nobody can open the stored file.

## Addendum (Story 7.17, 2026-12-28) — staff open a stored statement

The read link has its first caller (it was a reserved seam since Story 9.3): `POST …/admin/reconciliation/statements/:id/open`, for a file the system could not prove, only while it waits.

- **Who:** the helpline, the finance officer and the Pariwar Admin (Trustee-ratified, [`2026-12-28-692`](../../.decision-log.md#decision-2026-12-28-692)), after a fresh code.
- **What is audited:** each opening, as one line that is written and waited for BEFORE the link exists. It names the statement, the person, and whether a password was shown. ⚠ An audit row keeps
  only a hash of its `context`, so the statement's id and that yes or no stand in the readable `resource_locator`. A refused opening has its own line. When the key service gives no password that may be the file's, the code is `password_unavailable` and staff are told to try again
  ([`2026-12-28-695`](../../.decision-log.md#decision-2026-12-28-695)).
- **The link:** five minutes, and always a download (`response-content-disposition: attachment`) under a name of ours. ⚠ As with the KYC copies: the link is a bearer link while it lasts, and a second
  download within it is not audited. ⚠ Not tried against a real Google bucket: the adapter's call is tested with a stand-in.
- **The one exception to "never sent anywhere" above:** the password that opens THIS file is shown to the person who downloads it
  ([`2026-12-27-691`](../../.decision-log.md#decision-2026-12-27-691), dated line). Never the drive's other passwords. The family is told so in counsel's Claim Terms, before go-live.
- **After the download the file is on an office computer,** outside every control of this ADR. What holds there is the staff runbook (`docs/runbooks/staff-bank-statement-list.md`). ⚠ The safety scan still passes every file
  (row `7-23`).
- **The lists** (`statement_transcriptions`, migration 0262) hold dates, amounts and payment numbers in clear, as `bank_statement_entries` does. ⛔ Names, balances and withdrawals: a list is three values a line (date, amount, payment number, [`2026-12-28-700`](../../.decision-log.md#decision-2026-12-28-700)), and the browser refuses any other shape. They follow the
  Trust's financial-record retention, ⛔ the 180 days of the raw file.

## Amendment A — KYC identity-document copies (Story 3.16)

> **Status:** **drafted — UNRATIFIED.** Authored 2026-11-29 by Story 3.16 (Task 0.6) under author-commit
> [`2026-11-29-532`](../../.decision-log.md#decision-2026-11-29-532), building
> [`2026-11-25-502`](../../.decision-log.md#decision-2026-11-25-502) items 2–3 and
> [`2026-11-29-531`](../../.decision-log.md#decision-2026-11-29-531) (both Trustee-ratified). Its sign-off by two trustees is a
> go-live leg (roster Row 61 (c)). ⛔ Text of the ratified bank-statement portion above is changed by this amendment.

**What is stored.** Three photos per person who joins without DigiLocker: the PAN card, the Aadhaar card showing only its last four
digits, and a selfie — taken in the app's own camera, JPEG, metadata stripped on the server, ≤ 10 MiB each. ⛔ PAN number, ⛔
Aadhaar digits and ⛔ text read from an image is stored, sent or logged; the server never reads text out of an image.

**Tier and storage (`-532` item 7 — BigDev's answer O2, ⛔ the recommended one).** The photos are **Tier-1 PII**. They are stored
**AS IS** in their own bucket (`IDENTITY_DOCUMENT_BUCKET`, one port `IdentityDocumentStorage` — the per-purpose pattern of this ADR),
under the provider's **default at-rest encryption** — ⛔ the Story 1.5 envelope encryption over the bytes. The object key is minted by
the server and stored Tier-1 in Postgres. ⚠ Stated plainly, because this ADR's ratified portion says bank statements are *"stored
encrypted at rest under the Story 1.5 envelope-encryption model"*: no storage adapter in the codebase encrypts file bytes today
(Story 3.16 F15, traced at `f6011d6b`) — this amendment does not claim it for KYC copies, and it does not settle that gap for bank
statements (it is recorded here, not fixed).

**Reads.** Only the two checkers the Panel named (a District Admin for their district, the Pariwar Admin for any member; the Super
Admin by derivation) may read a copy. Each read is ONE audit line, written and persisted BEFORE the API returns a **300-second GCS V4
signed read URL**; the object's own metadata is `Cache-Control: private, no-store`. ⚠ **Costs accepted with O2:** the bucket holds
READABLE copies (anyone with read access to the bucket or the project can open them, outside the app's audit); a signed URL is a
bearer link for 300 s and a second opening within it is not audited; a URL still works until a failed delete is retried.

**Retention** (`-502` item 3, `-531`):
- kept while the person is a member; a terminated member's copies are kept as for a member (`-531` Q3 A);
- the copies of someone who never finishes joining, and any unused draft, are deleted 30 days after the last photo or after Submit
  (`-531` Q2 A);
- deleted when the member withdraws or their data is erased (both reachable for real members only once the end of lock-in is built);
- once a death is reported nothing is erased — EXCEPT that staff may open and delete an Aadhaar photo showing the whole number
  (`-531` Q4 A; "open" read as the Aadhaar photo only — `-532` item 9);
- every deletion decides at execution, under the locks, and re-checks the death report (the `rtbf-legality` rule).

**Deletion mechanics.** A deletion is a row transition in the deciding transaction; the object is deleted after commit (in the
request, or by a 15-minute sweep that retries in time, never blocking the rows behind a failing one). ⛔ GCS lifecycle rule deletes
these objects — deletion is the application's, because it depends on the person's state and the death report.

**The bucket's settings — the control under O2** (Row 61 (g)): uniform bucket-level access; ⛔ public access; read granted to the
API's service account only (and write / delete to the API and the sweep's account); ⛔ object versioning; **soft-delete retention
ZERO**. ⚠ Google Cloud Storage turns soft delete ON for every new bucket with a 7-day retention by default; setting the retention to
`0` disables it for the bucket, and Google warns that deleted data then cannot be recovered — which is the point here: a "destroyed"
copy must not stay recoverable for a week. Provisioned like the repo's existing bucket (`infra/gcp/audit-mirror.tf`): in Terraform,
with the soft-delete policy set explicitly, ⛔ left to the default.

**Live provider state — UNVERIFIED.** Checked 2026-11-29: this session has ⛔ `gcloud` / `gsutil`, so the live GCP project was ⛔
read. From the repo: ⛔ Terraform resource or env value exists for `IDENTITY_DOCUMENT_BUCKET`; the only Terraform bucket is the audit
mirror (a separate project). Before sign-off, BigDev (or a session with `gcloud`) records the bucket's actual `softDeletePolicy`,
`versioning`, `iamConfiguration` and IAM bindings here as a dated line ([[feedback_verify_before_committing_governance_claims]]).

**Sources** (2026-11-29): Google Cloud docs — "Soft delete" (`docs.cloud.google.com/storage/docs/soft-delete`) and "Disable soft
delete" (`docs.cloud.google.com/storage/docs/disable-soft-delete`).

### Addendum to Amendment A (Story 13.9a, 2026-12-31) — the photos a field worker takes

> **Status:** **drafted — UNRATIFIED**, as the amendment it belongs to; the two trustees sign both together (roster Row 61 (c)). Built under
> [`2026-12-30-732`](../../.decision-log.md#decision-2026-12-30-732). ⚠ The sentence `2026-12-29-709` Q6 A approved (who saw and who sees these photos) is
> ⛔ SHOWN: BigDev asked to leave it out, and the Trustee Panel agreed (`2027-01-01-773` item 6). Behind its own switch, off.

A field worker may photograph a person's PAN card, masked Aadhaar and face into the registration they started for them. The files go to the SAME bucket,
as they are, with the same limits. Four statements of Amendment A are then no longer true as written:

1. **"Only the two checkers may read a copy."** The PERSON also sees the photos taken of them, before they use them: after their own consent, one photo at a
   time, by the same 300-second link, with the audit line written before the link is made. The field worker never sees one again.
2. **"Three photos per person who joins."** Photos are now also held of people who have not joined, and who have not agreed yet.
3. **"Any unused draft … 30 days after the last photo."** An unused photo of a DRAFT goes with the draft, 30 days after the draft was STARTED; earlier when the
   worker stops it, the person says "This wasn't me", identity is sent another way, a newer photo of the same kind replaces it, the registration is submitted or
   started again, or the member is erased.
4. **"A deletion is a row transition … a 15-minute sweep."** So for a draft's photo too, but it is tried at once after Stop and "This wasn't me", and then by an
   HOURLY job, which deletes the file first and then the row.

**One file, one owner.** When the person uses a photo, their own copy points at the same file and the draft's row is deleted in one transaction. The file keeps its
path (`…/registration-drafts/<id>`), so ⛔ rule, script or person may delete by path. The day of a used photo is the day it was used (`-732` QD6 A).

## Addendum (Story 7.23, 2027-01-01) — every uploaded file is checked before it is stored

Author-commit [`2027-01-01-777`](../../.decision-log.md#decision-2027-01-01-777) (DL1 to DL7, all A). It changes no tier, no retention and no reader.

**What.** All 13 uploads go through one step (`apps/api/src/lib/scan-upload.ts`) before the `put`. The six upload stores of the api take only bytes that passed it: the
compiler refuses others. What is scanned is what is stored.

**Which scanner, and why.** ClamAV 1.5 in its own container beside the api. No file leaves the Trust's machine; only the signatures come from the internet. An outside scanning
company often finds more, but families' bank statements would go to it. 1.5 and not the long-term 1.4, because only 1.5 can refuse the order to shut down that anybody on its
network may give. It finds known harm, ⛔ not everything.

**⛔ No staging bucket,** unlike architecture §3.6 ("quarantined in a virus-scan staging bucket; clean files promoted"). The file is scanned in the api's memory and reaches no
bucket before it is clean: no second copy to delete, and no moment at which an unchecked file lies somewhere. The cost: the person waits for the scan (mostly under a second,
at most 37 s).

**What is refused:** harmful files; Excel files with macros; files too large or too slow to check (30 s). **What is not looked into:** a locked file. It is taken, because banks
send locked statements (Story 7.19); the staff runbook says so.

**The scanner does not answer:** nothing is stored, on all 13 uploads, and the person is asked to try again (`docs/runbooks/file-scanner-not-answering.md`).

**Not covered:** files stored before this (none are real: nothing is deployed), and scanning stored files again when new signatures come.

---

## Changelog

| Date | Status flip | Author | Notes |
|---|---|---|---|
| 2027-01-01 | Addendum (Story 7.23) | BigDev (Solo Builder) | Every uploaded file is checked by ClamAV before it is stored; no staging bucket. Decision `2027-01-01-777`. |
| 2026-12-31 | Addendum to Amendment A (Story 13.9a) — drafted, UNRATIFIED | BigDev (Solo Builder) | The photos a field worker takes: four statements of the amendment that stop being true, and one file, one owner. Decision `2026-12-30-732`. |
| 2026-12-28 | Addendum (Story 7.17) | BigDev (Solo Builder) | The read link has a caller; what is audited; the one exception for a password; the lists. Decisions `2026-12-27-691`, `2026-12-28-692`, `-695`, `-700`. |
| 2026-12-27 | Addendum (Story 7.19) | BigDev (Solo Builder) | The life of a locked statement's password. Decisions `2026-12-27-681`, `-683`. |
| 2026-11-29 | Amendment A (KYC identity-document copies) — drafted, UNRATIFIED | BigDev (Solo Builder), via Story 3.16 | Authors the KYC-document portion this ADR's ratification left unauthored, under author-commit `2026-11-29-532` (building `-502` items 2–3 and `-531`). Plain bytes in their own bucket under the provider's at-rest encryption + audited 300 s signed reads (O2's answer; costs stated); retention per `-502` / `-531`; deletion by the app, ⛔ lifecycle rule; soft-delete retention ZERO, ⛔ versioning. The ratified bank-statement portion is unchanged. Live GCP state UNVERIFIED (⛔ `gcloud` in the session). Two-trustee sign-off = roster Row 61 (c). |
| 2026-08-01 | drafted → ratified (bank-statement portion) | Dhiraj Rahul + Kalpana Bharti | Ratified at the 2026-08-01 Trustee Panel session as part of the ADR-0032/0033/0034/0035 batch, alongside ADR-0036 ratified earlier the same day. Scope explicitly limited to the bank-statement portion — the KYC/death-cert/Note-PDF portions remain unauthored and unratified. `.decision-log.md` Decision `2026-08-01-071`; consent sheet `adr-ratification-consent-sheet-2026-08-01-bank-statement-batch.md`. |
| 2026-07-26 | (initial draft) | BigDev (Solo Builder) | Bank-statement tier POLICY authored under Story 9.2; storage WIRING resolved via explicit deferral to Story 9.3 |
| 2026-07-26 | drafted → wired (bank-statement portion closed) | BigDev (Claude) | Story 9.3 WIRED the storage: `BankStatementStorage` port + adapters (Decision D3, own `BANK_STATEMENT_BUCKET`), the `StatementScanner` virus-scan seam, the AR-45 `ResilientCall` at the storage/scanner boundary, `signedReadUrl` on the port/adapters, the dual member/staff upload endpoints. **The retention window is set: 180 days** (one 15-day cycle + audit/appeal tail; GCS lifecycle delete rule; bounds Tier-1 PII exposure). Metadata persists as the `reconciliation.statement-uploaded` events_log event (object key + counts, never the entries — the 9.1 events_log-direct precedent), NOT a new table. The "partial: bank-statement portion" caveat on adr-index row 129 is discharged. |
| 2026-07-26 | correction (code review) | Claude (bmad-code-review) | Corrected an overclaim in the row above: `signedReadUrl` is implemented + unit-tested but has **no live caller in 9.3** (the staff-transcription surface that would call it is out of scope). Reworded the body text accordingly — the wiring is a reserved seam, not an end-to-end path, today. |
| 2026-08-01 | Pre-ratification revision | BigDev (Solo Builder) | Trustee-requested revision ahead of presentation: added the "Retention scope, stated precisely" subsection, making explicit that the 180-day window covers ONLY the raw uploaded object + its storage-layer metadata, and explicitly does NOT cover reconciliation events, contribution history, audit history, or the normalized `bank_statement_entries` rows (ADR-0035 D4). Refined per a second trustee pass: the `bank_statement_entries` exclusion is now framed as "these records form part of the trust's reconciliation ledger and therefore follow the trust's financial-record retention policy rather than the raw bank-statement lifecycle this ADR defines" — trustee-legible language replacing the earlier vaguer "ordinary data-retention posture" phrasing. |
