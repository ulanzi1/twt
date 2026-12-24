---
baseline_commit: 2abf09699
---
# Story 3.20: A Member's Designation Is Asked at Registration — for Verification, Identification and the In Memoriam Line

Status: ready-for-dev

<!-- v1.0 — created 2026-12-24 by bmad-create-story in worktree `.claude/worktrees/3-20-designation`, branch
`story/3-20-designation-asked-at-registration`, baseline `2abf09699` (= `origin/main`, `git fetch origin` 2026-12-24; the 11b.6 LANDED
records commit). The row was MINTED by Decision `2026-12-24-626`'s dated line (a) (BigDev: *"New row 3-20 (Recommended)"*); there is ⛔
`epics.md` entry for it (none is owed — the row is decision-minted, like `3-19a` / `3-19b`). Task 0 OPEN: DL1–DL9 are BigDev's;
PQ1–PQ4 go to the Trustee Panel from THIS create-story (the `-626` dated line: *"From the new row (Recommended)"*), Hindi drafts first.
⛔ Validated yet. ⛔ Decision entry yet. ⛔ Routing note yet.

Glyph register: `⛔` NEGATES the words after it ("⛔ API change" = no API change) · `⭐` = action / emphasis · `⚠` = hazard.
Cite rule: `.decision-log.md`, `deferred-work.md` and `sprint-status.yaml` are cited by decision id + clause / item id / row key,
⛔ never by line number (every prepend rots a line cite — footgun #19). -->

## Story

As a **person joining the Trust on their own phone** (and, later, as **a member whose designation has changed**),
I want **to be asked my designation (my post — e.g. "सहायक अध्यापक") once, during joining, and to be able to correct it later**,
so that **the Trust can verify and identify me, and — after my death — my designation appears beside my name on the In Memoriam page,
as the Trustee Panel ruled.**

## The rule (ratified — quote, never paraphrase)

- **`2026-12-24-626` item 1 (Trustee-ratified, DR + KB, F1)** — question as put: *"Where should a member's designation come from, so
  that it can appear on the In Memoriam page?"* Answer as relayed: *"Ask at the time of registration. It's not just for memorial but
  also for verification and identification."* ⇒ a NEW detail collected from every member at registration, with THREE stated purposes:
  the In Memoriam line (`-625` Q3), verification, identification. F1 names ⛔ no row of the note's table — it is the Panel's own answer,
  closest to option B (*"Every member enters their designation in the app (it can change with promotions)"*), whose cost as put was
  *"A new detail collected about every living member, for a page they appear on only after death; many will never enter it, and it can
  be out of date."*
- **`-626` item 4 (the session's reading — ⛔ a ruling):** designation is Tier 3 plaintext (`architecture.md` §2.7); ⛔ no registration
  screen, contract or column carries it today; `-132` cl.3 still binds — designation must ⛔ never become an RBAC scope dimension;
  *"Registration happens on the member's own signup flow AND through field workers' registration drafts (Epic 13) — both are 'the
  time of registration'."*
- **`-626` "Not decided here"** — (a) which row builds it [→ THIS row, dated line]; **(b)** whether members who registered BEFORE it ships
  are ever asked; **(c)** required or optional at registration; **(d)** which screens use it for "verification and identification";
  (e) whether it appears anywhere else (*"the member directory keeps excluding it — `-133` / the matrix"*); **(f)** free text or a list;
  (g) [→ 11b.6, built]; **(h)** the purpose / consent wording members see (*"the T&C draft is counsel's; a new collected detail needs its
  purpose stated"*).
- **`-626` dated line (2026-12-24, author's — BigDev):** (a) *"New row 3-20 (Recommended)"* — *"a NEW row … builds the signup field and
  its Tier 3 storage; row `13-9` picks the field up for field-worker drafts."* (b), (c), (d), (h) *"From the new row (Recommended)"* —
  *"row `3-20`'s own create-story routes them to the Panel, Hindi drafts first."* 11b.6: *"Show when present (Recommended)"* — *"the READ
  that fills it needs storage that does ⛔ not exist yet ⇒ row `3-20` OWES the one selection in `listInMemoriamRoll`"*.
- **`-625` item 3 (Q3, widened)** — the In Memoriam line shows *"district + month and year of death + school / office / institution +
  designation"*. **`-627` item 14** — *"The wire field, matrix field (`designation`, `pii_tier: 3`, optional) and the render are built;
  the read is ⛔ not (⛔ no storage exists) — row `3-20` OWES that one selection, so the field is absent for every entry until then."*
- **Free text vs a list is the AUTHOR's** (`-626` (f), the row's minting text: *"Free text vs a list is the author's."*) — DL2.
- **What binds but is ⛔ changed here:** `-132` cl.3 / `-133` cl.3 (designation PERMANENTLY RBAC-ineligible); `-133` cl.2 (*"Only Super
  Admin / Trustee Panel may create or materially redefine directory attributes"*) — designation is built as a MEMBER fact (DL1), ⛔ a
  directory attribute, exactly as `-330` SW2 built the workplace (*"a POSTING fact (platform-common, like the district), ⛔ never a
  directory attribute, ⛔ never an RBAC scope"*). The directory, `/sahyog` and the Sahyog Vivran page keep excluding designation (the
  matrix's 11b.6 dated notes; `packages/contracts/tests/public-pages.test.ts` "⛔ declares NO school / designation / block field on any
  surface" — In Memoriam its only exception).

**Policy meaning (AI-10-1):** this story introduces a predicate that gates a member's access to a benefit **only if the Panel rules PQ2
"required"** (the recommendation). Then, in the member's terms: *"You cannot finish joining in the app — and so cannot pay the joining
fee or start your lock-in — until you write your designation; anyone can answer it (a retired member writes their last post)."* If PQ2
is "optional", ⛔ no benefit predicate is introduced: *"The Trust asks your designation when you join; you may leave it for later, and
nothing you receive depends on it."* Checked against the Niyamavali: ⛔ yet — at Task 0.4, over the private `docs/legal/niyamavali.md` /
`.hi.md` (the legal corpus is private by design — [[project_legal_corpus_private_repo_split]]; cite section numbers, ⛔ paste text —
footgun #67(h)); the result goes into the decision entry and this note (the rulebook is unratified ⇒ a mismatch is an owed amendment, ⛔
a blocker — [[feedback_niyamavali_rulebook_not_spec]]). ⚠ The step does ⛔ enter `evaluateLockInGate`: like the workplace step today, it
is required by the WIZARD and by the 3.18 resume rule (`getJoiningNextStep`), ⛔ by the server's lock-in gate (DL3, AC5) — the sentence
above is true of the app, ⛔ of a hand-built API client.

## Task 0 — governance FIRST (⏳ OPEN)

### 0.1 — Build decisions DL1–DL9 (BigDev's — template §0: HOW it is built; each changes ⛔ who sees what, except where named)

| DL | Question | Options (recommended first) | Cost of the recommendation |
|---|---|---|---|
| **DL1** | Where a designation is stored | **(A)** A NEW append-only table `member_designations` (`designation_id` uuid PK, `member_id`, `pariwar_id`, `designation` `piiColumn(3, 'member_designation')` NOT NULL until erased, `created_at`); RLS like `member_postings` (`0031_member-postings.sql`); `GRANT SELECT, INSERT` + the erasure arm (DL5); the CURRENT value = newest `created_at`, then `designation_id`. A member fact, platform-common — ⛔ a directory attribute, ⛔ an RBAC scope; `architecture.md` §2.7 gets a DATED line in `-330` SW2's shape (its `:1591` annotation is the model), ⛔ an edit of the `-132`/`-133` amendment. · (B) A column on `member_postings` — each posting row carries it: a promotion without a transfer cannot be recorded; every Life-Events transfer (`(life-events)/posting.tsx`, the shared `<WorkplacePicker>`) must re-ask; the posting contract is a `.strict()` discriminated union on `choice` with a `retired` arm. · (C) `members.custom_fields` via the 10.12 registry — a Pariwar-authored, per-Pariwar, staff-only (`pariwar.manage_custom_fields`) registry: `-133` cl.2 and `-626`'s "every member" pull against it; ⛔ exported, ⛔ erased. · (D) A column on `members` — a "CERTIFIED PII-FREE TABLE" (`schema/members.ts` header); 11b.6's source fence (`packages/domain/tests/pool/in-memoriam-roll-source-fence.test.ts`) fails on any whole word `members` in the roll's code closure. | One new table, migration, RLS policy, guard and the export / erasure wiring. A dated architecture line. |
| **DL2** | Free text or a list (`-626` (f), author's) | **(A)** **Free text**, one line, validated like the workplace's typed name (a client rule mirroring a server rule line for line — `apps/mobile/lib/workplace.ts` `isPlausibleTypedText` / `packages/domain/src/member/workplace.ts` `isValidTypedWorkplaceText`), stored as typed after NFC + invisible-character stripping. · (B) A fixed list (values minted by an author-commit decision — member-facing ⇒ ⛔ under `-210` cl.2, footgun #75(c)) + "Other — type it". · (C) A list only. ⚠ PRD FR-1's *"Eligibility-category dropdown … No 'other.'"* (`prds/prd-TWT-2026-05-22/prd.md`) was ⛔ never built and is an ELIGIBILITY category, ⛔ a designation — ⛔ built here. | Spellings vary; the In Memoriam page shows it in the script it was typed in (a Hindi designation on the English page, as names already are); ⛔ structured matching for staff. (B) needs list values in hi / en, a code→label map on the public site, a contract change on the In Memoriam wire, and STILL free text for "Other". |
| **DL3** | Where it sits in joining | **(A)** Its OWN step `designation`, right after `workplace`, before `nominees`: `WIZARD_STEPS` gains it (`apps/mobile/lib/wizard-steps.ts`); `workplace.tsx`'s `onSaved` goes to `/(signup)/designation`, which goes to `/(signup)/nominees`; new routes `GET` / `POST /api/v1/member/designation`. If PQ2 = required, the 3.18 resume rule gains it (AC5). ⛔ Added to `evaluateLockInGate` (the workplace precedent: resume-required, ⛔ gate-required). · (B) A field on the workplace screen, sent in the posting request — couples to DL1 (B); the picker is shared with Life Events. | "Step N of M" grows by one. If required: three lockstep lists change (AC5); `MEMBER_JOINING_NEXT_STEPS`' header warns *"A NEW step would make an installed app's parse throw and the card hide"* — ⛔ installed app exists (⛔ production deployment, BigDev 2026-09-22; ⚠ re-confirm at Task 0.3). |
| **DL4** | Changing it later (a promotion; a correction — the DPDPA right to correct) | **(A)** Life Events gains *"My designation"* (`apps/mobile/app/(life-events)/designation.tsx` + a row on `(life-events)/index.tsx`), reusing the step's component; each save is a new row. · (B) ⛔ now — deferred `3.20-D2` with a trigger. | One more Life Events row and screen. |
| **DL5** | What erasure (3.12 RTBF) does to it | **(A)** **Erased** — member-typed free text, the `workplace_requests` precedent (`anonymize.ts` NULLs its typed text under the guard's erasure arm; `0164`'s `workplace_requests_guard()` is the shape): a new `member_designations_guard()` allows INSERT, and an UPDATE ONLY setting `designation` to NULL; `anonymizeMember` runs it. · (B) Retained as Tier 3 history (`architecture.md` §2.7: Tier 3 *"retained for historical contribution records"*). | A guard function + an UPDATE grant scoped by the guard (footgun #37(a)/(f): run the CHECK against the anonymizer's UPDATE; the column NOT NULL ⇒ the erasure needs a nullable column or a sentinel — the dev picks NULLABLE + a CHECK `designation IS NOT NULL OR erased_at IS NOT NULL`, or the `[anonymized]` sentinel `memberDomain.ANONYMIZED_SENTINEL`; say which in the migration header). |
| **DL6** | The member's data export (3.11) | **(A)** `profile.json` gains `designations` (each value and the IST date it was given, newest first), beside `postings` (`packages/domain/src/data-export/assemble.ts` postings read + map; `ProfileSection` `.strict()` in `packages/contracts/src/data-export/data-export.ts`; `apps/jobs/src/data-export.ts` parses every section). · (B) Omitted. | ⚠ Footgun #75(e): *what the export contains* was the Panel's in `-504` / `-508` — for STAFF-made data. This is the member's own words, exported as `postings` are ⇒ the author MATCHES the postings precedent; if BigDev reads it otherwise it becomes PQ5. The jobs role must SELECT the new table (footgun #76(e) — superuser CI hides a missing GRANT). |
| **DL7** | Which value the In Memoriam line shows (the `-627` item 14 read) | **(A)** The newest designation RECORDED at or before the drive's close instant — `COALESCE(DRIVE_CLOSED_AT(now), now)`, the instant `DECEASED_DISTRICT` / `DECEASED_WORKPLACE_NAME` use (`packages/domain/src/pool/public-read.ts`) — as a NEW fragment `DECEASED_DESIGNATION(now)`, correlated to the bare `"claims"` (⛔ aliased — 11b.6 Trap 1); an erased (NULL) value ⇒ absent. · (B) The newest ever. | One more correlated subquery per roll entry (bounded by the page cap 50). |
| **DL8** | The write while a death report stands | **(A)** Refused `409 designation.death_reported` — the Life Events posting route's rule (`life_events.death_reported`), the ONE predicate by call (`claimDomain.isDeathReportStanding`), ⛔ a copy; a new error code (minted in the decision entry). · (B) Allowed. | A family holding the phone cannot change it after a report (they could otherwise change what the In Memoriam line shows). |
| **DL9** | The go-live hold | **(A)** A NEW launch-gate row (decision-authored): *the published privacy policy names "designation" and counsel's basis covers it* — before a build with this step reaches members (`-306`'s and Row 31's shape: *"the privacy notice names them"*; `-626` (h)). ⛔ A feature flag (a flag is a capability-bar entry needing Trustee attestation — footgun #80(a)). The PUBLIC half needs ⛔ new hold: designation on `/in-memoriam` goes live only with the roll (`IN_MEMORIAM_ENABLED`, Rows 17, 73 (f), 74 (j) — footgun #90(a): the hold sits on the row that makes the subject exist) — a DATED line on Row 17 at landing. · (B) A leg on Row 31. | One more row on the roster. Row 31 is Story 6.36's peer-mesh data basis — a different purpose. |

**When answered:** ONE author-commit decision entry (`2026-12-24-630` or the next free number — re-grep EVERY local and remote ref and
every worktree's `.decision-log.md` immediately before the commit, footgun #88(a)) recording DL1–DL9 verbatim, the mints (the table, the
routes, the contracts, the error code, the audit action, the copy namespace and keys, the matrix description, the roster row), committed
ALONE before any code ([[feedback_governance_commits_precede_implementation]]; stage the draft in the scratchpad, try the insert, ask
once on a refusal — [[project_decision_log_writes_user_inserted]]); then story → v1.1. ⚠ If any answer is not (A), re-read every AC,
Task and test below for sentences that describe the other option (footgun #86(a)).

### 0.2 — The Panel's questions PQ1–PQ4 (`-626` (b), (c), (d), (h)) — AS PROPOSED, ⛔ told lines (footgun #82(e))

Template §0 passes for each: what the Trust COLLECTS about every person and DISCLOSES to whom (PQ1, PQ3, PQ4); whether a benefit is
GATED (PQ2). Each is ONE question (footgun #83(a)); each "Our reading" is one of its option rows (#47(b)).

| PQ | Question (plain) | A (recommended) | B | C | The one fact that decides it |
|---|---|---|---|---|---|
| **PQ1** (b) | Are people who joined before this is built asked? | **⛔ asked — only people who join after it is built are asked at joining** (anyone may add it later in Life Events, DL4). Cost: anyone who joined earlier has ⛔ designation unless they add it; their In Memoriam line shows none. | Asked ONCE by a card on the app's Home screen, which they can dismiss. Cost: a new ask on every earlier member's Home; one more card. | Asked, and must answer before using the app. Cost: a member is blocked from their own app until they answer. | ⛔ Member has joined through a production app yet (⚠ BigDev to re-confirm at Task 0.3 — confirmed 2026-09-22: *"code is not in production"*) ⇒ if this ships before members' joining goes live, "earlier members" is an EMPTY set. |
| **PQ2** (c) | Must a person write their designation to finish joining? | **Required, but everyone can answer** — the workplace step's shape (*"a REQUIRED signup step … that ⛔ never blocks"*, `-330` SW7): a retired member writes their last post. Cost: a person who will not say cannot finish joining in the app (the AI-10-1 predicate above); some may type anything to get past. | Optional — a *"Not now"* button. Cost: many will skip; the In Memoriam line and staff checks lack it for them. | — | `-626` gives it two purposes beyond the memorial (verification, identification) — both need it from everyone. |
| **PQ3** (d) | Which Trust staff screens show it, for "verification and identification"? | **Two screens where staff already check who someone is:** (i) the identity-check page (staff confirming a typed-in identity, Story 3.13 — beside the posting line) and (ii) the District Admin's death-claim membership check (`MembershipCheckControl.tsx` — beside the posting district). Cost: the staff who check identity and death claims see a member's designation (a new staff disclosure). | A + member search / status and the helpdesk. Cost: a wider staff audience. | None yet — kept; shown to the member and (after death) on In Memoriam only. Cost: "verification and identification" is ⛔ delivered until a later ruling names screens. | Both A screens already show the member's posting (district / workplace) to the staff doing the check (`IdentityCheckDetailPage.tsx`, `MembershipCheckControl.tsx`). |
| **PQ4** (h) | The words a person sees when asked | **As drafted below**, the purpose line naming verification AND the In Memoriam page. Cost: the step mentions death at joining. | As drafted, without the In Memoriam sentence. Cost: the member is ⛔ told one of the three purposes the Panel gave it. | — | The privacy policy naming the new detail is counsel's (DL9's roster row), ⛔ this question. |

**Draft member words (⭐ shown to BigDev in Hindi FIRST — [[user_bigdev_reads_hindi_member_copy]]; ⛔ final until PQ4 rules):**

| Key (proposed; namespace `designation`) | हिन्दी | English |
|---|---|---|
| `title` | आपका पद | Your designation |
| `body` | आप किस पद पर कार्यरत हैं? जैसे: सहायक अध्यापक, प्रधानाध्यापक, लिपिक। | What is your designation? For example: Assistant Teacher, Head Teacher, Clerk. |
| `retired_hint` | यदि आप सेवानिवृत्त हैं, तो अपना अंतिम पद लिखें। | If you have retired, write your last designation. |
| `purpose` | ट्रस्ट इससे आपकी पहचान की पुष्टि करता है। आपके निधन के बाद, यह 'स्मृति में' पृष्ठ पर आपके नाम के साथ दिखाया जाएगा। | The Trust uses this to confirm who you are. After your death, it is shown with your name on the In Memoriam page. |
| `field_label` | पद | Designation |
| `error_empty` | कृपया अपना पद लिखें। | Please write your designation. |
| `error_invalid` | यह पद पढ़ा नहीं जा सका। कृपया अक्षरों में लिखें। | This designation could not be read. Please write it in letters. |
| `save_failed` | सहेजा नहीं जा सका। कृपया फिर से प्रयास करें। | Could not save. Please try again. |
| `life_events.row` | मेरा पद | My designation |
| `life_events.saved` | आपका पद बदल दिया गया है। | Your designation has been updated. |
| `not_now` (only if PQ2 = B) | अभी नहीं | Not now |

(`continue` reuses the existing signup button key — ⛔ a new one.) `पद` is the word: ⛔ `पद`/`पदनाम` key exists in the repo today
(`common.json`'s only `पद` is *"समानांतर संगठन में पद धारण करना"*, a different sense); the In Memoriam render test's sample is
`'अध्यापक'`.

### 0.3 — Order of work (each commit ALONE, before code)

1. BigDev answers DL1–DL9 and reviews the Hindi drafts (AskUserQuestion) → the `-630` decision entry (0.1).
2. BigDev re-confirms the PQ1 deciding fact (⛔ member has joined through a production app).
3. The routing note `trustee-panel-routing-note-2026-12-2X-3-20-designation.md` from the TEMPLATE (§0 FIRST; plain question, the one
   fact, options with honest costs, "how much to trust this note" — it must disclose that the 11b.6 follow-up note recommended F1 = A
   (the District Admin records it at claim approval) and the Panel chose otherwise; evidence LAST with E4 commands RUN). Committed ALONE;
   SENT; the SENT line only once it went out ([[feedback_shown_to_panel_means_sent]]).
4. The ruling transcribed as a new Trustee-ratified decision; story → next version; every AC re-read against it.
5. ⚠ **Tasks 1–9 wait for the ruling on PQ2 and PQ3** (they change the resume rule and the admin screens). Tasks 1–3 (storage, write,
   In Memoriam read) are independent of PQ1–PQ4 and MAY start once the DL entry is in.

### 0.4 — The Niyamavali re-run (AI-10-1)

Read `docs/legal/niyamavali.md` / `.hi.md` in the private corpus for anything on information a member gives at joining, membership
conditions and the memorial (Part 10 item (c), §6.5 — 11b.6 found both pre-date `-162`). Record: consistent / owed amendment, with
section numbers only.

## Acceptance Criteria

> Written to the RECOMMENDED answers (DL* = A; PQ1 A, PQ2 A, PQ3 A, PQ4 A). ⚠ A different answer changes the ACs it names.

**AC0 — Governance before code.** The DL entry, the routing note, its SENT line and the Panel's ruling are each committed ALONE, in
that order, before the first code commit of the task they govern (0.3 item 5). Every status word in the records names its instrument
(decision id, commit SHA — written AFTER `git commit`, footgun #44(c)).

**AC1 — Storage (DL1 A, DL5 A).** Migration `0244_member-designations.sql` (or the next free number after `git fetch origin`; hand-written,
journal entry only — snapshots stop at `0020`) creates `member_designations` with: RLS enabled + forced, the tenant policy of
`member_postings` (`0031`), `GRANT SELECT, INSERT` to the app role, `GRANT SELECT` to the jobs / service role that runs the export
(footgun #76(e) — check `twt_service`), the guard function `member_designations_guard()` (INSERT allowed; UPDATE allowed ONLY when the
sole change is the erasure of `designation`; DELETE refused) and an index `(pariwar_id, member_id, created_at DESC, designation_id DESC)`.
The Drizzle schema `packages/domain/src/schema/member_designations.ts` declares `designation` with `piiColumn(3, 'member_designation')`
(`packages/domain/src/encryption/column.ts`) and is exported from the schema index. SQLSTATEs named per operation in the migration
header (footgun #81(e)): an UPDATE of any other column → the guard's code; a cross-tenant INSERT → RLS `42501`.

**AC2 — The rule for a valid designation (DL2 A).** One server function `isValidDesignationText` in
`packages/domain/src/member/designation.ts` and a client mirror in `apps/mobile/lib/designation.ts`, LINE FOR LINE (the
`isPlausibleTypedText` / `isValidTypedWorkplaceText` pair is the model, with its header saying so): NFC; strip zero-width and bidi
control characters (U+200B–U+200F, U+202A–U+202E, U+2060–U+2064, U+FEFF — the 11b.6 CR1-P2 set, `normalisePublicName`); collapse
whitespace; 2 to 80 characters after that; at least one letter (`\p{L}`); ⛔ a URL, ⛔ an email, ⛔ only digits / punctuation. The STORED
value is the normalised text. ⛔ Truncation (a refusal, never a cut — footgun #58(a): never inside a Devanagari cluster). Legs: invisible-only,
bidi-wrapped, joiner-only, digits-only, a URL, 1 and 81 characters, a Devanagari value with matras and conjuncts (`प्रधानाध्यापक`) at
exactly 80 code points.

**AC3 — The write and read routes (DL3 A, DL8 A).** `POST /api/v1/member/designation` (member session; `Idempotency-Key` header as the
posting route; per-member write rate limit as the posting route) body `MemberDesignationRequest` `{ designation: string }` `.strict()`
(contract `packages/contracts/src/members/designation.ts`, size bound only — `z.string().max(1000)`, the `TypedText` precedent; the RULE is
AC2's, server-side, answering `422 designation.invalid`). In ONE scope transaction: `claimDomain.isDeathReportStanding` → `409
designation.death_reported` (by call — `apps/api/tests/unit/erasure-and-death-report-fence.test.ts` stays green UNEDITED), then INSERT;
COMMIT, then the idempotency result is recorded ([[project_idempotent_write_handler_shape]]), then ONE audit line (action minted in the
DL entry; ⛔ the text in its context). Answers `201 { designation }`. `GET /api/v1/member/designation` → `200 { designation: string |
null }` (the newest row; `null` when none or erased), `Cache-Control: private, no-store`. Both in `openapi/v1.yaml`
(`pnpm contracts:check-openapi-determinism`); the api-client gains `memberAuth.designation(signal?)` / `memberAuth.saveDesignation(body,
idempotencyKey)`. ⛔ Domain event (⛔ consumer exists — a write-only event is footgun #7's tell). Per-outcome table, each row traced to
its guard (footgun #89(b)):

| Caller / world | Answer | Answered by |
|---|---|---|
| ⛔ session | 401 | `requireMemberSession` (valid body sent — footgun #67(g)) |
| body fails the contract (extra key, ⛔ string) | 400 | zod, before the preHandlers |
| rule fails (AC2) | 422 `designation.invalid` | handler |
| a death report stands | 409 `designation.death_reported` | handler (the ONE predicate) |
| same `Idempotency-Key` replayed | the first answer, ⛔ a second row | idempotency store |
| valid | 201, one row | handler |
| member in ANOTHER Pariwar's row | invisible | RLS + `pariwar_id` |

**AC4 — The signup step (DL3 A; PQ2 A; PQ4 A).** `apps/mobile/app/(signup)/designation.tsx` + a shared
`apps/mobile/components/designation/DesignationForm.tsx`: title, body, retired hint, purpose line, one text field (label `field_label`,
`autoCapitalize` off, `maxLength` ⛔ set — AC2 refuses), *Continue* enabled only by a client-valid value; the server's 422 shows
`error_invalid`, a 409 / 5xx / network failure shows `save_failed` (spoken once — the 3.15b helper; focus kept on the field —
3.15a's rule); prefilled from `GET` when a value exists (a returning person). Saved ⇒ `router.replace('/(signup)/nominees')` (inline
literal — typed routes). `WIZARD_STEPS` gains `'designation'` after `'workplace'`; `workplace.tsx`'s `onSaved` goes to
`'/(signup)/designation'`. Copy: a new namespace `designation` registered in `packages/i18n/src/catalog.ts`, hi + en, keys as approved at
PQ4 (parity: `pnpm i18n:check`); the screen and the namespace file added to `microcopy.yaml` `copy_globs` (footgun #22(a): read the
list, ⛔ the header) and every tone regex run over the new values (#88(c)).

**AC5 — Returning to joining (PQ2 A; 3.18).** `getJoiningNextStep` (`packages/domain/src/member/joining-next-step.ts`) returns
`'designation'` after the workplace check and before `nominees` when the member has ⛔ row in `member_designations` with a non-null value
(an erased value cannot occur in a not-joined state — RTBF needs `withdrawn` / `terminated`, footgun #59(a)). The three lockstep lists
gain it in the same position: `JOINING_NEXT_STEPS`, `MEMBER_JOINING_NEXT_STEPS` (`packages/contracts/src/members/joining-next-step.ts`),
`FINISH_JOINING_HREFS` (`apps/mobile/components/fee/JoiningFeeHomeCard.tsx`); their lockstep tests
(`apps/api/tests/unit/joining-next-step-lockstep.test.ts`, `packages/contracts/tests/members-joining-next-step.test.ts`,
`apps/mobile/tests/unit/joining-fee-home-card.test.ts`) updated. ⛔ `evaluateLockInGate` change. ⚠ The field-worker joining checklist
(13.3f — `packages/domain/src/member-attribution/read.ts`, `packages/contracts/src/field-workers/self.ts` `workplaceGiven`) is ⛔ changed:
showing a worker whether a person gave a designation is a disclosure to the worker ⇒ recorded as `3.20-D1` (AC10), ⛔ built.
⚠ If PQ2 = B: ⛔ AC5 change (the step is optional, like `whatsapp`, ⛔ resumed); AC4 gains `not_now`.

**AC6 — Life Events (DL4 A).** `apps/mobile/app/(life-events)/designation.tsx` renders `DesignationForm` with the current value prefilled,
save ⇒ `life_events.saved` and back; a row `life_events.row` on `(life-events)/index.tsx`. The 409 `designation.death_reported` shows the
copy Life Events already shows for `life_events.death_reported` (reuse the key — ⛔ new words). `apps/mobile/` new files ⇒ a
`friction-budget.md` disposition row (footgun #64(f)).

**AC7 — The In Memoriam read (`-627` item 14; DL7 A).** `packages/domain/src/pool/public-read.ts` gains `DECEASED_DESIGNATION(now)`:
the newest `member_designations.designation` for `"claims"."deceased_member_id"` in `"claims"."pariwar_id"` with `created_at <=
COALESCE(DRIVE_CLOSED_AT(now), now)`, ordered `created_at DESC, designation_id DESC LIMIT 1`, ⛔ aliasing `pools` / `claims`. Its doc
cites `-625` Q3 / `-627` item 14 / this story and says it uses the district's instant (change one, check the other).
`InMemoriamRollEntry` gains `designation: string | null`; `listInMemoriamRoll` selects it; the 11b.6 source fence
(`in-memoriam-roll-source-fence.test.ts`) adds the fragment to its presence list and STILL fails on the word `members` (the new table's
symbol `memberDesignations` does ⛔ match its regex — verify). The handler (`apps/api/src/modules/public-pages/handlers.ts`, the
`inMemoriam` map) passes it through `normalisePublicName` and spreads it only when non-empty — the workplace's exact pattern — replacing
the *"⛔ no storage yet; row `3-20` owes the read"* comment with a dated line. An `[anonymized]` member's whole entry is already dropped by
the name sentinel; an erased designation (NULL) is absent. ⛔ Contract, render or page change (`in-memoriam.ts`'s `designation` stays
`z.string().min(1).optional()`; its doc comment and the matrix description `public-vs-private-matrix.yaml` `in-memoriam` `designation`
get DATED lines — *"filled from `member_designations` by row `3-20`"* — ⛔ rewritten).

**AC8 — The staff screens (PQ3 A).** (i) The identity-check detail (`packages/contracts/src/members/identity-check.ts` — the detail's
posting object or a sibling `designation: string | null`; the API detail read; `apps/admin/src/modules/identity-checks/IdentityCheckDetailPage.tsx`
— a line beside the posting line) shows the CURRENT designation; it obeys `-504`'s rule as the detail does (shown only while a check is
awaited and every field can be read — the designation is ⛔ a reason to withhold the identity; its absence shows `noDesignation`). (ii) The
death-claim membership check (`MembershipCheckControl.tsx`, beside `latest_posting_district`; its preview contract and read) shows the
designation as at the same instant as that district. Admin copy (English, the admin's `i18n-en.ts` files) approved by BigDev. ⛔ Any
other staff screen (PQ3 B is ⛔ built). ⚠ Each new contract key on an existing `.strict()` response: every fixture changes
([[project_contracts_tests_outside_tsc]]).

**AC9 — Data rights (DL5 A, DL6 A).** Export: `assemble.ts` reads `member_designations` for the member (newest first) and maps
`profile.designations: { designation: string | null, givenOn: 'YYYY-MM-DD' }[]` (IST date); `ProfileSection` gains the strict array;
the `apps/jobs/tests/data-export.test.ts` strict-parse fixtures updated; a live leg proves the jobs role can SELECT the table (run as the
jobs role, ⛔ superuser — #76(e), #83(b)). Erasure: `anonymizeMember` (`packages/domain/src/member/anonymize.ts`) erases every
`member_designations` row's text for the member in the same transaction (DL5's chosen form); its doc-block's retained/erased list gains the
line; a live leg seeds the rows the way production writes them (#70(e)), runs `anonymizeMember` on a `withdrawn` member and proves the
text gone and the guard refusing any other UPDATE.

**AC10 — Records at landing (each records commit alone).** `architecture.md` §2.7 dated line (DL1); `deferred-work.md`: `11b.6-D4`'s
READ half DISCHARGED by this row (⛔ deleted — [[feedback_closure_language_precision]]); `3.20-D1` (the 13.3f checklist — observation;
owner BigDev; trigger: before field-worker registration goes live, Row 48); `3.20-D2` only if DL4 ≠ A; the field-worker draft remains
row `13-9`'s (its row block already carries the note — ⛔ re-written); roster: DL9's new row (minted by the DL entry) and a Row 17 dated
line (designation now filled; still behind `IN_MEMORIAM_ENABLED`); the sprint ledger entry. Merged ≠ live.

## Tasks / Subtasks

- [ ] **Task 0 (governance FIRST — AC0)** — 0.1 DL entry · 0.2/0.3 routing note, SENT, ruling recorded · 0.4 Niyamavali re-run. Before
  each governance commit: `git fetch origin`, `git worktree list`, `git show <each story branch>:.decision-log.md | grep -m1 '^### Decision'`
  (13-6 is live beside this row) — take the next free id.
- [ ] **Task 1 — storage (AC1)**: migration + journal, schema file + index export, RLS / grants / guard / index. Live legs: INSERT,
  other-column UPDATE refused, DELETE refused, cross-tenant refused, erasure UPDATE allowed.
- [ ] **Task 2 — the rule + routes (AC2, AC3)**: domain `designation.ts` (`isValidDesignationText`, `recordMemberDesignation`,
  `getMemberDesignationLatest`, `getMemberDesignationAt(db, …, instant)` for AC8 (ii)); contract + index export; route + handler (model:
  `apps/api/src/modules/life-events/handlers.ts` `updatePosting` — its lock, idempotency and audit order); OpenAPI; api-client; the
  login-wall walk covers it (session-guarded ⇒ ⛔ allow-list edit).
- [ ] **Task 3 — the In Memoriam read (AC7)**: fragment, entry type, select, handler map, fence presence list, dated comments. Update the
  domain exact-shape leg (`packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts` "the name ciphertext, the district, ⛔ no
  workplace and ⛔ no date by default" — its `toEqual` gains `designation: null`) and add legs modelled on its workplace legs: a value
  shows; a value recorded AFTER the drive closed does ⛔ show (the closed-vs-live leg's instant); the newer of two rows wins; an erased
  value is absent; another Pariwar's row is ⛔ read. API leg (`apps/api/tests/integration/public-pages/in-memoriam.spec.ts`): seeded
  designation on the wire; a bidi / zero-width-wrapped value normalised (the CR1-P2 leg's shape); exact bodies updated. Seed the roll
  gate ON (`IN_MEMORIAM_ENABLED`) or every leg is vacuous (footgun #12).
- [ ] **Task 4 — the signup step (AC4)**: screen, component, `WIZARD_STEPS`, `workplace.tsx` next route, copy namespace + catalog +
  microcopy globs. Mobile tests: the progress header counts it; Continue disabled until valid; 422 / 409 / network copy; prefill; the
  next route. ⚠ Make the test `t` return locale-distinct words and check the tamagui mock carries the a11y props asserted (#71(d)).
- [ ] **Task 5 — resume (AC5)** — only if PQ2 = A.
- [ ] **Task 6 — Life Events (AC6)** + friction-budget disposition.
- [ ] **Task 7 — staff screens (AC8)** — only as PQ3 rules.
- [ ] **Task 8 — data rights (AC9)**.
- [ ] **Task 9 — verification**: `pnpm turbo lint` + `pnpm turbo test` before the PR ([[feedback_run_turbo_lint_and_test_before_pr]]);
  `pnpm --filter @twt/api typecheck` (4 GB); live-DB suites ([[index_ci_and_db_tests]]); `pnpm contracts:check-openapi-determinism`;
  `pnpm i18n:check`; `pnpm microcopy:test` + `pnpm microcopy:check` (root gates outside turbo — [[project_ci_root_gates_and_ubuntu_runner]]);
  the friction-budget gate; mutants on every load-bearing leg, each paired with the leg it turns RED (say "proven RED" only for legs
  actually mutated — [[feedback_say_proven_red_only_for_legs_actually_mutated]]); the emulator pass yourself
  ([[feedback_run_emulator_pass_without_asking]]): join → workplace → designation → nominees; kill mid-step → "Continue joining" lands on
  designation; Life Events change; TalkBack non-blocking (`-568`).
- [ ] **Task 10 — records (AC10)** at review / landing.

## Dev Notes

### What exists (read before editing — current state, change, keep)

- **Wizard** — `apps/mobile/lib/wizard-steps.ts`: `['tc','assisted','kyc','workplace','nominees','medical','whatsapp','payment']`; the
  header `(signup)/_layout.tsx` computes "Step N of M" from it (a skipped step is ⛔ taken off the count). Typed routes refuse computed
  hrefs ⇒ each screen hard-codes its next route. `(signup)/workplace.tsx` is 18 lines: `<WorkplacePicker submitLabel onSaved={() =>
  router.replace('/(signup)/nominees')} />` — CHANGE only the literal. KEEP the picker untouched (shared with Life Events).
- **Resume (3.18)** — `getJoiningNextStep`: state ∈ `pending-kyc` / `pending-fee`; tc → assisted/kyc → workplace (`getMemberPostingLatest
  === null`) → nominees → medical → payment; `whatsapp` never resumed. The workplace is a RESUME requirement only — ⛔ in
  `evaluateLockInGate`; designation copies that exactly.
- **Posting write** — `apps/api/src/modules/life-events/handlers.ts` `updatePosting`: one scope tx, advisory lock
  `lockMemberPostingWrites`, the choice locks, insert, event `member.posting_updated`, COMMIT, idempotency result, audit. The
  designation route copies the tx / idempotency / audit order, ⛔ the event, ⛔ the posting locks.
- **In Memoriam (11b.6, landed)** — `listInMemoriamRoll` (`packages/domain/src/pool/public-read.ts`): `selectDistinctOn` over `pools ⋈
  claims` (unaliased), LEFT JOIN `memberKycProfiles`, WHERE Pariwar / `SAHYOG_DRIVE_VISIBLE_POOL_STATES` / `NAME_PUBLICATION_AUTHORISED(now)` /
  `NO_LATER_ALIVE_FINDING`; `DECEASED_DISTRICT(now)` and `DECEASED_WORKPLACE_NAME(now)` pick the newest posting with `created_at <=
  COALESCE(DRIVE_CLOSED_AT(now), now)`. The word `designation` does ⛔ appear in that file. Contract `in-memoriam.ts`:
  `designation: z.string().min(1).optional()` (⛔ `null`, ⛔ `''`). Render: `MemorialRecord.astro` prop, `in-memoriam-render.ts` joins
  `[district, monthYear, workplaceName, designation]` with ` · `, `in-memoriam.astro` gates by `visible('designation')`. ⇒ Only the
  domain read and the handler change.
- **Erasure** — `anonymizeMember` RETAINS `member_postings` and Tier 3; NULLs `workplace_requests` typed text under its guard's erasure
  arm (`0164` `CREATE OR REPLACE FUNCTION workplace_requests_guard()`). RTBF is refused while a death report stands (`rtbf-legality.ts`).
- **Export** — `assemble.ts` exports postings with the workplace name into `profile`; `ProfileSection` and its `postings` items are
  `.strict()`; `apps/jobs/src/data-export.ts` parses `profile.json` with it.
- **Staff screens** — `IdentityCheckDetailPage.tsx` renders `[d.posting.district, d.posting.workplace_name].join(' · ')` (contract
  `packages/contracts/src/members/identity-check.ts`); `MembershipCheckControl.tsx` renders `preview.latest_posting_district`.
- **Designation today** — ⛔ column, table, request contract or domain code (grep, case-insensitive, `packages` + `apps`): only the
  matrix yaml (In Memoriam field + "never on this surface" notes on directory / sahyog), `in-memoriam.ts`, comments (`directory.ts`,
  `matrix.ts`, `news_posts.ts`, `handlers.ts`), the public render and tests.

### Traps (inherited — each has bitten this codebase)

1. **Never alias `pools` / `claims`** in the roll SQL — `NAME_PUBLICATION_AUTHORISED` correlates to the bare names (11b.6 Trap 1); a
   same-named outer column makes a correlated subquery a tautology ([[project_epic6_drizzle_correlated_subquery_bug]]).
2. **The roll's source fence bans the word `members`** — import `schema/member_designations.ts`, ⛔ `schema/members.ts`; name nothing
   `members` in the fragment or its comments.
3. **The microcopy gate scans comments** in globbed files ([[project_microcopy_gate_scans_admin_code]]) — "report" is banned in some
   globs; keep `designation.death_reported` out of scanned comments or check the glob.
4. **`.strict()` responses + fixtures outside tsc** — every response gaining a key breaks fixtures only at test time
   ([[project_contracts_tests_outside_tsc]]); grep `tests/` for exact `toEqual` bodies (#31(a), #90(b)).
5. **A new required export key** — strict-parsed in jobs ([[project_data_export_sections_strict_parsed]]).
6. **Append-only guard + erasure column** — REPLACE the guard function when the erased column set changes
   ([[project_append_only_guard_names_erasure_columns]]); test DDL on a `pg_temp` clone ([[project_test_only_ddl_use_pg_temp_clone]]).
7. **Unicode escapes land raw** in written files — build the test characters with `String.fromCharCode`
   ([[project_unicode_escapes_written_raw]]).
8. **`vitest -t` is a regex** — a `(c)` in a name skips everything with rc 0 ([[project_vitest_t_filter_regex_false_green]]).
9. **IST vs UTC** — `givenOn` is the IST date; read `today` from the DB in legs ([[project_ist_vs_utc_test_date_window]]).
10. **Worktree** — run everything from this worktree by ABSOLUTE path; the hook path is the main checkout's
    ([[project_hookspath_absolute_main_checkout]], [[feedback_worktree_session_never_cd_to_main_checkout]]).

### Testing

Domain live-DB: `packages/domain/tests/integration/member/designation.spec.ts` (new) + the roll spec legs (Task 3). API live-DB:
`apps/api/tests/integration/member-designation.spec.ts` (every AC3 table row, valid bodies on the 401 leg) + the in-memoriam spec.
Contracts: `packages/contracts/tests/members-designation.test.ts`. Mobile unit: the step, the form, the Life Events screen, the lockstep
card test. Jobs: export fixtures. Admin: the two screens (PQ3). The client/server rule pair gets a shared table of cases run against BOTH
(drift fails one side).

### Project structure

New: `packages/domain/migrations/0244_member-designations.sql`, `packages/domain/src/schema/member_designations.ts`,
`packages/domain/src/member/designation.ts`, `packages/contracts/src/members/designation.ts`, `apps/api/src/modules/designation/`
(or a route in `life-events/` — the dev picks and says why; `life-events/` keeps the death-report refusal beside its twin),
`apps/mobile/app/(signup)/designation.tsx`, `apps/mobile/app/(life-events)/designation.tsx`,
`apps/mobile/components/designation/DesignationForm.tsx`, `apps/mobile/lib/designation.ts`, `packages/i18n/locales/{hi,en}/designation.json`.

### Parallel work (checked 2026-12-24)

Worktrees: `11b-6-in-memoriam-roll` (landed — done), `13-6-field-worker-anti-fraud` (live peer session; touches field-worker code, ⛔
the files above — but shares `.decision-log.md`, the ledger and possibly the migration number ⇒ re-check before each commit, the later
lander relabels).

### Previous story intelligence (11b.6, 3.19b)

11b.6 left the In Memoriam seam ready (wire, matrix, render) and the CR1-P2 lesson: normalise visible text, never `.trim()`; legs for
invisible-only, bidi and joiner input. Its review rounds also pinned the source fence and the two-Pariwar isolation leg — add designation
to both. 3.19b: a new member route copies the `member-home` header/rate-limit shape and states every outcome in a table.

### Git intelligence (last commits on `main`)

`2abf09699` / `208f7bb49` / `e9ca28b88` — 11b.6 landing and review fixes (the In Memoriam roll, KMS-outage legs, the horizon,
Retry-After). Pattern: governance commits alone, records commits alone, code commits by task.

### Latest tech

⛔ new library. Expo Router typed routes, TanStack Query, zod, Drizzle as already pinned in the repo; use their in-repo usage as the
reference (Context7 only if a NEW API is reached for).

### References

`-626` item 1, item 4, "Not decided here", dated line · `-625` Q3, item 5 · `-627` item 14 · `-132` cl.3 · `-133` cl.2, cl.3 · `-330`
SW2, SW7 · `-306` · `-504` · `-568` · `architecture.md` §2.7, §2.13.1 · `trustee-panel-routing-note-2026-12-24-11b-6-in-memoriam-follow-up.md`
(F1 as put) · `trustee-panel-routing-note-TEMPLATE.md` · `11b-6-in-memoriam-roll-consent-governed-revocable-invariant.md` AC2 (v), Trap 1 ·
`3-18-return-to-unfinished-joining.md` · `docs/launch-gate-inventory/inventory-roster.md` Rows 17, 31, 48 · `deferred-work.md` `11b.6-D4`.

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- v1.0 2026-12-24: Ultimate context engine analysis completed - comprehensive developer guide created. Task 0 OPEN.

### File List

### Change Log

- 2026-12-24 v1.0 — created (bmad-create-story 3.20). Row backlog → ready-for-dev. Task 0 (DL1–DL9, PQ1–PQ4) OPEN.
