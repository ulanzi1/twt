---
baseline_commit: 4b707426
---

<!--
PINNED: `4b707426` = `origin/main` (2026-12-08, after `git fetch origin`; the 13.3a landing records). The story lives on branch
`story/13-3b-field-worker-people-who-joined` in its OWN worktree (`.claude/worktrees/13-3b-field-worker-people-who-joined`), cut with
`--no-track` from `origin/main`.

SOURCE. This row is built from the PARENT RECORD, Story 13.3 v1.8
(`_bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md`) — G10–G13, QE5,
QE8, I6–I8, I11, AC7–AC10, AC12, AC13 and Tasks 1.3 / 3.2 / 6 — cut to this row by its QE1 split table, and from what Story 13.3a
ACTUALLY built (`13-3a-field-worker-sign-in-and-own-code.md` v1.15, landed PR #380). The parent is the record of WHY; this file is the
record of WHAT 13-3b builds. Where they differ, THIS file wins for 13-3b and says so by name ("Corrections to the parent").
Rulings this row builds to: `2026-12-06-555` (the people line, the fee words, the keys) and `2026-12-07-556` (the name before Submit).

PROVENANCE. v1.0: two fresh read-only research passes at `4b707426` (server + DB + crypto + audit + fences; the mobile client), the
governance record and the hazards marked [H] re-read by hand in this session. Treat every `apps/` / `packages/` claim as perishable:
re-locate by FUNCTION, never by line, at Task 0.1.

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS ("No …", "Do NOT …", "is NOT …"). (`⛔`
appears only inside quotations of rulings and code comments that use it, where it means NOT.)

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first files.
Cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints.

LETTERS: F = facts re-verified for this row · QB = this row's build decisions for BigDev · I = invariants · TR = traps · KD = carried to
other owners. Parent labels are cited as "parent G10", "parent I6". 13.3a's open items keep their labels (R13.3a-5).

NUMBERS — read 2026-12-08 across every local and `origin` ref and every worktree (main, the 13-3 parent worktree, the 13-3a worktree).
Each is a FLOOR; a number belongs to the first COMMIT on any branch.
- Decisions: newest on every ref is `2026-12-07-562` ⇒ this row's author-commit is **>= `2026-12-08-563`** — re-grep every ref first.
- Migrations: newest is `0232_field-worker-login` (journal idx 232, `when` 1797999720000) ⇒ this row takes **`0233`**, journal `when`
  strictly greater (the house step is +60000 ⇒ 1797999780000). `13-3c` takes the next free number at its own create-story.
- Permission catalog: `PERMISSION_CATALOG_VERSION = 68`; `field_worker.self_read_members` is ALREADY minted and ALREADY on the
  `field_worker` role (13.3a minted all three) ⇒ **NO catalog bump, NO new key** in this row.
- Roster: highest row is 64 ⇒ this row mints NO row.
- Ledger: newest label is `2026-12-08b` ⇒ this creation is **`2026-12-08c`**; later entries >= `2026-12-08d`.
-->

# Story 13.3b: A Field Worker Sees How Far Each Person Who Joined With Their Code Has Got `[SURFACE]`

Status: ready-for-dev

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

Story 13.3a gave an `active` field worker a sign-in and one screen: their district and their 6-digit code. This row adds the first
thing the worker's app shows about OTHER people: **a list of everyone who entered the worker's code at signup** and, on the home,
**four counts**. Each line shows what the Panel ruled (`-555`, `-556`): the person's **name** (only inside a four-calendar-month window —
from Submit, or, before Submit, from the day the code was entered), the **day they joined** (the day they pressed Submit; none before),
and **three steps** — identity checked, joining fee paid (three honest states), first contribution made. Never a phone number, ID,
document, nominee, health answer, receipt detail or member id. Four facts shape the build. **First**, the name is Tier-1 ciphertext, so
this is the first worker route that DECRYPTS — each named line is one KMS decrypt inside a compensating audit, and only names inside
their window are ever decrypted. **Second**, the parent's "an erased person disappears by FK cascade" is FALSE: erasure is a soft delete
that keeps the `members` and `member_attribution` rows and overwrites the name with an encrypted `[anonymized]` placeholder — built as the
parent wrote it, the list would decrypt and SHOW that placeholder (F6, QB1). **Third**, 13.3a has no off-switch of its own (it goes live
with the member login), but this row's go-live still waits on counsel (Row 64 (b)) — so this row needs its own switch (QB2). **Fourth**,
dates leak through side channels: a keyset cursor built on `captured_at` hands the worker a code-entry timestamp the Panel never ruled
on, and an offline "name until" date would do the same — both are designed out (TR1, TR2).

## ⭐ Names at a glance

| Thing | Name |
|---|---|
| People route (NEW) | `GET /api/v1/field-worker/me/members?cursor=` — key `field_worker.self_read_members` at `dimension: 'self'` (already minted, already on the role); NO `/p/:pariwarId/` prefix; worker id and Pariwar from the guard (I3) |
| Home route (EDITED) | `GET /api/v1/field-worker/me` gains `counts: { joined, identityChecked, feePaid, firstContribution } \| null` (`null` while the switch is OFF — QB2) |
| Switch (NEW, QB2) | feature flag `field_worker_people_list` — default OFF (`state: 'off'`, `fallbackDefault: false`), per Pariwar, `flipAuthority: 'super_admin'` — the `joining_fee_required` registry shape |
| Index (NEW) | migration `0233_member-attribution-by-code.sql`: `CREATE INDEX member_attribution_pariwar_source_idx ON member_attribution (pariwar_id, attribution_source, captured_at DESC, attribution_id DESC)` — 13.2 D2 |
| Domain (NEW directory) | `packages/domain/src/member-attribution/` — `pageAttributedForCode`, `countAttributedForCode`, the cursor codec; one set-based read per step |
| Contracts | `packages/contracts/src/field-workers/self.ts` — `FieldWorkerSelfHome` widened (strict); NEW `FieldWorkerSelfPeoplePage` + `FieldWorkerSelfPersonLine` (strict) |
| Audit | the people read: `audit.withCompensatingAudit`, action `field_worker.self_members_read` (chained; NOT an `AuthAuditEventType`); the home stays the `field_worker.self_home_read` emit |
| Mobile (NEW) | `apps/mobile/app/(field-worker)/field-worker/people.tsx` (URL `/field-worker/people`); `lib/field-worker-people-snapshot.ts` |
| Mobile (EDITED) | the worker home (counts + the not-a-payment line + a "See the people" button), `lib/field-worker-api.ts`, `lib/field-worker-snapshot.ts` (counts), `lib/worker-session-context.tsx` (`forgetWorker`, the latch — R13.3a-5) |
| Client | `createFieldWorkerClient` gains `people(cursor?)` |
| Copy | `packages/i18n/locales/{hi,en}/field_worker_app.json` — new `home.counts.*`, `home.notAPaymentStatement`, `home.people`, `people.*` keys; the RULED step and fee words byte-pinned |

## Story

As a **field worker who brings people into the Trust**,
I want **to see, for each person who entered my code, how far they have got — and, while the Trust allows it, who they are**,
so that **I know whom to help next, without asking an officer**.

## 📜 Policy meaning (AI-10-1)

**This story introduces NO predicate, and changes NO predicate, that gates a member's access to a benefit.** It decides nothing about
who is credited (`acceptsNewAttributions` stays untouched, no caller — parent I5), nothing a member receives or is eligible for. It does
not change what a member is told.

**It builds a DISCLOSURE the Panel ruled, and one rule of its own about who is listed.** In the person's words — the ruled sentence of
`-555` / `-556`, plus this row's erasure rule (QB1): *"When you enter a field worker's code while signing up, that worker's app shows
your name once you have given it, whether your identity has been checked, whether your joining fee is paid and whether your first
contribution is made. Before you finish joining, your name shows for four months from the day you entered the code; once you press
Submit, the app also shows the day you joined, and your name shows for four months from that day. After that, the app shows the day and
the three steps only. It never shows your phone number, your ID, your documents, your nominee or your health answers. If you ask the
Trust to erase your data, you disappear from the worker's list and counts."*

The last sentence is THIS row's, not the Panel's (QB1 (A)): it NARROWS the ruled disclosure for one group (erased people), in favour of
the person's own erasure. It is recorded in the author-commit and carried as a TOLD line (KD16-style) to the next Panel note — never as
a choice ([[feedback_told_line_must_not_carry_panel_choice]]).

**Checked against the Niyamavali:** the parent's grep (2026-12-06, English and Hindi, by absolute path in the main checkout) found it
SILENT on field workers and what they may see; `-555` and `-556` repeat that result. This row adds nothing it could speak to. The
Niyamavali is a rulebook, never a blocker ([[feedback_niyamavali_rulebook_not_spec]]). The privacy-policy notice is counsel's (Row 64 (b)).

## The decisions this story builds on (quoted — re-quote at Task 0.1 by decision id)

- **`2026-12-06-555` item 1** (Trustee-ratified, DR + KB): *"for each person who joined with the worker's code, the worker's app shows the
  person's NAME, the DATE they joined and the three steps, for four calendar months; after four months the line shows the date and the
  three steps only"*; *"**"The date person joined"** = the day the person pressed Submit"*; *"The four months are calendar months from
  that day (IST)."* The fee words, accepted as put (EN / HI): *"Fee: paid"* / *"सदस्यता शुल्क: भुगतान हो गया"*; *"Fee: not paid"* /
  *"सदस्यता शुल्क: भुगतान नहीं हुआ"*; *"Fee: not paid (optional)"* / *"सदस्यता शुल्क: भुगतान नहीं हुआ (वैकल्पिक)"*; the not-yet-Submitted
  line *"Fee: not paid"*; *"Identity checked: yes / not yet"* — *"पहचान की जाँच: हो गई / अभी नहीं"*; *"First contribution: made / not
  yet"* — *"पहला योगदान: हो गया / अभी नहीं"*. Withheld at any time: phone, ID, document, nominee, health answer.
- **`-555` consequence 1**: the name is Tier-1 — *"each named line is a KMS decrypt — batched, inside the read's compensating audit, the
  name shown whole"*; *"The phone's offline snapshot … must drop a name whose window has closed"*.
- **`-555` consequence 2**: the sign-in stays ONE factor (BigDev: *"Keep OTP only (Recommended)"*); its cost now includes *"a SIM
  takeover exposes the names of the people who joined with that worker's code in the last four months"*.
- **`-555` item 2 (Q2 A)**: the app tells a worker only *"You cannot sign in. Please ask your District Admin."* — the people screen's
  refusal is that one line (13.3a's `refused.line`).
- **`-555` item 3 (Q3 A)**: `field_worker.self_read_members` CONFIRMED — *"see the people who joined with my code (in the shape you choose
  in Q1)"*.
- **`2026-12-07-556` item 1** (Trustee-ratified, DR + KB): *"for a person whose code is recorded but who has not pressed Submit, the
  worker's line shows the three steps and — from the moment the name is recorded (the identity step, after the code step) — the
  person's NAME, until four calendar months after the day the code was entered (IST). After that, without Submit, the line shows the
  three steps only. When the person presses Submit, the name follows [`-555`] item 1"*.
- **`-556` consequence 1**: *"The day the code was entered is `member_attribution.captured_at` … a row written by the 3.6b payment step
  before 3.15 carries the payment time instead — `13-3b`'s create-story to say how such a row counts."* ⇒ answered in F4.
- **`-554`** (author-commit): the split (item 1), counts only, no money (item 7), the index taken from 13.5 (amends `-494` DL14 by name).
- **`-516` Q3 A**, as narrowed / widened: the worker never sees documents or answers; *"⛔ health question"* (consequence 2) — unchanged.
- **`-522` F3**: the officers' report's withheld list is the FLOOR of this row's (parent I6).
- **`-515` Q4 / `-522` F1 A**: a fee paid within 30 days of Submit decides whether the worker is paid (13.5's rule, NOT shown here) — the
  reason the fee step has THREE states (parent G13).

### Whose decision is each edge (template §0, re-run for this row)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | What a line shows, and for how long | the PANEL — RULED (`-555`, `-556`) | a disclosure about a person |
| 2 | An erased person (QB1) | author (BigDev), with a TOLD line | the ruling is a CEILING on what may be shown; showing less to honour the person's own erasure narrows nothing the person is owed; TOLD so the Panel may object |
| 3 | The go-live switch (QB2) | author | how a ruled + counsel-gated disclosure is held back; no person's entitlement moves |
| 4 | Identity checked before Submit (QB3) | author | a correction of the parent's build default to the data; `-556` A as put said the steps are *"mostly "not yet""* before Submit — so a "yes" is within it |
| 5 | Month-end arithmetic for "four calendar months" (QB4) | author, recorded | an implementation of ratified words; named so a reader can object |
| 6 | Pre-3.15 rows (F4) | author, recorded | `-556` consequence 1 hands it to this create-story |
| 7 | New worker-facing words (the counts, "See the people", the empty / offline lines, "has not finished joining") | author; Hindi read by BigDev before landing | worker-facing chrome, NOT member-facing words; no new fact about a person beyond the ruling |
| 8 | Counsel: the worker as a data processor of names; the privacy notice | COUNSEL — Row 64 (b) | unasked; go-live waits |

## 🔎 Facts re-verified for this row (F) — re-check each by FUNCTION at Task 0.1

**What 13.3a built (the base this row edits).**
- **F1** The self module is ONE file, `apps/api/src/modules/field-worker-self/index.ts` (`registerFieldWorkerSelfModule`, registered in
  `apps/api/src/server.ts`). `/me`'s preHandlers: `session = requireFieldWorkerSession(deps)` then
  `requirePermissionHook(deps, FIELD_WORKER_SELF_READ_KEY, { dimension: 'self', resolveValue: (req) => req.fieldWorker!.fieldWorkerId })`.
  Body: `fieldWorker.getFieldWorker(scopeTx.tx, …)` + `readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId })` (returns
  `{ code, allocatedAt } | null`), `emitAuthAudit(deps, request, 'field_worker.self_home_read', { resourceLocator: \`field_worker:${id}\` })`,
  returns `{ district, code }`. The guard (`apps/api/src/modules/auth/shared/field-worker-session-guard.ts`) sets `request.scopeTx`,
  `scopeGrants`, `requestContext.actorId` (the user id), `requestContext.pariwarId`, `request.fieldWorker = { fieldWorkerId }`; it
  checks state + `users.status` per request and refuses with 403 `field_worker.not_active` (I2 of 13.3a).
- **F2** `FieldWorkerSelfHome` (`packages/contracts/src/field-workers/self.ts`) is `.strict()` `{ district: string, code: /^\d{6}$/ }`;
  `packages/contracts/tests/field-worker-self.test.ts` pins it (rejects `earned: 0`). OpenAPI: `packages/contracts/scripts/emit-openapi.ts`
  block "Story 13.3a — the FIELD WORKER's own app" (`fieldWorkerSelfComponents`), `openapi/v1.yaml` re-emitted. Client:
  `createFieldWorkerClient` in `packages/api-client/src/index.ts` (`selectPariwar`, `logout`, `me`); GET query strings are built by the
  caller (the `postingHistory` pattern, `URLSearchParams`).
- **F3** Two I11 money scans exist and BOTH bite this row: (a) server `apps/api/tests/unit/field-worker-identity-query-path.test.ts`
  `describe('I11 — nothing money …')`: `MONEY = /₹|commission|earned|pending payment|qualified|credit|payment/i` over every file under
  `modules/field-worker-self`, `modules/auth/field-worker`, the guard and `contracts/src/field-workers/self.ts`, comments stripped,
  allow-list EMPTY (its header: "13-3b adds its own line by name"); (b) mobile
  `apps/mobile/tests/unit/field-worker-screens-render.test.ts` — the rendered EN home must not match
  `/₹|commission|earned|payment|credit|qualified/i`, NO allow-list. ⚠ `vyawastha_shulk_receipts` has a `payment_method` column — never
  name it in a scanned file. There is NO scan over the `field_worker_app` JSON keys/values themselves (parent I11 asked for one — Task 6.4).

**The people and their steps.**
- **F4** `member_attribution` (`packages/domain/src/schema/member_attribution.ts`): `attribution_id` PK, `member_id` (FK → `members`,
  `ON DELETE CASCADE`, `UNIQUE`), `pariwar_id`, `attribution_source` (the 6-digit code verbatim; no FK), `captured_at` (default `now()`).
  Indexes: `(pariwar_id, member_id)` + the unique on `member_id`; NOTHING serves a read by code (13.2 D2) [H]. GRANT SELECT, INSERT;
  tenant RLS. ONE writer: `insertMemberAttribution` (called only from `apps/api/src/modules/member-attribution/handlers.ts`, the 3.15
  `assisted` step; pinned by `member-attribution-one-writer.test.ts`). The capture resolves the code AS OF the capture (`allocated_at <=
  captured_at`) since 3.15 [H, the schema header].
  **Pre-3.15 rows (`-556` consequence 1):** under 3.6b the code was TYPED ON THE PAYMENT STEP, so for those rows `captured_at` IS the moment
  the code was entered — no special case: every row's code-entry day is `(captured_at AT TIME ZONE 'Asia/Kolkata')::date`. Such rows are
  unvalidated (13.2 C4's backfill), and no production database holds any (nothing is in production —
  [[project_not_in_production_merge_is_not_golive]]); the allocator skips a code already typed, so an unvalidated row matches a worker's
  code only if that worker held it first. Recorded in the author-commit (QB-set).
- **F5** The NAME is `member_kyc_profiles.name_ciphertext` — Tier-1 (`piiColumn(1, 'member_kyc')`), `NOT NULL`, field class
  `MEMBER_KYC_FIELD_CLASS = 'member_kyc'` keyed on the member's Pariwar; the row is written at the identity step (`kyc.tsx`), AFTER the
  code step [H]. "The name is recorded" ⇔ a `member_kyc_profiles` row exists. Decrypt: `encryption.decryptKycField(serialized, pariwarId,
  enc)` (`packages/domain/src/encryption/member-fields.ts`; re-exported by `apps/api/src/modules/kyc/kyc-crypto.ts`). EACH decrypt writes
  its own `kms.decrypt_dek` audit line (`packages/domain/src/audit/kms-audit-hook.ts`); batched audit exists only for HMACs. Bounded
  concurrency: `mapWithConcurrency(items, DIRECTORY_DECRYPT_CONCURRENCY /* 8 */, fn)` (`apps/api/src/modules/kyc/bounded-decrypt.ts`;
  keeps order; one rejection fails the batch).
- **F6** ⚠ **Erasure is a SOFT delete** [H]: `packages/domain/src/member/anonymize.ts` (Story 3.12) overwrites the KYC name with an encrypted
  `ANONYMIZED_SENTINEL = '[anonymized]'`, RETAINS the `members` row (state projected `withdrawn → anonymized`) and RETAINS
  `member_attribution` (its header lists it among the kept history rows). The FK cascade never fires for an erasure. A display seam
  exists: `resolveMemberDisplayName` (`packages/domain/src/member/display-name.ts`) maps `anonymized` → a marker. ⇒ QB1.
- **F7** Identity: `isKycIdentityVerified(standing)` (`packages/domain/src/kyc/identity-verified.ts`) = `verificationStrength ===
  'aadhaar_kyc' || trusteeVerified`; `null` (no KYC row) ⇒ `false`. A DigiLocker identity is `aadhaar_kyc` AT THE IDENTITY STEP — i.e.
  identity can be checked BEFORE Submit [H] ⇒ QB3. A raw-SQL reader of both columns: `member/identity-validation.ts`. Do not re-implement
  the predicate in SQL — read the two columns and call the function (or, if the counts need SQL, pin SQL ⇔ function with a LOCKSTEP test
  over every enum value, the 3.13 pattern).
- **F8** The Submit instant: NO column on `members` records it (`members` holds `created_at` = signup start, `lock_in_days_at_join`, …).
  The source is the FIRST joining event: `JOINING_EVENT_TYPES = ['member.vyawastha_shulk_paid', 'member.joining_submitted']`
  (`packages/domain/src/claim/membership-check-read.ts`; `readJoiningAct` is the per-member reader — lowest `event_version` per type,
  `payload->>'from_state' = 'pending-fee'`). Both are appended in `apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts` under the
  `member_joining:<id>` advisory lock: `member.vyawastha_shulk_paid` on the fee path; `member.joining_submitted` on the fee-optional path
  ("Continue without paying", OR a payer's Confirm while the fee is optional). ⚠ RENEWALS also append `member.vyawastha_shulk_paid`
  (`from_state` = active-in-grace / lapsed, `kind: 'renewal'`) — the `from_state = 'pending-fee'` filter is REQUIRED. `events_log`
  columns: `stream_id` (= member id), `event_type`, `payload jsonb`, `event_version`, `occurred_at` (transaction-start clock),
  `pariwar_id`; index `(pariwar_id, stream_id, event_version)`. ⚠ `payload->>'from_state'` is TEXT (footgun #2 is about numbers; here the
  comparison is text-to-text and correct).
- **F9** Fee: `vyawastha_shulk_receipts` (`receipt_id`, `member_id`, `pariwar_id`, `utr`, `amount_inr`, `payment_method`, `paid_at`,
  `valid_through`, `created_at`; index `(pariwar_id, member_id)`). NO kind column; a renewal receipt is unreachable while lock-in never
  ends ([[project_lock_in_never_ends_no_active_members]]) — so "a receipt exists" = the joining fee is paid TODAY; if renewals become
  reachable, `paid` must mean the JOINING receipt (KD-R1). A worker read selects existence only — never `utr`, `amount_inr`,
  `payment_method`, `paid_at`.
- **F10** First contribution: `member_contribution_ledger` (`confirmed_event_id` PK, `pariwar_id`, `member_id`, `confirmed_at`,
  `reversed_at` NULLABLE timestamptz; index `(pariwar_id, member_id, confirmed_at DESC)`). "Made" ⇔ a row with `reversed_at IS NULL`.
  Never raw `contribution.confirmed` events.
- **F11** No set-based read over a page of members exists for any of the three steps or the joining act; precedents for the shape:
  `member/read.ts` `getCurrentMemberStates` (chunked `inArray(eventsLog.streamId, …)`), `claim/peer-mesh-read.ts` (`member_id =
  ANY($1::uuid[])`).
- **F12** Paging precedent: `packages/domain/src/field-worker/read.ts` — `pageFieldWorkersForPariwar` (keyset `(created_at, id) <
  ($c::timestamptz, $w::uuid)` on the exact `::text` stamp, over-fetch by one, `{ items, nextCursor }`, default 20 / max 25 "a bulk-PII
  guard") and its strict codec `encodeFieldWorkerCursor` / `decodeFieldWorkerCursor` (length cap, canonical base64url, fatal UTF-8, exact
  keys, lower-case uuid, `FieldWorkerCursorInvalidError`). `clampLimit` (`packages/domain/src/pagination.ts`) is REQUIRED by the
  `domain-accessor-invariants` gate; ⚠ `clampLimit(NaN)` is NaN (13.2 D1) — reject a non-integer before calling it.
- **F13** The closest whole precedent — a paged, audited, decrypted name list in THIS module family: `apps/api/src/modules/field-worker/
  read-handlers.ts` `list` — reads ciphertexts in the scope tx, `releaseHookTx(request)`, then `audit.withCompensatingAudit(deps.servicePool,
  { auditIntent: { action: 'field_worker.list_viewed', resourceLocator, requestPayloadHash: payloadHash({…}) }, mutate: () =>
  mapWithConcurrency(…decrypt…) })`; page cap 25; one decrypt failure fails the whole response. `withCompensatingAudit`
  (`packages/domain/src/audit/compensating.ts`) writes `${action}_rolled_back` (status 500) on failure. `payloadHash` / `releaseHookTx`:
  `apps/api/src/modules/field-worker/write-support.ts` — ⚠ Task 0.1 checks that `releaseHookTx` works on the WORKER guard's scope tx (it was
  written for `scopeResolutionHook`'s); if not, the people handler reads, COMMITs / releases its own scope tx exactly as `releaseHookTx` does
  and the multi-tenant `onSend` close must stay a no-op (TR18 of the parent).
- **F14** IST + months: `istToday(client)` (`packages/domain/src/field-worker/commands.ts`) = `(now() AT TIME ZONE 'Asia/Kolkata')::date`
  on the transaction-start clock. Month arithmetic in SQL: `make_interval(months => n)` (Postgres clamps a month-end: 31 Oct + 4 months =
  28 / 29 Feb) — precedent `member/restoration-discipline/write.ts`. No IST-aware TS month helper exists ⇒ compute the window IN SQL.
- **F15** The reach fence (`apps/api/tests/unit/attribution-code-reach-fence.test.ts`) forbids the registry names (`attributionCode`
  namespace, `field_worker_attribution_codes`, `resolveAttribution`, `readAttributionCodeForFieldWorker`, …) outside the door; it does
  NOT forbid `member_attribution` / `attribution_source` / `memberAttribution`. The door's eleven exports are pinned; `PARIWAR_WRITERS`
  already holds the worker guard. ⇒ this row needs NO fence edit: it gets the code from the door and queries `member_attribution` by it.
  Do NOT put the new reader in `packages/domain/src/attribution-code/` (inside the fence's module dir it could join the registry freely —
  that is exactly what TR1 of the parent forbids).
- **F16** Deceased names: member-facing surfaces transform a DECEASED member's name by the Pariwar's presentation mode
  (`notifications.resolveMemberFacingDeceasedName` — `shielded_name` → "First L."). The worker's app says nothing about a person's status
  (parent AC7) — applying that transform to deceased lines ONLY would reveal a death by the name's shape
  ([[feedback_withholding_must_be_uniform]]). ⇒ I5.
- **F17** Feature flags: `packages/domain/src/feature-flags/registry.ts` `FLAG_DEFAULTS` (e.g. `joining_fee_required`: `state: 'off'`,
  `fallbackDefault: false`, `owner`, `deadBy`, `description` ≤ 512 chars, `flipAuthority: 'super_admin'`); the reader pattern is
  `apps/api/src/modules/vyawastha-shulk/joining-fee-seam.ts` (an AUDITED flag resolution per call, per Pariwar, at an instant). A
  registry test pins defaults off ([[project_flags_default_off_invert_for_ship_on]] — name the flag for the non-default, i.e. ON = shown).

**The phone.**
- **F18** The worker home `apps/mobile/app/(field-worker)/field-worker/index.tsx` is a plain `YStack` in a `ScrollView` ("⛔ A list (TR7 —
  every state is a plain stack)"; no navigation today). `/me` query: `queryKey: fieldWorkerHomeQueryKey(id)` = `['field-worker', id,
  'me']`, `retry: false`, `gcTime: 0` (the provider dehydrates only `success && gcTime !== 0` — so it never reaches the shared MMKV cache).
  State logic: `offline = isError && isOfflineFailure(error)`; `shown = data ?? (isPending || offline ? snapshot?.data : null)`;
  "last updated" from the snapshot's `writtenAt` via `formatUpdatedAt(date, locale)`. Announcements only through `lib/announce.ts`,
  effects keyed on state, never on `t`. Buttons: `style={{ minHeight: FIELD_TOUCH_TARGET }} noTextWrap accessibilityRole="button"` with
  their own `<Text>`; a TWO-line button must use the D1 recipe (`height="auto" minH={FIELD_TOUCH_TARGET} py="$2"` —
  `components/field-worker/WorkerPariwarSelect.tsx`, pinned by `worker-pariwar-select-layout.test.ts`).
- **F19** `lib/field-worker-snapshot.ts`: ONE key `field-worker-home:<id>`, value `{ writtenAt, data: { district, code } }` with the two
  fields COPIED explicitly (extra fields dropped, tested), 24 h TTL, negative-age guard, malformed ⇒ cleared, every storage call in
  try/catch; `isOfflineFailure(e) = e instanceof TypeError || e instanceof CallTimeoutError`. NO slot design — a people snapshot needs its
  own key, reader, writer and validator.
- **F20** `lib/worker-session-context.tsx` `forgetWorker(id)` clears ONLY `clearFieldWorkerSnapshot(id)` + `removeQueries(['field-worker'])`
  — at four sites (not-active handler, session-lost handler, a different worker signing in, `signOutWorker`). A new snapshot key MUST be
  cleared there. `tests/unit/worker-session-context.test.ts` pins `SNAPSHOT_KEY`.
- **F21** ⚠ **R13.3a-5 (owner: this row)** — the refusal notice is a LATCH: the root guard (`app/_layout.tsx` `useRootGuard`) holds a worker
  on `/(auth)/field-worker-refused` while `workerRefusalNotice` is set; the refused screen clears it on MOUNT. A SECOND
  `raiseWorkerNotActive` (a second worker query failing 403 while the refused screen shows) sets it again with nothing to clear it, and
  "Back to sign in" is bounced back. Unreachable in 13.3a (one query); REACHABLE in this row (home + people queries in flight together).
- **F22** `lib/field-worker-api.ts` `workerCall(fn)`: `withTimeout(…, CALL_TIMEOUT_MS = 15_000)`; 403 `field_worker.not_active` ⇒
  `raiseWorkerNotActive()` then rethrow; 401 ⇒ forced refresh, then `dead` rethrow / `transient` ⇒ `TypeError` (reads as offline) / `none`
  ⇒ `raiseWorkerSessionLost()` / a token ⇒ one retry. `fieldWorkerApi = { me, selectPariwar, logout }`.
- **F23** List patterns: NO FlatList combines keyset paging with `onEndReached`. Keyset + a "Show more" button over a ScrollView `.map`,
  every state outside the list: `app/(life-events)/nominee-link-requests.tsx` (`q.isFetchNextPageError ? q.fetchNextPage() : q.refetch()`),
  `known-people.tsx`; the cursor hook shape `components/workplace/useWorkplaceQueries.ts` (`getNextPageParam: (last) => last.nextCursor ??
  undefined`). A step row with icon + text, not colour-only: `components/status-pill/StatusPill.tsx` (copy its RENDER, not the component —
  it is tied to `ContributionStatus`). Dates in a Hindi UI with Latin digits: `toLocaleDateString(locale === 'hi' ? 'hi-IN-u-nu-latn' :
  'en-IN', { day: 'numeric', month: 'long', year: 'numeric' })` in a try/catch — `components/withdrawal/format-date.ts`; keep formatters
  out of the screen file (the microcopy inline-locale rule, `scripts/microcopy/lib.ts`).
- **F24** Routes: a static `app/(field-worker)/field-worker/people.tsx` needs NO root `Stack.Screen` and NO entry in
  `app-link-route-map.test.ts`; a `[x].tsx` there WOULD fail it (a third root dynamic route). The guard admits any screen whose
  `segments[0] === '(field-worker)'`. Never route to `'/'` (TR9 of the parent).
- **F25** `microcopy.yaml` `scope.code_globs` lists the worker files EACH BY NAME (a glob ending in `**` matches nothing); `copy_globs`
  already holds both `field_worker_app.json` files. "report" / "receipt" / "invoice" / "passbook" fail in copy, test ids AND comments.
  i18n: namespace `field_worker_app` (registered in `packages/i18n/src/catalog.ts`); `refused.line` is byte-pinned by
  `packages/i18n/tests/catalog-registration.test.ts`. Hook: `useFieldWorkerT()` (`lib/field-worker-i18n.ts`). Render tests use the REAL
  `t` inside a real `LocaleProvider` (`field-worker-screens-render.test.ts` pattern).

## ⚠ Corrections to the parent (13.3 v1.8) — by name, for this row

| Parent says | Found | This row does |
|---|---|---|
| AC7: *"an ERASED member (FK cascade) disappears"* | erasure is a soft delete; both rows stay; the name becomes an encrypted `[anonymized]` (F6) | QB1: exclude `members.state = 'anonymized'` from lines AND counts, by an explicit predicate; never decrypt such a row |
| AC7: *"A person who has not pressed Submit … the other two `false`"* | DigiLocker identity is checked at the identity step, before Submit (F7) | QB3: each step from the data, before and after Submit; first contribution before Submit is unreachable and simply reads the ledger |
| AC7 / Names: `listAttributedForCode` with an opaque keyset cursor on `captured_at DESC, attribution_id DESC` | a cursor carrying `captured_at` hands the worker a code-entry timestamp (TR1) | the cursor carries the `attribution_id` ONLY; the server re-reads that row's `captured_at` WITHIN the worker's own rows |
| QE8 / AC13: the snapshot "drops a name whose window has closed" | needs a per-line end date on the phone, which leaks the code-entry day before Submit (TR2) | names in the people snapshot are shown only while the phone's IST day equals the snapshot's IST day; else the offline view shows no names |
| `0232` was to hold the index | 13.3a took `0231` / `0232` for the login | the index is `0233` |
| Task 3.1: mint keys, catalog 68 | done by 13.3a (F2 / numbers) | nothing |
| I7: *"no Tier-1 decrypt on a worker route"* | superseded for this read by `-555` consequence 1 | the people read decrypts; I7 holds for every other worker route (I6 here) |
| 13.3a I11 *"its allow-list is EMPTY here — `13-3b` adds `home.notAPaymentStatement` by name"* | the mobile render scan has no allow-list mechanism at all (F3) | Task 6.4 adds a JSON scan with exactly ONE allow-listed key, and the render test strips exactly that one rendered line before matching |

## ❓ Build decisions QB1–QB5 — PROPOSED; BigDev answers at Task 0.2; recorded in the author-commit (>= `-563`)

⭐ **QB1 — an erased person.** (A) **not listed and not counted — recommended:** the read joins `members` and excludes `state =
'anonymized'`; no decrypt is attempted. Matches the parent's stated intent ("disappears") and the person's erasure; *cost:* the worker's
"joined" count can go DOWN after an erasure, with no explanation (any explanation would tell the worker someone erased their data), and the
ruled disclosure is narrowed for this group — TOLD to the Panel (KD3). (B) listed without a name (the date and the steps stay; the name
slot shows the display seam's "an anonymous member"). *Cost:* a recruiter keeps a dated progress line about a person who asked to be
forgotten, and "an anonymous member" itself tells the worker that person erased their data. A withdrawn (not yet erased), terminated or
deceased member stays listed under either option, their steps as recorded, nothing said about their status (parent AC7).

⭐ **QB2 — the go-live switch.** 13.3a has no off-switch: worker sign-in goes live with the member login (roster Row 64's 2026-12-08 line).
This row's go-live waits on Row 64 (b) (counsel on names) and (d). (A) **a feature flag `field_worker_people_list`, default OFF, per
Pariwar, `flipAuthority: 'super_admin'` — recommended:** while OFF, `/me` returns `counts: null`, `/me/members` answers 404
`field_worker.people_unavailable` (NEW) with no read, no decrypt and no audit line beyond the guard's, and the home shows neither counts nor
"See the people". *Cost:* one audited flag resolution per `/me` and per people read; a flag to flip per Pariwar at go-live (an operator
step, recorded in Row 64). (B) no switch; Row 64 records that the member login cannot go live in production until (b) is met. *Cost:*
couples every member's login to a counsel answer about field workers.

**QB3 — identity before Submit.** (A) **from the data — recommended** (the correction table); the fee step before Submit is `not_paid` as
ruled. (B) the parent's default (`false` until Submit). *Cost of (B):* a worker is told "Identity checked: not yet" about a person whose
identity IS checked — a false statement.

**QB4 — "four calendar months", computed in SQL on the DB clock:** the name is shown while `today_IST < start_IST + make_interval(months
=> 4)`, where `today_IST = (now() AT TIME ZONE 'Asia/Kolkata')::date` and `start_IST` is the Submit day (after Submit) or the code-entry
day (before). Postgres clamps a month-end (a Submit on 31 October shows the name through 27 February in a common year — the window ends ON
28 February). Recorded as the author's reading of `-555`'s *"calendar months from that day (IST)"*.

**QB5 — a decrypt failure.** (A) **the whole page fails — recommended** (the module's own `list` precedent, F13): 500, the compensating
audit writes `field_worker.self_members_read_rolled_back`, the phone shows its error / offline line. (B) fail soft (the line without a
name). *Cost of (B):* a nameless line reads as "the window has closed" — a silently wrong answer; and a KMS outage would look like a
ruling. A decrypted value equal to `ANONYMIZED_SENTINEL` (a race with an erasure between the page read and the decrypt) is NOT a failure:
that line's name is `null` (defence in depth behind QB1).

**Not asked — taken as the parent's answered decisions** (`-554`, all "as recommended"): counts only, no money (QE5); view-only offline
(QE8); the push to the worker when a person crosses a step is NOT built (a later row — QE9 / KD2 of the parent); the full-number reveal is
NOT built (QE10).

## Invariants (I) — this row's

- **I1 — one line per person who entered the worker's code, in the worker's Pariwar, and nobody else.** Lines are `member_attribution`
  rows with `pariwar_id = <the guard's Pariwar>` AND `attribution_source = <the code the door returned>` AND the member NOT `anonymized`
  (QB1). The code comes ONLY from `readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId })` with the guard's id — never a
  parameter (parent I3). A 13.1f "taken back" worker has a NEW id and a NEW code, so their old code's people are NOT theirs (unchanged).
- **I2 — the strict line.** Each line is EXACTLY `{ attributionId, name: string | null, joinedOn: 'YYYY-MM-DD' | null, identityChecked:
  boolean, fee: 'paid' | 'not_paid' | 'not_paid_optional', firstContribution: boolean }` (`.strict()`); the page is EXACTLY `{ items,
  nextCursor: string | null }`. Never: phone, any ID or masked ID, document, photo, nominee, health answer, address, date of birth, UTR,
  amount, receipt or payment method, member id, `captured_at`, state, reason, KYC strength. A contracts test pins both schemas; a source
  test pins that the domain read SELECTs none of the withheld columns (parent AC10's mutants — I8).
- **I3 — the windows, server-side, before any decrypt.** `joinedOn` = the IST date of the FIRST joining event (`from_state =
  'pending-fee'`), `null` before Submit. `name` is decrypted and returned ONLY when a KYC row exists AND `today_IST < start_IST + 4 calendar
  months` (QB4) — `start_IST` = `joinedOn` if not null, else the IST date of `captured_at`. A row outside its window is NEVER decrypted
  (the KMS spy proves zero decrypts for it). After Submit only the Submit window applies (`-556`: *"the name then follows"* `-555`).
- **I4 — the fee step.** `paid` if any receipt exists for the member (wins); else `not_paid_optional` if the first joining event is
  `member.joining_submitted`; else `not_paid` (incl. every person who has not pressed Submit). NEVER the flag's value today, NEVER a per-row
  `readJoiningFeeRequired` (parent AC7).
- **I5 — the name shown whole and uniform.** The stored KYC name, display whitespace collapsed, for EVERY line alike — never shortened,
  never initialled ([[feedback_never_mangle_member_names]]), and NEVER passed through the deceased presentation transform (F16): a line
  must not reveal a death by the shape of its name.
- **I6 — KMS.** On `/me/members`: at most one Tier-1 decrypt per line whose name is inside its window (≤ 25 per page), zero otherwise,
  bounded by `DIRECTORY_DECRYPT_CONCURRENCY`; zero HMACs. On `/me` (with counts): ZERO decrypts. Every other worker route: unchanged (13.3a I7).
- **I7 — audited before release.** The people read runs its decrypts INSIDE `audit.withCompensatingAudit(deps.servicePool, { auditIntent:
  { pariwarId, actorId: <the worker's user id>, actorRole: 'field_worker', action: 'field_worker.self_members_read', resourceLocator:
  \`field_worker/${fieldWorkerId}\`, requestPayloadHash: payloadHash({ cursor, attribution_ids: <the page's ids, in order>, named: <the ids
  whose name is released> }), traceId }, mutate })` — nothing leaves before the durable line; ONE chained line per read and NO
  `emitAuthAudit` for the same act ([[project_compensating_audit_plus_emit_writes_two_prod_rows]] — pin the sink count). `/me` stays ONE
  `field_worker.self_home_read` emit (counts included). With the switch OFF, no people audit line is written (no read happens).
- **I8 — withheld, and red against mutants.** The contracts and source tests of I2 are RED against a mutant that adds a phone, a UTR, a
  member id or `captured_at`, and the window tests are RED against a mutant that shows a name outside its window (after Submit AND before).
- **I9 — counts are over ALL lines, server-side.** `countAttributedForCode` returns the four numbers over every non-anonymized row for the
  code (never one page): `joined` = all lines (people who entered the code — before Submit included, as `-556`'s note told the Panel the
  counts would); `identityChecked`, `feePaid` (= `fee === 'paid'`), `firstContribution`. One statement, using the SAME step definitions as
  the page (a shared SQL fragment or a lockstep test — never two spellings).
- **I10 — nothing money.** No `₹`, "commission", "earned", "pending payment", "qualified", "credit" or "payment" in any route, DTO field,
  domain identifier, test id or copy key/value of this row — with exactly ONE allow-listed key, `home.notAPaymentStatement`. "Joined with
  your code" — never "credited" / "earned" (parent G11).
- **I11 — offline never extends a window.** The people snapshot is the worker's page 1, 24 h, its own MMKV key per worker; a snapshot's
  names render only while `todayInIst(now) === todayInIst(writtenAt)`; otherwise the saved lines render WITHOUT names (date and steps
  only). Cleared at every `forgetWorker` site.

## Acceptance Criteria

1. **The index.** Migration `0233` creates `member_attribution_pariwar_source_idx` on `(pariwar_id, attribution_source, captured_at DESC,
   attribution_id DESC)`; nothing else in `0233`; journal entry with `when` > 1797999720000. An `EXPLAIN` over a seeded table (≥ 600 rows
   for one code and ≥ 600 for others, `ANALYZE` first — [[project_explain_index_cond_single_element_trap]]) shows the page query using
   the index with an `Index Cond` on both leading columns and no Sort. 13.2's allocator probe is unchanged and now index-served. *(13.2 D2;
   `-554` amends `-494` DL14)*
2. **The people route.** `GET /api/v1/field-worker/me/members?cursor=` — guard `requireFieldWorkerSession`, then
   `requirePermissionHook(deps, 'field_worker.self_read_members', { dimension: 'self', resolveValue: (req) => req.fieldWorker!.fieldWorkerId })`,
   then the switch (QB2). It returns the strict page of I2, 25 lines max, ordered `captured_at DESC, attribution_id DESC`, each line by
   I1–I5. A missing cursor = page 1; a malformed cursor, or one whose `attributionId` is not one of THIS worker's lines, = 400
   `request.validation` (the same answer for both — no oracle). No query parameter other than `cursor` is accepted (strict querystring).
3. **The steps** (each from existing data, never re-implemented): identity = `isKycIdentityVerified` over the KYC row (QB3); fee = I4;
   first contribution = a ledger row with `reversed_at IS NULL`. Live-DB legs: a person before the identity step (no name, all three not
   yet, fee `not_paid`); a DigiLocker person before Submit (name, identity yes); a fee-optional Submit without paying
   (`not_paid_optional`, `joinedOn` set); the flag switched ON after that Submit (still `not_paid_optional`); a payer (`paid`); a reversed
   contribution (`false`); a renewal `member.vyawastha_shulk_paid` with another `from_state` does NOT change `joinedOn`.
4. **The windows.** Live-DB legs with `today` read from the DB ([[project_ist_vs_utc_test_date_window]]): after Submit — the name on
   `start + 4 months − 1 day`, gone on `start + 4 months`; before Submit — the same from the code-entry day; a person who presses Submit
   inside the code-entry window moves to the Submit window; a month-end start (31 Oct) ends on 28 Feb (QB4). A KMS spy proves ZERO
   decrypts for every out-of-window line and for every line with no KYC row (I3, I6).
5. **Erased, withdrawn, deceased.** An anonymized member is in no page and no count and is never decrypted (QB1 (A) — or as BigDev
   answers); a withdrawn / terminated / deceased member is listed with their steps, and the deceased line's name is the stored name, not a
   shielded form (I5).
6. **Audited.** One chained `field_worker.self_members_read` line per people read, written BEFORE the response, payload hash per I7; a
   forced decrypt failure answers 500 and writes `field_worker.self_members_read_rolled_back` (QB5 (A)); the sink count is pinned (no emit
   for the same act). A sentinel decrypt yields `name: null`, not a failure.
7. **Counts on the home.** `/me` returns `{ district, code, counts }` — `counts` per I9 while the switch is ON, `null` while OFF; ZERO
   decrypts on `/me` (KMS spy); still one `field_worker.self_home_read` emit. `FieldWorkerSelfHome` stays `.strict()`; its contracts test
   and every fixture are updated in the same commit ([[project_contracts_tests_outside_tsc]]).
8. **The switch.** Flag `field_worker_people_list` registered OFF by default (the registry test pins it); OFF ⇒ `/me/members` 404
   `field_worker.people_unavailable` with no `member_attribution` read and no decrypt; ON ⇒ AC2. Per Pariwar: ON in Pariwar A does not
   open Pariwar B. *(QB2 (A) — if BigDev answers (B), this AC is struck and Row 64 carries the member-login hold.)*
9. **Own people only.** The parent's adversarial test, for this route: two workers, two districts, two Pariwars, plus a worker taken back
   (13.1f) with an old and a new code — each sees only their own current code's lines; a cursor taken from another worker's page is a
   400; a mutant that takes the worker id or the code from a parameter is RED.
10. **The phone — home.** While `counts` is not null the home shows the four counts (Latin digits), the line *"This is not a payment
    statement."* and a "See the people" button (`router.push('/(field-worker)/field-worker/people')`); while `null` it shows none of the
    three. The `/me` snapshot carries `counts` (copied field by field; old 13.3a snapshots without `counts` read as `null`, not malformed).
11. **The phone — people.** `people.tsx`: one row per line — the name when present (whole), the joined date when present (Latin digits,
    the locale's month name) or the line *"Has not finished joining"* when `joinedOn` is null, and the three steps as icon + text with
    the RULED words (EN and HI byte-identical to `-555` item 1); keyset "Show more" (the `nominee-link-requests.tsx` shape), every
    empty / loading / error / offline state OUTSIDE the list; announcements only through `lib/announce.ts`; touch targets
    `FIELD_TOUCH_TARGET`, two-line buttons by the D1 recipe; holds at 360 dp and at the maximum font size. Query key
    `['field-worker', workerId, 'people']`, `useInfiniteQuery`, `retry: false`, `gcTime: 0`.
12. **Offline.** When the people query's last fetch failed with an offline failure (F19's rule), page 1 shows from the people snapshot with
    "last updated", names only per I11; "Show more" is disabled offline with a plain line. The people snapshot is cleared at all four
    `forgetWorker` sites and on its own 24 h expiry; the `worker-session-context` test pins both keys.
13. **The refusal latch (R13.3a-5).** With the home and people queries BOTH failing 403 `field_worker.not_active` (in either order, or
    together), the worker lands on the refused screen exactly once, "Back to sign in" reaches the login and STAYS there; a test drives two
    `raiseWorkerNotActive` calls around the refused screen's mount. Closes R13.3a-5 at landing.
14. **Nothing money (I10).** The server I11 scan's `ROW_FILES` gains `packages/domain/src/member-attribution/`; a NEW test scans every
    `field_worker_app` key and value (EN and HI) with exactly one allow-listed key; the mobile render test strips exactly the rendered
    `home.notAPaymentStatement` line before matching and is otherwise unchanged.
15. **Nothing else moves.** The reach fence passes with NO edit (F15); the door's eleven exports unchanged; `acceptsNewAttributions`
    untouched; 13.3a's sign-in, refusal and home tests green (edited only where `/me`'s shape or the latch changes, each edit named in the
    Completion Notes); `ci:local` green on a FRESH container.
16. **Records at landing.** `epics.md` dated line under 13.3b (built; the variances: counts include people before Submit; the switch;
    QB1–QB5 as answered); `deferred-work.md` 13.2 D2 and R13.3a-5 closed in their own words ("BUILT … closed at landing" only after the
    fast-forward — [[feedback_closure_language_precision]]); roster Row 64 (d) dated line for `13-3b`, and the switch flip as the go-live
    step; Row 53 (a) dated line (member NAMES on a worker's phone, ≤ 24 h).

## Tasks / Subtasks

- [ ] **Task 0 — preflight, BigDev's answers, the records (NO code before 0.3)** (AC: all)
  - [ ] 0.1 `git fetch origin`; re-verify F1–F25 by FUNCTION at the tip; re-run the number scan over every ref and worktree (decision,
    migration + journal `when`, ledger letter); re-grep `.decision-log.md` from `-562` on for "13.3b" / "13-3b" / "field worker". Confirm
    `releaseHookTx` on the worker guard's scope tx (F13); confirm no new writer of `member_attribution` and no new erasure path.
  - [ ] 0.2 Put QB1, QB2 (ASKs) and QB3–QB5 (as a set) to BigDev; record each answer VERBATIM in this file (v1.1), with the Names / ACs /
    Tasks rewritten to the answers in the SAME commit ([[feedback_spec_edits_must_propagate_to_tasks]]) — e.g. QB2 (B) strikes AC8 and
    Task 2.3, QB1 (B) rewrites AC5 and I1.
  - [ ] 0.3 The author-commit (>= `-563`), committed ALONE, `.decision-log.md` first ([[feedback_governance_commits_precede_implementation]]):
    QB1–QB5 as answered; the parent corrections table by name (the erasure premise, identity before Submit, the cursor, the snapshot
    rule); `-556` consequence 1 answered (F4); QB1's narrowing marked TOLD-owed (KD3). Then the records: ledger, this file's status line.
  - [ ] 0.4 BigDev reads the Hindi of every NEW `field_worker_app` value before landing ([[user_bigdev_reads_hindi_member_copy]]); the RULED
    lines are NOT drafts — copy them byte for byte from `-555` item 1.
- [ ] **Task 1 — migration `0233` and the domain reads** (AC: 1, 3, 4, 5, 9; I1–I4, I9)
  - [ ] 1.1 `0233_member-attribution-by-code.sql`: the one `CREATE INDEX` (plain, inside the migrator's transaction — nothing is in
    production); the journal entry by hand (`when` = 1797999780000 unless 0.1 finds a newer one). Never regenerate an applied migration;
    test DDL uses a `pg_temp` clone ([[project_test_only_ddl_use_pg_temp_clone]]). Add the index to the Drizzle schema's index list.
  - [ ] 1.2 NEW `packages/domain/src/member-attribution/` (NOT inside `attribution-code/` — F15): `pageAttributedForCode(client, { pariwarId,
    code, cursor, limit })` → `{ lines, nextCursor }` where each line carries `{ attributionId, memberId, nameCiphertext | null (only when
    inside its window), joinedOn, identityStanding, fee, firstContribution }` — `memberId` and the ciphertext NEVER leave the API handler;
    `countAttributedForCode(client, { pariwarId, code })`. Implementation: one keyset query on the index (join `members` for the QB1
    predicate), then ONE set-based read per step over the page's member ids (`= ANY($ids::uuid[])`): KYC columns + the window decision in
    SQL; the first joining event per member (`DISTINCT ON (stream_id) … ORDER BY stream_id, event_version` with `event_type = ANY(…)` and
    `payload->>'from_state' = 'pending-fee'`, plus `pariwar_id`); receipt existence; unreversed ledger existence. `clampLimit` with a
    non-integer guard first (F12); default and max 25.
  - [ ] 1.3 The cursor codec: `{ a: <attributionId> }` ONLY, base64url, the `decodeFieldWorkerCursor` strictness (length cap, canonical
    base64url, fatal UTF-8, exact key, lower-case uuid); the page query resolves the anchor's `(captured_at, attribution_id)` by a
    subquery restricted to `pariwar_id = $p AND attribution_source = $code` — a foreign anchor finds nothing and throws the codec's invalid
    error (TR1).
  - [ ] 1.4 Domain tests: the window boundaries (QB4) with `today` from the DB; the fee states; renewal events ignored; the anonymized
    exclusion; the counts equal to a full scan of the page function (lockstep, I9); `isKycIdentityVerified` used, not re-spelled (or a
    LOCKSTEP test over every `member_kyc_verification_strength` value if SQL computes it — F7); the EXPLAIN proof (AC1).
- [ ] **Task 2 — routes, contracts, client** (AC: 2, 6, 7, 8, 9; I2, I6, I7)
  - [ ] 2.1 Contracts: `FieldWorkerSelfPersonLine` + `FieldWorkerSelfPeoplePage` (strict, I2) and the `cursor` querystring schema (strict);
    `FieldWorkerSelfHome` + `counts` (strict; `z.object({ joined, identityChecked, feePaid, firstContribution }).strict().nullable()`,
    non-negative integers); contracts tests incl. the I8 mutants; OpenAPI in the 13.3a block; `openapi/v1.yaml` re-emitted (compare with
    anchors resolved — [[project_openapi_yaml_anchor_renumbering]]).
  - [ ] 2.2 `apps/api/src/modules/field-worker-self/`: split into `index.ts` (registration) + a handlers file if it grows; the people
    handler: guard → permission hook → switch (QB2) → door read of the code → `pageAttributedForCode` in the scope tx → release the scope
    tx (F13) → `withCompensatingAudit` with the decrypts in `mutate` (`mapWithConcurrency`, `decryptKycField`, the sentinel ⇒ `null`, the
    whitespace collapse — I5) → the strict page. Add `Cache-Control: no-store` to BOTH `/me` and `/me/members` (13.1a's `readCode` does;
    13.3a's `/me` did not — named edit). `/me`: counts via `countAttributedForCode` when the switch is ON.
  - [ ] 2.3 The switch: `field_worker_people_list` in `FLAG_DEFAULTS` (`state: 'off'`, `fallbackDefault: false`, `owner: 'solo-builder'`,
    a `deadBy`, a ≤ 512-char description naming Row 64 (b), `flipAuthority: 'super_admin'`) + its reader beside the handlers (the
    `joining-fee-seam.ts` shape); the registry test's pinned list updated; the NEW error code `field_worker.people_unavailable` (404) in
    the API error catalogue and OpenAPI.
  - [ ] 2.4 `createFieldWorkerClient.people(cursor?)` (`URLSearchParams`, the `postingHistory` pattern); `fieldWorkerApi.people`.
  - [ ] 2.5 API tests: the AC2–AC9 legs (live DB), the KMS spy (decrypt counts per line class; zero on `/me`), the sink-count pin, the
    two-worker adversarial test (AC9), the 401 / 403 refusals on the new route (a member token, an admin cookie, a not-active worker —
    13.3a's I4 pattern), and `login-wall.spec.ts` green (the route carries the guard symbol).
- [ ] **Task 3 — the phone: home, people, snapshot** (AC: 10, 11, 12; I11)
  - [ ] 3.1 Home: the counts block, `home.notAPaymentStatement`, the "See the people" button — rendered only while `counts !== null`
    (from data or snapshot); copy the existing button recipe; the header comment's "⛔ anyone else (13-3b)" updated.
  - [ ] 3.2 `lib/field-worker-snapshot.ts`: `FieldWorkerHomeData` gains `counts` (validated field by field: four non-negative integers or
    `null`); a 13.3a-shaped entry (no `counts`) reads as `counts: null`.
  - [ ] 3.3 NEW `lib/field-worker-people-snapshot.ts`: key `field-worker-people:<id>`, page-1 lines copied field by field (I2's six fields
    only), 24 h, negative-age and malformed guards, every storage call in try/catch; `readFieldWorkerPeopleSnapshot` returns the lines with
    `name` set to `null` unless the IST day of `writtenAt` equals today's (I11 — the rule lives in the READER, so no caller can skip it).
    Clear it in `forgetWorker` (all four sites) and extend `worker-session-context.test.ts`.
  - [ ] 3.4 `app/(field-worker)/field-worker/people.tsx` per AC11 + a back affordance to the home (`router.back()`, falling back to
    `router.replace('/(field-worker)/field-worker')` — never `'/'`); a date formatter module beside the snapshot (no inline locale in the
    screen); step row rendered like `StatusPill` (icon + text + one accessibility label per step, not colour-only).
  - [ ] 3.5 `microcopy.yaml` `code_globs`: add `people.tsx`, `lib/field-worker-people-snapshot.ts` and any new component / formatter file
    BY NAME (F25).
- [ ] **Task 4 — the refusal latch (R13.3a-5)** (AC: 13)
  - [ ] 4.1 Make a second not-active signal unable to re-latch after the session is cleared (e.g. the not-active handler latches only
    while a worker session is loaded, or the refused screen clears on "Back" rather than on mount — the dev chooses and records why); the
    two-query test of AC13 in `root-guard-worker.test.ts` / `worker-session-context.test.ts`; `link-target.test.ts`'s pinned guard strings
    updated only if the guard text changes (named).
- [ ] **Task 5 — copy** (AC: 10, 11, 14)
  - [ ] 5.1 `field_worker_app.json` EN + HI: `home.counts.joined` (*"Used your code"*), `home.counts.identityChecked`, `home.counts.feePaid`,
    `home.counts.firstContribution`, `home.notAPaymentStatement` (*"This is not a payment statement."*), `home.people` (*"See the
    people"*), `people.title`, `people.not_joined` (*"Has not finished joining"*), `people.joined_on` (*"Joined {date}"*), the three steps'
    RULED words (six values incl. the three fee states), `people.empty`, `people.more`, `people.offline`, `people.more_offline`,
    `people.last_updated`. Hindi drafts for the NEW (unruled) keys go to BigDev (Task 0.4); the RULED Hindi is copied byte for byte and
    PINNED by code points in `catalog-registration.test.ts` (the `refused.line` pattern). ⚠ None contains "report" / "receipt" / "invoice"
    / "passbook" or a member-only term.
- [ ] **Task 6 — gates and tests** (AC: 14, 15)
  - [ ] 6.1 Render tests (the `field-worker-screens-render.test.ts` pattern — REAL `t`, real `LocaleProvider`): home with / without counts;
    people: named, unnamed, not-joined, each fee state, empty, loading, error, offline (names shown same IST day, hidden next day), Show
    more; Hindi run. jsdom cannot prove focus — the device pass does ([[project_jsdom_disabled_button_keeps_focus]]).
  - [ ] 6.2 Snapshot unit tests (both modules), including the midnight crossing for I11.
  - [ ] 6.3 The fence and the door pin unchanged; `microcopy`; `catalog-registration`; `app-link-route-map`; `login-wall`;
    `domain-accessor-invariants`; friction budget (hand-format — [[project_prettier_not_enforced]]); typed routes generated and `tsc` run
    with and without `.expo/types` ([[project_mobile_typed_routes_worktree]]); the API `tsc` at its 4 GB heap (`--force` to measure).
  - [ ] 6.4 I10: `ROW_FILES` + `packages/domain/src/member-attribution/`; the NEW JSON scan (keys + values, EN + HI, one allow-listed key);
    the mobile render scan strips exactly the one allowed line.
  - [ ] 6.5 `ci:local` on a FRESH PostgreSQL 16.16 container; record every attempt ([[project_live_db_test_gotchas]],
    [[project_ci_flakes_seen_2026_12_02]]).
- [ ] **Task 7 — device pass (run it yourself, record per screen — [[feedback_run_emulator_pass_without_asking]])** (AC: 10–13)
  - [ ] 7.1 Rebuild the debug APK first if the native tree is stale. Pixel_9 AVD, Hindi, TalkBack, the switch ON for the seed Pariwar:
    sign in as a worker → home with counts and the not-a-payment line → See the people → a named line, a not-joined line, a line past its
    window → Show more → offline cold start (twice) → the next IST day offline (names gone) → a suspended worker with both queries in flight
    (the refused screen once; Back stays on login) → sign-out clears both snapshots. Then the switch OFF: no counts, no button. Maximum font
    size; 360 dp by `wm size` / `wm density` (reset after). TalkBack text via TAB / D-pad focus with TTS off; announcements proved with
    `uiautomator events` ([[project_installed_debug_apk_cannot_reach_metro]], [[project_talkback_drops_identical_announcement]]).
- [ ] **Task 8 — records at landing** (AC: 16)
  - [ ] 8.1 Written AFTER the fast-forward (the 13.3a precedent): the AC16 lines; row `review` → `done`.

## Dev Notes

### Current state (what this story changes, what it must preserve)

- **Today:** a signed-in worker sees their district and code (`/me`), offline up to 24 h. No route reads `member_attribution` by code;
  no worker route decrypts.
- **Changes:** one index; a new domain directory; one new route; `/me`'s shape (+ `counts`); one flag; one error code; two mobile
  screens' worth of UI (a home edit + `people.tsx`); one new snapshot module; the latch fix; copy.
- **Preserves:** the reach fence and the door (no edit); 13.2's allocator (its probe only gets faster); `member_attribution`'s one
  writer; the sign-in, refresh, logout and guard of 13.3a; the member app; `acceptsNewAttributions`; every officer screen; the officers'
  "Not counted yet" (`-460`, KD4 of the parent — this row's counts are the WORKER's own home, not that count).

### Errors (routes this row adds or edits)

| Status | Code | When |
|---|---|---|
| 401 | `auth.session_required` (existing) | no / wrong-`typ` / expired token; a member token; a guard mismatch |
| 403 | `field_worker.not_active` (existing) | the worker or user is not `active` (the guard) — the ONE neutral line |
| 403 | `authz.forbidden` (existing) | the permission hook refuses |
| 404 | `field_worker.people_unavailable` (NEW, QB2 (A)) | the switch is OFF for the worker's Pariwar |
| 400 | `request.validation` (existing) | a bad / foreign cursor, an unknown query parameter |
| 500 | (existing internal) | a decrypt or audit failure (QB5 (A)); the compensating line is written |

Re-read the exact code strings at Task 0.1; the ONE new code is the only new one.

### Traps (TR)

- **TR1 — the cursor is a disclosure channel.** A base64url cursor is readable by its holder: one carrying `captured_at` tells the worker
  the exact code-entry time of the last person on each page — a fact no ruling gives them (`-556` gives the code-entry DAY only as the
  start of an unpublished window). Carry `attributionId` only; resolve the anchor within the worker's own rows.
- **TR2 — an end date on the phone is also a disclosure.** "Name shown until X" per line lets the worker compute the code-entry day of a
  person who has not pressed Submit. Hence I11's same-IST-day rule instead of per-line dates.
- **TR3 — decrypt only what is shown.** Decide the window IN SQL and fetch the ciphertext only for in-window rows; a decrypt-then-drop
  still writes a KMS audit line saying the name was decrypted for a worker.
- **TR4 — the I11 scans fire on WORDS.** `payment_method`, `paymentId`, a `credit` variable, a `-515` quote in a non-comment string — any
  of them in `field-worker-self`, the contracts file or the new domain directory turns CI red. Comments are stripped by the server scan,
  NOT by the microcopy gate ("receipt" in a comment fails there).
- **TR5 — renewal receipts and renewal events.** Filter the joining event by `from_state = 'pending-fee'`; "a receipt exists" is only the
  joining fee while lock-in never ends (KD-R1).
- **TR6 — `occurred_at` is the transaction-start clock;** `now()` is too. Compare IST dates in SQL; tests read `today` from the DB, never
  `new Date()` ([[project_ist_vs_utc_test_date_window]], [[project_db_clock_ordering_tests_tie]]).
- **TR7 — Fabric list crash.** Render empty / loading / error / offline OUTSIDE the list; prefer the ScrollView + "Show more" shape (F23)
  over a FlatList ([[project_fabric_flatlist_empty_populated_crash]]).
- **TR8 — `useT()` is a fresh closure every render;** effects that announce depend on state, never on `t` ([[project_uset_fresh_closure_memo_trap]]).
- **TR9 — `gcTime: 0` on every worker query** so the shared persister never holds names; the people snapshot is the only offline copy
  ([[project_query_gctime_blinds_removal_tests]] — assert removal in the press tick).
- **TR10 — `useInfiniteQuery` + TanStack v5:** a refetch resets pending without data; mutate callbacks only fire for the latest call; a
  refetch joins a hung fetch ([[project_tanstack_refetch_resets_pending_without_data]], [[project_tanstack_refetch_rejoins_hung_fetch]]).
- **TR11 — Tamagui Button:** `noTextWrap` + own `Text`; explicit `accessibilityState={{ disabled }}`; a two-line button needs `height="auto"`
  + `minH` + `py` — `style={{ minHeight }}` does not grow it ([[project_tamagui_button_text_one_line]], [[project_tamagui_disabled_a11y_state_stale]]).
- **TR12 — TalkBack drops an identical announcement;** only `lib/announce.ts` ([[project_talkback_drops_identical_announcement]]).
- **TR13 — Markdown in JSDoc:** a `**cl.3**`-style emphasis closes a JSDoc block ([[project_markdown_emphasis_closes_jsdoc]]); Unicode
  escapes land raw — build Devanagari test strings with `String.fromCharCode` and scan added lines with `python3 -I`
  ([[project_unicode_escapes_written_raw]]).
- **TR14 — the EXPLAIN proof needs volume;** an `IN($1)` folds to `=`, and a no-Sort proof needs ~600 rows a range
  ([[project_explain_index_cond_single_element_trap]]); CI runs PostgreSQL 16.16 ([[project_pg1616_leakproof_cast_index_qual]]).
- **TR15 — contracts tests sit outside `tsc`;** `counts` breaks fixtures silently ([[project_contracts_tests_outside_tsc]]); the domain
  may never call a contracts helper ([[project_contracts_domain_bundle_boundary]]).
- **TR16 — the vitest `-t` filter is a regex;** parentheses in a test name skip everything with rc 0 ([[project_vitest_t_filter_regex_false_green]]).
- **TR17 — `releaseHookTx` and the worker guard** (F13): never decrypt while holding the scope transaction; never close it twice (the
  `onSend` double-send class — [[project_fastify_onsend_doublesend]]).
- **TR18 — review agents and the shared tree:** check the branch before every commit; commit on `story/13-3b-…` only
  ([[feedback_concurrent_review_agents_mutate_tree]], [[feedback_commit_on_story_branch]]).

### Carried to other owners (KD)

- **KD1** — FR-53's push when a person crosses a step: a later row (parent QE9); NOT built.
- **KD2** — counsel (Row 64 (b)): the worker as a data processor of NAMES, before and after joining; the privacy-policy notice. Go-live waits.
- **KD3** — TOLD-owed to the Panel (carry in row `13-3d`'s note, beside 13.3a's KD16): QB1 as answered (erased people leave the worker's
  list and counts); the counts include people who have not pressed Submit (as `-556`'s note implied).
- **KD-R1** — if renewals ever become reachable, the fee step must read the JOINING receipt only (the receipts table has no kind column) —
  the renewal story's.
- **KD4** — the officers' per-person report (`-522` F3) and their count stay 13.4 / 13.5's; this row's index makes the count computable
  (observation).
- **KD5** — row 13-9 needs `13-3a` AND `13-3b` (`-554`); its create-story re-opens the sign-in factor (13.3a KD5).
- **KD6** — R13.3a-10 / -11 (TalkBack cold-start items) stay with their owners; if this row's device pass reproduces them on the people
  screen, record it, do not fix them here.

### Testing standards

- vitest; live-DB suites against a FRESH container (`ci:local`); a killed run means a rebuilt container ([[project_live_db_test_gotchas]]).
  The fence lives in `apps/api`'s unit suite ([[project_source_fence_lives_in_api_unit_suite]]).
- A post-savepoint assertion is vacuous — assert the reason and a control ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).
- Mobile: vitest in node under `tests/unit`, render tests opt into jsdom; the stubs call the real `t()` for every new key
  ([[feedback_stub_must_call_not_transcribe]]); `waitFor` an announce ([[project_mobile_announce_after_heading_race]]).
- Known livedb failures and CI flakes: re-run only the failed job and record every attempt ([[project_known_livedb_test_failures]]).

### Project Structure Notes

- New: `packages/domain/migrations/0233_member-attribution-by-code.sql`; `packages/domain/src/member-attribution/` (reads, cursor, tests);
  `apps/mobile/app/(field-worker)/field-worker/people.tsx`; `apps/mobile/lib/field-worker-people-snapshot.ts` (+ a formatter module if
  needed).
- Edited: `packages/domain/src/schema/member_attribution.ts` (index); `packages/domain/migrations/meta/_journal.json`;
  `packages/domain/src/feature-flags/registry.ts` (+ its test); `packages/contracts/src/field-workers/self.ts` (+ tests,
  `emit-openapi.ts`, `openapi/v1.yaml`); `apps/api/src/modules/field-worker-self/`; the API error catalogue;
  `apps/api/tests/unit/field-worker-identity-query-path.test.ts` (`ROW_FILES`); `packages/api-client/src/index.ts`;
  `apps/mobile/app/(field-worker)/field-worker/index.tsx`; `apps/mobile/lib/field-worker-api.ts`, `field-worker-snapshot.ts`,
  `worker-session-context.tsx` (and, per Task 4, possibly `worker-session.ts` / the refused screen / `_layout.tsx`);
  `packages/i18n/locales/{en,hi}/field_worker_app.json` + `catalog-registration.test.ts`; `microcopy.yaml`.
- NOT edited: the reach fence; the door; `packages/domain/src/attribution-code/`; `member_attribution`'s writer; the member app.

### References

- [Source: `.decision-log.md` — `2026-12-06-555` items 1–3 + consequences 1–3; `2026-12-07-556` item 1 + consequence 1; `-554`; `-562`]
- [Source: `_bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md` — G10–G13, QE5, QE8, I6–I8, I11, AC7–AC10, AC12, AC13]
- [Source: `_bmad-output/implementation-artifacts/13-3a-field-worker-sign-in-and-own-code.md` — Names, I7–I11, TR list, Review Findings (R13.3a-5)]
- [Source: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-06-13-3-field-worker-app.md` (Q1 table) and `…-2026-12-07-13-3b-name-before-submit.md` (E3: the signup order)]
- [Source: `_bmad-output/planning-artifacts/epics.md` — Story 13.3 VARIANCES, Story 13.3b and its ruling lines]
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md` — 13.2 D2; R13.3a-5]
- [Source: `docs/launch-gate-inventory/inventory-roster.md` — Row 64 (a)–(e) and its dated lines; Row 53 (a)]

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-08 — Ultimate context engine analysis completed - comprehensive developer guide created (create-story v1.0). Task 0.2's ASKs
  (QB1, QB2) and the set (QB3–QB5) are OPEN; no code before the author-commit (Task 0.3).

### File List

### Change Log

- **v1.0 — 2026-12-08 — CREATED** by `bmad-create-story 13.3b` on `story/13-3b-field-worker-people-who-joined` in its own worktree, cut
  from `origin/main` `4b707426`. Two read-only research passes (server; mobile) plus hand re-reads [H]: the erasure premise of the parent is
  false (soft delete — F6, QB1); identity can be checked before Submit (F7, QB3); 13.3a has no off-switch (QB2); the cursor and an offline
  end date would leak code-entry dates (TR1, TR2); R13.3a-5 is this row's (AC13). `-556` consequence 1 answered (F4). No catalog bump
  (13.3a minted the key). Row `13-3b` backlog → ready-for-dev. No code.
