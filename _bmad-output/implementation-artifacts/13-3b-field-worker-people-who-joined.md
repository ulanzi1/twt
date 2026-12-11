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
governance record and the hazards marked [H] re-read by hand in this session. v1.1 (validate, 2026-12-08): three fresh read-only
verifiers (server + DB + governance; mobile; adversarial consistency + the footgun classes), every critical re-checked by hand; BigDev:
"All". Treat every `apps/` / `packages/` claim as perishable: re-locate by FUNCTION, never by line, at Task 0.1.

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
- Capability bar: `governance_boundary.yaml` `count: 7` ⇒ QB2 (A) makes it **8** (re-check at Task 0.1; another branch may admit a flag
  first).
- Ledger: newest label is `2026-12-08b` ⇒ this creation is **`2026-12-08c`**; later entries >= `2026-12-08d`.
-->

# Story 13.3b: A Field Worker Sees How Far Each Person Who Joined With Their Code Has Got `[SURFACE]`

Status: done

> **2026-12-11 — pointer (Story 13.3f, built on `story/13-3f-field-worker-joining-checklist`, build `8136e876`; ⛔ landed).** This
> story's line and home are RESHAPED by Story 13.3f under `2026-12-10-579` (Q1–Q4 A), `2026-12-11-580` (C) and `2026-12-10-578` Q2 C: each
> line is the joining checklist (terms, identity in five words, workplace, nominees, health form, Submit, fee with the days left of the
> 30), the first-contribution step and the fourth home count are gone, and the erased line shows Submit, identity and fee. The text
> below describes 13.3b as it landed; it is not edited.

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
parent wrote it, the list would decrypt and SHOW that placeholder (F6, QB1) — and the Panel was told erasure removes the code, so for a person who has
not pressed Submit QB1 is a correction; for a person who joined it is a narrowing, the Panel's. **Third**, 13.3a has no off-switch of its own (it goes live with the member login), but this row's go-live still waits on
counsel (Row 64 (b)) — and a feature flag here is a CAPABILITY-BAR entry that needs a Trustee attestation (`governance_boundary.yaml`), so
the switch is QB2's open question. **Fourth**,
dates leak through side channels: a keyset cursor built on `captured_at` hands the worker a code-entry timestamp the Panel never ruled
on, and an offline "name until" date would do the same — both are designed out (TR1, TR2).

## ⭐ Names at a glance

| Thing | Name |
|---|---|
| People route (NEW) | `GET /api/v1/field-worker/me/members?cursor=` — key `field_worker.self_read_members` at `dimension: 'self'` (already minted, already on the role); NO `/p/:pariwarId/` prefix; worker id and Pariwar from the guard (I3) |
| Home route (EDITED) | `GET /api/v1/field-worker/me` gains `counts: { usedCode, identityChecked, feePaid, firstContribution } \| null` (`null` while the switch is OFF or unreadable — QB2); see I12 for the installed-13.3a-client premise |
| Switch (NEW, QB2 (A) only) | feature flag `field_worker_people_list` — default OFF (`state: 'off'`, `fallbackDefault: false`), per Pariwar, `flipAuthority: 'super_admin'` — the `joining_fee_required` shape, INCLUDING its capability-bar admission (`governance_boundary.yaml` `allow` entry, `count` 7 → 8, `EXPECTED_BAR_HASH` re-pinned) and a Trustee attestation |
| Index (NEW) | migration `0233_member-attribution-by-code.sql`: `CREATE INDEX member_attribution_pariwar_source_idx ON member_attribution (pariwar_id, attribution_source, captured_at DESC, attribution_id DESC)` — 13.2 D2 |
| Domain (NEW directory) | `packages/domain/src/member-attribution/` — `pageAttributedForCode`, `countAttributedForCode`, the cursor codec; one set-based read per step |
| Contracts | `packages/contracts/src/field-workers/self.ts` — `FieldWorkerSelfHome` widened (strict); NEW `FieldWorkerSelfPeoplePage` + `FieldWorkerSelfPersonLine` (strict) |
| Audit | the people read: `audit.withCompensatingAudit`, action `field_worker.self_members_read` (chained; NOT an `AuthAuditEventType`), locator names the attribution ids whose name was released (I7); the home stays the `field_worker.self_home_read` emit. The two locator spellings (`field_worker:` on 13.3a's emits, `/` on chained lines) are deliberate per family — do NOT harmonise |
| Mobile (NEW) | `apps/mobile/app/(field-worker)/field-worker/people.tsx` (URL `/field-worker/people`); `lib/field-worker-people-snapshot.ts`; IST day = the EXISTING `todayInIst` (`apps/mobile/lib/peer-request.ts`) |
| Mobile (EDITED) | the worker home (counts + the not-a-payment line + a "See the people" button), `lib/field-worker-api.ts`, `lib/field-worker-snapshot.ts` (counts), `lib/worker-session-context.tsx` (`forgetWorker`, the latch — R13.3a-5) |
| Client | `createFieldWorkerClient` gains `people(cursor?)` |
| Copy | `packages/i18n/locales/{hi,en}/field_worker_app.json` — new flat snake_case keys (`home.counts_*`, `home.not_a_payment_statement`, `home.people`, `people.*`); the SEVEN ruled step and fee strings byte-pinned |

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
Trust to erase your data before you finish joining, you disappear from the worker's list and counts. If you ask after you have joined,
your name disappears from the worker's app, but the day you joined and the three steps stay on it. If you paid but did not finish
joining, the app shows your fee as paid."*

The last sentence has TWO halves (QB1). **(i) A person who has NOT pressed Submit:** the 2026-12-07 note's decisive fact — the part the
Panel read — told them *"nothing in the system deletes their unfinished registration or the code they entered unless they ask to be
forgotten"*, i.e. that erasure removes the code. That premise is false (F6: erasure is a soft delete), so leaving such a person out is the
world the Panel was shown, built true by a predicate — a CORRECTION, recorded in the author-commit and TOLD (KD3). (The note's E3
*"FK cascade"* sentence says the same, but sits under *"EVIDENCE — for the record, ⛔ not for the meeting"* — cite the decisive fact.)
**(ii) A person who JOINED and is later erased:** `-555` item 1 rules the date and the three steps *"for each person who joined"*, with no
erasure exception — leaving them out NARROWS that ruling for a cohort, which is the Panel's (template §0; footgun #77(b)). Built as
"left out" (the erasure-respecting default; whether a dated line may outlive an erasure is also counsel's, Row 64 (b)) and put to the
Panel as a QUESTION (QB1 (ii), KD3). ⭐ **RULED 2026-12-08 — [`2026-12-08-564`] Q1 B** (⛔ our suggestion): such a person STAYS — the
day they joined and the three steps, no name, still counted; the person-words above are rewritten to it. Reachability today: erasure is legal only from
`withdrawn` (unreachable while lock-in never ends — [[project_lock_in_never_ends_no_active_members]]) or for a `terminated` overlay
(`member/rtbf-legality.ts`), so the sentence describes a route only a terminated member can take today.

**Checked against the Niyamavali:** the parent's grep (2026-12-06, English and Hindi, by absolute path in the main checkout) found it
SILENT on field workers and what they may see; `-555` and `-556` repeat that result. This row adds nothing it could speak to. The
Niyamavali is a rulebook, never a blocker ([[feedback_niyamavali_rulebook_not_spec]]). The privacy-policy notice is counsel's (Row 64 (b)).

## The decisions this story builds on (quoted — re-quote at Task 0.1 by decision id)

- **`2026-12-06-555` item 1** (Trustee-ratified, DR + KB): *"for each person who joined with the worker's code, the worker's app shows the
  person's NAME, the DATE they joined and the three steps, for four calendar months; after four months the line shows the date and the
  three steps only"*. Inside the same entry, labelled there as **BigDev's reading** (not ratified text): *"**"The date person joined"** =
  the day the person pressed Submit"*; *"The four months are calendar months from that day (IST)."* — `-556` (A: four months from Submit
  once Submitted) confirms the reading in effect. The fee words, accepted as put (EN / HI): *"Fee: paid"* / *"सदस्यता शुल्क: भुगतान हो गया"*; *"Fee: not paid"* /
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
- **`2026-12-07-556` item 1** (Trustee-ratified, DR + KB; the entry's "As ruled" wording, which paraphrases option A as put — quote the
  OPTION from the 2026-12-07 note when the exact words matter): *"for a person whose code is recorded but who has not pressed Submit, the
  worker's line shows the three steps and — from the moment the name is recorded (the identity step, after the code step) — the
  person's NAME, until four calendar months after the day the code was entered (IST). After that, without Submit, the line shows the
  three steps only. When the person presses Submit, the name follows [`-555`] item 1"*.
- **`-556` consequence 1**: *"The day the code was entered is `member_attribution.captured_at` … a row written by the 3.6b payment step
  before 3.15 carries the payment time instead — `13-3b`'s create-story to say how such a row counts."* ⇒ answered in F4.
- **`-554`** (author-commit): the split (item 1), counts only, no money (item 7 — whose label is *"joined with your code · identity
  checked · fee paid · first contribution"*, the same words TOLD to the Panel as T4 of the 2026-12-06 note; `-555` consequence 1: *"The
  counts are unchanged."*), the index taken from 13.5 (amends `-494` DL14 by name). ⇒ this row's first count is SUPERSEDED BY NAME (I9).
- **`-516` Q3 A**, as narrowed / widened: the worker never sees documents or answers; *"⛔ health question"* (consequence 2) — unchanged.
- **`-522` F3**: the officers' report's withheld list is the FLOOR of this row's (parent I6).
- **`-515` Q4 / `-522` F1 A**: a fee paid within 30 days of Submit decides whether the worker is paid (13.5's rule, NOT shown here) — the
  reason the fee step has THREE states (parent G13).

### Whose decision is each edge (template §0, re-run for this row)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | What a line shows, and for how long | the PANEL — RULED (`-555`, `-556`) | a disclosure about a person |
| 2 | An erased person (QB1) | (i) NOT Submitted: author, a TOLD correction (`-563` item 1) · (ii) JOINED, then erased: the PANEL — RULED `-564` Q1 B (the line stays, no name) | (i) the note's decisive fact told the Panel erasure removes the code; leaving them out builds that world · (ii) `-555` item 1 lists *"each person who joined"* with no erasure exception — leaving them out is a narrowing for a cohort |
| 3 | The go-live switch (QB2) | author chose (A) (`-563` item 2); ATTESTED by the Panel (`-564` Q3 A) | `governance_boundary.yaml` ADMISSION WORKFLOW: every new flag behaviour needs a Trustee attestation in `.decision-log.md`, an `allow` entry, a `count` bump and a `FLAG_DEFAULTS` key; precedent `joining_fee_required` — author-admitted un-attested (`-524` item 1), attested by the Panel (`-525` P6 A) |
| 4 | Identity checked before Submit (QB3) | author | a correction of the parent's build default to the data; the 2026-12-07 note's PREAMBLE (not option A) said the steps are *"mostly "not yet""* before Submit — so a "yes" is within what the Panel was shown |
| 4b | A person who PAID but has not pressed Submit (QB6) | the PANEL — RULED `-564` Q2 A ("Fee: paid") | two ruled rows of the `-555` fee table overlap for this group ("not yet Submitted → Fee: not paid" vs "paid → Fee: paid"); choosing between ruled rows is not the author's |
| 5 | Month-end arithmetic for "four calendar months" (QB4) | author, recorded | an implementation of ratified words; named so a reader can object |
| 6 | Pre-3.15 rows (F4) | author, recorded | `-556` consequence 1 hands it to this create-story |
| 7 | New worker-facing words (the counts, "See the people", the empty / offline lines, "has not finished joining") | author; Hindi read by BigDev before landing; "Has not finished joining" and the first count's new label also TOLD (KD3) | worker-facing chrome, NOT member-facing words; no new fact about a person beyond the ruling (a missing join date already says it) — but "Has not finished joining" is a NEW author line in the join-date slot (the 2026-12-06 note's "Still uncertain" offered a *"Not yet joined"* line as a REPLACEMENT for the fee step — a different thing; this row shows both), and the first count's label supersedes `-554` item 7's words |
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
  ⚠ The mobile scan's fixture is `{ district, code }` (no `counts`) — "strip one line, otherwise unchanged" would never render the counts
  block, so the scan would pass vacuously (Task 6.4 gives it a counts fixture). ⚠ Both regexes are ENGLISH; the RULED Hindi fee words
  contain भुगतान ("payment") — a Hindi money scan would turn the ruled keys red, so the JSON scan is English over EN values and keys of both
  locales, and says so in its header.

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
  keeps order; one rejection fails the batch). ⚠ COST: a full page writes up to 25 `kms.decrypt_dek` audit lines, serialised on the
  audit writer's global lock ([[project_kms_audit_per_hmac_global_lock]] — the batch exists only for HMACs). `-555` consequence 1's
  *"batched"* is met here as BOUNDED CONCURRENCY in one compensating audit, not one KMS call — record that reading in the author-commit.
  `decryptKycField` throws raw KMS / crypto errors: the handler maps them itself (F13).
- **F6** ⚠ **Erasure is a SOFT delete** [H]: `packages/domain/src/member/anonymize.ts` (Story 3.12) overwrites the KYC name with an encrypted
  `ANONYMIZED_SENTINEL = '[anonymized]'`, RETAINS the `members` row (state projected `withdrawn → anonymized`) and RETAINS
  `member_attribution` (its header lists it among the kept history rows). The FK cascade never fires for an erasure. A display seam
  exists: `resolveMemberDisplayName` (`packages/domain/src/member/display-name.ts`) maps `anonymized` → a marker. `members.state` is a REAL
  cached column (the projector writes it), so a join on it works. Erasure is legal from `withdrawn` OR for a `terminated` overlay from
  ANY lifecycle state (`member/rtbf-legality.ts`; `member/state.ts` accepts `member.rtbf_anonymized` from every state but `anonymized`) —
  `state = 'anonymized'` covers both. ⇒ QB1.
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
- **F9** Fee: `vyawastha_shulk_receipts` (`receipt_id`, `member_id`, `pariwar_id`, `tr` (UNIQUE), `utr`, `amount_inr`, `payment_method`,
  `paid_at`, `valid_through`, `created_at`; index `(pariwar_id, member_id)`). NO kind column; a renewal receipt is unreachable while
  lock-in never ends ([[project_lock_in_never_ends_no_active_members]]) — so "a receipt exists" = the joining fee is paid TODAY; if
  renewals become reachable, `paid` must mean the JOINING receipt (KD-R1; `readJoiningFeeReceipt` in `claim/membership-check-read.ts`
  finds it by the joining event's UTR — but only on the fee-REQUIRED path: a payer's Confirm while the fee is optional emits
  `member.joining_submitted`, which carries no UTR). A worker read selects existence only — never `tr`, `utr`, `amount_inr`,
  `payment_method`, `paid_at`.
  ⚠ **[H] PAID BUT NOT SUBMITTED is reachable** (QB6): the joining confirm (`vyawastha-shulk/handlers.ts`) COMMITs the receipt in tx-1
  ("receipt always retained"); tx-2's `enterLockIn` emits the joining event only when the lock-in gate is satisfied — it can return
  `outstanding` (kyc / nominees / medical / tc) or 503 on an unprovisioned policy, leaving the person `pending-fee` WITH a receipt and NO
  joining event. Task 0.1 re-traces this by function.
- **F10** First contribution: `member_contribution_ledger` (`confirmed_event_id` PK, `pariwar_id`, `member_id`, `confirmed_at`,
  `reversed_at` NULLABLE timestamptz; index `(pariwar_id, member_id, confirmed_at DESC)`). "Made" ⇔ a row with `reversed_at IS NULL`.
  Never raw `contribution.confirmed` events.
- **F11** No set-based read over a page of members exists for any of the three steps or the joining act; precedents for the shape:
  `member/read.ts` `getCurrentMemberStates` (chunked `inArray(eventsLog.streamId, …)`), `claim/peer-mesh-read.ts` (`member_id =
  ANY($1::uuid[])`).
- **F12** Paging precedent: `packages/domain/src/field-worker/read.ts` — `pageFieldWorkersForPariwar` (keyset `(created_at, id) <
  ($c::timestamptz, $w::uuid)` on the exact `::text` stamp, over-fetch by one, `{ items, nextCursor }`, default 20 / max 25 "a bulk-PII
  guard") and its strict codec `encodeFieldWorkerCursor` / `decodeFieldWorkerCursor` (length cap, canonical base64url, fatal UTF-8, exact
  keys, lower-case uuid, `FieldWorkerCursorInvalidError`). `clampLimit` (`packages/domain/src/pagination.ts`): the
  `domain-accessor-invariants` gate sees only Drizzle `.limit(` — a raw-SQL `LIMIT $n` is invisible to it, so clamp ANYWAY; ⚠
  `clampLimit(NaN)` is NaN (13.2 D1) — reject a non-integer before calling it. The door-family reads call `assertTxBoundScope` first,
  but it is MODULE-PRIVATE to `attribution-code/` and importing that path from `member-attribution/` is REACH (the fence goes red, AC15)
  — the new reads instead call the exported `assertPariwarScopeSet(client)` (`packages/domain/src/db.ts`) and compare its answer to
  `pariwarId`, plus an explicit `pariwar_id = $p` predicate in every statement.
- **F13** The closest whole precedent — a paged, audited, decrypted name list in THIS module family: `apps/api/src/modules/field-worker/
  read-handlers.ts` `list` — reads ciphertexts in the scope tx, `releaseHookTx(request)`, then `audit.withCompensatingAudit(deps.servicePool,
  { auditIntent: { action: 'field_worker.list_viewed', resourceLocator, requestPayloadHash: payloadHash({…}) }, mutate: () =>
  mapWithConcurrency(…decrypt…) })`; page cap 25; one decrypt failure fails the whole response. `withCompensatingAudit`
  (`packages/domain/src/audit/compensating.ts`) writes `${action}_rolled_back` (status 500) on failure. `payloadHash` / `releaseHookTx`:
  `apps/api/src/modules/field-worker/write-support.ts`. VERIFIED (v1.1): `releaseHookTx` works on the WORKER guard's scope tx — the guard
  opens it with `openScopeTx` (`scopeSet: true`); `releaseHookTx` clears the flag, COMMITs, releases and sets `request.scopeTx =
  undefined`, and the root `onSend` / `onResponse` hooks then no-op. ⇒ read the door AND the page BEFORE release; never touch
  `request.scopeTx` after it. Errors: the module maps its own (`field-worker/errors.ts`): 400 `field_worker.cursor_invalid`
  (`FieldWorkerCursorInvalidError`), 500 `field_worker.identity_unreadable` (an integrity incident, logged by class and stage only), 503
  `field_worker.decrypt_unavailable` (the key service is down; retry helps) — `-447` item 4 keeps the last two apart. The self module has
  NO error mapper today — Task 2.2 adds one (or reuses this one by import, named).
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
  `fallbackDefault: false`, `owner`, `deadBy`, `description` ≤ 512 chars, `flipAuthority: 'super_admin'`). ⚠ **The capability bar**
  [H]: `governance_boundary.yaml` (ADMISSION WORKFLOW) requires, for ANY new flag, a Trustee attestation in `.decision-log.md`, an
  `allow` entry `{ kind, artifact, rationale, adr }`, a `count` bump (today 7) in the SAME commit, and the `FLAG_DEFAULTS` key; the CI job
  `governance-boundary` (leg (a)) and `packages/domain/tests/feature-flags/capability-bar.test.ts` (registry ≡ allowlist, and a pinned
  `EXPECTED_BAR_HASH`) fail otherwise. The kinds are `member_flow | provider_selection | channel_routing` — none fits a worker-facing
  disclosure; precedents classify an ill-fitting flag as `member_flow` and say the classification is itself a governance act; a NEW kind
  is a bar expansion. 13.3a's guard says *"⛔ A feature flag (`governance_boundary.yaml`)."* `registry.test.ts` has NO pinned list (it
  loops `FLAG_KEYS`). There is NO "on" state: the ladder is `off → canary → rollout → full`, and from `full` only `rolled_back`
  (`LEGAL_FLAG_STATE_TRANSITIONS`); `canary` / `rollout` with an empty cohort serve nobody (3.17 F1) — "ON" in this file means `full`,
  "OFF" means `off` or `rolled_back`. The reader pattern is `apps/api/src/modules/vyawastha-shulk/joining-fee-seam.ts`: read on
  `deps.serviceDb` OUTSIDE the scope tx (a SQL failure inside a scope tx leaves the connection at 25P02 — 3.17 TR14), context `{ pariwarId
  }` only; "audited" = `resolveFlagAudited`'s `onAccess` debug line (`feature-flags/cache.ts`) — NO `audit_log` row, no actor; a failed
  read THROWS; test seam `deps.joiningFeeFlagRead`. Flip surface: admin `/p/$pariwarId/feature-flags` (`FeatureFlagsPage.tsx`) → `POST
  /api/v1/p/:pariwarId/feature-flags/:flagKey/versions` — super_admin, rationale mandatory. Name the flag for the non-default
  ([[project_flags_default_off_invert_for_ship_on]] — ON = shown).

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
  own key, reader, writer and validator. ⚠ `formatUpdatedAt` judges "today" by the phone's LOCAL day (`sameLocalDay`), NOT IST — the
  people snapshot's name rule must use IST: the EXISTING `todayInIst(now: Date): string` in `apps/mobile/lib/peer-request.ts` (a fixed
  +330 min offset + `toISOString().slice(0, 10)`, no Intl — safe on Hermes; its only import is type-only; used by `WorkplacePicker.tsx`).
  Do NOT re-implement it with `Intl` / `timeZone`. The home reads its snapshot ONCE in `useState` — copying that would keep names across
  IST midnight on an open screen. MMKV is UNENCRYPTED (`lib/mmkv.ts`, `createMMKV({ id: 'twt-p0-5' })`, no key; the same instance as the
  query persister); `app.config.ts` sets no `allowBackup`. 13.3a's snapshot reader class: `JSON.parse('null')` must read as malformed,
  not crash.
- **F20** `lib/worker-session-context.tsx` `forgetWorker(id)` clears ONLY `clearFieldWorkerSnapshot(id)` + `removeQueries(['field-worker'])`
  — at four sites (not-active handler, session-lost handler, a different worker signing in, `signOutWorker`). A new snapshot key MUST be
  cleared there. `tests/unit/worker-session-context.test.ts` pins `SNAPSHOT_KEY`.
- **F21** ⚠ **R13.3a-5 (owner: this row)** — the refusal notice is a LATCH: the root guard (`app/_layout.tsx` `useRootGuard`) holds a worker
  on `/(auth)/field-worker-refused` while `workerRefusalNotice` is set; the refused screen clears it on MOUNT. A SECOND
  `raiseWorkerNotActive` (a second worker query failing 403 while the refused screen shows) sets it again with nothing to clear it, and
  "Back to sign in" is bounced back. Unreachable in 13.3a (one query); REACHABLE in this row (home + people queries in flight together —
  the home snapshot's "See the people" can be tapped while `/me` is still pending). Facts for the fix: EVERY `raiseWorkerNotActive`
  caller runs with a worker session loaded (`field-worker-api.ts` `workerCall`, and the refresh in `worker-session.ts`); refusals before a
  session exists route directly (`otp.tsx`, `WorkerPariwarSelect.tsx`). `raiseWorkerNotActive` calls `clearWorkerSession` UNCONDITIONALLY
  — so a late 403 from the OLD worker can also clear a NEW worker's stored session. `refreshWorkerAccessToken` already captures
  `sessionEpoch` and ignores a stale result — the pattern to copy. `root-guard-worker.test.ts` MOCKS `useWorkerSession` (a stateful
  fake) and cannot drive the real `raiseWorkerNotActive`; only `worker-session-context.test.ts` runs the REAL provider (it already has
  `raiseWorkerNotActive` legs).
- **F22** `lib/field-worker-api.ts` `workerCall(fn)`: `withTimeout(…, CALL_TIMEOUT_MS = 15_000)`; 403 `field_worker.not_active` ⇒
  `raiseWorkerNotActive()` then rethrow; 401 ⇒ forced refresh, then `dead` rethrow / `transient` ⇒ `TypeError` (reads as offline) / `none`
  ⇒ `raiseWorkerSessionLost()` / a token ⇒ one retry. `fieldWorkerApi = { me, selectPariwar, logout }`.
- **F23** List patterns: NO FlatList combines keyset paging with `onEndReached`. Keyset + a "Show more" button over a ScrollView `.map`,
  every state outside the list: `app/(life-events)/nominee-link-requests.tsx` (`q.isFetchNextPageError ? q.fetchNextPage() : q.refetch()`),
  `known-people.tsx`; the cursor hook shape `components/workplace/useWorkplaceQueries.ts` (`getNextPageParam: (last) => last.nextCursor ??
  undefined`). A step row with icon + text, not colour-only: `components/status-pill/StatusPill.tsx` (copy its RENDER, not the component —
  it is tied to `ContributionStatus`). Dates in a Hindi UI with Latin digits: `toLocaleDateString(locale === 'hi' ? 'hi-IN-u-nu-latn' :
  'en-IN', { day: 'numeric', month: 'long', year: 'numeric' })` in a try/catch — `components/withdrawal/format-date.ts`. ⚠ That helper does
  `new Date(iso)` and formats in the DEVICE zone: a date-only `YYYY-MM-DD` shows the PREVIOUS day on any device behind UTC — pass
  `timeZone: 'UTC'` for `joinedOn` (precedent for the option: `components/nominee-console/console-view.ts`). Counts: `lib/format-count.ts`
  `formatCount` (Latin digits, en-IN grouping). Keep formatters out of the screen file — a house convention; the microcopy inline-locale
  rule (`scripts/microcopy/lib.ts`) only catches a LITERAL `'hi…'` tag in `toLocaleString` / `Intl.NumberFormat`, not this. A failed
  `fetchNextPage` in TanStack v5 sets `isError` while KEEPING the pages (`isFetchNextPageError`); a v5 `refetch()` on an infinite query
  re-fetches EVERY loaded page in sequence; `known-people.tsx` shows the Show-more retry (`fetchNextPage({ cancelRefetch: false })`). The
  query persister's only guard for names is the dehydrate filter `success && gcTime !== 0`
  (`components/peer-request/peer-request-cache.ts`, `PEER_REQUEST_DEHYDRATE_OPTIONS`) — it covers infinite queries; no test pins the worker
  queries' `gcTime: 0` today.
- **F24** Routes: a static `app/(field-worker)/field-worker/people.tsx` needs NO root `Stack.Screen` and NO entry in
  `app-link-route-map.test.ts` (its regexes judge only URLs whose FIRST segment is dynamic — `(field-worker)/[x].tsx` would fail it,
  `(field-worker)/field-worker/[x].tsx` would not). The guard admits any screen whose `segments[0] === '(field-worker)'`; `typedRoutes:
  true`. The group layout sets `headerShown: false` — the screen pads with `useSafeAreaInsets` itself, as the home does. Never route to
  `'/'` (TR9 of the parent).
- **F25** `microcopy.yaml` `scope.code_globs` lists the worker files EACH BY NAME (a glob ending in `**` matches nothing); `copy_globs`
  already holds both `field_worker_app.json` files. "report" / "receipt" / "invoice" / "passbook" fail in copy, test ids AND comments.
  i18n: namespace `field_worker_app` (registered in `packages/i18n/src/catalog.ts`); `refused.line` is byte-pinned by
  `packages/i18n/tests/catalog-registration.test.ts`. Hook: `useFieldWorkerT()` (`lib/field-worker-i18n.ts`). Render tests use the REAL
  `t` inside a real `LocaleProvider` (`field-worker-screens-render.test.ts` pattern). Existing keys are FLAT DOTTED snake_case
  (`home.district_label`, `home.sign_out`, `home.last_updated`, `error_generic`); interpolation is single-brace `{date}`; `common` has no
  `back` key. Microcopy rules that bite Hindi drafts: the "not counted" tone rule (`microcopy.yaml` — no "नहीं गिन…" / "गिन… नहीं") and
  `flag_devanagari_digits`; raw colour values fail `flag_color_literals` (use tokens like StatusPill's `$green4`).
- **F26** Dev data: there is NO dev seed for field workers or attributions (`packages/domain/seed/dev/` is `.gitkeep`); 13.3a seeded its
  device pass through the real routes. `events_log.occurred_at` is `DEFAULT now()` with no trigger, so a back-dated joining event is
  insertable by SQL for a device-pass "past its window" line.

## ⚠ Corrections to the parent (13.3 v1.8) — by name, for this row

| Parent says | Found | This row does |
|---|---|---|
| AC7: *"an ERASED member (FK cascade) disappears"* | erasure is a soft delete; both rows stay; the name becomes an encrypted `[anonymized]` (F6) | QB1: an erased person who had NOT pressed Submit is left out of lines AND counts (`-563` item 1); one who had JOINED keeps the line — date and steps, `name: null`, counted (`-564` Q1 B); never decrypt an `anonymized` member |
| AC7: *"A person who has not pressed Submit … the other two `false`"* | DigiLocker identity is checked at the identity step, before Submit (F7) | QB3: each step from the data, before and after Submit; first contribution before Submit is unreachable and simply reads the ledger |
| AC7 / Names: `listAttributedForCode` with an opaque keyset cursor on `captured_at DESC, attribution_id DESC` | a cursor carrying `captured_at` hands the worker a code-entry timestamp (TR1) | the cursor carries the `attribution_id` ONLY; the server checks the anchor EXISTS within the worker's own rows (no state filter), then re-reads its `captured_at` |
| AC9 / `-554` item 7: the first count is *"joined with your code"* | `-555` defines "joined" as pressing Submit; the count includes people before Submit (I9) | the field is `usedCode`, the label *"Used your code"*; `-554` item 7's label and parent AC9 SUPERSEDED BY NAME in the author-commit; TOLD (KD3) |
| QE8 / AC13: the snapshot "drops a name whose window has closed" | needs a per-line end date on the phone, which leaks the code-entry day before Submit (TR2) | names in the people snapshot are shown only while the phone's IST day equals the snapshot's IST day; else the offline view shows no names |
| `0232` was to hold the index | 13.3a took `0231` / `0232` for the login | the index is `0233` |
| Task 3.1: mint keys, catalog 68 | done by 13.3a (F2 / numbers) | nothing |
| I7: *"no Tier-1 decrypt on a worker route"* | superseded for this read by `-555` consequence 1 | the people read decrypts; I7 holds for every other worker route (I6 here) |
| 13.3a I11 *"its allow-list is EMPTY here — `13-3b` adds `home.notAPaymentStatement` by name"* | the mobile render scan has no allow-list mechanism at all, and the house key style is snake_case (F3, F25) | the key is `home.not_a_payment_statement` (the parent's name, re-spelled to the house style — named); Task 6.4 adds an English JSON scan with exactly ONE allow-listed key, and the render test, given a counts fixture, strips exactly that one rendered line |

## ❓ Build decisions QB1–QB6 — ALL ANSWERED 2026-12-08: BigDev's in [`2026-12-08-563`] (alone, `d7ca2f3a`); the Panel's (QB1 (ii), QB6, the QB2 attestation) in [`2026-12-08-564`] (alone, `74a06faa`)

⭐ **QB1 — an erased person.** Built: **not listed and not counted** — the read joins `members` and excludes `state = 'anonymized'`; no
decrypt is attempted. Two halves, two owners (see Policy meaning): **(i) not Submitted — ANSWERED 2026-12-08, BigDev: *"confirmed."*
(after the explanation that it builds what the `-556` note's decisive fact told the Panel, records it as a correction in the
author-commit, and TELLS the Panel — not asks; cost: the count can drop unexplained); recorded in `-563` item 1:** what the Panel was shown
(the 2026-12-07 note's decisive fact: *"nothing in the system deletes their unfinished registration or the code they entered unless they
ask to be forgotten"*), built true by a predicate because the premise is false (F6) — a CORRECTION, TOLD (KD3). **(ii) joined, then
erased — the PANEL's — ⭐ RULED `-564` Q1 B (*"by DR and KB / Q1 B, Q2 A, Q3 A"*; ⛔ our suggestion, which was A): the line STAYS
with the day they joined and the three steps, NO name, still counted (the counts reading is the session's, `-564` item 1). The options as
put:** (A) left out — built, recommended to put (the person asked to be forgotten; a recruiter keeps
no dated line about them); (B) the date and the three steps stay, no name (`-555` item 1 as worded); *cost of (B):* a dated progress
line about a person who asked to be forgotten, and a nameless line among named ones tells the worker that person erased their data. The
flag stays `off` in production until (ii) is answered. *Cost of the build, either half:* the worker's count can go DOWN after an
erasure, with no explanation (any explanation would tell the worker someone erased their data). A withdrawn (not yet erased), terminated
or deceased member stays listed, their steps as recorded, nothing said about their status (parent AC7).

⭐ **QB2 — the go-live switch. ANSWERED 2026-12-08, BigDev: *"QB2 A, QB3-QB5 as recommended"* ⇒ (A), recorded in `-563` item 2.** 13.3a has no off-switch: worker sign-in goes live with the member login (roster Row 64's 2026-12-08 line).
This row's go-live waits on Row 64 (b) (counsel on names), (d) and the (e) dated line (row `13-3d` landed before any worker signs in).
⚠ A feature flag is a CAPABILITY-BAR entry (F17): it needs a Trustee attestation. (A) **a feature flag `field_worker_people_list`,
default OFF, per Pariwar, `flipAuthority: 'super_admin'` — recommended:** admitted by the author-commit UN-ATTESTED (the `-524` item 1
shape: the `allow` entry as `kind: member_flow` with a rationale that names the classification as the closest fit and itself a
governance act, `count` 7 → 8, `EXPECTED_BAR_HASH` re-pinned, `adr:` citing the author-commit), with a Panel ATTESTATION question carried
in the next note (the `-525` P6 shape) — ⭐ ATTESTED 2026-12-08, `-564` Q3 A (*"Attested; a Super Admin turns it on"*); in PRODUCTION the flag may not leave `off` in any Pariwar until that attestation, the Panel's
answers to QB1 (ii) and QB6 (those three RECORDED in `-564` — what remains is Row 64 (b), (d) and (e)), and Row 64 (b), (d) and (e) are recorded (a throwaway dev / device-pass DB may walk it — Task 7.1); and, as
`-524` item 1's rule (c) says for `joining_fee_required`, a GLOBAL version in any state but `off` / `rolled_back` is a violation (a
global flip route exists: `POST /api/v1/global/feature-flags/:flagKey/versions`) — the rationale and description say so.
While OFF (or unreadable — fail closed): `/me` returns `counts: null`, `/me/members` answers 404 `field_worker.people_unavailable` (NEW)
with no read, no decrypt and no audit line beyond the guard's; the home shows neither counts nor "See the people"; the phone clears its
people snapshot. *Cost:* a Panel question; one flag resolution per `/me` and per people read (a `serviceDb` read outside the scope tx);
a flag to walk `off → canary → rollout → full` per Pariwar at go-live (an operator step, recorded in Row 64). (B) no switch; Row 64
records that the member login cannot go live in production until (b) is met. *Cost:* couples every member's login to a counsel answer
about field workers; no Panel question. An env-var or config switch outside the registry is NOT an option — it defeats the bar's purpose.

**QB3 — identity before Submit. ANSWERED (A), as recommended (`-563` item 3).** (A) **from the data — recommended** (the correction table); the fee step before Submit is `not_paid` as
ruled. (B) the parent's default (`false` until Submit). *Cost of (B):* a worker is told "Identity checked: not yet" about a person whose
identity IS checked — a false statement.

**QB4 — "four calendar months", computed in SQL on the DB clock. ANSWERED as recommended (`-563` item 4):** the name is shown while `today_IST < start_IST + make_interval(months
=> 4)`, where `today_IST = (now() AT TIME ZONE 'Asia/Kolkata')::date` and `start_IST` is the Submit day (after Submit) or the code-entry
day (before). Postgres clamps a month-end (a Submit on 31 October shows the name through 27 February in a common year — the window ends ON
28 February). Recorded as the author's reading of `-555`'s *"calendar months from that day (IST)"*.

**QB5 — a decrypt failure. ANSWERED (A), as recommended (`-563` item 5).** (A) **the whole page fails — recommended** (the module's own `list` precedent, F13), with the module's two
CODES kept apart (`-447` item 4): the key service unavailable ⇒ 503 `field_worker.decrypt_unavailable` (retry helps); a stored name that
cannot be read ⇒ 500 `field_worker.identity_unreadable` (logged by class and stage only). The codes are reused; the field-worker CLASSES
and messages are NOT — they are thrown only by `decryptFieldWorkerField` (the field-worker key class) and the 500's message speaks of
"this field worker's stored details … Do not approve". A member-name failure is classified the KYC way: wrap the decrypt deps with
`withKmsOutageClassification(enc)` (`apps/api/src/modules/kyc/name-render.ts`) — `KmsOutageError` ⇒ 503; gRPC `code === 3`
(INVALID_ARGUMENT, this envelope rejected) or a post-unwrap fault ⇒ 500 — with this row's own worker-facing messages. Either way the compensating audit writes
`field_worker.self_members_read_rolled_back` and the phone shows its error line (a 503 is NOT offline — `isOfflineFailure` is false).
(B) fail soft (the line without a name). *Cost of (B):* a nameless line reads as "the window has closed" — a silently wrong answer; and a
KMS outage would look like a ruling. A decrypted value equal to `ANONYMIZED_SENTINEL` (a race with an erasure between the page read and
the decrypt) is NOT a failure: that line's name is `null` (defence in depth behind QB1).

⭐ **QB6 — a person who PAID but has not pressed Submit (the PANEL's) — ⭐ RULED `-564` Q2 A: "Fee: paid".** Reachable (F9 [H]): a receipt committed,
no joining event. Two ruled rows of `-555`'s fee table overlap: *"has not yet pressed Submit → Fee: not paid"* and *"Fee: paid"*. (A)
**"Fee: paid" — recommended to put:** it is true, and the line already says "Has not finished joining"; *cost:* a ruled row read
narrowly. (B) "Fee: not paid" (the not-yet-Submitted row, literally); *cost:* tells the worker something false about a person who paid.
Build (A) as the default (I4) and carry the question in the next Panel note (KD3) — the `-517` precedent: build on the decided shape,
GO-LIVE WAITS (the flag stays `off` in production until answered — QB2); if the Panel answers (B), I4 and the AC3 leg change by name. Task 0.1 re-traces reachability by function first — if it proves UNREACHABLE (a DB constraint or a code path), record that and drop
the question ([[feedback_trace_reachability_before_escalating]]).

**Not asked — taken as the parent's answered decisions** (`-554`, all "as recommended"): counts only, no money (QE5); view-only offline
(QE8); the push to the worker when a person crosses a step is NOT built (a later row — QE9 / KD2 of the parent); the full-number reveal is
NOT built (QE10).

## Invariants (I) — this row's

- **I1 — one line per person who entered the worker's code, in the worker's Pariwar, and nobody else.** Lines are `member_attribution`
  rows with `pariwar_id = <the guard's Pariwar>` AND `attribution_source = <the code the door returned>`, LEAVING OUT a member who is
  `anonymized` AND has NO first joining event (erased before Submit — QB1 (i), `-563` item 1) and KEEPING an `anonymized` member who HAS one
  (erased after joining — `-564` Q1 B; the events log, receipts, ledger and identity columns survive erasure: events are append-only,
  `anonymize.ts` scrubs only PII columns). One predicate, shared by the page and the counts: `NOT (m.state = 'anonymized' AND NOT EXISTS
  (<the first-joining-event probe>))` — the probe served by `events_log (pariwar_id, stream_id, event_version)`. The code comes ONLY from `readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId })` with the guard's id — never a
  parameter (parent I3). A 13.1f "taken back" worker has a NEW id and a NEW code, so their old code's people are NOT theirs (unchanged).
- **I2 — the strict line.** Each line is EXACTLY `{ attributionId, name: string | null, joinedOn: 'YYYY-MM-DD' | null, identityChecked:
  boolean, fee: 'paid' | 'not_paid' | 'not_paid_optional', firstContribution: boolean }` (`.strict()`); the page is EXACTLY `{ items,
  nextCursor: string | null }`. Never: phone, any ID or masked ID, document, photo, nominee, health answer, address, date of birth, UTR,
  `tr`, amount, receipt or payment method, member id, `captured_at`, state, reason, KYC strength. A contracts test pins both schemas; a
  source test pins that the domain read SELECTs none of the withheld columns (parent AC10's mutants — I8). `name` is `z.string()` with NO
  `.min(1)` (responses are parsed — an empty stored name would become a 500). When the door returns NO code for the worker, the page is
  `{ items: [], nextCursor: null }` and the counts are all zero — no `member_attribution` read and no decrypt (the read's one audit line
  is still written, naming no id).
- **I3 — the windows, server-side, before any decrypt.** `joinedOn` = the IST date of the FIRST joining event (`from_state =
  'pending-fee'`), `null` before Submit. `name` is decrypted and returned ONLY when a KYC row exists AND `today_IST < start_IST + 4 calendar
  months` (QB4) — `start_IST` = `joinedOn` if not null, else the IST date of `captured_at`. A row outside its window is NEVER decrypted
  (the KMS spy proves zero decrypts for it). After Submit only the Submit window applies (`-556`: *"the name then follows"* `-555`). An
  `anonymized` member's `name` is ALWAYS `null` and their ciphertext is never selected (`-564` Q1 B: *"no name"*) — decided in SQL, not by
  decrypting the sentinel.
- **I4 — the fee step.** `paid` if any receipt exists for the member (wins — INCLUDING a person who paid but has not pressed Submit, RULED
  `-564` Q2 A); else `not_paid_optional` if the first joining event is `member.joining_submitted`; else `not_paid`
  (every other person who has not pressed Submit). NEVER the flag's value today, NEVER a per-row `readJoiningFeeRequired` (parent AC7).
- **I5 — the name shown whole and uniform.** The stored KYC name, display whitespace collapsed, for EVERY line alike — never shortened,
  never initialled ([[feedback_never_mangle_member_names]]), and NEVER passed through the deceased presentation transform (F16): a line
  must not reveal a death by the shape of its name.
- **I6 — KMS.** On `/me/members`: at most one Tier-1 decrypt per line whose name is inside its window (≤ 25 per page), zero otherwise,
  bounded by `DIRECTORY_DECRYPT_CONCURRENCY`; zero HMACs. On `/me` (with counts): ZERO decrypts. Every other worker route: unchanged (13.3a I7).
- **I7 — audited before release.** The people read runs its decrypts INSIDE `audit.withCompensatingAudit(deps.servicePool, { auditIntent:
  { pariwarId, actorId: <the worker's user id>, actorRole: 'field_worker', action: 'field_worker.self_members_read', resourceLocator:
  \`field_worker/${fieldWorkerId}/member_attribution/${<the NAMED attribution ids, comma-joined, in page order>}\` (so "who saw this
  person's name" is answerable from the row — the F13 `list` precedent puts its subject ids in the locator (`field_workers/${ids}`); the
  suffix is omitted when no name is released; `audit/write.ts` caps the locator at 1024 chars — 25 uuids + the prefix is ~994, so a test
  pins a full named page under the cap), requestPayloadHash: payloadHash({ cursor, attribution_ids: <the page's ids, in order>,
  named: <the ids whose name is released> }), traceId }, mutate })` — nothing leaves before the durable line; ONE chained line per read and NO
  `emitAuthAudit` for the same act ([[project_compensating_audit_plus_emit_writes_two_prod_rows]] — pin the sink count). `/me` stays ONE
  `field_worker.self_home_read` emit (counts included). With the switch OFF, no people audit line is written (no read happens).
  ⭐ *Annotation, 2026-12-08 (code review; ⛔ a word above rewritten):* the built `requestPayloadHash` also carries `limit`
  (`{ cursor, limit, attribution_ids, named }`) — a consequence of the accepted V1 (the bounded `limit` parameter); `limit` is part of
  what was asked, so it belongs in the hash. Not drift.
- **I8 — withheld, and red against mutants.** The contracts and source tests of I2 are RED against a mutant that adds a phone, a UTR, a
  member id or `captured_at`, and the window tests are RED against a mutant that shows a name outside its window (after Submit AND before).
- **I9 — counts are over ALL lines, server-side.** `countAttributedForCode` returns the four numbers over every LINE of I1 for the code —
  an erased JOINED person counted, an erased not-Submitted person not (`-564` item 1) — never one page: `usedCode` = all lines (people who entered the code — before Submit included; the 2026-12-07 note only IMPLIED
  this, in option C's cost *"the counts on their home leave such people out"* — so the label supersedes `-554` item 7's *"joined with your
  code"* BY NAME and is TOLD, KD3); `identityChecked`, `feePaid` (= `fee === 'paid'`), `firstContribution`. One statement, using the SAME
  step definitions as the page (a shared SQL fragment); because one statement must compute identity IN SQL, the LOCKSTEP test SQL ⇔
  `isKycIdentityVerified` over every `member_kyc_verification_strength` value × `trusteeVerified` is MANDATORY (F7).
- **I10 — nothing money.** No `₹`, "commission", "earned", "pending payment", "qualified", "credit" or "payment" in any route, DTO field,
  domain identifier, test id or English copy key/value of this row — with exactly ONE allow-listed key, `home.not_a_payment_statement`.
  "Used your code" — never "credited" / "earned" (parent G11). The scans are English (F3): the ruled Hindi fee words contain भुगतान and are
  ruled text, not a breach.
- **I11 — offline never extends a window.** The people snapshot is the worker's page 1, written only on a SUCCESSFUL page-1 fetch, 24 h,
  its own MMKV key per worker, PLAINTEXT (MMKV is unencrypted — F19); a snapshot's names render only while `todayInIst(new Date()) ===
  todayInIst(new Date(writtenAt))` (the existing `lib/peer-request.ts` helper), judged at RENDER time and in the READER (so an open screen
  drops names at IST midnight); otherwise the saved lines render WITHOUT names (date and steps only). The rule trusts the phone's clock —
  a skewed clock can show a name up to the skew past the server's midnight; recorded, not fixed. Cleared at every `forgetWorker` site, on
  a 404 `field_worker.people_unavailable`, and whenever `/me` answers `counts: null`. Residual, recorded (`-564` "Not covered"): a phone
  that saved page 1 before a person's erasure shows that name offline until the end of that IST day at most — the same-day rule bounds
  it; nothing pushes an erasure to the phone.
  ⭐ *Annotation, 2026-12-08 (code review; ⛔ a word above rewritten) — two statements here were wrong or overstated:* **(1)** "a skewed clock
  can show a name up to the skew past the server's midnight" understates itself, and the CAUSE is not the clock alone (corrected twice:
  the second round of review found the first correction still blamed a skewed phone). The server judges the window on its
  transaction-start clock; the phone stamps the copy when the answer ARRIVES (the people route ends its scope transaction before the
  decrypts and the audit line). So ANY stamp on the far side of the server's midnight — a slow decrypt, network latency, a render
  delay, OR a skewed clock — makes the copy read as the next IST day, and the names then show until the phone's following midnight:
  about a day past the ruled window, never past the 24 h TTL. A CORRECT clock is enough. The IST-day rule is a DISPLAY rule (the reader
  returns the lines without names; the stored value keeps them), so the stored bytes live to the TTL. Recorded, not fixed (closing it
  needs the server's day on the wire — a contract change). KD3's owed TOLD line "the phone's same-day residual" is to be drafted from
  THIS statement. **(2)** "24 h" is enforced at every app launch whose session read succeeds and every
  foreground return, not only where the copy is read: the worker session provider (always mounted, whatever screen is up, signed in or not) PURGES an expired,
  future-dated or malformed copy of ANY worker id at launch and on each return to the foreground (`purgeStaleFieldWorkerPeopleSnapshots`),
  CLEARS EVERY copy at a launch that finds no session, keeps only the incoming worker's own copy at a sign-in
  (`clearOtherFieldWorkerPeopleSnapshots`), and a session that ends with no worker id to clear by clears every copy; the home's mount
  purges too. ⚠ The first version of this annotation said the home's mount "is where the app always passes" — wrong (a phone with no
  session never mounts the home, and a process the OS keeps alive never remounts it); the second round of review found it. The sweep removes only what has aged out or is
  malformed — ⛔ a copy that merely looks future-dated (a clock that stepped back after a reboot must not cost a fresh copy; the reader
  still refuses to SHOW it). What stays is the platform's: a phone switched off and never opened again holds the bytes until the app next
  runs; a launch whose SecureStore read FAILS (it rejects) sweeps nothing that launch; an app held in the foreground for more than 24 h
  with no `AppState` change is not swept until it next is. **(3)** The open screen judges
  the copy against the clock READ AT RENDER (a timer at IST midnight and the app's return to the foreground re-render it) — ⛔ a value
  frozen in state.
- **I12 — the widened `/me` and installed 13.3a clients.** `createFieldWorkerClient.me` parses with the strict `FieldWorkerSelfHome`, so a
  13.3a build fails on ANY new key (even `counts: null`). Premise recorded in Row 64 (Task 8): no 13.3a mobile build reaches a worker in
  production before this row's build (nothing is in production — [[project_not_in_production_merge_is_not_golive]]). Row 13-3c's
  `nextVisits` meets the same premise.

## Acceptance Criteria

1. **The index.** Migration `0233` creates `member_attribution_pariwar_source_idx` on `(pariwar_id, attribution_source, captured_at DESC,
   attribution_id DESC)`; nothing else in `0233`; journal entry with `when` > 1797999720000. An `EXPLAIN` over a seeded table (≥ 600 rows
   for one code and ≥ 600 for others, `ANALYZE` first — [[project_explain_index_cond_single_element_trap]]) shows the page query using
   the index with an `Index Cond` on both leading columns and no Sort. 13.2's allocator probe is unchanged and now index-served. *(13.2 D2;
   `-554` amends `-494` DL14)*
2. **The people route.** `GET /api/v1/field-worker/me/members?cursor=` — guard `requireFieldWorkerSession`, then
   `requirePermissionHook(deps, 'field_worker.self_read_members', { dimension: 'self', resolveValue: (req) => req.fieldWorker!.fieldWorkerId })`,
   then the switch (QB2). It returns the strict page of I2, 25 lines max, ordered `captured_at DESC, attribution_id DESC`, each line by
   I1–I5. A missing cursor = page 1; a malformed cursor, or one whose `attributionId` is not one of THIS worker's rows, = 400
   `field_worker.cursor_invalid` (the module's existing code and class; the SAME status, code and body for both — no oracle). The anchor
   is checked by an explicit EXISTS scoped to `(pariwar_id, attribution_source)` with NO state filter, BEFORE the page query (a NULL anchor
   subquery would otherwise return an empty 200); a person erased between pages leaves their cursor valid (leg). Any query parameter other
   than `cursor` = 400 `request.validation` (strict zod querystring).
   ⭐ *Annotation, 2026-12-08 (code review round 4; ⛔ a word above rewritten):* "any query parameter other than `cursor`" is SUPERSEDED BY
   NAME by V1 (BigDev: *"accept V1"*) — the route ALSO takes `limit` (1–25, default 25, the repo's forced-pagination invariant); any
   OTHER key is still 400 `request.validation`.
3. **The steps** (each from existing data, never re-implemented): identity = `isKycIdentityVerified` over the KYC row (QB3); fee = I4;
   first contribution = a ledger row with `reversed_at IS NULL`. Live-DB legs: a person before the identity step (no name, all three not
   yet, fee `not_paid`); a DigiLocker person before Submit (name, identity yes); a fee-optional Submit without paying
   (`not_paid_optional`, `joinedOn` set); the flag switched ON after that Submit (still `not_paid_optional`); a payer (`paid`); a reversed
   contribution (`false`); a renewal `member.vyawastha_shulk_paid` with another `from_state` does NOT change `joinedOn`; a person with a
   receipt and NO joining event (paid, not Submitted — RULED `-564` Q2 A) reads `fee: 'paid'`, `joinedOn: null`.
4. **The windows.** Live-DB legs with `today` read from the DB ([[project_ist_vs_utc_test_date_window]]): after Submit — the name on
   `start + 4 months − 1 day`, gone on `start + 4 months`; before Submit — the same from the code-entry day; a person who presses Submit
   inside the code-entry window moves to the Submit window; a month-end start (31 Oct) ends on 28 Feb (QB4). A KMS spy proves ZERO
   decrypts for every out-of-window line and for every line with no KYC row (I3, I6).
5. **Erased, withdrawn, deceased.** An `anonymized` member WITHOUT a first joining event (erased before Submit) is in no page and no
   count (`-563` item 1); an `anonymized` member WITH one (erased after joining — legs for BOTH erasure routes, `withdrawn` and a
   `terminated` overlay) is listed with `joinedOn` and the three steps as recorded, `name: null` even inside the four months, and counted
   (`-564` Q1 B); NO `anonymized` member is ever decrypted (KMS spy: zero); a withdrawn / terminated / deceased member is listed with their steps, and the deceased line's name is the stored name, not a
   shielded form (I5).
   ⭐ *Annotation, 2026-12-08 (code review; ⛔ a word above rewritten):* "legs for BOTH erasure routes" is met at the STATE level only. Both
   `erase()` helpers ask the REAL reducer what `member.rtbf_anonymized` does from `withdrawn` and from another label under a terminated
   overlay and assert `anonymized` (the reducer is unconditional, so both calls are one transition; its totality test is in
   `tests/member/state.test.ts`); the seeded `member.moderation.terminated` event is read by nothing in this route. A leg that drives a
   REAL erasure (`anonymizeMember` + the projector: the first joining event, the receipt and the ledger survive it) is constructible —
   other specs drive `anonymizeMember` — and is NOT done: accepted, owed (`deferred-work.md` 13.3b-CR-O2). The deceased line is proved
   with a STANDING death report in a `shielded_name` Pariwar (`fileClaim`), not by a deceased-presentation test.
6. **Audited.** One chained `field_worker.self_members_read` line per people read, written BEFORE the response, locator and payload hash
   per I7 (a full named page's locator under 1024 chars); a forced KMS-unavailable decrypt answers 503 `field_worker.decrypt_unavailable`
   and an unreadable stored name 500 `field_worker.identity_unreadable`, each writing `field_worker.self_members_read_rolled_back` (QB5
   (A)); the sink count is pinned (no emit for the same act). A sentinel decrypt yields `name: null`, not a failure.
7. **Counts on the home.** `/me` returns `{ district, code, counts }` — `counts` (`{ usedCode, identityChecked, feePaid,
   firstContribution }`) per I9 while the switch is ON, `null` while OFF or when the flag read throws (fail closed); ZERO
   decrypts on `/me` (KMS spy); still one `field_worker.self_home_read` emit. `FieldWorkerSelfHome` stays `.strict()`; its contracts test
   and every fixture are updated in the same commit ([[project_contracts_tests_outside_tsc]]).
   ⭐ *Annotation, 2026-12-08 (code review; ⛔ a word above rewritten):* `counts` is ALSO `null` when the counts statement itself FAILS in
   the database (an error with a database error's shape — a SQLSTATE and a severity — or a 5 s time budget exceeded): `/me` then still
   answers 200 with the district and the code, writes its emit and logs ONE error line (the class and the SQLSTATE only). The phone cannot
   tell that `null` from "the list is off", so a database blip also clears the offline people copy and hides the counts and "See the
   people" until the next successful home — ACCEPTED (the alternative was a 500 that hid the worker's own code), and I11's ruled reading
   of `null` unchanged. ⚠ NEW with this patch: before it, a counts failure was a 500 and the people copy was never cleared by one; now a
   blip clears it. ⚠ A code whose count exceeds the 5 s budget gets `counts: null` on EVERY open — the counts, "See the people" and the
   offline copy are then gone for that worker while the switch is ON; the error log line (class and SQLSTATE) is the only signal, no
   alert is claimed, and the budget is UNMEASURED (AC1's EXPLAIN proves a plan shape, not a time) — owed, `deferred-work.md` 13.3b-CR-O3.
   An error in OUR code (the scope-mismatch error, a `TypeError`) is NOT degraded: it stays a 500.
8. **The switch.** Flag `field_worker_people_list` registered OFF by default (the registry test's `FLAG_KEYS` loop covers it) AND
   admitted to the capability bar in the SAME commit (`governance_boundary.yaml` `allow` entry, `count` 7 → 8, `EXPECTED_BAR_HASH`
   re-pinned; the `governance-boundary` gate and `capability-bar.test.ts` green); OFF (`off` / `rolled_back` / `canary` or `rollout` with
   an empty cohort) or an unreadable flag ⇒ `/me/members` 404 `field_worker.people_unavailable` with no `member_attribution` read and no
   decrypt; `full` ⇒ AC2. Per Pariwar: ON in Pariwar A does not open Pariwar B. The flag read runs on `serviceDb` outside the scope tx,
   behind a deps seam (the `joiningFeeFlagRead` shape). *(QB2 (A) — if BigDev answers (B), this AC is struck and Row 64 carries the
   member-login hold.)*
9. **Own people only.** The parent's adversarial test, for this route: two workers, two districts, two Pariwars, plus a worker taken back
   (13.1f) with an old and a new code — each sees only their own current code's lines; a cursor taken from another worker's page is a
   400; a mutant that takes the worker id or the code from a parameter is RED.
10. **The phone — home.** While `counts` is not null the home shows the four counts (Latin digits, `formatCount`), the line *"This is not
    a payment statement."* and a "See the people" button (`router.push('/(field-worker)/field-worker/people')`); while `null` it shows none of the
    three. The `/me` snapshot carries `counts` (copied field by field; old 13.3a snapshots without `counts` read as `null`, not malformed).
11. **The phone — people.** `people.tsx`: one row per line — the name when present (whole; no `numberOfLines`, no ellipsis), the joined
    date when present (Latin digits, the locale's month name, formatted with `timeZone: 'UTC'` — F23) or the line *"Has not finished
    joining"* when `joinedOn` is null, and the three steps as icon + text with the SEVEN RULED strings (EN and HI byte-identical to
    `-555` item 1); keyset "Show more" (the `nominee-link-requests.tsx` shape), every empty / loading / error / offline state OUTSIDE the
    list, each announced (loading, error, offline, Try again, Show more's result) only through `lib/announce.ts`; touch targets
    `FIELD_TOUCH_TARGET`, two-line buttons by the D1 recipe; a labelled back control (`people.back`); safe-area padding by
    `useSafeAreaInsets`; colours by token only; holds at 360 dp and at the maximum font size. Query key `['field-worker', workerId,
    'people']`, `useInfiniteQuery`, `retry: false`, `gcTime: 0` — and a test pins that `PEER_REQUEST_DEHYDRATE_OPTIONS.shouldDehydrateQuery`
    is false for the settled people query (TR9). A 404 `field_worker.people_unavailable` shows a neutral line (`people.unavailable`) and a
    way back, never the generic error.
12. **Offline.** Only when there are NO live pages and the people query's last fetch failed with an offline failure (F19's rule), page 1
    shows from the people snapshot with "last updated", names only per I11 (judged at render), and "Show more" hidden (the snapshot holds
    no cursor). A failed "Show more" (`isFetchNextPageError`) KEEPS the live pages and shows `people.more_offline` with a retry
    (`fetchNextPage({ cancelRefetch: false })` — the `known-people.tsx` shape); it never swaps in the snapshot. The people snapshot is
    written only on a successful page-1 fetch, and cleared at all four `forgetWorker` sites, on its own 24 h expiry, on a 404
    `people_unavailable`, and when `/me` answers `counts: null`; the `worker-session-context` test pins both keys.
   ⭐ *Annotation, 2026-12-08 (code review; ⛔ a word above rewritten):* **(1)** a failed "Show more" keeps the live pages EXCEPT when it is a
   404 `people_unavailable` — that withdraws the list (the neutral line, the copy cleared), the ruled reading of "off"; the server gives
   the same 404 for an unreadable switch, so a blip on a later page withdraws it too (accepted — the way back is the retry). **(2)** The
   copy is also cleared / swept at: a LAUNCH with no session (every copy), a launch with a session and every FOREGROUND return (what has
   aged out), a SIGN-IN (every copy but the incoming worker's), `forgetWorker` with no worker id (every copy), and the home's mount.
13. **The refusal latch (R13.3a-5).** With the home and people queries BOTH failing 403 `field_worker.not_active` (in either order, or
    together, or one arriving AFTER "Back to sign in"), the worker lands on the refused screen exactly once, "Back to sign in" reaches the
    login and STAYS there, and a late 403 from an old worker never clears a NEW worker's stored session. Tests in
    `worker-session-context.test.ts` (the REAL provider — `root-guard-worker.test.ts` mocks the hook): raise → `clearWorkerRefusalNotice()`
    → raise again ⇒ the notice stays false; a late raise after a new worker signs in ⇒ that worker's session kept. Closes R13.3a-5 at
    landing.
14. **Nothing money (I10).** The server I11 scan's `ROW_FILES` gains `packages/domain/src/member-attribution/`; a NEW English scan (home:
    `packages/i18n/tests/`) over every `field_worker_app` KEY (EN and HI) and every EN value, with exactly one allow-listed key (its
    header states why Hindi values are not scanned — I10); the mobile render test renders the home WITH a non-null counts fixture, asserts
    the allowed line occurs exactly once, strips exactly that line, and runs the same scan over `people.tsx` rendered with all three fee
    states. No money word in a mobile test id (no scan catches those — review by hand).
15. **Nothing else moves.** The reach fence passes with NO edit (F15); the door's eleven exports unchanged; `acceptsNewAttributions`
    untouched; 13.3a's sign-in, refusal and home tests green (edited only where `/me`'s shape or the latch changes, each edit named in the
    Completion Notes); `ci:local` green on a FRESH container.
16. **Records at landing.** `epics.md` dated line under 13.3b (built; the variances: counts include people before Submit; the switch;
    the first count's label; QB1–QB6 as answered); `deferred-work.md` 13.2 D2 and R13.3a-5 closed in their own words ("BUILT … closed at landing" only after the
    fast-forward — [[feedback_closure_language_precision]]); roster Row 64 (d) dated line for `13-3b`, the switch walk to `full` as the
    go-live step (after the Panel's attestation and Row 64 (b)), and I12's installed-client premise; a Row 53 dated OBSERVATION line (not a
    leg): member NAMES on a worker's phone in PLAINTEXT MMKV, ≤ 24 h, same IST day only; Android backup (`allowBackup` unset) named as
    unexamined.
    ⭐ *Annotation, 2026-12-08 (code review; ⛔ a word above rewritten) — write the Row 53 line from THIS:* the copy's names are SHOWN only
    on the IST day the copy was stamped (a display rule: the stored value keeps them); the stored BYTES live to the 24 h TTL and are swept
    at every launch whose session read succeeds and every foreground return (see I11); the residual is bounded by the TTL, ⛔ not by the
    phone's clock (see I11's annotation); a phone switched off and never opened again, and an app held in the foreground for more than 24 h
    with no `AppState` change, are the platform's residuals.

## Tasks / Subtasks

- [x] **Task 0 — preflight, BigDev's answers, the records (NO code before 0.3)** (AC: all) — 0.2 and 0.3 DONE 2026-12-08 (during the validation); 0.1 and 0.4 DONE 2026-12-08 (dev)
  - [x] 0.1 `git fetch origin`; re-verify F1–F26 by FUNCTION at the tip; re-run the number scan over every ref and worktree (decision,
    migration + journal `when`, ledger letter, capability-bar `count`); re-grep `.decision-log.md` from `-562` on for "13.3b" / "13-3b" /
    "field worker". Confirm no new writer of `member_attribution` and no new erasure path. Re-trace QB6's reachability by function (a
    receipt committed with no joining event — F9 [H]) and record it; RULED `-564` Q2 A either way. Confirm erasure still keeps the
    events log, receipts, ledger and identity columns (the `-564` Q1 B line depends on it).
  - [x] 0.2 Put QB1 (i) (confirm — ANSWERED 2026-12-08: *"confirmed."*), QB2 (ASK — ANSWERED: *"QB2 A, QB3-QB5 as recommended"*) and QB3–QB5 (as a set) to BigDev; record each answer VERBATIM in this file (next version),
    with the Names / ACs / Tasks rewritten to the answers in the SAME commit ([[feedback_spec_edits_must_propagate_to_tasks]]) — e.g. QB2
    (B) strikes AC8, Task 2.3 and the QB2 attestation question. QB1 (ii) and QB6 are NOT BigDev's: they were put to the Panel (KD3) and RULED `-564` (Q1 B, Q2 A, Q3 A).
  - [x] 0.3 The author-commit — DONE: `2026-12-08-563`, committed ALONE as `d7ca2f3a` (>= `-563`), committed ALONE, `.decision-log.md` first ([[feedback_governance_commits_precede_implementation]]):
    QB1–QB5 as answered; under QB2 (A), the flag's UN-ATTESTED admission (the `-524` item 1 shape) and the attestation question owed;
    `-554` item 7's first-count label and parent AC9 SUPERSEDED BY NAME ("Used your code", counting people before Submit); `-555`
    consequence 1's "batched" read as bounded concurrency (F5); the parent corrections table by name (the erasure premise, identity before
    Submit, the cursor, the snapshot rule); `-556` consequence 1 answered (F4); KD3's TOLD lines and Panel questions listed as owed. Then
    the records: ledger, this file's status line.
  - [x] 0.4 BigDev reads the Hindi of every NEW `field_worker_app` value before landing ([[user_bigdev_reads_hindi_member_copy]]); the RULED
    lines are NOT drafts — copy them byte for byte from `-555` item 1.
- [x] **Task 1 — migration `0233` and the domain reads** (AC: 1, 3, 4, 5, 9; I1–I4, I9)
  - [x] 1.1 `0233_member-attribution-by-code.sql`: the one `CREATE INDEX` (plain, inside the migrator's transaction — nothing is in
    production); the journal entry by hand (`when` = 1797999780000 unless 0.1 finds a newer one). Never regenerate an applied migration;
    test DDL uses a `pg_temp` clone ([[project_test_only_ddl_use_pg_temp_clone]]). Add the index to the Drizzle schema's index list.
  - [x] 1.2 NEW `packages/domain/src/member-attribution/` (NOT inside `attribution-code/` — F15): `pageAttributedForCode(client, { pariwarId,
    code, cursor, limit })` → `{ lines, nextCursor }` where each line carries `{ attributionId, memberId, nameCiphertext | null (only when
    inside its window), joinedOn, identityStanding, fee, firstContribution }` — `memberId` and the ciphertext NEVER leave the API handler;
    `countAttributedForCode(client, { pariwarId, code })`. Each read first proves its scope with `assertPariwarScopeSet(client) ===
    pariwarId` — NOT `assertTxBoundScope` (module-private to the fenced `attribution-code/`; importing it breaks AC15 — F12).
    Implementation, in THIS order (the window needs `joinedOn`, so the KYC read cannot decide it alone): (1) one keyset query on the index
    (join `members` for the QB1 predicate) → the page's `(attribution_id, member_id, captured_at)`; (2) the first joining event per member
    over the page's ids (`= ANY($ids::uuid[])`; `DISTINCT ON (stream_id) … ORDER BY stream_id, event_version` with `event_type = ANY(…)`,
    `payload->>'from_state' = 'pending-fee'` and `pariwar_id`) → `joinedOn` + which event; (3) the KYC read, passed per-member start dates
    as `unnest($ids::uuid[], $starts::date[])`, returning the two identity columns and the ciphertext ONLY where `today_IST < start +
    make_interval(months => 4)`; (4) receipt existence; (5) unreversed ledger existence. (Or ONE CTE doing the same — never
    decrypt-then-drop, TR3.) `clampLimit` with a non-integer guard first, and clamp even though the gate cannot see a raw `LIMIT` (F12);
    default and max 25. The counts need no window: one statement over all rows for the code.
  - [x] 1.3 The cursor codec: `{ a: <attributionId> }` ONLY, base64url, the `decodeFieldWorkerCursor` strictness (length cap, canonical
    base64url, fatal UTF-8, exact key, lower-case uuid), throwing `FieldWorkerCursorInvalidError` (reuse the class). The page read first
    runs an explicit anchor-EXISTS check restricted to `pariwar_id = $p AND attribution_source = $code` with NO state filter (an erased
    anchor stays valid) and throws the same error when it finds nothing; only then the keyset page on the anchor's `(captured_at,
    attribution_id)` (TR1). A NULL anchor must never reach the row comparison (it would yield an empty 200).
  - [x] 1.4 Domain tests: the window boundaries (QB4) with `today` from the DB; the fee states incl. paid-not-Submitted (`-564` Q2 A); renewal
    events ignored; erasure (both routes): an erased not-Submitted person absent from page and counts, an erased JOINED person present
    with `name: null` inside the window and counted (`-564` Q1 B), zero decrypts for either; a foreign anchor and an erased anchor; the counts equal to a full scan
    of the page function (lockstep, I9); the MANDATORY LOCKSTEP test SQL identity ⇔ `isKycIdentityVerified` over every
    `member_kyc_verification_strength` value × `trusteeVerified` (I9, F7); a SOURCE test that the reads select none of I2's withheld
    columns (`tr`, `utr`, `amount_inr`, `payment_method`, `paid_at`, phone / ID columns), RED against a planted mutant (I8); the EXPLAIN
    proof (AC1).
- [x] **Task 2 — routes, contracts, client** (AC: 2, 6, 7, 8, 9; I2, I6, I7)
  - [x] 2.1 Contracts: `FieldWorkerSelfPersonLine` + `FieldWorkerSelfPeoplePage` (strict, I2) and the querystring schema (`.strict()` on KEYS, but
    `cursor: z.string().optional()` with NO format check — the codec alone decides, so a malformed and a foreign cursor get the same
    `field_worker.cursor_invalid` body, AC2);
    ⭐ *Annotation, 2026-12-08 (code review round 4):* the querystring as BUILT also carries `limit` (1–25, coerced) — V1, accepted by
    BigDev; the `cursor` rule above is unchanged.
    `FieldWorkerSelfHome` + `counts` (strict; `z.object({ usedCode, identityChecked, feePaid, firstContribution }).strict().nullable()`,
    non-negative integers); `name: z.string().nullable()` with NO `.min(1)` (I2); contracts tests incl. the I8 mutants — with every
    required field present in the base object, so an "extra key must fail" leg fails for the extra key and not for a missing one; OpenAPI
    in the 13.3a block; `openapi/v1.yaml` re-emitted (compare with anchors resolved — [[project_openapi_yaml_anchor_renumbering]]).
  - [x] 2.2 `apps/api/src/modules/field-worker-self/`: split into `index.ts` (registration) + a handlers file if it grows; the people
    handler: guard → permission hook → switch (QB2; fail closed) → door read of the code (none ⇒ the empty page, I2) → the anchor check +
    `pageAttributedForCode` in the scope tx → `releaseHookTx` (F13; never touch `request.scopeTx` after) → `withCompensatingAudit` with
    the I7 intent exactly (actor = the worker's user id, `actorRole: 'field_worker'`, the locator naming the released attribution ids, the
    payload hash over `{ cursor, attribution_ids, named }`) and the decrypts in `mutate` (`mapWithConcurrency`, `decryptKycField`, the
    sentinel ⇒ `null`, the whitespace collapse — I5) → the strict page. An error mapper for the module: `FieldWorkerCursorInvalidError` ⇒
    400 `field_worker.cursor_invalid`; `KmsOutageError` (the decrypt deps wrapped by `withKmsOutageClassification`) ⇒ 503
    `field_worker.decrypt_unavailable`; any other decrypt fault ⇒ 500 `field_worker.identity_unreadable` (QB5) — the CODES reused, the
    field-worker classes and messages NOT (they are the field-worker key class's and say "Do not approve"); this row's own messages. Add
    `Cache-Control: no-store` to BOTH `/me` and `/me/members` (the `field-worker` list precedent; 13.3a's `/me` did not — named edit).
    `/me`: counts via `countAttributedForCode` (in the scope tx, BEFORE its existing emit) when the switch is ON; `null` when OFF or the
    flag read throws.
  - [x] 2.3 The switch (QB2 (A) only), in ONE commit: `field_worker_people_list` in `FLAG_DEFAULTS` (`state: 'off'`, `fallbackDefault:
    false`, `owner: 'solo-builder'`, a `deadBy`, a ≤ 512-char description naming Row 64 (b) and the attestation (`-564` Q3 A), `flipAuthority:
    'super_admin'`); `governance_boundary.yaml` — a new `allow` entry `{ kind: member_flow, artifact: field_worker_people_list, rationale,
    adr: Decision 2026-12-08-563 (admission) + Decision 2026-12-08-564 Q3 A (attestation) }` whose rationale says what it toggles, why
    that is safe without a code review, that `member_flow` is the closest fit and itself a governance act (the
    `restoration_discipline_imposition` wording), that it was admitted un-attested-pending by `-563` and ATTESTED by `-564` Q3 A (*"a
    Super Admin turns it on"*), and that a global version is a violation; `count: 7` → `8`; `capability-bar.test.ts` `EXPECTED_BAR_HASH`
    re-pinned ONCE (its comment says how — the flag is not yet built, so the attested rationale goes in at first write). `feature_flag.flip` is held by `pariwar_admin` today
    (`-525`'s consequence for `joining_fee_required`: how its Super-Admin-only rule is enforced was left to BigDev): enforce `flipAuthority: 'super_admin'` the way that flag does — re-read at Task 0.1; the reader beside the handlers in the
    `joining-fee-seam.ts` shape (`deps.serviceDb`, outside the scope tx, context `{ pariwarId }`, a deps test seam); the NEW error
    `ApiError(404, 'field_worker.people_unavailable', …)` and its OpenAPI `errorResponse(...)` (there is no central catalogue). Run the
    `governance-boundary` gate (`scripts/governance-boundary/`) locally — leg (b) must stay green: no flag import inside a governance
    module.
  - [x] 2.4 `createFieldWorkerClient.people(cursor?)` (`URLSearchParams`, the `postingHistory` pattern); `fieldWorkerApi.people`.
  - [x] 2.5 API tests: the AC2–AC9 legs (live DB), the KMS spy (decrypt counts per line class; zero on `/me`), the sink-count pin, the
    locator-length pin, the 503 / 500 decrypt legs, the flag-read-throws leg (fail closed on both routes), the no-code leg, the two-worker
    adversarial test (AC9), the 401 / 403 refusals on the new route (a member token, a FORGED admin session cookie — amended by name 2026-12-08, see the review: no real admin session is minted — a not-active worker — 13.3a's I4
    pattern), and `login-wall.spec.ts` green (the route carries the guard symbol). R13.3a-8's trigger (a client-supplied id reaching the
    audit writer) does not fire here — every id comes from the token and the page; keep it so.
- [x] **Task 3 — the phone: home, people, snapshot** (AC: 10, 11, 12; I11)
  - [x] 3.1 Home: the counts block (`formatCount`), `home.not_a_payment_statement`, the "See the people" button — rendered only while
    `counts !== null` (from data or snapshot); copy the existing button recipe; the header comment's "⛔ anyone else (13-3b)" updated.
    When `/me` answers `counts: null`, clear the people snapshot (I11).
  - [x] 3.2 `lib/field-worker-snapshot.ts`: `FieldWorkerHomeData` gains `counts` (validated field by field: four non-negative integers or
    `null`); a 13.3a-shaped entry (no `counts`) reads as `counts: null`. Its exact-shape pins in `field-worker-snapshot.test.ts` are edited
    BY NAME (AC15).
  - [x] 3.3 NEW `lib/field-worker-people-snapshot.ts`: key `field-worker-people:<id>`, page-1 lines copied field by field (I2's six fields
    only), WRITTEN only on a successful page-1 fetch, 24 h, negative-age and malformed guards (`JSON.parse('null')` ⇒ malformed, cleared),
    every storage call in try/catch; a header naming it PLAINTEXT MMKV; `readFieldWorkerPeopleSnapshot(id, now = new Date())` returns
    the lines with `name` set to `null` unless `todayInIst(new Date(writtenAt)) === todayInIst(now)` — import `todayInIst` from
    `lib/peer-request.ts` (do NOT re-implement it with `Intl`) — the rule lives in the READER, so no caller can skip it, and the screen
    calls the reader at render (not once in `useState`) so an open screen drops names at IST midnight. Clear it in `forgetWorker` (all
    four sites), on a 404 `people_unavailable`, and on `counts: null`; extend `worker-session-context.test.ts`.
  - [x] 3.4 `app/(field-worker)/field-worker/people.tsx` per AC11 and AC12 + a labelled back affordance to the home (`router.back()`,
    falling back to `router.replace('/(field-worker)/field-worker')` — never `'/'`); `useSafeAreaInsets` padding; a date formatter module
    beside the snapshot (`timeZone: 'UTC'` for the date-only `joinedOn`; no inline locale in the screen); step row rendered like
    `StatusPill` (icon + text + one accessibility label per step, not colour-only, token colours); the offline view only with no live
    pages; a Show-more failure keeps the pages; the 404 view (`people.unavailable`). Note the cost: each visit re-fetches page 1
    (`gcTime: 0` drops pages on `router.back()`), and "Try again" via `refetch()` re-fetches EVERY loaded page — one audit line and up to
    25 decrypts each; prefer resetting to page 1 on a retry from a failed page 1.
  - [x] 3.5 `microcopy.yaml` `code_globs`: add `people.tsx`, `lib/field-worker-people-snapshot.ts` and any new component / formatter file
    BY NAME (F25).
- [x] **Task 4 — the refusal latch (R13.3a-5)** (AC: 13)
  - [x] 4.1 Make a stale not-active signal a no-op, REQUIRED shape: `raiseWorkerNotActive` takes the `sessionEpoch` its caller captured
    at the START of the call (`workerCall`; the refresh at `worker-session.ts` already captures one) and does NOTHING — no
    `clearWorkerSession`, no notice — when the epoch has moved (the `refreshWorkerAccessToken` pattern; `sessionEpoch` is a module-private
    `let`, so expose it by a named getter, e.g. `currentWorkerSessionEpoch()`, or pass the epoch through). This alone meets both AC13
    clauses: a second 403 after the first cleared the session finds the epoch moved; a late 403 from an old worker cannot clear a NEW
    worker's session. A "latch only while a session is loaded" guard (`workerIdRef.current !== null`) is NOT enough on its own — a new
    worker is loaded, so the old worker's late 403 would forget them. Do NOT move the clear to "Back" instead of mount — a late 403 after
    Back would re-latch. The
    AC13 tests in `worker-session-context.test.ts` (the real provider); `root-guard-worker.test.ts` only if the guard changes;
    `link-target.test.ts`'s pinned guard strings updated only if the guard text changes (named).
- [x] **Task 5 — copy** (AC: 10, 11, 14)
  - [x] 5.1 `field_worker_app.json` EN + HI, flat dotted snake_case (F25): `home.counts_used_code` (*"Used your code"*),
    `home.counts_identity_checked`, `home.counts_fee_paid`, `home.counts_first_contribution`, `home.not_a_payment_statement` (*"This is
    not a payment statement."*), `home.people` (*"See the people"*), `people.title`, `people.back`, `people.not_joined` (*"Has not finished
    joining"*), `people.joined_on` (*"Joined {date}"* — single-brace), the SEVEN RULED strings, each a WHOLE string (identity: *"Identity
    checked: yes"* / *"Identity checked: not yet"*, HI *"पहचान की जाँच: हो गई"* / *"पहचान की जाँच: अभी नहीं"*; fee: the three fee states; first
    contribution: *"First contribution: made"* / *"First contribution: not yet"*, HI *"पहला योगदान: हो गया"* / *"पहला योगदान: अभी नहीं"* —
    the split of the ruled "yes / not yet" pairs is recorded in the author-commit), `people.empty`, `people.more`, `people.offline`,
    `people.more_offline`, `people.unavailable`, `people.last_updated`. Hindi drafts for the NEW (unruled) keys go to BigDev (Task 0.4) —
    no "not counted" tone, no Devanagari digits (F25); the RULED Hindi is copied byte for byte from the log (जाँच = U+091C U+093E U+0901 U+091A)
    and PINNED by code points in `catalog-registration.test.ts` (the `refused.line` pattern; build the expected strings with
    `String.fromCharCode` — TR13). ⚠ None contains "report" / "receipt" / "invoice" / "passbook" or a member-only term.
- [x] **Task 6 — gates and tests** (AC: 14, 15)
  - [x] 6.1 Render tests (the `field-worker-screens-render.test.ts` pattern — REAL `t`, real `LocaleProvider`): home with / without counts;
    people: named, unnamed, not-joined, each fee state, empty, loading, error, offline (names shown same IST day, hidden next day — and
    dropped on an OPEN screen when IST midnight passes), Show more, a Show-more failure keeping the pages, the 404 unavailable view; each
    state's announcement (`waitFor` it — [[project_mobile_announce_after_heading_race]]); Hindi run. jsdom cannot prove focus — the device
    pass does ([[project_jsdom_disabled_button_keeps_focus]]).
  - [x] 6.2 Snapshot unit tests (both modules), including the midnight crossing for I11 (IST, not the device zone), `JSON.parse('null')`,
    the 13.3a-shaped home entry, and the clear-on-404 / clear-on-`counts: null` legs; a test that the people query is NOT dehydrated
    (`PEER_REQUEST_DEHYDRATE_OPTIONS.shouldDehydrateQuery` false for it — TR9).
  - [x] 6.3 The fence and the door pin unchanged; `microcopy`; `catalog-registration`; `app-link-route-map`; `login-wall`;
    `domain-accessor-invariants`; `governance-boundary` (both legs) + `capability-bar.test.ts` (QB2 (A)); friction budget (hand-format — [[project_prettier_not_enforced]]); typed routes generated and `tsc` run
    with and without `.expo/types` ([[project_mobile_typed_routes_worktree]]); the API `tsc` at its 4 GB heap (`--force` to measure).
  - [x] 6.4 I10 (AC14): `ROW_FILES` + `packages/domain/src/member-attribution/`; the NEW English JSON scan in `packages/i18n/tests/` (keys
    of both locales + EN values, one allow-listed key, its header naming why HI values are not scanned); the mobile render scan given a
    non-null counts fixture, the allowed line asserted exactly once then stripped, and the same scan over `people.tsx` with all three fee
    states.
  - [x] 6.5 `ci:local` on a FRESH PostgreSQL 16.16 container; record every attempt ([[project_live_db_test_gotchas]],
    [[project_ci_flakes_seen_2026_12_02]]).
- [x] **Task 7 — device pass (run it yourself, record per screen — [[feedback_run_emulator_pass_without_asking]])** (AC: 10–13)
  - [x] 7.1 Rebuild the debug APK first if the native tree is stale. Data (F26 — no dev seed): register and approve a worker through the
    real routes (the 13.3a recipe), sign people up with the worker's code through the member app, and add by SQL on the throwaway DB only:
    a `member_attribution` row with `captured_at` more than 4 months back and no joining event, a back-dated joining event, and enough rows
    for "Show more" (> 25). The switch ON = walk the flag `off → canary → rollout → full` for the seed Pariwar on admin
    `/p/$pariwarId/feature-flags` as a super_admin (rationale mandatory); OFF = `rolled_back`. API with `MEMBER_ACCESS_TTL_MS=120000` so a
    401 refresh lands mid-list. Pixel_9 AVD, Hindi, TalkBack:
    sign in as a worker → home with counts and the not-a-payment line → See the people → a named line, a not-joined line, a line past its
    window, an erased joined person's line (no name — erase through the real route on the throwaway DB) → Show more (and a Show more with the API frozen — pages kept) → offline cold start (twice) → the next IST day offline (names
    gone) → a suspended worker with both queries in flight (the refused screen once; Back stays on login) → sign-out clears both
    snapshots. Then the switch `rolled_back`: no counts, no button, the people snapshot cleared, the unavailable view if opened. Maximum font
    size; 360 dp by `wm size` / `wm density` (reset after). TalkBack text via TAB / D-pad focus with TTS off; announcements proved with
    `uiautomator events` ([[project_installed_debug_apk_cannot_reach_metro]], [[project_talkback_drops_identical_announcement]]).
- [x] **Task 8 — records at landing** (AC: 16)
  - [x] 8.1 Written AFTER the fast-forward (the 13.3a precedent): the AC16 lines; row `review` → `done`.
    ⭐ *Done 2026-12-08, after the fast-forward (PR #381, `da325d0e..9021153c`):* `epics.md` dated line under 13.3b (built; the
    variances by name); `deferred-work.md` 13.2 D2 and R13.3a-5 CLOSED in their own words ("Closed by `9021153c`"), plus a landing
    section (13.3b-F-R4-1, 13.3b-CI1); roster Row 64 — (d) `13-3b` landed, the switch's walk to `full` as the go-live step (after (b) and
    (e); the attestation is given, `-564` Q3 A), the I12 installed-client premise; Row 53 a dated OBSERVATION written from AC16's
    annotation, with Android backup (`allowBackup` unset) named as unexamined; row `review` → `done`; ledger `2026-12-08l`.

### Review Findings

**2026-12-08 — bmad-code-review (Blind Hunter + Edge Case Hunter + Acceptance Auditor), one pass over the code slice (50 files, 4,369 diff lines; `openapi/v1.yaml`, the records and `docs/` left out), HEAD `d5b993fa`, baseline `4b707426`.** Three layers, all read-only, run in parallel; the worktree was clean before and after. 24 numbered raw findings (Blind 10, Edge 8, Auditor 6) plus the Auditor's two nits. After merging duplicates and reading the code at each location: 0 `decision-needed`, 8 `patch`, 1 `defer`, 6 dismissed. No HIGH.

The Panel-routing gate (template section 0) was applied to every finding. None turns on what the Trust discloses about a person, what it owes a member, a legal basis, or two ratified clauses that conflict; the Auditor raised no Panel question either. Every patch below is an implementation or test matter: it changes no line a person sees and nothing the ruled text (`-555`, `-556`, `-563`, `-564`) says.

**Dismissed (6) — recorded so they are not re-found:** (1) *"the people list ignores the code's allocation time (13.2 I7), so an earlier capture is attributed to the current holder"* — no such row can exist: the allocator never hands out a code any member already typed in the Pariwar (`allocate.ts` AT4), a code is permanent and never reassigned (`field_worker_attribution_codes` I2/I3), 3.15's capture resolves the code AS OF the capture, and F4 records that no pre-3.15 row is in production; the integration seed backdates `captured_at` only because the trigger restamps `allocated_at`. (2) *`/me` 500s on a code-less worker while `/me/members` answers an empty page* — I2 rules both (a missing code on `/me` is an invariant breach; the people page is empty). (3) *fail-closed 404 / `counts: null` on an unreadable switch clears the offline copy and shows "not available yet"* — QB2 (A) and I11 rule exactly this; the resolver DOES fire the `lookup_error` observer before rethrowing (`resolveFlagAudited`), so the failure is traced (at debug, the `joining_fee_required` seam's precedent). (4) *a whitespace-only stored name yields `name: ''`* — unreachable through the app: the KYC name is `EnglishScriptName` (`trim().min(1)` + a letters regex); the contract allows `''` on purpose (a stored empty name must not 500). (5) *QB5 (A): one unreadable name fails the page; the error log carries a class name, not a row* — ruled; ⛔ a member id in a log line is I-forbidden. (6) *the strict `/me` schema rejects `counts` on an installed 13.3a client* — I12's recorded premise (nothing is in production).

- [x] [Review][Patch] **MEDIUM** — A failing counts query takes down the worker's whole home, including their own code. `GET /me` guards only the SWITCH read; `countAttributedForCode` is awaited bare inside the scope transaction. Any error in that one statement (a statement or lock timeout — it runs a correlated `members` subplan, a `LATERAL` over `events_log` and two `EXISTS` per row, uncached, on every home open — a missing grant, `AttributedPeopleScopeMismatchError`) answers 500 with no `code`, AND leaves the transaction at 25P02. On the phone a 500 is `failed`, not `offline`, so `shown` has no snapshot fallback: the worker cannot see or Share their code — 13.3a's core function — because of an optional, flag-gated aggregate. Fix: run the counts under a SAVEPOINT (the catch is the fix; the SAVEPOINT keeps an ABORTED transaction from poisoning a later statement — ⚠ corrected at apply: this finding first said the emit and the commit after the counts would fail, and they do not — `/me` runs nothing on the transaction after the counts, its emit goes to a sink, and the commit of an aborted transaction is a plain rollback; see the APPLIED note), release on success, roll back to it on error, log it with `request.log.error` (⛔ a code, ⛔ a member id) and answer `counts: null` — the phone then clears the people copy, which is I11's already-ruled reading of `null`. Test: a counts statement that throws ⇒ 200 with `district` and `code`, `counts: null`, the emit still written, a logged error; and the transaction still commits. Code read; Blind + Edge. [`apps/api/src/modules/field-worker-self/index.ts:54-56`] ⭐ APPLIED 2026-12-08, TWO ROUNDS: `people-counts.ts` `peopleCountsOrNull` — SAVEPOINT; a 5 s BUDGET as `statement_timeout` local to it (`set_config(…, true)`: nothing in the request path bounds a statement — no global `statement_timeout`, no pool `query_timeout` — so a slow count that never throws would have held `/me` past the phone's 15 s timeout just the same; found by round 2); the read; `ROLLBACK TO` on the success path (it reverts the budget — `RELEASE` alone would leave it set) and then `RELEASE`; on the failure path `ROLLBACK TO` alone (the savepoint stays until the transaction ends). Round 3: the success-path cleanup is OUTSIDE the `try` (a cleanup failure is not a counts failure — it neither logs one nor throws valid counts away); the budget is never LOOSER than a cap already in force (the smaller of the two; an existing 0 yields) and is validated (a positive integer, a `RangeError` before any SQL). A DATABASE failure — an error with a database error's SHAPE, a SQLSTATE `code` AND a `severity` (round 2: the first version matched any five-character code, so a Node `EPIPE` read as a database error) — ⇒ ONE `request.log.error` line (class and SQLSTATE only), written BEFORE the `ROLLBACK TO` (round 2: a dead connection used to lose the line), then `counts: null`. Every class degrades on purpose, a missing grant or table included (the alternative is a 500 on every worker's home; the log line is the loudness). NOT swallowed: `AttributedPeopleScopeMismatchError`, a `TypeError`, a Node errno, a non-Error. `GET /me` calls it; new OPTIONAL test seam `deps.fieldWorkerPeopleCountsRead` (`context.ts`, `_setup.ts`). Tests: `field-worker-people-counts.test.ts` (the SQL order on both paths; the budget value and a narrower one; log-before-rollback with a throwing `ROLLBACK TO`; the rethrow legs incl. `EPIPE` and a SQLSTATE-shaped code without a severity; a source pin that `/me` uses the guard); LIVE, route level (a real `SELECT 1 / 0` ⇒ 200, the district AND the code, `counts: null`, the emit written, one parsed log line holding only the class and `22012`, the next home healthy); LIVE, helper level on a real transaction (a failed statement leaves it USABLE — `SELECT 1` on the same client — RED without `ROLLBACK TO`; a `pg_sleep(30)` read is cancelled at its 150 ms budget with `57014`; the budget does not outlive the call on either path). Mutants killed: bare count, no `ROLLBACK TO`, no budget, success path without the revert, a loose SQLSTATE test, the log after the rollback, the cleanup back inside the `try`, a budget that overrides a stricter cap, an unvalidated budget. ⚠ CORRECTED: this finding first said the aborted transaction would make the emit and the commit fail; they do not (nothing in `/me` queries after the counts, the emit goes to a sink, the commit of an aborted transaction is a rollback) — the catch is the fix, the SAVEPOINT is defence in depth, and only the helper-level live leg can tell its rollback apart. Accepted trade (AC7 annotation): the phone reads this `null` as "off".
- [x] [Review][Patch] **MEDIUM** — The people copy's "at most 24 hours" holds only if the page is opened offline again; names can sit in plaintext MMKV indefinitely. The 24 h TTL is enforced only inside `readFieldWorkerPeopleSnapshot`, whose one caller (`people.tsx`) runs only when that screen is OFFLINE with no live pages. A worker who opens the list online (which WRITES the names) and never opens it offline again, and does not sign out, keeps the names until MMKV is cleared — nothing else reads or purges the key (the home clears it only when `/me` answers `counts: null`); `forgetWorker(null)` (a lost session with no id) clears nothing either. The module header's "for at most 24 hours" and roster Row 53's observation are therefore overstated for exactly the data the Panel was most careful about. Fix: purge an expired copy where the app always passes — the home's mount (it already reads its own snapshot; call the reader, or a small `purgeExpiredFieldWorkerPeopleSnapshot`) — and, if `SyncStorage` can list keys, sweep every `field-worker-people:*` older than the TTL at the same point so the orphaned-id case is covered; correct the header wording to what the code does; a test that an old copy is gone after the home mounts without the people page opening. Code read; Blind + Edge. [`apps/mobile/lib/field-worker-people-snapshot.ts:89`, `apps/mobile/app/(field-worker)/field-worker/index.tsx`, `apps/mobile/lib/worker-session-context.tsx` `forgetWorker`] ⭐ APPLIED 2026-12-08, TWO ROUNDS: `purgeStaleFieldWorkerPeopleSnapshots(fieldWorkerId, now, storage)` reads every held copy (the reader removes an expired, future-dated or malformed one) and keeps what is fresh; it finds copies of worker ids the phone has forgotten through a new `getAllKeys` on `mmkvStorage` (optional on the `KeyedStorage` seam; the REAL adapter is pinned by `mmkv-storage-keys.test.ts`, round 2 — every other test mocks `lib/mmkv`). Round 1 called it from the worker's HOME mount and called that "where the app always passes"; round 2 found that false (a phone with no session never mounts the home; a process the OS keeps alive never remounts it). Now: the worker session PROVIDER (always mounted) sweeps at every LAUNCH whose session read succeeds (no session ⇒ `clearAllFieldWorkerPeopleSnapshots` — no copy has an owner, unless a sign-in finished while the read was pending: the ref is consulted; a session ⇒ purge what has aged out, any id; the sweep removes only what is aged out or malformed — ⛔ a copy that merely looks future-dated, round 3) and at every return to the FOREGROUND (`lib/app-foreground.ts`, one seam over `AppState`, with its OWN test of the real seam — `app-foreground.test.ts`, round 3: every other test mocks it); a SIGN-IN keeps only the incoming worker's own copy (`clearOtherFieldWorkerPeopleSnapshots`); `forgetWorker(null)` — a call that found no session — clears every copy; the home's mount purges too. The module header and the I11 annotation say what the code does. Tests: `field-worker-people-snapshot.test.ts` (purge / clear-all / clear-other / no key listing / a throwing storage), `worker-session-context.test.ts` (launch with no session, launch with a session, foreground + listener removed on unmount, sign-in, a lost session with no id), `field-worker-screens-render.test.ts` (the home's mount), `mmkv-storage-keys.test.ts` — each RED with its fix removed. Roster Row 53's 2026-12-06 observation still says "24 hours, plaintext MMKV" — a record of what was ruled, left as it is. ⚠ Device: not re-run. Residual (the platform's): a phone switched off and never opened again.
- [x] [Review][Patch] **MEDIUM** — AC5 / AC6 name legs the suite does not have, and a test title that claims one it lacks (checklist family 10 — REAL GAP, same ladder as an AC violation). (a) AC5 asks for "legs for BOTH erasure routes, `withdrawn` and a `terminated` overlay" and for "a withdrawn / terminated / deceased member is listed": the domain test is titled "…withdrawn / terminated-overlay members listed" but seeds only `state: 'withdrawn'`; no terminated overlay and no deceased member is seeded anywhere in the diff. (b) Both `erase()` helpers (`read.spec.ts`, `field-worker-people.spec.ts`) set `members.state = 'anonymized'` by hand, so F6's "`state = 'anonymized'` covers both routes" is read from `member/rtbf-legality.ts`, never exercised (the device pass staged erasure by SQL too — V4). (c) I5's "the deceased line's name is the stored name, not a shielded form" is pinned by nothing: a later `resolveMemberFacingDeceasedName` in `people.ts` would show "First L." for a deceased member and leave every test green. (d) AC6's "a sentinel decrypt yields `name: null`, not a failure" has no test: erased people are `state = 'anonymized'`, so the SQL withholds their ciphertext and `displayName`'s `ANONYMIZED_SENTINEL` branch is never reached; deleting it passes the suite, and the erasure race it exists for would put "[anonymized]" on a worker's screen. Fix: seed a terminated-overlay member and a deceased member (assert the stored name whole); a leg with a NOT-`anonymized` member whose KYC name is the encrypted sentinel, inside its window (⇒ `name: null`, 200, one decrypt); drive at least one erasure through `anonymizeMember` + the projector, or retitle the test and record in the story that the routes are asserted, not exercised (family 10, closure honesty). Code read; Auditor. [`packages/domain/tests/integration/member-attribution/read.spec.ts:275`, `apps/api/tests/integration/field-worker-people.spec.ts:202`, `apps/api/src/modules/field-worker-self/people.ts:82`] ⭐ APPLIED 2026-12-08, TWO ROUNDS: (a) `erase()` in BOTH specs takes the state from the REAL reducer (`memberStateMachine.step(from, 'member.rtbf_anonymized')`, asserted `anonymized`) — `from` is `withdrawn` (the member's own request) or `lock-in` under a TERMINATED overlay (a `member.moderation.terminated` event on the member's stream). ⚠ Round 2: the reducer is unconditional (legality lives in `resolveRtbfLegality`), so the two calls are the SAME transition and the seeded overlay event is read by nothing in this route — the routes are asserted AT THE STATE LEVEL, `anonymizeMember` and the legality predicate are NOT exercised (family 10, closure honesty), and the titles and comments now say so. The reducer's own totality test (`tests/member/state.test.ts`) is the proof of F6's "both routes". The overlay leg guards only the regression "someone makes the read hide a terminated member". (b) NEW domain leg `AC5 (review)`. (c) NEW API leg `AC5 / AC6 / I5 (review)`: a Pariwar in `shielded_name` mode and a member with a STANDING death report (`fileClaim`, the shared 6.38 fixture) shows `Dev Kumari Devi` whole, ⛔ "Dev K."; a terminated-overlay and a withdrawn member listed with their stored names; both erased members nameless and never decrypted (KMS spy 4 of 6); (d) a name that is still the `[anonymized]` sentinel on a member whose state is NOT `anonymized` ⇒ `name: null`, 200, one decrypt. Plus `field-worker-people-name-whole.test.ts` (round 2: it also scans the domain read, forbids the presentation table and the claims table by name, and its comment stripper no longer hides what follows a `//` inside a string): a source pin that the people code imports or calls no presentation / death resolver — a NAME scan, so the live leg is the backstop. Mutants: removing the sentinel branch, a first-name-last-initial transform, importing a resolver — each RED. ⚠ NOT done (AC5 annotation): a leg driving a REAL erasure (`anonymizeMember` + the projector) — owed, `deferred-work.md` 13.3b-CR-O2. The domain integration spec (13 tests, incl. `AC5 (review)`) and the API integration specs ran green against a fresh PostgreSQL 16.16 container.
- [x] [Review][Patch] **LOW** — I11's clock: the open screen judges the offline copy against a FROZEN `now`, and the recorded skew residual understates itself. (a) `people.tsx` holds `now` in state and re-sets it only from one `setTimeout` of up to 24 h; the reader and `formatUpdatedAt` use that value, so a phone that sleeps or is backgrounded across IST midnight, and a "Try again" pressed after, keep rendering names into the next IST day (bounded by the 24 h TTL); there is no foreground re-sync. Fix: read `new Date()` at render for the reader call (keep the timer only as the re-render trigger) and re-render on `AppState` `active`. (b) The code header, I11 and the story say a skewed phone clock shows a name "up to the skew past the server's midnight". The reader compares the phone's IST day at WRITE with the phone's IST day NOW, while the server's window ends at the SERVER's midnight: a phone only one minute ahead that saves page 1 in the last minute before the server's midnight stamps the copy with the next day, and the names then stay until the phone's NEXT midnight, about a day past the server's window, bounded by the TTL — the residual is the TTL, not the skew. Correct the two statements (code header, story I11) by a dated annotation; `-564`'s own "Not covered" text is the Panel's and stays untouched (a different residual — an erasure after the copy was saved). Test: the screen at IST 23:59 → past midnight with a stale state, names gone on the next render. Code read; Blind + Edge + Auditor. [`apps/mobile/app/(field-worker)/field-worker/people.tsx:122-157`, `apps/mobile/lib/field-worker-people-snapshot.ts:128`] ⭐ APPLIED 2026-12-08: `people.tsx` — (a) `const now = new Date()` READ AT RENDER (⛔ state); `tick` asks for a fresh render at the next IST midnight (re-armed from the REAL clock each time) and on `AppState` `active`. (b) The code header and the I11 annotation now say the residual is the TTL, not the skew (see the annotation under I11; `-564`'s own "Not covered" is untouched). Tests: two NEW offline legs with only `Date` faked (a stale screen after a "sleep" past midnight judged on "Try again"; the foreground event re-judges, and the listener is removed on unmount) plus the existing midnight leg — each RED with the clock back in state / the AppState handler broken.
- [x] [Review][Patch] **LOW** — "Show more" failure states: a repeated failure is not announced, and a 404 `people_unavailable` on a later page is read as "More could not be loaded". (a) `moreFailed` (`isFetchNextPageError`) is the announce key; while a retry is in flight the observer keeps its error status, so a SECOND failed retry does not toggle it and the effect does not re-run — the screen reader hears nothing the second time (checklist 13 (d)). Verified by reading `@tanstack/query-core` 5.101.0 (the installed copy): `fetchState` resets `status` only when there is no data, so a retry keeps `status: 'error'`; `isFetchNextPageError = isError && fetchDirection === 'forward'` stays true through the retry; `errorUpdateCount` increments on every failure. The fix is to key the announce on `people.errorUpdateCount` (with a test on a real `QueryClient`: fail, retry, fail again ⇒ two announcements). (b) `unavailable` requires `pages === undefined`, so a switch turned off while the list is open answers the next "Show more" with 404, which lands in `moreFailed` ("More could not be loaded. Please try again.") and a Retry that can never succeed; the loaded names stay up and the copy is not cleared until the next `/me`. Fix: treat `404 field_worker.people_unavailable` from ANY page as `unavailable` (clear the copy, hide the list) — the ruled reading of "switch off ⇒ no names". Code read; Blind + Edge. [`apps/mobile/app/(field-worker)/field-worker/people.tsx:148,158,171-173`] ⭐ APPLIED 2026-12-08, TWO ROUNDS: `people.tsx` — (a) the "Show more" failure announcement is keyed on a counter of the ATTEMPTS THAT FAILED, incremented where the worker pressed (round 2: round 1 keyed it on TanStack's `errorUpdateCount`, which is cumulative — a later background refetch failing would have re-announced a state nobody changed); (b) `unavailable` no longer requires `pages === undefined`: a 404 `field_worker.people_unavailable` on ANY page is the neutral line, the list is withdrawn (also the Show-more button, the empty line and the "could not load more" line), the copy is cleared and it is announced. Accepted trade (round 2): the server answers the SAME 404 for an unreadable switch (fail closed, QB2), so a blip on a later page withdraws the loaded list with no Retry — the way back and opening the page again is the retry, as it already is for page 1. Tests: a second failed retry is announced (RED keyed on `moreFailed` only); a 404 on page 2 ⇒ unavailable, no list, no "more could not be loaded" (RED with the page-1 restriction). ⚠ Not applied: a 400 `field_worker.cursor_invalid` on a later page — unreachable today (an erased anchor stays valid; rows are soft-deleted).
- [x] [Review][Patch] **LOW** — Checklist 13 (a): the home's four count rows carry `accessible` but nothing pins it, and nothing attests them on a device. The code is right; the jsdom tamagui mock ignores `accessible`, so the render test (`getByLabelText`) passes without it, the people row got a source pin (`field-worker-people-route.test.ts`), the counts rows did not, and the TalkBack walk (F-TB1, V6) covered the people page only. Dropping `accessible` would silence the four counts to a screen reader with every test green — the un-mechanized half of family 13. Fix: a source pin over the count row (`accessible` + `accessibilityLabel`), and add the home counts to the device pass's TalkBack legs (record it as owed if no device is at hand). Code read; Auditor. [`apps/mobile/app/(field-worker)/field-worker/index.tsx:166-180`] ⭐ APPLIED 2026-12-08: `field-worker-people-route.test.ts` — a source pin over the count row: ONE row template, ONE `accessible` unit with `accessibilityLabel={\`${t(key)}: ${formatCount(n)}\`}`, nothing inside it a second unit (RED with `accessible` removed). ⚠ STILL OWED, recorded in `deferred-work.md` (13.3b-CR-O1): the home counts have not been walked with TalkBack on the device (F-TB1 and V6 covered the people page).
- [x] [Review][Patch] **LOW** — I10 / AC14: a mobile test id contains "payment". `testID="field-worker-not-a-payment-statement"` (home) and the render test that queries it; I10 lists "test id" among the places no money word may appear, with exactly ONE allow-listed item (the copy key `home.not_a_payment_statement`); no scan reads test ids, so this is a by-hand miss ("review by hand" is AC14's own wording). Rename to a money-free id (e.g. `field-worker-counts-note`) in both files. Code read; Auditor. [`apps/mobile/app/(field-worker)/field-worker/index.tsx:185`, `apps/mobile/tests/unit/field-worker-screens-render.test.ts:467,479`] ⭐ APPLIED 2026-12-08: the test id is now `field-worker-counts-note` (the home and `field-worker-screens-render.test.ts`); the allow-listed item stays the copy key `home.not_a_payment_statement`. No scan reads test ids — by hand.
- [x] [Review][Patch] **LOW** — Test and comment hygiene (five small items). (a) "the joined day is the CALENDAR day sent (formatted as UTC…)" sets no timezone: on a UTC runner, or an IST laptop (ahead of UTC), removing `timeZone: 'UTC'` from `formatJoinedOn` still passes — it bites only on a phone BEHIND UTC; and `/1 January 2026/` also matches "11 January 2026", `/1 December 2026/` "21 December 2026", and `/1 .*2026|December 2026|दिसंबर 2026/` almost any 2026 date: anchor the regexes and assert the `timeZone` option (spy on `toLocaleDateString`) or run that leg under a behind-UTC `TZ`. (b) Task 2.5 is ticked with "a member token, an admin cookie, a not-active worker" refusals on the new route; the spec has the member-token, no-token, garbage-token and suspended legs but no admin-cookie leg (a cookie is not a bearer, so it is the no-token path by construction — add the leg or amend the Task by name). (c) The people render test's header still says "each step one labelled unit", which V6 superseded (one labelled unit per ROW). (d) `ATTRIBUTED_CURSOR_MAX_LENGTH`'s comment says a server-built cursor is 56 characters; `{"a":"<uuid>"}` is 44 bytes, 59 base64url characters (the 128 cap is unaffected). (e) `requestPayloadHash` includes `limit`, which I7's `{cursor, attribution_ids, named}` does not — a consequence of the accepted V1; amend I7 by name so the next reader does not take it for drift. Code read; Blind + Auditor. [`apps/mobile/tests/unit/field-worker-people-render.test.ts:6,126,166-170,281`, `apps/api/tests/integration/field-worker-people.spec.ts:520`, `packages/domain/src/member-attribution/cursor.ts:18`, `apps/api/src/modules/field-worker-self/people.ts:128`] ⭐ APPLIED 2026-12-08: (a) the calendar-day test now asserts the `timeZone: 'UTC'` OPTION (a spy on `toLocaleDateString` — RED with it removed on any runner) and the date regexes are anchored (`(^|\D)1 December 2026`, per locale); (b) the refusals leg gains a FORGED admin session cookie (`twt_admin_sid`) with no bearer and with a garbage bearer ⇒ 401 — ⚠ a forged value, NOT a minted admin session: the guard reads the bearer only, which is the property under test, but a guard that wrongly honoured a REAL admin session would still pass it; Task 2.5 is amended by name (a real admin session needs the session store and a signed cookie; the AC2 leg of the sign-in spec proves a worker token opens no admin route); (c) the people render test's header says "each ROW one labelled unit (V6)"; (d) the cursor comment says 59 characters (44 bytes of JSON); (e) I7 carries a dated annotation that `limit` is in the payload hash (V1); round 2: the seeded terminated event takes the next free `event_version`, the live log assertion parses the line, and the F-TB1 comment sits above its own test.
- [x] [Review][Defer] The switch seam trusts `decision.enabled` and ignores WHICH version resolved it (global vs Pariwar) [`apps/api/src/modules/field-worker-self/people-switch.ts:44`] — deferred, pre-existing pattern: the governance entry's rule (b) says a GLOBAL version in any state but `off` / `rolled_back` is a governance violation, but only rule (a) (the Super Admin gate) is "ENFORCED IN CODE"; the `joining_fee_required` seam (3.17) reads `enabled` the same way, so one global flip would show names in every Pariwar here exactly as it would flip the fee there. Real but shared — change both seams together (a non-`pariwar` `source` reads as off) or leave rule (b) a process rule; ⛔ not a 13.3b-only patch. One-line reason for BigDev to confirm or overrule: it mirrors a ratified precedent and rule (b) is not claimed as code-enforced.

**Round 2 — the three layers over the PATCH diff (2026-12-08, 1,220 lines over HEAD `d5b993fa`; Blind, Edge, Auditor, read-only, tree clean before and after).** The first round's patches were reviewed before any commit ([[feedback_review_the_fix_diff_before_commit]]). No HIGH. Every finding was real or arguable; dispositions:
- **Fixed (and now in the APPLIED notes above):** the purge ran only where the HOME mounts, so a phone with no session, and a process the OS keeps alive, were never swept — the PROVIDER now sweeps at every launch, every foreground return and every sign-in (Blind + Edge + Auditor F1, MEDIUM); the counts statement had no time budget, so a slow plan hung `/me` — a 5 s local `statement_timeout` under the SAVEPOINT (Blind + Edge); the SQLSTATE test admitted five-character Node errnos (`EPIPE`) — now a SQLSTATE `code` AND a `severity`; a failing `ROLLBACK TO` lost the log line — logged first (Blind + Edge + Auditor F5); the live counts test's title claimed "the transaction usable" it could not show — retitled, and a helper-level LIVE leg now proves it on a real aborted transaction (Auditor F2); the "both erasure routes" legs were claimed as more than the reducer-level assertion they are — titles and comments now say so (Blind + Auditor F4); the Show-more announcement keyed on a cumulative counter — now on the attempts that failed; the I5 pin's scope and wording; the live log assertion; the seeded event version; a nested-`XStack` hole in the count-row pin; a cursor comment; the real `getAllKeys` wiring had no test.
- **Accepted, recorded (not fixed):** a counts failure reads on the phone as "the list is off" and clears the offline people copy (AC7 annotation — the alternative was a 500 hiding the worker's code); a 404 `people_unavailable` on a later page withdraws the loaded list even when it came from an unreadable switch (the same 404 the server gives for both, QB2 — the way back is the retry); the admin-cookie leg is a forged cookie (Task 2.5 amended by name); degrading EVERY database error class, a missing grant or table included, is deliberate (the log is the loudness).
- **Owed (not a deferral of a defect — a verification):** `deferred-work.md` 13.3b-CR-O1 — a device pass for the home counts' TalkBack walk and for the people screen after these patches.
- **Carry-forward, not a Panel question:** KD3's already-owed TOLD line "the phone's same-day residual (I11)" is to be drafted from the CORRECTED statement (the residual is the 24 h TTL, not the skew — see the I11 annotation).

**Round 3 — the three layers over the round-2 diff (2026-12-08, 1,581 lines; tree clean before and after).** No HIGH; two MEDIUM (both the Auditor's), the rest LOW; no Panel question.
- **Fixed:** the foreground seam was tested only through a mock — `app-foreground.test.ts` now runs the real seam (MEDIUM); the I11 annotation named the wrong CAUSE (a skewed phone) — it is now "any stamp past the server's midnight: latency, a slow decrypt, a render delay or a skewed clock; a correct clock is enough" (MEDIUM); the success-path cleanup sat inside the counts `try` — moved out; the budget could LOOSEN a stricter cap and was unvalidated — it is now the smaller of the two, validated; the launch sweep ran outside the `active` guard and ignored a sign-in that finished meanwhile — inside the guard, consulting the ref (a slow-keychain leg pins it); the sweep deleted a copy that merely looked future-dated (a clock that stepped back after a reboot) — it no longer does; the foreground leg could not tell the ref from `null` — a non-listing-storage leg pins the id; the I5 scan had a hand-kept file list and a comment-stripper with an order bug — it scans every `.ts` in the module and strips in one pass; four comments still carried the sentence found wrong in round 2; AC5 / AC12 / AC16 / AC7 / I11 annotations; the "SAVEPOINT" comment on the `context.ts` seam.
- **Accepted, recorded:** a count too slow for the 5 s budget hides the counts, "See the people" and the offline copy on every open (AC7 annotation; unmeasured — 13.3b-CR-O3); a real erasure leg is not done (13.3b-CR-O2); the IST-day rule is a display rule and the bytes live to the TTL (header, I11); an always-foregrounded app is not swept until its next `AppState` change; the admin-cookie leg stays a forged cookie; a "Show more" press that joins a background refetch can move the failure counter (the `moreFailed` guard keeps it silent).
- **Not findings:** a transient SecureStore failure wiping copies (`loadWorkerSession` rejects on a storage error, so no sweep runs; it resolves `null` only when a stored value is missing); a fake `Date` leaking between render tests (`afterEach` restores real timers).

**Round 4 — a fresh full pass over the code slice (2026-12-08, after the rebase; HEAD `6bb50088`, merge-base `da325d0e`; 5,565 diff lines: `apps/`, `packages/`, `scripts/`, `governance_boundary.yaml`, `microcopy.yaml`; `openapi/v1.yaml` and the records left out).** Blind, Edge and Auditor run in parallel, read-only. None of the three layers was given rounds 1–3 (an un-anchored read). The tree was clean before and after. 18 raw findings (Blind 9, Edge 6, Auditor 3), 16 after merging duplicates. Each one was read at its location before rating. Result: 1 `decision-needed` (resolved by BigDev as patch 7), 6 `patch`, 0 new `defer`, 9 dismissed. No HIGH. The Panel-routing gate was applied to every finding and none is the Panel's; the Auditor raised no Panel question either. The Auditor matched the seven ruled Hindi strings byte for byte against the `-555` entry.

- [x] [Review][Decision → Patch] ⭐ RESOLVED 2026-12-08 — BigDev: "1" (option A: guard this seam now; the fee seam stays on CR-D1; the patch is listed as patch 7 below). **The people-list switch is ON for a GLOBAL (all-Pariwar) version: re-found independently by two layers (Blind + Edge). Keep 13.3b-CR-D1 deferred, or guard this seam now?** `readPeopleListOn` returns `decision.enabled === true` and drops the `source` that `resolveFlagAudited` reports (`override` / `global` / `default`). A global version at `full`, or a global canary whose cohort matches, therefore shows names in every Pariwar that has no override of its own. The seam's own header (`people-switch.ts:7`) says `true` means "a Pariwar-scoped version at `full`", which the code does not check, so that line overclaims. Round 1 deferred this (CR-D1) because the 3.17 fee seam reads `enabled` the same way, so the change was meant for both seams together; BigDev has not yet confirmed or overruled that. What has changed since: this seam releases NAMES, so the cost of the gap is now disclosure, not a fee flip. Panel gate: the reviewer's call — `governance_boundary.yaml` rule (b) already calls a global version a violation, and enforcing it changes nothing a person is owed. Options: (A) guard this seam now — `enabled && source === 'override'`, with a test for a global `full` and for a global canary that matches — and leave the fee seam on CR-D1; (B) keep it deferred, correct the header line to name CR-D1, and schedule both seams before Row 64's go-live. Code read; Blind 2 + Edge 1. [`apps/api/src/modules/field-worker-self/people-switch.ts:7,44`]
- [x] [Review][Patch] **MEDIUM — An empty people list is never announced (AC11 "every empty … state … each announced"; checklist 13 (d) — REAL GAP); the render test's header claims it is.** `people.tsx` announces loading, unavailable, offline, error, a failed Show-more and a successful Show-more; the empty paragraph (`:260`) has no effect. A screen-reader worker with nobody on their code hears "Loading" and then nothing. The header of `field-worker-people-render.test.ts` says "empty … — each announced", but its empty leg asserts only the loading announcement and the paragraph. Fix: announce `people.empty` when the list is loaded, available and empty, keyed on that state only (⛔ `t`); a `waitFor` leg; correct the header. Auditor. [`apps/mobile/app/(field-worker)/field-worker/people.tsx:180-197,260`; `apps/mobile/tests/unit/field-worker-people-render.test.ts:6-7,190-201`] ⭐ APPLIED 2026-12-08: a `liveEmpty` effect announces `people.empty` once (keyed on the state, ⛔ `t`); the empty leg asserts exactly one announcement, plus a non-empty control; the test header corrected. RED with the effect removed.
- [x] [Review][Patch] **LOW — "Try again" from the offline copy hides the saved list for the whole retry.** The query has no data, so `refetch()` puts it back to `pending` (query-core 5.101.0 `fetchState` — [[project_tanstack_refetch_resets_pending_without_data]]). `offline` turns false, `snapshot` turns null, and a bare spinner replaces the copy for up to `CALL_TIMEOUT_MS`; the copy returns only if the retry fails again. The home avoids this already: it keeps its snapshot through `isPending` and announces `retryingOffline`. Fix: the same recipe here — hold the copy while a retry from offline is in flight, announce loading, and add a leg. Edge 2. [`apps/mobile/app/(field-worker)/field-worker/people.tsx:172-176,253`] ⭐ APPLIED 2026-12-08: the home's recipe — `retryingOffline` (set only for a retry from the offline state, cleared in `finally`); while it runs with a copy, the copy stays and the offline line, "Try again" and the spinner do not; "loading" is announced once (`retryingWithCopy`). Legs: the copy kept, the exact announcement list `[loading]`, a failed retry back to offline (announced); a CONTROL for the success path. RED with the hold removed.
- [x] [Review][Patch] **LOW — An offline copy whose page 1 was empty shows "Showing your saved list" with nothing under it.** `people.empty` is gated on `pages !== undefined`, and an offline copy has no pages. Fix: show (and announce, with the MEDIUM above) the empty line when the shown copy has zero lines; add a leg. Edge 5 (the Auditor saw it and dismissed it as cosmetic). [`apps/mobile/app/(field-worker)/field-worker/people.tsx:260`] ⭐ APPLIED 2026-12-08: `copyEmpty` shows `people.empty` under the offline line. After the patch review it is also SPOKEN, inside the offline announcement as ONE utterance (`people.offline` + `people.empty`: two back-to-back announcements cut each other off). RED both ways.
- [x] [Review][Patch] **LOW — After the list turns off, the home behind the people page keeps the counts and "See the people".** On a 404 `people_unavailable` the people page clears its own copy, but the home underneath (`router.push`, staleTime 1 h, no refetch on focus) keeps its last `/me`. Going Back shows the four counts and a button that leads to the same 404; the home's offline snapshot keeps the counts as well. Fix: on `unavailable`, invalidate the home query key so Back refetches `/me` (`counts: null` then hides the button and rewrites the snapshot); add a leg. Edge 3. [`apps/mobile/app/(field-worker)/field-worker/people.tsx:167-170`; `apps/mobile/app/(field-worker)/field-worker/index.tsx:67-79`] ⭐ APPLIED 2026-12-08: ⚠ first applied as `invalidateQueries`; the patch review found that it refetches the still-mounted home AT ONCE, and a failed refetch would make the hidden home announce "offline" over the people page and keep the old counts (MEDIUM, in the patch). Now `setQueryData` writes `counts: null` into the home's cached `/me` (district and code untouched) — what the 404 has just proved, with no network and no announcement. The leg asserts the data, status `success` and NOT invalidated; RED against the `invalidateQueries` version.
- [x] [Review][Patch] **LOW — The AC1 test title says the counts are served by the index, but only the page statements are EXPLAINed (checklist 10).** The spy keeps only SQL containing `ORDER BY ma.captured_at DESC`. AC1 itself asks only for the page query (and the allocator probe, which is index-served by construction: its predicate is the index's two leading columns). Fix: narrow the title, or EXPLAIN the counts too. Auditor. [`packages/domain/tests/integration/member-attribution/read.spec.ts` — the AC1 `it`] ⭐ APPLIED 2026-12-08: the title now says the PAGE (page 1 and a cursor page), with a comment that the counts' plan is not asserted (its time is CR-O3). Title only; the body is unchanged.
- [x] [Review][Patch] **LOW (records) — AC2 and Task 2.1 still say "cursor only".** V1 (a bounded `limit` 1–25) was accepted, and I7 carries a dated annotation for it, but AC2 ("Any query parameter other than `cursor` = 400") and Task 2.1 (`cursor: z.string().optional()` only) were not annotated in place ([[feedback_spec_edits_must_propagate_to_tasks]]). The code and the contract comment are consistent with V1. Fix: a dated annotation at AC2 and Task 2.1 that names V1. Auditor. [this file, AC2 and Task 2.1] ⭐ APPLIED 2026-12-08: dated annotations at AC2 and Task 2.1 name V1; no word rewritten.
- [x] [Review][Patch] **MEDIUM (from the decision above, option A) — Guard the people-list switch: ON only for a Pariwar-scoped version.** `readPeopleListOn` captures the `source` the resolver reports and returns `enabled && source === 'override'`; correct the header line to say what the code now does, and that the 3.17 fee seam is still CR-D1's. Tests: a global `full` version ⇒ off (and the counts are `null`, the page 404); a global canary whose cohort matches ⇒ off; a Pariwar override at `full` ⇒ on. Annotate CR-D1 in `deferred-work.md`: the people seam is closed by this patch, and the fee seam stays open. [`apps/api/src/modules/field-worker-self/people-switch.ts:7,33-45`] ⭐ APPLIED 2026-12-08: `readPeopleListOn` captures the resolver's `source` through its own observer (a holder object, and the caller's observer still fires) and returns `enabled && source === 'override'`; the header now says exactly that and names CR-D1 for the fee seam (a DELIBERATE block, family 9). Unit legs: a global `full`, a matching global canary and an enabled `default` ⇒ off, with the `override` controls; no source reported ⇒ off. API leg: an injected GLOBAL decision ⇒ `/me` `counts: null`, `/me/members` 404, no decrypt with a named person seeded, no read line (the source is injected, not seeded: a real global row would switch the list on for every Pariwar in the shared test DB). Removing the guard turns both unit legs RED. `deferred-work.md` CR-D1 annotated: the people half is closed, the fee half stays open. ⚠ The API integration leg has NOT been run (no fresh database in this session).

**Round 4 patch review (2026-12-08, one fresh read-only reviewer over the 456-line patch diff).** No HIGH. One MEDIUM, in the patch itself (the `invalidateQueries` refetch — fixed, see the "After the list turns off" item). LOWs fixed: the API leg's "no decrypt" was vacuous with no one seeded (a named person now); an empty copy was shown but not spoken (now one utterance); a test that passed before the patch is now titled a CONTROL; an enabled `default` decision paired with a reason the resolver never gives it (re-paired, commented as defensive); two comments said "Back re-reads `/me`" (corrected). Accepted: "loading" may be spoken twice if the copy expires mid-retry (rare, harmless). Confirmed sound by the reviewer: the observer fires synchronously before return on every success path including a cache hit; a throwing caller observer cannot lose the source; a double-tapped retry shares one promise; `refetch()` never rejects, so `retryingOffline` always clears; no invalidate loop (the keys are disjoint). After the fixes: the people render test 25/25; mobile unit suite 165 files / 3,327 tests (re-run after the patch-review fixes); API unit suite 101 files / 1,322 tests; the switch unit test 5/5; `tsc` clean for `apps/api` (tests included) and `apps/mobile`. ⚠ NOT RUN: the two live-DB files touched (`apps/api/tests/integration/field-worker-people.spec.ts`, the new leg; `packages/domain/tests/integration/member-attribution/read.spec.ts`, title only) — owed to `ci:local` on a fresh container before landing.

**Dismissed (9) — recorded so they are not re-found:**
- (1) *Counts failing hides "See the people" for good* (Blind 1). Already accepted at the AC7 annotation; the measurement is owed as 13.3b-CR-O3.
- (2) *The session epoch swallows a real refusal after a token refresh* (Blind 3). False: a refresh saves through `writeSessionKeys`, which does not move `sessionEpoch` (`worker-session.ts` — only a save of a NEW session and a clear bump it). The Auditor and Edge traced the same.
- (3) *The switch read fails closed with no error-level log* (Blind 4). Round-1 dismissal (3): the `lookup_error` observer line, following the fee-seam precedent.
- (4) *The rolled-back line records 500 for a 503* (Blind 5). That is the shared `audit/compensating.ts`, which writes 500 for every route; it is not 13.3b's, and the client-facing 503 / 500 split is kept.
- (5) *The locator omits names that were not shown, and lists a sentinel decrypt as released* (Blind 6, Edge 4b). The locator naming the released ids is I7 as ruled. The sentinel case is an erasure racing the read, and over-recording a release is the safe direction.
- (6) *A whitespace-only name renders `''`* (Blind 7, Edge 4a). Round-1 dismissal (4): unreachable through the app (`EnglishScriptName`).
- (7) *A `cursor_invalid` "Show more" retries forever* (Blind 8). Unreachable from a server-built cursor: `member_attribution` rows are never hard-deleted (erasure is a soft delete) and the anchor EXISTS has no state filter.
- (8) *`console.error` instead of `request.log`; no rate limit; an abandoned request still writes the audit line* (Blind 9). `console.error` is the module precedent across `apps/api/src/modules`. The rate-limit plugin is `global: true`. Intent-before-decrypt is I7.
- (9) *"Show more" can return an empty page and still announce "More people are shown."* (Edge 6). It needs exactly the look-ahead row to be erased before Submit between two presses; the button then disappears. A race with a cosmetic consequence.

## Dev Notes

### Current state (what this story changes, what it must preserve)

- **Today:** a signed-in worker sees their district and code (`/me`), offline up to 24 h. No route reads `member_attribution` by code;
  no worker route decrypts.
- **Changes:** one index; a new domain directory; one new route; `/me`'s shape (+ `counts`); one flag + its capability-bar entry (QB2
  (A)); one error code; two mobile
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
| 404 | `field_worker.people_unavailable` (NEW, QB2 (A)) | the switch is OFF for the worker's Pariwar, or the flag read failed (fail closed) |
| 400 | `field_worker.cursor_invalid` (existing, `field-worker/errors.ts`) | a malformed cursor, or one whose anchor is not this worker's (same body) |
| 400 | `request.validation` (existing, zod) | an unknown query parameter |
| 503 | `field_worker.decrypt_unavailable` (existing) | the key service is unavailable (QB5 (A)); the compensating line is written |
| 500 | `field_worker.identity_unreadable` (existing) | a stored name cannot be read (QB5 (A)); the compensating line is written |
| 500 | (existing internal) | an audit write failure |

There is no central error catalogue: a code is an `ApiError` plus its OpenAPI `errorResponse(...)`. Re-read the exact code strings at
Task 0.1; `field_worker.people_unavailable` is the only new one.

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
- **TR10 — `useInfiniteQuery` + TanStack v5:** a refetch resets pending without data; a refetch joins a hung fetch; a `refetch()`
  re-fetches EVERY loaded page in sequence (each an audit line + decrypts here); a failed `fetchNextPage` sets `isError` with the pages
  KEPT (`isFetchNextPageError`) — never treat it as "offline, show the snapshot"
  ([[project_tanstack_refetch_resets_pending_without_data]], [[project_tanstack_refetch_rejoins_hung_fetch]]).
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
- **KD3** — owed to the Panel — 2026-12-08: SENT as its own note (BigDev: *"Hindi is fine, note sent"*) and RULED the same day,
  `2026-12-08-564` (*"by DR and KB / Q1 B, Q2 A, Q3 A"*): Q1 B (an erased joined person stays, no name), Q2 A, Q3 A (attested); T1–T4
  drew no objection (silence, ⛔ approval). DISCHARGED, except two new TOLD-owed items for the NEXT note: the counts reading of Q1 B (an
  erased joined person stays counted — `-564` item 1) and the phone's same-day residual (I11). (`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-08-13-3b-people-list-open-points.md`: Q1 = QB1 (ii), Q2 = QB6, Q3 = the attestation, T1–T4 the told lines; 13.3a's KD16 stays with row `13-3d`'s note) — each in its own lane
  ([[feedback_told_line_must_not_carry_panel_choice]]). TOLD (corrections / author lines): QB1 (i) — *"we told you that nothing removes
  an unfinished registration or its code unless the person asks to be forgotten; erasure in fact keeps the records and blanks the name — so
  we built what you were told: a person who erases their data before pressing Submit leaves the worker's list and counts"*; the first
  count is *"Used your code"* and includes people who have not pressed Submit (the note only implied it; T4's *"joined with your code"* is
  replaced); a line without a join date reads *"Has not finished joining"* (a new author line); `-555` consequence 1's "batched" is met as
  bounded concurrency. QUESTIONS (the Panel's; the flag stays `off` in production until each is answered): QB1 (ii) — a person who JOINED
  and is later erased: left out (built) or the date and steps without a name; QB6 — a person who paid but has not pressed Submit:
  *"Fee: paid"* (built) or *"Fee: not paid"*; under QB2 (A), the capability-bar ATTESTATION for `field_worker_people_list` (the `-525` P6
  shape).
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
  `packages/domain/src/feature-flags/registry.ts`, `governance_boundary.yaml` and `packages/domain/tests/feature-flags/capability-bar.test.ts`
  (QB2 (A) only); `packages/contracts/src/field-workers/self.ts` (+ tests, `emit-openapi.ts`, `openapi/v1.yaml`);
  `apps/api/src/modules/field-worker-self/` (+ its error mapper; the new 404 as an `ApiError` + OpenAPI `errorResponse`);
  `apps/api/tests/unit/field-worker-identity-query-path.test.ts` (`ROW_FILES`); `packages/api-client/src/index.ts`;
  `apps/mobile/app/(field-worker)/field-worker/index.tsx`; `apps/mobile/lib/field-worker-api.ts`, `field-worker-snapshot.ts`,
  `worker-session-context.tsx` (and, per Task 4, possibly `worker-session.ts` / the refused screen / `_layout.tsx`);
  `packages/i18n/locales/{en,hi}/field_worker_app.json` + `catalog-registration.test.ts` + the NEW English money scan in
  `packages/i18n/tests/`; `microcopy.yaml`; `apps/mobile/tests/unit/field-worker-screens-render.test.ts` (counts fixture) and
  `field-worker-snapshot.test.ts` (named shape edits). Reused, NOT edited: `apps/mobile/lib/peer-request.ts` (`todayInIst`),
  `lib/format-count.ts`, `apps/api/src/modules/field-worker/errors.ts`'s classes.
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

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story`, 2026-12-08, in this story's own worktree; base `12447bf5` (branch tip at start),
`origin/main` `da325d0e` (one records-only commit ahead of the branch's base `4b707426` — ⛔ rebased: it would rewrite nine commits the
records already cite; rebase once, at landing).

### Debug Log References

- **Task 0.1 (re-verified by function, 2026-12-08, every ref and worktree):** newest decision `-564` ⇒ next ≥ `-565`; newest migration
  `0232` (journal `when` 1797999720000) ⇒ `0233` free; capability-bar `count` 7 on every ref that has 7; ledger newest `2026-12-08i`.
  F1 (the self module, the guard), F4 (one `member_attribution` writer — `payment/attribution-write.ts`), F6 (erasure keeps
  `members`, `member_attribution`, events, receipts, ledger and BOTH identity columns — `anonymize.ts` overwrites only the name / dob /
  photo / masked id), F9 (QB6 REACHABLE: `vyawastha-shulk/handlers.ts` tx-1 commits the receipt, tx-2's `enterLockIn` can return
  `outstanding` — ruled `-564` Q2 A anyway), F13 (`releaseHookTx`, the `list` precedent), F17 (the flip route enforces `flipAuthority`
  from the registry — no new enforcement code) all hold.
- **AC1 EXPLAIN:** a JOIN to `members` let the planner hash the Pariwar's members and Sort (seen on the live DB); the erasure check
  became a per-row scalar SUBPLAN on `members`' PK and the page an ordered index scan that stops at the limit. The proof plans the
  statement AS RUN (captured from `client.query`), at 650 rows a code + 12,000 in 40 other Pariwars.
- **`ci:local` attempt 1** (fresh PostgreSQL 16.16, 233 migrations, tree `988377e9`, 12:10–12:34): **39/41** — 2 jobs red, 5 tests, ALL
  this branch's: `forced-pagination.spec.ts` (Story 1.14 AC-3 — the new list GET declared no bounded `limit`) and
  `erasure-and-death-report-fence.test.ts` (6.38 DL15, 4 legs — a sentinel comparison spelled `member.ANONYMIZED_SENTINEL` read as a
  write). Fixed in `7a27b7ea` (see Completion Notes, variance V1).
- **`ci:local` attempt 2** (a fresh container, tree `7a27b7ea`, 12:37–13:10): **40/41** — ONE red, `integration-tests`:
  `apps/api/tests/integration/claims/cycle-freeze.spec.ts:871` (Story 6.19b), `canceling statement due to lock timeout` in the spec's
  own `ddl()` — the known intermittent #13 (a test-only DDL contending on `claim_correction_marks`); this branch touches neither.
  **Re-run of ONLY that job** (a fresh container, the job's exact command, 13:10–13:36): **24/24 tasks green** (domain 9525 + 1
  skipped, api 3876 + 2 skipped, jobs 2466, public 826, channels 468, validity-service 284, niyamavali-engine 144, events 53, queue 4).
  ⚠ A red run followed by a green re-run is recorded as both, ⛔ "one green run". The re-run overlapped the start of the device pass
  (load average ~14).
- **Device pass (Task 7.1), 2026-12-08 13:15–13:53, Pixel_9 AVD (Android 15), Hindi** — see Completion Notes for every leg.
  Environment trouble on the way, none the code's: the installed 13.3a dev client and a fresh `expo prebuild` + `run:android
  --no-bundler` (4 m 43 s) both showed "Unable to load script" — the AVD's host bridge `10.0.2.2` was UNREACHABLE ("Network is
  unreachable", Wi-Fi validated); worked around by `adb reverse` for :8081 and :3000, `debug_http_host=localhost:8081` in the app's dev
  prefs, and a pass-only `EXPO_PUBLIC_API_URL=http://localhost:3000` (git-ignored copy, removed after). One ANR during a 140 s bundle
  under the CI load; relaunched. A `uiautomator dump` taken while `uiautomator events` ran was STALE (it showed the home under the
  refused screen) — re-checked by screenshot (the known trap).

- **Device pass (code review rounds 1–4, CR-O1), 2026-12-08 18:25–18:52 IST, Pixel_9 AVD (Android 15), Hindi.** ⚠ Run AFTER the
  landing: PR #381 was fast-forwarded to `main` at `9021153c` before this pass (BigDev asked to land on green CI; this pass was the PR's
  stated landing condition). The tree tested is that same `9021153c` (worktree HEAD unchanged). Staging: a throwaway PostgreSQL 16.16 on
  :5448 (233 migrations), seeded by an untracked script using the dev API's own encryption deps — P1 (its own `full` version) with W1
  (code 613301, 30 people) and W2 (613302, nobody); P2 with NO version of its own and W3 (613303, 3 people); a GLOBAL
  `field_worker_people_list` version at `full`. API on that DB (`tsx src/index.ts`), Metro `-c`, a fresh `expo prebuild` + `run:android
  --no-bundler` (1 m 11 s), the served bundle proved (21.8 MB, `retryingWithCopy` ×4), `adb reverse` :8081 / :3000. Offline = the API
  frozen with `kill -STOP` (each request times out at the 15 s bound, an offline-class failure). Announcements from `uiautomator events`
  (TalkBack off); TalkBack text by TAB focus with Google TTS disabled, from logcat. Arrival state recorded and restored.
  - **A — the home's four count rows under TalkBack: PASS.** TAB walk (W1): "आपका ज़िला: Patna" → "आपका फील्ड वर्कर कोड: 6 1 3 3 0 1" →
    "आपका कोड इस्तेमाल किया: 30" → "पहचान की जाँच हो गई: 15" → "सदस्यता शुल्क का भुगतान हो गया: 8" → "पहला योगदान हो गया: 5" → "लोगों को
    देखें. Button" — each count row ONE stop, "label: count" (checklist 13 (a)). Observation: a TAB walk does not stop on "यह भुगतान का
    विवरण नहीं है।" (plain text, not a focus stop); swipe navigation not attested.
  - **B — an empty list (W2): PASS.** "अभी तक किसी ने आपका कोड इस्तेमाल नहीं किया है।" shown; announced ONCE, after "लोड हो रहा है…".
  - **C — "Try again" from the offline copy: PASS.** Offline (W1): the copy with names, "आख़िरी बार अपडेट: 6:33 pm", the offline line,
    "पुनः प्रयास करें". Pressed while still frozen: 3 s in, the named lines STAY, no spinner, no offline line, no button; "लोड हो रहा है…"
    announced; at the 15 s bound the offline line and the button return, the offline line announced again. Thawed, "Try again" → the live
    list (with "और दिखाएँ").
  - **D — an empty saved copy offline (W2): PASS.** The offline line AND the empty line shown; ONE announcement carrying both: "आप ऑफ़लाइन
    हैं। आपकी सहेजी हुई सूची दिखाई जा रही है। अभी तक किसी ने आपका कोड इस्तेमाल नहीं किया है।"
  - **E — the switch off while the list is open: PASS.** W1's list open (page 1 + "और दिखाएँ"); P1 set `rolled_back` (version 3); "Show
    more" → "यह सूची अभी उपलब्ध नहीं है।" (announced; the list withdrawn). Back → the home with NO counts, no "लोगों को देखें", no "not a
    payment statement" line — with NO `/me` request (the API log's GET `/me` count 4 before Back, 4 after) and no announcement from the
    hidden home (the only announcement in the capture was the unavailable line).
  - **F — a GLOBAL version only (P2): PASS.** Server: W3's `/me` answered `counts: null`, `/me/members` 404 (curl). Device: W3's home has
    no counts and no "See the people"; the people route by deep link shows "यह सूची अभी उपलब्ध नहीं है।". P2's own version at `full`
    added → after the flag cache's 5 s, a cold launch shows 3 / 3 / 0 / 0 and "लोगों को देखें".
  - **G — "Show more" failure announced on EVERY attempt: PASS.** API frozen; two presses past the 15 s bound: "और नहीं दिखाए जा सके। कृपया
    फिर से प्रयास करें।" announced TWICE (the second with the `announce.ts` distinct-repeat suffix); page 1 kept, the button reads "पुनः
    प्रयास करें".
  - **H — the open offline screen re-judged on the foreground: PASS.** W1's offline copy open with names (written 18:34); app to the
    background; the phone clock set to 9 Dec 10:00 IST (Settings — the shell has no `SUGGEST_MANUAL_TIME_AND_ZONE`); foreground: every
    NAME gone, the lines and steps kept, "आख़िरी बार अपडेट: 8 दिस॰, 6:34 pm".
  - **I — the people copy swept: PASS (foreground and cold launch).** Foreground: clock to 10 Dec 10:00 IST, foreground (the open screen
    showed the error line, zero lines), then auto time back on (8 Dec 18:39) and foreground again — STILL the error line and zero lines,
    so the copy was DELETED, not just filtered by the reader (at 18:39 it would have been valid again). Cold launch: a fresh copy written
    online (18:39), API frozen, clock to 10 Dec 18:40, cold launch, clock restored to 18:41, the people route opened offline (deep link)
    → the error line and zero lines. (The MMKV key itself was not inspected — MMKV is an append log; the evidence is behavioural.)
  - **J — font 2.0 at 360 dp (density 480): PASS.** The offline view with the empty line (D), the retry state with the empty copy, and
    the retry state with named lines (W3): every line wraps whole, nothing clipped; the home's count rows wrap whole too.
  - **FINDING F-R4-1 (recorded, NOT fixed; pre-existing home behaviour, not this round's code):** with a signed-in worker and the API
    unreachable, changing the system font scale (the activity is re-created) showed the HOME as a bare spinner, then the generic error
    "कुछ काम नहीं आया…" — NOT its saved home, although the saved home was valid in MMKV (written 18:42:40, read at 18:44). A plain cold
    launch in the same state (font 2.0, API frozen) showed the saved home correctly ("आख़िरी बार अपडेट: 6:42 pm", the offline line, the
    counts). Repro: sign in (W2), go to the people page, freeze the API, `settings put system font_scale 2.0` + `wm density 480`, wait
    for the re-created home. Cause NOT proven (an inference: the home reads its snapshot once, in a `useState` initializer, and the
    re-created screen may mount before the session's worker id is known).
  - **Observations:** O1 (scrolled content under the translucent status bar) seen again on the long list; the home's own snapshot also
    expires at 24 h, so a cold launch two days ahead with the API frozen shows the home's generic error (13.3a's TTL, as designed).
  - **NOT ATTESTED:** TalkBack SPEECH and swipe navigation (TTS off; TAB focus only); the count rows' TalkBack walk at font 2.0; the 401
    refresh mid-list; the MMKV bytes of a swept key (behavioural proof only).
  - **CLEANUP:** the seed script, the pass-only `apps/api/.env` and `apps/mobile/.env`, and `apps/mobile/android` removed; API, Metro,
    emulator and Gradle daemons stopped; the :5448 container removed; TalkBack off, Google TTS re-enabled, font 1.0, density / size
    reset, auto time on (all equal to the arrival state). `git status --short` empty before these records.

### Completion Notes List

- 2026-12-08 — Ultimate context engine analysis completed - comprehensive developer guide created (create-story v1.0). Task 0.2's ASKs
  (QB1, QB2) and the set (QB3–QB5) are OPEN; no code before the author-commit (Task 0.3).
- 2026-12-08 — v1.1 validated (BigDev: "All"). Open at Task 0.2: QB1 (i) (confirm), QB2 (ASK), QB3–QB5 (set). Owed to the Panel (KD3):
  QB1 (ii), QB6 and, under QB2 (A), the flag's attestation; the TOLD correction lines. The flag stays `off` in production until those
  are answered.
- 2026-12-08 — QB1 (i) ANSWERED, BigDev: *"confirmed."* Still open at Task 0.2: QB2 (ASK), QB3–QB5 (set). No author-commit yet (Task
  0.3 records every answer together); no code.
- 2026-12-08 — QB2 and QB3–QB5 ANSWERED, BigDev: *"QB2 A, QB3-QB5 as recommended"*. Author-commit `2026-12-08-563` committed ALONE
  (`d7ca2f3a`). Task 0.2 and 0.3 done. The build already follows every answer (no AC or Task changes). OWED to the Panel (KD3): QB1 (ii),
  QB6, the flag's attestation; the TOLD lines. The dev's Task 0.1 re-checks `-563`'s numbering on any rebase. No code.
- 2026-12-08 — the KD3 Panel note SENT (BigDev: *"Hindi is fine, note sent"* — the T2 / T3 Hindi drafts read and accepted as written):
  `trustee-panel-routing-note-2026-12-08-13-3b-people-list-open-points.md`; E4 re-run after sending on `e1b17cea`, all nine returned
  results. ⏳ Awaiting the ruling on Q1 (QB1 (ii)), Q2 (QB6), Q3 (the attestation). The build is unaffected; go-live waits.
- 2026-12-08 — RULED, `2026-12-08-564` (Trustee-ratified, DR + KB; *"by DR and KB / Q1 B, Q2 A, Q3 A"*), committed ALONE (`74a06faa`).
  Q1 B is ⛔ our suggestion: an erased person who had JOINED keeps the line (date + steps, no name, counted) — I1, I3, I9, AC5, Tasks 1.4,
  7.1 rewritten to it in v1.4; Q2 A and Q3 A match the build. The flag's production go-live now waits on roster Row 64 (b), (d), (e)
  only. No code.

- 2026-12-08 — **IMPLEMENTED (dev-story), Tasks 0.1, 0.4, 1–7.** Commits `a33ede76` (Task 1), `6f13a968` (2.3, the switch, committed
  alone), `fbc9bd24` (2.1), `3a5d315e` + `81a39e90` (2.2 / 2.4 / 2.5), `0d40728e` (4.1), `bcb5c9c6` (5.1 / 6.4), `d32e16ac` (3 / 6.1 / 6.2),
  `988377e9` (friction disposition), `7a27b7ea` (ci:local attempt 1 findings + Task 0.4's Hindi). What was built, by AC:
  - AC1 `0233` — one index; EXPLAIN of the statement as run: Index Cond on both leading columns, no Sort, first page and a cursor page.
  - AC2–AC5 / I1–I4 / I9 — `packages/domain/src/member-attribution/` (outside the fence's dir — the reach fence passes UNEDITED):
    `pageAttributedForCode` (keyset on the attribution id only, anchor EXISTS within this code's rows with no state filter, then the
    page; the steps of THOSE lines in a second statement; the name ciphertext selected only inside its window and never for an
    erased member) and `countAttributedForCode` (one statement, the same step fragments; identity in SQL LOCKSTEP-tested against
    `isKycIdentityVerified` over every strength × `trusteeVerified`). ONE line predicate (`-563` item 1 / `-564` Q1 B).
  - AC2 / AC6 / AC7 / AC8 / AC9 / I5–I7 — `GET /api/v1/field-worker/me/members` (`people.ts`), `/me` + `counts`, the switch seam
    (`people-switch.ts`, fail closed on both routes), `Cache-Control: no-store` on both (a named edit of 13.3a's `/me`).
  - AC8 / QB2 (A) — `field_worker_people_list` in `FLAG_DEFAULTS` + the `governance_boundary.yaml` entry written ATTESTED (`-563`
    item 2 admission, `-564` Q3 A attestation), `count` 7 → 8, both golden hashes re-pinned ONCE with their prior hashes.
  - AC10–AC12 / I11 — the home's counts block, `people.tsx`, `field-worker-people-snapshot.ts` (plaintext MMKV, same-IST-day names,
    judged in the reader at render, a timer at IST midnight), `field-worker-people-format.ts` (`timeZone: 'UTC'`).
  - AC13 — the latch: `raiseWorkerNotActive(epoch?)` / `raiseWorkerSessionLost(epoch?)` no-op on a moved epoch; `workerCall`
    captures the epoch at its start. Proved red without the guard (the guard line removed: 3 legs red), green with it.
  - AC14 — the server scan's `ROW_FILES` + the domain dir; the NEW English JSON scan (one allow-listed key); the mobile render scan
    WITH a counts fixture (the allowed line once, stripped) and over `people.tsx` with all three fee states.
- **Variances, BY NAME (not silently):**
  - **V1 — AC2 / I2's "any query parameter other than `cursor` = 400":** the route now ALSO takes `limit` (1–25, default 25) — the
    repo's forced-pagination invariant (Story 1.14 AC-3, `forced-pagination.spec.ts`: every collection GET declares a bounded
    `limit`) failed `ci:local` attempt 1 without it. 25 stays the ceiling; an unknown parameter is still 400; the cursor's no-oracle
    rule is unchanged. ⇒ for review / BigDev to accept or to rule otherwise.
  - **V2 — Task 1.2's line shape:** the domain line carries `identityChecked` (computed by `isKycIdentityVerified` in the domain) and
    ⛔ `memberId` / `identityStanding` — the member id never leaves the domain (stricter than "never leaves the API handler").
  - **V3 — the erasure check is a per-row subplan, ⛔ a JOIN** (Task 1.2 said "join `members`") — the JOIN defeated AC1's no-Sort plan.
  - **V4 — Task 7.1's staging:** the worker, the people and the switch's `full` / `rolled_back` versions were seeded by SQL on the
    throwaway DB (the integration specs' shapes), ⛔ through the registration route, the member signup screens and the admin flip page;
    the erasure was the projector's SQL shape, ⛔ the RTBF route. The phone-side legs are what the pass attests.
  - **V5 — copy:** an extra key `people.more_loaded` ("More people are shown." — the Show-more result AC11 says is announced).
- **Task 0.4 — BigDev read the 15 new Hindi drafts (2026-12-08), verbatim:** *"जुड़ने की तिथि, आप ऑफ़लाइन हैं। आपकी सहेजी हुई सूची दिखाई जा
  रही है।, rest all are good"* ⇒ `people.joined_on` = "जुड़ने की तिथि: {date}" (the `: {date}` slot is the session's reading of his
  words) and `people.offline` as given; the other 13 unchanged. The seven RULED strings were never drafts (derived from the `-555`
  entry's text, pinned by code point).
- **Edits to 13.3a's tests, by name (AC15):** `field-worker-sign-in.spec.ts` AC4 / AC5 (`/me` body + `counts: null`);
  `field-worker-self.test.ts` (contracts — the home leg); `field-worker-snapshot.test.ts` (the exact shape + `counts`, two legs);
  `field-worker-screens-render.test.ts` (the snapshot shape; `router.push` captured); `worker-session-context.test.ts` (`mount` seeds
  and `expectForgotten` checks the people key); `field-worker-api.test.ts` (the epoch getter in the `worker-session` mock); and
  `capability-bar.test.ts` (the flipAuthority-only pin → two flags). `root-guard-worker.test.ts` and `link-target.test.ts` UNCHANGED.
- **Device pass (Task 7.1) — PER LEG (Pixel_9, Hindi, 1080×2424 @ 420 dpi unless said):**
  PASS — sign-in on the member login → the home with the counts 37 / 2 / 2 / 1 (= the server), "यह भुगतान का विवरण नहीं है।", "लोगों को
  देखें"; the people page: a no-KYC line (no name, "जुड़ना अभी पूरा नहीं हुआ", all not yet), a DigiLocker person before Submit (name,
  identity हो गई), a joined payer (the name WHOLE — five words — "जुड़ने की तिथि: 5 दिसंबर 2026" in Latin digits, all three done), a
  fee-optional Submit ("भुगतान नहीं हुआ (वैकल्पिक)"), paid-not-Submitted (`-564` Q2 A: "भुगतान हो गया" + "जुड़ना अभी पूरा नहीं हुआ"), an
  ERASED JOINED person (`-564` Q1 B: date + steps, ⛔ a name), a person past four months (no name); Show more → 37 lines, the
  announcement "और लोग दिखाए गए।" captured ONCE (`uiautomator events`), no button at the end; the audit chain: one
  `field_worker.self_members_read` per page read, locators naming exactly the released ids (23 on page 1, 11 on page 2); OFFLINE cold
  start (the API route cut): the home from its snapshot with "आख़िरी बार अपडेट: 1:38 pm", the offline line and Try again; the people
  page from its copy WITH names on the same IST day, "लोड हो रहा है…" then the offline line announced once each, page 1 only, no Show
  more; the NEXT IST day (the emulator clock set to 9 Dec 10:00 IST, a cold start offline): the same lines with NO names, "last updated"
  with the date (8 दिस॰, 1:38 pm); Back → the home; the LATCH (the worker suspended, the API frozen, the app relaunched on its saved home,
  "See the people" pressed so both queries were in flight, the API thawed): the refused screen with the Panel's line, "लॉग इन पर वापस
  जाएँ" → the login, STILL the login 15 s later; the switch `rolled_back` → the home with no counts, no line, no button; the people link
  → "यह सूची अभी उपलब्ध नहीं है।" (⛔ the generic error); offline after that → the error line and ZERO saved lines (the copy was
  cleared); font 2.0 at 360 dp (density 480): the home's count labels and the people lines wrap whole, nothing clipped; sign-out → the
  login, and a relaunch offline and the people link both stay on the login; Show more with the API FROZEN → after the 15 s bound page 1
  KEPT with "और नहीं दिखाए जा सके। कृपया फिर से प्रयास करें।" and a retry (⛔ the offline copy); thawed, the retry loaded page 2 (37 lines).
  FINDINGS / OBSERVATIONS (open, ⛔ fixed): **F-TB1** — TalkBack by focus (TAB, TTS off, the spoken text from logcat) goes "वापस जाएँ"
  → the step lines; it does NOT stop on a person's NAME or the join line (plain text, not focusable), so a step is heard without whose
  line it is; AC11 (one label per step) is met as written — making the row one labelled unit is a design call for review / BigDev;
  swipe navigation not attested. **O1** — scrolled content runs under the translucent status bar (the clock overlaps text), on the home
  too. **O2** — the step icons stay 18 px at font 2.0 (the words carry the meaning). **O3** — a timed-out Show more is still answered
  by the server once it can: its audit line is written and the names were decrypted for a request the phone abandoned (seq 13 vs the
  retry's seq 14, 4 s apart) — the "timeout is an unknown outcome" behaviour, truthfully audited.
  NOT ATTESTED: the per-decrypt `kms.decrypt_dek` audit lines (the test KMS writes none on this staging); that BOTH refused queries
  reached the server (the refusal emit is in-memory here — the leg was staged so); an OPEN screen dropping names at IST midnight (a
  wall-clock jump does not fire a JS timer — unit-tested with fake timers); TalkBack swipe navigation and speech; Hindi at font 2.0 on
  the offline views; `MEMBER_ACCESS_TTL_MS` was 120 s but no 401-refresh-mid-list leg was timed.
  CLEANUP: the launcher spec, the pass-only `.env` and `apps/mobile/android` removed; API, Metro, emulator and both containers stopped;
  font scale 1.0, density reset, auto time on.
- **Owed before landing / at landing:** BigDev on V1 (the `limit` parameter) and F-TB1; a code review; Task 8 (after the
  fast-forward — the 13.3a precedent: `review` with the landing task open). Rebase onto `origin/main` at landing (one records-only
  commit today) with a SHA-map if cited SHAs change. Production go-live still waits on roster Row 64 (b), (d), (e) (`-564` item 2).

- 2026-12-08 — **BigDev on the two owed items, verbatim:** *"accept V1, make each row one labelled unit for F-TB1"*.
  - **V1 ACCEPTED** — the people route's bounded `limit` (1–25, default 25) stands; AC2 / I2's "cursor only" is SUPERSEDED BY NAME for
    `limit` by that answer (an unknown parameter is still 400; the cursor's no-oracle rule unchanged).
  - **F-TB1 FIXED (`6498a6dd`) — V6:** each person row is ONE accessible unit labelled name (when sent), join line, the three RULED step
    strings, in screen order, joined by ", " (`personRowLabel`); the steps are no longer separate units. AC11's "one accessibility
    label per step" is SUPERSEDED BY NAME by BigDev's answer. Tests: a row-label leg (hi + en, named and nameless), a no-step-label leg,
    a source pin (one `accessible` in PersonRow) — a planted mutant (a step `accessible` again) turned 3 legs red; mobile suite
    163 files / 3301 tests green; microcopy green. **Device re-check** (Pixel_9, Hindi, a fresh DB and app data, the same staging as
    the pass): the native tree carries one `content-desc` per row, and the TalkBack focus walk (TAB, TTS off) spoke "वापस जाएँ" → then
    ONE line per person — e.g. *"राम प्रसाद शर्मा वर्मा सिंह, जुड़ने की तिथि: 5 दिसंबर 2026, पहचान की जाँच: हो गई, सदस्यता शुल्क: भुगतान हो
    गया, पहला योगदान: हो गया"*; a nameless row starts with its join line. PASS. Swipe navigation and speech still not attested.
    Cleanup as before (launcher, pass-only `.env`, API, Metro, emulator, container; accessibility settings restored).
  - ⚠ `ci:local` last ran on `7a27b7ea`; `6498a6dd` changed one mobile screen and its tests (mobile suite, eslint, tsc and the
    microcopy gate re-run green) — a full `ci:local` is owed again before landing.

- 2026-12-08 — **LANDED on `main` by fast-forward** (BigDev: *"land it once CI is green"*): PR #381, `scripts/land.sh 381`,
  `da325d0e..9021153c`, 27 commits, SHAs unchanged, after a dry run that passed every check. Before it: code review round 4 (v1.9), and
  `ci:local` 41/41 on `9021153c`, attempt 1 (a fresh PostgreSQL 16.16 container, 233 migrations, 16:30–16:54 IST); `ci.yml` on the PR tip,
  run 48048237708: 41/41.
  - **`main`'s run for the push, 48053106288 — RED on attempt 1, GREEN on attempt 2.** Attempt 1: ONE test, this story's AC1 EXPLAIN proof
    (`member-attribution/read.spec.ts`), "Test timed out in 5000ms" — a heavy test (13,300 seeded rows, two ANALYZEs, two EXPLAINs) with no
    budget of its own under `packages/domain`'s default; it had passed on the PR's run and in `ci:local` (the file 0.8 s). Attempt 2 (only the
    failed job re-run): 41/41. ⚠ A red followed by a green re-run is recorded as both, NOT "one green run".
  - **Follow-ups, each its own PR, both LANDED:** PR #382 (`bd64a7fd`) — the AC1 test declares a 60 s budget; its run 48057512705 was red on
    attempt 1 on two tests it does not touch (a Story 6.36b `data-export.spec.ts` clock flake; the known `3.16a-CF1` announce-spy flake) and
    green on attempt 2; `main`'s run for it 48065964755 green. PR #383 (`b4d6cfa2`) — the data-export fixture reads one clock (an EXACT
    30-day CHECK refused two `Date.now()` reads a millisecond apart); rebased onto `bd64a7fd`, green on its new tip (run 48066025337).
  - **The device pass (code review rounds 1–4, CR-O1) ran AFTER the landing**, on the same tree — see the Debug Log entry: 10 of 10 legs
    PASS; one defect in 13.3a's home (13.3b-F-R4-1, deferred). The PR had named the pass a landing condition; BigDev asked to land on green CI.
  - **Task 8** written after the fast-forward (see Task 8.1). Production go-live still waits on roster Row 64 (b) and (e); the switch stays
    OFF in every Pariwar until then.

### File List

New: `packages/domain/migrations/0233_member-attribution-by-code.sql`; `packages/domain/src/member-attribution/{cursor,index,read}.ts`;
`packages/domain/tests/integration/member-attribution/read.spec.ts`; `packages/domain/tests/member-attribution/{cursor,withheld-columns}.test.ts`;
`apps/api/src/modules/field-worker-self/{people,people-switch}.ts`; `apps/api/tests/integration/field-worker-people.spec.ts`;
`apps/api/tests/unit/field-worker-people-switch.test.ts`; `packages/api-client/tests/field-worker-people-client.test.ts`;
`packages/i18n/tests/field-worker-app-money-scan.test.ts`; `apps/mobile/app/(field-worker)/field-worker/people.tsx`;
`apps/mobile/lib/field-worker-people-{snapshot,format}.ts`; `apps/mobile/tests/unit/field-worker-people-{render,route,snapshot}.test.ts`.

Modified: `packages/domain/migrations/meta/_journal.json`; `packages/domain/src/schema/member_attribution.ts`; `packages/domain/src/index.ts`;
`packages/domain/src/feature-flags/registry.ts`; `packages/domain/tests/feature-flags/capability-bar.test.ts`; `governance_boundary.yaml`;
`packages/contracts/src/field-workers/{self,index}.ts`; `packages/contracts/tests/field-worker-self.test.ts`;
`packages/contracts/scripts/emit-openapi.ts`; `openapi/v1.yaml`; `packages/api-client/src/index.ts`; `apps/api/src/context.ts`;
`apps/api/src/modules/field-worker-self/index.ts`; `apps/api/src/modules/feature-flags/routes.ts` (comment only);
`apps/api/tests/integration/{_setup,field-worker-sign-in.spec}.ts`; `apps/api/tests/unit/field-worker-identity-query-path.test.ts`;
`packages/i18n/locales/{en,hi}/field_worker_app.json`; `packages/i18n/tests/catalog-registration.test.ts`;
`apps/mobile/app/(field-worker)/field-worker/index.tsx`; `apps/mobile/lib/{field-worker-api,field-worker-snapshot,worker-session,worker-session-context}.ts(x)`;
`apps/mobile/tests/unit/{field-worker-api,field-worker-screens-render,field-worker-snapshot,worker-session-context}.test.ts`;
`microcopy.yaml`; `friction-budget.md`; this story file; `_bmad-output/implementation-artifacts/sprint-status.yaml`.

### Change Log

- **v1.0 — 2026-12-08 — CREATED** by `bmad-create-story 13.3b` on `story/13-3b-field-worker-people-who-joined` in its own worktree, cut
  from `origin/main` `4b707426`. Two read-only research passes (server; mobile) plus hand re-reads [H]: the erasure premise of the parent is
  false (soft delete — F6, QB1); identity can be checked before Submit (F7, QB3); 13.3a has no off-switch (QB2); the cursor and an offline
  end date would leak code-entry dates (TR1, TR2); R13.3a-5 is this row's (AC13). `-556` consequence 1 answered (F4). No catalog bump
  (13.3a minted the key). Row `13-3b` backlog → ready-for-dev. No code.
- **v1.1 — 2026-12-08 — VALIDATED** (`bmad-create-story validate 13.3b`; BigDev: "All"). Three fresh read-only verifiers (server + DB +
  governance; mobile; adversarial + the footgun classes), each critical re-checked by hand. (1) QB2: a flag is a capability-bar entry
  (`governance_boundary.yaml` — Trustee attestation, `allow` entry, `count` 7 → 8, `EXPECTED_BAR_HASH`); edge 3, QB2, AC8, Task 2.3, F17
  rewritten; flag ladder (`full` / `rolled_back`), the `serviceDb` reader, fail closed. (2) NEW QB6 + edge 4b: paid but not Submitted is
  reachable (F9 [H]); I4, AC3. (3) QB1 re-framed as a correction of the -556 note's FK-cascade premise; (B) withdrawn as an author option;
  Policy meaning, edge 2, KD3. (4) AC13 / Task 4.1: "clear on Back" struck; session-loaded or epoch guard; tests in the real provider.
  (5) Cursor: explicit anchor EXISTS (no state filter), 400 `field_worker.cursor_invalid`. Also: `usedCode` superseding `-554` item 7's
  label by name; Task 1.2 read order; QB5 503 / 500; I7 locator names the released ids (≤ 1024 chars); I11 via the existing `todayInIst`,
  judged at render, cleared on 404 / `counts: null`; AC12 Show-more failure keeps pages; AC14 counts fixture + English-only JSON scan;
  snake_case keys, seven ruled strings (split, byte-checked), `people.back` / `people.unavailable`; the gcTime dehydrate pin; plaintext
  MMKV in Row 53's observation; I12 installed-client premise; quote labels (BigDev's reading; "As ruled"; preamble); KMS cost; F24, F26,
  device-pass recipe (no dev seed; flag walk; `MEMBER_ACCESS_TTL_MS`); smaller facts (termination erasure, `tr`, `assertTxBoundScope`,
  `formatCount`, safe area, UTC date). A review of the PATCH itself then found 1 HIGH + 4 MEDIUM + 6 LOW, all fixed in v1.1: the
  patch had told the new reads to call `assertTxBoundScope` (module-private to the fenced `attribution-code/` — a fence breach; now
  `assertPariwarScopeSet`); QB1 framed wholly as a correction (only the not-Submitted half is; the joined-then-erased half narrows `-555`
  ⇒ QB1 (ii), the Panel's) citing E3 (evidence "not for the meeting") instead of the decisive fact; QB6 able to go live unanswered
  (go-live now waits); Task 4.1's session-loaded guard unable to meet AC13's new clause (now an epoch guard); QB5 reusing field-worker
  error classes nothing throws for a member name (now the KYC outage classifier); plus the go-live conditions ((d), (e), rule (c)), the
  un-attested-pending rationale and its second re-pin, "Has not finished joining" mis-attributed, a glyph slip, the querystring
  format check, and ledger wording ahead of evidence. No code.
- **v1.2 — 2026-12-08 —** QB1 (i) answered (BigDev: *"confirmed."*), recorded verbatim at QB1 and Task 0.2. Nothing else changes: the
  build already excludes `anonymized` members (I1, AC5, Task 1.2); the correction line is already in KD3. To the author-commit at Task
  0.3 with the other answers. No code.
- **v1.3 — 2026-12-08 —** QB2 (A) and QB3–QB5 answered (BigDev: *"QB2 A, QB3-QB5 as recommended"*), recorded verbatim; author-commit
  `2026-12-08-563` committed ALONE (`d7ca2f3a`) — QB1 (i), QB2 (A) UN-ATTESTED-PENDING, QB3–QB5, the first count's label superseding
  `-554` item 7 by name, the recorded readings (`-556` consequence 1; `-555` consequence 1's "batched"; the split ruled strings; the
  corrections table). Tasks 0.2 / 0.3 checked. No AC or Task text changes — v1.1 was already written to the recommended answers. No code.
- **v1.4 — 2026-12-08 —** the Panel's ruling `2026-12-08-564` (Q1 B, Q2 A, Q3 A) built into the spec: Policy meaning (the person's
  words), the §0 table, QB1 (ii) / QB2 / QB6 marked RULED; I1 (one shared predicate — leave out `anonymized` WITHOUT a first joining
  event, keep it WITH one), I3 (`name: null` for every `anonymized` member, decided in SQL), I4, I9 (counted), I11 (the same-day residual),
  AC3, AC5, the corrections table, Tasks 0.1, 0.2, 1.4, 2.3 (the attested rationale, one pin), 7.1; KD3 discharged, two new told items
  owed. The note's ruling block filled. No code.
- **v1.5 — 2026-12-08 — IMPLEMENTED (`bmad-dev-story`), Status review.** Tasks 0.1, 0.4 and 1–7 done (Task 8 is written after the
  fast-forward). `ci:local`: attempt 1 39/41 (two real findings, fixed in `7a27b7ea`), attempt 2 40/41 (the known #13 lock-timeout in
  `cycle-freeze.spec.ts`), that job re-run 24/24 green. Device pass on the Pixel_9 in Hindi — every leg PASS except as recorded
  (F-TB1, O1–O3, not-attested list). Variances V1–V5 by name; V1 (the bounded `limit` parameter) and F-TB1 owed to review / BigDev.
  BigDev's Hindi read applied (two lines changed).
- **v1.6 — 2026-12-08 —** BigDev: *"accept V1, make each row one labelled unit for F-TB1"*. V1 accepted (AC2's cursor-only superseded
  for `limit` by name); F-TB1 fixed in `6498a6dd` (V6 — one labelled unit per row; AC11's per-step label superseded by name), re-checked
  with TalkBack on the device (PASS). Status stays review; a full `ci:local` owed before landing.
- **v1.7 — 2026-12-08 — CODE REVIEW (`bmad-code-review`, three layers, three rounds), fixes in `de4f8e06`.** Round 1 over the branch (Blind / Edge /
  Auditor): 24 raw findings → 0 decision-needed, 8 patch, 1 defer (`deferred-work.md` 13.3b-CR-D1), 6 dismissed with reasons; no Panel
  question. Rounds 2 and 3 over the PATCH diff (1,220 and 1,581 lines): no HIGH; round 2 found the purge too narrow, the counts query
  unbounded and the database-error check too loose; round 3 two MEDIUMs (the foreground seam tested only through a mock; the I11
  residual's cause named wrongly) — all fixed. Annotations by name, ⛔ a word rewritten: AC5 (state-level legs), AC7 (`counts` is also
  `null` on a counts failure — accepted trade), AC12, AC16 (write the Row 53 line from the annotation), I7 (`limit` in the hash), I11
  (the residual is the TTL, any stamp past the server's midnight; the sweeps); Task 2.5 (a forged admin cookie). Owed, not closed
  (`deferred-work.md`): 13.3b-CR-O1 a device pass, -O2 a real-erasure leg, -O3 the counts budget measured. Corrections to my own earlier
  claims are recorded where they were made (the SAVEPOINT's consequence; "where the app always passes"). Status stays review; a full
  `ci:local` on this tip and a device pass are owed before landing; Task 8 after the fast-forward.
- **v1.8 — 2026-12-08 — REBASED onto `origin/main` `da325d0e`, with the SHA map below.** The branch's base moved from `4b707426` to
  `da325d0e` (one records-only commit: the 13.3a landing's CI result). One conflict, in the `sprint-status.yaml` ledger on the first
  commit — a pure prepend, resolved as this branch's `2026-12-08c` line then main's updated `2026-12-08b` line; every later commit applied
  cleanly. Verified: the rebased tip differs from the pre-rebase tip `45ec4add` by exactly main's commit (the 13.3a story file and one
  ledger line); the changed-line set of all 65 files is identical against the old base and the new one; `sprint-status.yaml` parses (337
  rows); the migration journal's `idx` is unique and its `when` strictly increasing (last `0233`). ⚠ **Every branch SHA cited BEFORE this
  entry — in this story (17 distinct ones above this entry), in `.decision-log.md` (`279dc30c`, `3e00f694`, `e1b17cea`) and in the `sprint-status.yaml` ledger
  (`6498a6dd`, `74a06faa`, `7a27b7ea`, `d7ca2f3a`, `e1b17cea`) — is the OLD SHA, and resolves through the table below.** Those records are
  NOT rewritten (a ratified record is never edited — [[feedback_supersede_never_reinterpret]]); this table is the supersession, by name.
  The commit messages carry the same words, so the table is checkable: `git log --format='%h %s' origin/main..HEAD` against it. The
  pre-rebase tip is kept only on a LOCAL branch, `backup/13-3b-pre-rebase-2026-12-08` (not pushed). Landing is a fast-forward, so these
  new SHAs are the final ones unless the branch is rebased again — in which case this table is extended, not replaced. The commit that
  adds this entry is the 25th and is not in the table.

  **SHA map, rebase of 2026-12-08** (oldest first; base `4b707426` → `da325d0e`):

  | old | new | commit |
  |---|---|---|
  | `d7383610` | `fdee3b5b` | records(13.3b): create-story v1.0 - story file on its own branch, pinned … |
  | `46784d0c` | `d1c3e680` | records(13.3b): validate - story v1.0 -> v1.1 (BigDev: "All"); three read-only … |
  | `279dc30c` | `7493d00a` | records(13.3b): QB1 (i) ANSWERED - BigDev: "confirmed." (a person who erases their … |
  | `d7ca2f3a` | `474db274` | decision(13.3b): 2026-12-08-563 author-commit (BigDev) - QB1 (i) a person erased … |
  | `bf1d20d3` | `863fa5bf` | records(13.3b): QB2 A, QB3-QB5 as recommended (BigDev) recorded verbatim … |
  | `e1b17cea` | `bd52f98d` | records(13.3b): Panel note WRITTEN, NOT SENT … |
  | `3e00f694` | `3b4bf5a2` | records(13.3b): Panel note SENT (BigDev: "Hindi is fine, note sent") … |
  | `74a06faa` | `5819ba98` | decision(13.3b): 2026-12-08-564 Trustee-ratified (DR + KB, "Q1 B, Q2 A, Q3 A") - a … |
  | `12447bf5` | `92415495` | records(13.3b): RULED 2026-12-08-564 (DR + KB, "Q1 B, Q2 A, Q3 A") - the note's … |
  | `a33ede76` | `1f6aaaed` | feat(13.3b): Task 1 - migration 0233 (member_attribution read BY CODE, 13.2 D2) and … |
  | `6f13a968` | `e86431be` | feat(13.3b): Task 2.3 - the switch field_worker_people_list, admitted to the … |
  | `fbc9bd24` | `0483675b` | feat(13.3b): Task 2.1 - contracts: the home gains counts (strict, nullable); the … |
  | `3a5d315e` | `e43bccb7` | feat(13.3b): Tasks 2.2, 2.4, 2.5 - GET /api/v1/field-worker/me/members (the people … |
  | `81a39e90` | `3332e2a9` | test(13.3b): Task 2.5 - a MEMBER's access token on GET … |
  | `0d40728e` | `d9b4e65c` | fix(13.3b): Task 4.1 - the refusal LATCH (R13.3a-5, AC13): a stale not-active / … |
  | `bcb5c9c6` | `d44b6b4c` | feat(13.3b): Task 5.1 / 6.4 - field_worker_app copy for the counts and the people … |
  | `d32e16ac` | `42bb723b` | feat(13.3b): Task 3 / 6.1 / 6.2 - the phone: the home's four counts and "See the … |
  | `988377e9` | `bed5f94c` | docs(13.3b): friction-budget - Story 13.3b disposition (no new row: the counts and … |
  | `7a27b7ea` | `ab3caca5` | fix(13.3b): ci:local attempt 1 findings - the people route declares a bounded limit … |
  | `68c374ba` | `d05499ed` | records(13.3b): IMPLEMENTED - story v1.5, Status review (Tasks 0.1, 0.4, 1-7; Task … |
  | `6498a6dd` | `f00e0cd6` | fix(13.3b): F-TB1 - each person row on the people page is ONE labelled unit for a … |
  | `d5b993fa` | `6851ca85` | records(13.3b): BigDev - "accept V1, make each row one labelled unit for F-TB1": V1 … |
  | `de4f8e06` | `60fbd705` | fix(13.3b): code review - the counts never hide the worker's code; names on the … |
  | `45ec4add` | `61ed011c` | records(13.3b): code review - the Review Findings (8 patches applied in de4f8e06, 1 … |
- **v1.9 — 2026-12-08 — CODE REVIEW ROUND 4** (`bmad-code-review 13.3b`, BigDev: "1" for a fresh full pass over the code slice): Blind,
  Edge and Auditor, read-only and un-anchored, over 5,565 diff lines at `6bb50088`. 18 raw findings, 16 after merging: 1 decision
  (BigDev "1" — the people-list switch is ON only for this Pariwar's own version; 13.3b-CR-D1's people half CLOSED, the fee half stays
  open), 6 patches, 9 dismissed; all 7 applied (BigDev "1"), then a review of the patch diff (one MEDIUM in the patch — the home
  invalidation refetched under the people page — fixed with `setQueryData`; four LOWs fixed). AC2 / Task 2.1 annotated for V1. No Panel
  question. Status stays `review`: the two live-DB files touched are NOT run here — owed to `ci:local` on a fresh container before landing,
  with the device pass (13.3b-CR-O1) and Task 8 after the fast-forward.
- **v1.10 — 2026-12-08 — LANDED, Status done.** PR #381 fast-forwarded `da325d0e..9021153c` (`scripts/land.sh 381`; the PR's `ci.yml` run
  48048237708 41/41; `ci:local` 41/41 on the tip). `main`'s run for the push red on attempt 1 (this story's AC1 test timed out at 5 s), green
  on attempt 2; fixed by PR #382 (`bd64a7fd`), and a 6.36b fixture flake met on the way by PR #383 (`b4d6cfa2`) — both landed. The device
  pass for CR-O1 and round 4 ran after the landing: 10/10 PASS, defect 13.3b-F-R4-1 (13.3a's home) deferred. Task 8 done: roster Rows 64 /
  53, deferred-work (13.2 D2 and R13.3a-5 CLOSED; F-R4-1; CI1), epics, sprint-status (`review` → `done`, ledger `2026-12-08l`). Open:
  13.3b-CR-D1 (fee half), -O1 (TalkBack speech and swipe), -O2, -O3, -F-R4-1; KD3's told lines (row 13-3d's note).
