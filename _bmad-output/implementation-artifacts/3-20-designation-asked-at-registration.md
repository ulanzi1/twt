---
baseline_commit: 59edbdc04
---
# Story 3.20: A Member's Designation Is Asked at Registration — for Verification, Identification and the In Memoriam Line

Status: done

<!-- v1.4 — 2026-12-24: RULED — Decision `2026-12-24-633` (Trustee-ratified, DR + KB, relayed; `7c3e86510`): Q1 A, Q2 A, Q3 B (WIDER
than our A: plus member search / status and the helpdesk); its dated line (`7e9c16458`): Q4 B (the words WITHOUT the In Memoriam
sentence), Q5 A (the checklist line). C1 (the confirm) is still ⛔ answered — DL1 stays "built to the reading, routed". DL10 (placement on
the two added surfaces) is BigDev's, a dated line on `-632` (`483dcc994`). Every task may start.
v1.3 — 2026-12-24: the routing note `trustee-panel-routing-note-2026-12-24-3-20-designation.md` committed ALONE (`9ca730672`)
and SENT (BigDev: *"note sent"*); ⛔ ruled yet. Tasks 1, 2, 3 and 8 may start; 4–7 wait on the ruling (0.3 item 5).
v1.2 — 2026-12-24: Task 0.1 DONE — DL1–DL9 all (A), recorded in Decision `2026-12-24-632` (author-commit, `251e79816`,
committed ALONE); BigDev re-confirmed PQ1's fact (*"no member has joined"*) and approved the Hindi drafts as drafts (*"Hindi is
fine"* — final words stay PQ4's). DL9's row is roster **Row 77** (13-6's unpushed branch holds 76). Next: the routing note (0.3 item 3).
v1.1 — VALIDATED 2026-12-24 (`bmad-create-story validate 3.20`; three independent verifiers — governance, data/domain,
API/mobile/admin — every critical finding re-checked against the code or the log; BigDev: "all"). Baseline `2abf09699`
(= `origin/main`, `git fetch origin` 2026-12-24) is an ancestor of HEAD; ⛔ code moved on `origin/main` since.
v1.0 — created 2026-12-24 by bmad-create-story in worktree `.claude/worktrees/3-20-designation`, branch
`story/3-20-designation-asked-at-registration`. The row was MINTED by Decision `2026-12-24-626`'s dated line (a) (BigDev: *"New row 3-20
(Recommended)"*); there is ⛔ `epics.md` entry for it (none is owed — the row is decision-minted, like `3-19a` / `3-19b`). Task 0 OPEN.
✅ Decision entry `-632` (v1.2). ✅ Routing note SENT (v1.3, `9ca730672`). ✅ Ruled `-633` (v1.4); ⏳ C1 unanswered.

⚠ NUMBERS ARE CONTESTED BY A LIVE PEER: the UNPUSHED branch `story/13-6-field-worker-anti-fraud-throttling` (in review) holds Decisions
`-628`, `-630`, `-631` (`-629` is 6.22d's), migrations `0244`–`0246` and ledger letters `ah` / `ai` (`ai` taken DURING this validate
pass — tip `9ad2ddd37`). At v1.1 the next free ids are therefore Decision **`-632`**, migration **`0247`** (journal `when` greater than
13-6's last, `1798000560000`), ledger letter **`aj`** — re-check
EVERY local branch, remote ref and worktree immediately before each commit (footguns #70(f), #88(a)); the later lander renumbers.

Glyph register: `⛔` NEGATES the words after it ("⛔ API change" = no API change) · `⭐` = action / emphasis · `⚠` = hazard.
Cite rule: `.decision-log.md`, `deferred-work.md` and `sprint-status.yaml` are cited by decision id + clause / item id / row key,
⛔ never by line number (every prepend rots a line cite — footgun #19). -->

## Story

As a **person joining the Trust** — on their own phone, or (later, row `13-9`) through a field worker's registration draft — and, later,
as **a member whose designation has changed**,
I want **to be asked my designation (my post — e.g. "सहायक अध्यापक") once, during joining, and to be able to correct it later**,
so that **the Trust can verify and identify me, and — after my death — my designation appears beside my name on the In Memoriam page,
as the Trustee Panel ruled.**

## The rule (ratified — quote, never paraphrase)

- **`2026-12-24-626` item 1 (Trustee-ratified, DR + KB, F1)** — question as put: *"Where should a member's designation come from, so
  that it can appear on the In Memoriam page?"* Answer as relayed: *"Ask at the time of registration. It's not just for memorial but
  also for verification and identification."* ⇒ a NEW detail collected at registration, with THREE stated purposes: the In Memoriam
  line (`-625` Q3), verification, identification. F1 names ⛔ no row of the note's table — it is the Panel's own answer, closest to
  option B (*"Every member enters their designation in the app (it can change with promotions)"*), whose cost as put was *"A new detail
  collected about every living member, for a page they appear on only after death; many will never enter it, and it can be out of date."*
- **`-626` item 4 (the session's reading — ⛔ a ruling), whole:** *"designation is Tier 3 plaintext (`architecture.md` §2.7 lists it), and
  the architecture says School and Designation are ⛔ not fixed member columns (the directory-attribute model). ⛔ No registration screen,
  contract or column carries it today. `-132` cl.3 still binds: designation must ⛔ never become an RBAC scope dimension. Registration
  happens on the member's own signup flow AND through field workers' registration drafts (Epic 13) — both are 'the time of registration'."*
- **The directory-attribute model this story departs from (Trustee-ratified):** `-132` cl.1 (R7) — the attribute set is *"Pariwar-selected,
  NOT a fixed global list"*; `-133` cl.3's ruled table lists *"Individual attribute | `Designation`"*; `architecture.md` §2.7 (as amended
  by `-132`/`-133`): *"`School` and `Designation` are **not fixed member columns** — they are **Pariwar-selected directory attributes**"*.
  ⭐ DL1 A builds designation as ONE detail every member gives at joining, the same in every Pariwar — ⛔ a directory attribute a Pariwar
  selects. Our reading: `-626` F1 (*"Ask at the time of registration"*, for verification and identification) already implies platform-wide
  collection, and the directory-attribute model governs what a Pariwar's DIRECTORY may show — which this story leaves untouched (the
  directory keeps excluding designation). Because it is a reading, the routing note carries it as a ⭐ CONFIRM line (Task 0.2, C1).
  ⚠ ⛔ the `-330` SW2 shape: SW2 went to the Panel as an *"FYI"* because the workplace MATCHED `-132` R2 / `-133` cl.1; designation is the
  opposite case — `-133` cl.3's table names `Designation` itself as an individual directory attribute — so this is a DEPARTURE, carried
  as a confirm line, ⛔ an FYI.
- **`-626` "Not decided here"** — (a) which row builds it [→ THIS row, dated line]; **(b)** whether members who registered BEFORE it ships
  are ever asked; **(c)** required or optional at registration; **(d)** which screens use it for "verification and identification";
  **(e)** whether it appears anywhere else (*"the member directory keeps excluding it — `-133` / the matrix"*) [→ ⛔ decided by the dated
  line ⇒ carried to the Panel as told line C2, Task 0.2]; (f) free text or a list; (g) [→ 11b.6, built]; **(h)** the purpose / consent
  wording members see (*"the T&C draft is counsel's; a new collected detail needs its purpose stated"*).
- **`-626` dated line (2026-12-24, author's — BigDev).** BigDev's words verbatim are the three answers only: (a) *"New row 3-20
  (Recommended)"*; (b), (c), (d), (h) *"From the new row (Recommended)"*; 11b.6 *"Show when present (Recommended)"*. The session's
  record of what they mean (⛔ BigDev's words): a NEW row builds the signup field and its Tier 3 storage, row `13-9` picks the field up for
  field-worker drafts; row `3-20`'s own create-story routes (b)/(c)/(d)/(h) to the Panel, Hindi drafts first; the In Memoriam READ needs
  storage that does ⛔ not exist yet ⇒ row `3-20` OWES the one selection in `listInMemoriamRoll`. Row `13-9`'s block: *"its wording and
  required/optional come from `3-20`'s ruling"* ⇒ PQ2 and PQ4 govern the field-worker draft too.
- **`-625` item 3 (Q3, widened)** — the In Memoriam line shows *"district + month and year of death + school / office / institution +
  designation"*. **`-627` item 14 (author-commit)** — *"The wire field, matrix field (`designation`, `pii_tier: 3`, optional) and the render
  are built; the read is ⛔ not (⛔ no storage exists) — row `3-20` OWES that one selection, so the field is absent for every entry until
  then."* ⚠ `-625`'s Policy meaning says the designation half is *"⛔ not true until a source exists"* — after this story it is true ONLY for
  members who have a stored value; the DL entry says so.
- **`-424` Q2 (b) A (Trustee-ratified) — binds DL8:** *"**Only ask:** direct changes from the member's account are refused once a death is
  reported; the family asks staff."* With the Panel's addition: *"even though staff can change, old entry cannot be gone in this
  particular case, but clearly visible along with new entry made by staff"*. Story 6.38 built it for address and posting
  (`life_events.death_reported`) and the medical declaration (`medical.death_reported`). The append-only table (DL1) already keeps every
  old entry.
- **`-579` Q1 A (Trustee-ratified) — the field worker's joining checklist:** a ruled list of joining lines; its purpose as put: *"The worker
  sees, for each person, which joining steps are done, and goes to help with the one that is not."* ⇒ if PQ2 = A makes designation a
  required step, that list either gains a line (a WIDENING) or its purpose becomes untrue for a person stuck at designation — both are the
  Panel's ⇒ **PQ5** (conditional on PQ2 = A).
- **`2026-12-24-633` (Trustee-ratified, DR + KB) — THE RULING ON THIS STORY'S NOTE:** *"Q1 A, Q2 A, Q3 B"*; dated line *"Q4 B, Q5 A"*.
  Q1 A — only people who join after it is built are asked. Q2 A — *"**Required, but everyone can answer**"*, on the member's own phone AND
  in a field worker's draft. Q3 B — *"**A, plus member search / status and the helpdesk.**"* — the COMPLETE list of staff surfaces
  (⛔ our A — wider). Q4 B — *"**As drafted, without the In Memoriam sentence.**"* Q5 A — the field worker's checklist gains
  *"Designation: given / not yet"* (a widening of `-579` Q1 A, by name). ⏳ C1 (one detail for every Pariwar — please confirm) ⛔ answered.
- **Free text vs a list (DL2).** The row's minting comment in `sprint-status.yaml` (row `3-20` — a SESSION-written comment, ⛔ a decision
  clause) reads *"Free text vs a list is the author's."* The template §0 reason it is: free text changes ⛔ who sees what and gates ⛔
  benefit. ⚠ A LIST would put new member-facing words (its labels) on the screen — those are the Panel's (PQ4's class), so DL2 B/C would
  route their labels.
- **What binds and is ⛔ changed here:** `-132` cl.3 / `-133` cl.3 (designation PERMANENTLY RBAC-ineligible); `-133` cl.2 (*"Only Super
  Admin / Trustee Panel may create or materially redefine directory attributes"*) — this story creates ⛔ directory attribute. The
  directory, `/sahyog` and the Sahyog Vivran page keep excluding designation (the matrix's 11b.6 dated notes;
  `packages/contracts/tests/public-pages.test.ts` "⛔ declares NO school / designation / block field on any surface" — In Memoriam its only
  exception).

**Policy meaning (AI-10-1):** this story introduces a predicate that gates a member's access to a benefit — the Panel ruled PQ2
"required" (`-633` Q2 A). In the member's terms: *"You cannot finish joining in the app — so your membership does not start
— until you write your designation; anyone can answer it (a retired member writes their last post)."* If PQ2 is "optional", ⛔ no benefit
predicate is introduced: *"The Trust asks your designation when you join; you may leave it for later, and nothing you receive depends on
it."* Checked against the Niyamavali: ⛔ yet — at Task 0.4, over the private `docs/legal/niyamavali.md` / `.hi.md` (the legal corpus is
private by design — [[project_legal_corpus_private_repo_split]]; cite section numbers, ⛔ paste text — footgun #67(h)); the result goes
into the decision entry and this note (the rulebook is unratified ⇒ a mismatch is an owed amendment, ⛔ a blocker —
[[feedback_niyamavali_rulebook_not_spec]]). ⚠ The step does ⛔ enter `evaluateLockInGate` (`packages/domain/src/member/lock-in-gate.ts` —
kyc, nominees, medical, tc only): like the workplace step today, it is required by the WIZARD and by the 3.18 resume rule
(`getJoiningNextStep`), ⛔ by the server's lock-in gate (DL3, AC5) — the sentence above is true of the app, ⛔ of a hand-built API client.

## Task 0 — governance FIRST (⏳ OPEN)

### 0.1 — Build decisions DL1–DL9 (BigDev's — template §0: HOW it is built; each changes ⛔ who sees what, except where named) — ✅ ANSWERED: all (A), Decision `2026-12-24-632`

| DL | Question | Options (recommended first) | Cost of the recommendation |
|---|---|---|---|
| **DL1** | Where a designation is stored | **(A)** A NEW append-only table `member_designations` (`designation_id` uuid PK, `member_id` FK → `members.member_id` `ON DELETE CASCADE`, `pariwar_id`, `designation` `piiColumn(3, 'member_designation')` NULLABLE — NULL only after erasure (DL5), `created_at`); RLS like `member_postings` (`0031_member-postings.sql`); the CURRENT value = newest `created_at`, then `designation_id`. ONE detail every member gives, the same in every Pariwar — ⛔ a directory attribute, ⛔ an RBAC scope. ⚠ This DEPARTS from the directory-attribute model (`-132` cl.1, `-133` cl.3, `architecture.md` §2.7 as amended) — carried to the Panel as CONFIRM line C1 (0.2); `architecture.md` §2.7 gets a DATED line in `-330` SW2's shape (its annotation at the §2.7 workplace line is the model) that names the amended sentence *"`School` and `Designation` are not fixed member columns"* and says what this row does to it — ⛔ an edit of the `-132`/`-133` amendment. · (B) A column on `member_postings` — a promotion without a transfer cannot be recorded; every Life-Events transfer (`(life-events)/posting.tsx`, the shared `<WorkplacePicker>`) must re-ask; the posting contract is a `.strict()` discriminated union on `choice` with a `retired` arm. · (C) `members.custom_fields` via the 10.12 registry — Pariwar-authored, per-Pariwar, staff-only (`pariwar.manage_custom_fields`): `-133` cl.2 and "every member" pull against it; ⛔ exported, ⛔ erased. · (D) A column on `members` — a "CERTIFIED PII-FREE TABLE" (`schema/members.ts` header). | One new table, migration, RLS policy + policy file, guard, the inventories (AC1) and the export / erasure wiring. A dated architecture line and one confirm line to the Panel. |
| **DL2** | Free text or a list (`-626` (f)) | **(A)** **Free text**, one line, validated by a server rule with a client mirror RULE FOR RULE (the workplace pair `packages/domain/src/member/workplace.ts` `isValidTypedWorkplaceText` / `apps/mobile/lib/workplace.ts` `isPlausibleTypedText` is the model — AC2), stored as typed after NFC, edge trimming and bidi-control removal (⛔ interior joiners touched). · (B) A fixed list + "Other — type it". · (C) A list only. ⚠ (B)/(C) put new labels in front of members ⇒ those words are the Panel's (PQ4's class), ⛔ an author mint (`-210` cl.2 delegates only values a member never sees — footgun #75(c)). ⚠ PRD FR-1's *"Eligibility-category dropdown … No 'other.'"* (`prds/prd-TWT-2026-05-22/prd.md`) reads like a list of designations (basic teacher, secondary teacher, Shikshakamitra, clerical, BEO …) but is an ELIGIBILITY category — who may join — ⛔ a post; it was ⛔ never built and is ⛔ built here. The PRD's own journey line (*"He fills in his school, district, designation"*) supports a typed answer. | Spellings vary; the In Memoriam page shows it in the script it was typed in (a Hindi designation on the English page, as names already are); ⛔ structured matching for staff. (B) needs list values in hi / en approved by the Panel, a code→label map on the public site, a contract change on the In Memoriam wire, and STILL free text for "Other". |
| **DL3** | Where it sits in joining | **(A)** Its OWN step `designation`, right after `workplace`, before `nominees`: `WIZARD_STEPS` gains it (`apps/mobile/lib/wizard-steps.ts`); `workplace.tsx`'s `onSaved` goes to `/(signup)/designation`, which goes to `/(signup)/nominees`. If PQ2 = required, the 3.18 resume rule gains it (AC5). ⛔ Added to `evaluateLockInGate` (the workplace precedent: resume-required, ⛔ gate-required). · (B) A field on the workplace screen, sent in the posting request — couples to DL1 (B); the picker is shared with Life Events. | "Step N of M" grows by one. If required: three lockstep lists change (AC5); `MEMBER_JOINING_NEXT_STEPS`' header warns *"A NEW step would make an installed app's parse throw and the card hide"* — ⛔ installed app exists (PQ1's fact; ⚠ re-confirm at Task 0.3). |
| **DL4** | Changing it later (a promotion; a correction — the DPDPA right to correct) | **(A)** Life Events gains *"My designation"* (`apps/mobile/app/(life-events)/designation.tsx` + a card on `(life-events)/index.tsx` with `label` + `desc`, `recorded: undefined` — the known-people card's pattern, ⛔ a `LifeEventsSummaryResponse` change), reusing the step's component; each save is a new row. · (B) ⛔ now — deferred `3.20-D2` with a trigger. | One more Life Events card and screen; three more keys (`life_events.row`, `.desc`, `.saved`). |
| **DL5** | What erasure (3.12 RTBF) does to it | **(A)** **Erased** — member-typed free text, the `workplace_requests` precedent (6.36a AC9: `anonymize.ts` NULLs its typed text; `0161` column nullable, `0164` `workplace_requests_guard()`): `anonymizeMember` sets every `member_designations.designation` for the member to NULL in its transaction. · (B) Retained. ⚠ (B) would make the member's RTBF acknowledgement (`rtbf.ack_body`: *"Your name, contact details and other personal information are permanently anonymised."*) arguably untrue — it is ⛔ a neutral option. | ⚠ A DEPARTURE to name: `architecture.md` **§2.12** (RTBF mechanics — ⛔ §2.7) says *"Tier 3 fields retained for historical contribution records"*; a designation is ⛔ a contribution record ⇒ a DATED §2.12 line at landing. Narrows ⛔ ratified text. ⛔ Effect on In Memoriam: RTBF is refused while a death report stands (`-425` DL2, `rtbf-legality.ts`), and an anonymised member's entry is already dropped by the name sentinel. |
| **DL6** | The member's data export (3.11) | **(A)** `profile.json` gains `designations` — each value and when it was recorded, OLDEST first, exactly the `postings` shape (`assemble.ts`: `asc(createdAt), asc(postingId)`; contract item `recordedAt: Iso8601Datetime`); an erased value exports as `null`. · (B) Omitted. | ⚠ Who rules export contents: `-508` Q3 (Trustee-ratified) gave the Panel *"what it DISCLOSES to a member about themselves in their data download"* — a case about WITHHOLDING; `-504` is an AUTHOR-COMMIT; the author precedent for ADDING the member's own data is 6.36a's postings (under `-330`) and `-333` / `-399` (author-commits). (A) gives the member more of their own words and narrows nothing ⇒ the author's, carried to the Panel as told line C3. If BigDev reads footgun #75(e) strictly, it becomes a PQ instead. |
| **DL7** | Which value the In Memoriam line shows (the `-627` item 14 read) | **(A)** The newest designation RECORDED at or before the drive's close instant — `COALESCE(DRIVE_CLOSED_AT(now), now)`, the instant `DECEASED_DISTRICT` / `DECEASED_WORKPLACE_NAME` use (`packages/domain/src/pool/public-read.ts`) — as a NEW fragment `DECEASED_DESIGNATION(now)`, correlated to the bare `"claims"` (⛔ aliased — 11b.6 Trap 1); an erased (NULL) value ⇒ absent. · (B) The newest ever. | One more correlated subquery per roll entry (bounded by the page cap 50). |
| **DL8** | The route's home and its refusals (⛔ whether to refuse after a death report — that is RULED: `-424` Q2 (b) A, applied as written, ⛔ an option) | **(A)** In the `life-events/` module: `GET` / `POST /api/v1/member/life-events/designation` (the signup workplace step already writes through `…/life-events/posting`), reusing the closure-local `assertMemberExistsAndNotTerminal` (member exists → `claimDomain.lockAndReadDeathReport` — the claim-INTAKE lock FIRST, then the ONE predicate → terminal state), `requireIdempotencyKey`, `releaseClaimWithRetry` and every existing code: `life_events.death_reported` / `.member_not_found` / `.member_terminal` (409), `.idempotency_key_required` (400), `.idempotency_in_progress` (409). The mobile mapper `lifeEventsDeathReportedKey` already maps `life_events.death_reported` ⇒ ⛔ change there. ONE new code: `life_events.designation_invalid` (422). · (B) A new `designation/` module modelled on `member-language/` — must re-implement the guard with `lockAndReadDeathReport` (⛔ a bare `isDeathReportStanding`: it races a first intake), mint `designation.*` codes and add them to `apps/mobile/lib/death-report-copy.ts` + its test. | The URL carries `life-events`. A bare `isDeathReportStanding` call would let a designation land after the report — the In Memoriam line would then show it. |
| **DL9** | The go-live hold | **(A)** A NEW launch-gate row — **Row 77** (minted by `-632`; the later lander renumbers) — decision-authored (Row 31's shape: *"decision-authored: `-330` SW28"*): *the published privacy policy names "designation" and counsel's basis covers it* — before a build with this step reaches members (`-306`: *"the privacy notice names them"*; `-626` (h)). Owners as Row 31 names them: counsel (the basis), the Trustee Panel (the published privacy-policy revision), BigDev (the gate). `-155` cl.3's *"⛔ no new launch-gate roster rows are minted"* covers per-surface POSTURE rows for Epic 11b's public surfaces — ⛔ this collection-basis row. ⛔ A feature flag (a flag is a capability-bar entry needing Trustee attestation — footgun #80(a)). The PUBLIC half needs ⛔ new hold: Row 17 is CLOSED and its 11b.6 pointer *"holds nothing"*; the designation reaches `/in-memoriam` only through `IN_MEMORIAM_ENABLED` (`-627` IM9, off) AND only once a value is stored — which itself needs this new row (signup) or Row 48 (field-worker drafts, row `13-9`). Rows 73 (f) / 74 (j) are the UX / accessibility re-runs of the roll — a dated line on each at landing (the line now carries a designation). · (B) A leg on Row 31. | One more row on the roster. Row 31 is Story 6.36's peer-mesh data basis — a different purpose. |

**When answered:** ONE author-commit decision entry (**`-632`** or the next free number — re-grep EVERY local and remote ref and every
worktree's `.decision-log.md` immediately before the commit, footgun #88(a)) recording DL1–DL9 verbatim, the departures (§2.7 directory
model → Panel confirm C1; §2.12 Tier 3 retention), the `-625` member-sentence limit, and the mints (the table, the routes, the contracts,
the error code `life_events.designation_invalid`, the audit action, the copy namespace and keys, the matrix description, the roster row),
committed ALONE before any code ([[feedback_governance_commits_precede_implementation]]; stage the draft in the scratchpad, try the
insert, ask once on a refusal — [[project_decision_log_writes_user_inserted]]); then story → v1.2. ⚠ If any answer is not (A), re-read
every AC, Task and test below for sentences that describe the other option (footgun #86(a)).

### 0.2 — The Panel's questions PQ1–PQ5 and the told / confirm lines — AS PROPOSED, ⛔ told lines (footgun #82(e))

Template §0 passes for each: what the Trust COLLECTS about every person and DISCLOSES to whom (PQ1, PQ3, PQ4); whether a benefit is
GATED (PQ2); a ruled list that must widen or lose its purpose (PQ5). Each is ONE question (footgun #83(a)); each "Our reading" is one of its
option rows (#47(b)). ⭐ PQ2 and PQ4 say in their text that the answer ALSO governs a field worker's registration draft (row `13-9`).

| PQ | Question (plain) | A (recommended) | B | C | The one fact that decides it |
|---|---|---|---|---|---|
| **PQ1** (b) | Are people who joined before this is built asked? | **⛔ asked — only people who join after it is built are asked at joining** (anyone may add it later in Life Events, DL4). Cost: anyone who joined earlier has ⛔ designation unless they add it; their In Memoriam line shows none. | Asked ONCE by a card on the app's Home screen, which they can dismiss. Cost: a new ask on every earlier member's Home; one more card. | Asked, and must answer before using the app. Cost: a member is blocked from their own app until they answer. | ⛔ Member exists yet: `-585` §0 (2026-12-12) *"nothing is in production — no member exists"*; row `3-19`'s block *"the code is not in production"* (⚠ BigDev re-confirms at Task 0.3 — a production host was chosen 2026-12-18, Story 14.7a) ⇒ if this ships before members' joining goes live, "earlier members" is an EMPTY set. |
| **PQ2** (c) | Must a person write their designation to finish joining — in the app AND when a field worker starts their registration? | **Required, but everyone can answer** — the workplace step's shape (*"a REQUIRED signup step … that ⛔ never blocks"*, `-330` SW7): a retired member writes their last post. Cost: a person who will not say cannot finish joining (the AI-10-1 predicate above); some may type anything to get past. | Optional — a *"Not now"* button. Cost: many will skip; the In Memoriam line and staff checks lack it for them. | — | `-626` gives it two purposes beyond the memorial (verification, identification) — both need it from everyone. |
| **PQ3** (d) | Which Trust staff screens show it, for "verification and identification"? (⭐ The answer is the COMPLETE list — every other staff screen keeps it hidden.) | **Two screens where staff already check who someone is:** (i) the identity-check page (Story 3.13 — staff confirming a typed-in identity; it shows the member's district · workplace) and (ii) the District Admin's death-claim membership check (`MembershipCheckControl.tsx` — it shows the member's latest posting district). Cost: the staff who check identity and death claims see a member's designation (a new staff disclosure). | A + member search / status and the helpdesk. Cost: a wider staff audience. | None yet — shown to the member and (after death) on In Memoriam only. Cost: "verification and identification" is ⛔ delivered until a later ruling names screens. | Both A screens already show where the member works or is posted to the staff doing the check (`IdentityCheckDetailPage.tsx`: district · workplace; `MembershipCheckControl.tsx`: district). |
| **PQ4** (h) | The words a person sees when asked — in the app, and the same words when a field worker starts their registration | **As drafted below**, the purpose line naming verification AND the In Memoriam page. Cost: the step mentions death at joining. | As drafted, without the In Memoriam sentence. Cost: the member is ⛔ told one of the three purposes the Panel gave it. | — | `-626` (h): *"a new collected detail needs its purpose stated"*. (Scope: the privacy policy naming the new detail is counsel's + the Panel's revision — DL9's roster row, ⛔ this question.) |
| **PQ5** (only if PQ2 = A) | The field worker's joining checklist (`-579` Q1 A) — does it gain a line "Designation: given / not yet"? | **Yes — one line, after the workplace line** (a WIDENING of `-579` Q1 A). Cost: the worker learns whether a person gave a designation (⛔ the designation itself). | ⛔ — the list stays as ruled. Cost: a person stuck at the designation step shows every tick green and still reads "Has not finished joining" — the checklist's ruled purpose (*"goes to help with the one that is not"*) fails for them. | — | `-579` Q1 A ruled the list line by line; a required step outside it makes the list incomplete. |

**Told / confirm lines (in the note's "What we will build" section, ⛔ questions unless the Panel objects):**
- **C1 (confirm)** — *"Designation will be one detail every member gives at joining, the same in every Pariwar — ⛔ a directory field a
  Pariwar chooses. The member directory keeps excluding it; it never decides anyone's authority."* (the DL1 departure from `-132` cl.1 /
  `-133` cl.3; `-626` (e)).
- **C2 (told)** — *"Besides the staff screens you choose in PQ3, the designation is shown only to the member (the joining step, Life
  Events, their data download), to the field worker who helps them register (when that is built — row `13-9`; the worker types it into the
  draft), and, after their death, on the In Memoriam page. The directory, the Sahyog page and the Sahyog Vivran page keep excluding it."*
  (`-626` (e)).
- **C3 (told)** — *"A member's data download includes every designation they gave and when."* (DL6).
- **C4 (told)** — *"Once a death is reported, the designation can ⛔ be changed from the member's account — as `-424` Q2 (b) ruled for the
  other details."* (DL8 applies it).

**Member words — ✅ RULED `-633` Q4 B (as drafted, WITHOUT the In Memoriam sentence; BigDev approved the Hindi first — *"Hindi is fine"*):**

| Key (proposed; namespace `designation`) | हिन्दी | English |
|---|---|---|
| `title` | आपका पद | Your designation |
| `body` | आप किस पद पर कार्यरत हैं? जैसे: सहायक अध्यापक, प्रधानाध्यापक, लिपिक। | What is your designation? For example: Assistant Teacher, Head Teacher, Clerk. |
| `retired_hint` | यदि आप सेवानिवृत्त हैं, तो अपना अंतिम पद लिखें। | If you have retired, write your last designation. |
| `purpose` (⭐ `-633` Q4 B — ⛔ the In Memoriam sentence) | ट्रस्ट इससे आपकी पहचान की पुष्टि करता है। | The Trust uses this to confirm who you are. |
| `field_label` | पद | Designation |
| `continue` | आगे बढ़ें | Continue |
| `error_empty` | कृपया अपना पद लिखें। | Please write your designation. |
| `error_invalid` | यह पद पढ़ा नहीं जा सका। कृपया अक्षरों में लिखें। | This designation could not be read. Please write it in letters. |
| `save_failed` | सहेजा नहीं जा सका। कृपया फिर से प्रयास करें। | Could not save. Please try again. |
| `life_events.row` | मेरा पद | My designation |
| `life_events.desc` | आपका वर्तमान पद, पदोन्नति होने पर बदलें। | Your current designation — change it when you are promoted. |
| `life_events.saved` | आपका पद बदल दिया गया है। | Your designation has been updated. |

`continue` copies the workplace namespace's value (`workplace.json` `continue`: *"आगे बढ़ें"* / *"Continue"*) — there is ⛔ shared signup
continue key (each step owns its own; `useT()` throws on a missing key). The death-report refusal reuses `common`
`lifeEvents.error_death_reported` (⛔ new words). `पद` is the word: ⛔ `पद`/`पदनाम` key exists in the repo today (`common.json`'s only
`पद` is *"समानांतर संगठन में पद धारण करना"*, a different sense); the In Memoriam render test's sample is `'अध्यापक'`. The six
`microcopy.yaml` tone rules and the vocabulary list were run over every English and Hindi draft above at v1.1 (`continue` and
`life_events.desc` re-run at the copy commit): zero hits.

### 0.3 — Order of work (each commit ALONE, before code)

1. ✅ BigDev answers DL1–DL9 and reviews the Hindi drafts (AskUserQuestion) → the `-632` decision entry (0.1) — `251e79816`, 2026-12-24.
2. ✅ (2026-12-24, BigDev: *"no member has joined"* — recorded in `-632`) BigDev re-confirms the PQ1 deciding fact (⛔ member has joined through a production app — re-asked because a production host was chosen
   2026-12-18).
3. ✅ (`9ca730672`, SENT 2026-12-24 — BigDev: *"note sent"*) The routing note `trustee-panel-routing-note-2026-12-24-3-20-designation.md` from the TEMPLATE (§0 FIRST; plain question, the one
   fact, options with honest costs, PQ1–PQ5 + C1–C4, "how much to trust this note" — it must disclose that the 11b.6 follow-up note
   recommended F1 = A (the District Admin records it at claim approval) and the Panel chose otherwise; evidence LAST with E4 commands
   RUN). Committed ALONE; SENT; the SENT line only once it went out ([[feedback_shown_to_panel_means_sent]]).
4. ✅ The ruling transcribed: `-633` (`7c3e86510`) + its Q4 / Q5 dated line (`7e9c16458`); DL10 on `-632` (`483dcc994`); story → v1.4;
   every AC re-read against it. ⏳ C1 still owed an answer — ask again with the next note; it blocks no task.
5. ✅ **Every task may start** (v1.4): PQ1–PQ5 are ruled. (Before the ruling: Tasks 1, 2, 3 and 8 needed only the DL entry; Task 5
   waited on PQ2; Tasks 4 and 6 on PQ2 + PQ4; Task 7 on PQ3.)

### 0.4 — The Niyamavali re-run (AI-10-1)

Read `docs/legal/niyamavali.md` / `.hi.md` in the private corpus for anything on information a member gives at joining, membership
conditions and the memorial (Part 10 item (c), §6.5 — 11b.6 found both pre-date `-162`). Record: consistent / owed amendment, with
section numbers only.

## Acceptance Criteria

> Written to the answers: DL1–DL10 as `-632` (all A) and its dated line; PQ1 A, PQ2 A, **PQ3 B**, **PQ4 B**, PQ5 A as `-633` ruled.

**AC0 — Governance before code.** The DL entry, the routing note, its SENT line and the Panel's ruling are each committed ALONE, in
that order, before the first code commit of the task they govern (0.3 item 5). Every status word in the records names its instrument
(decision id, commit SHA — written AFTER `git commit`, footgun #44(c)).

**AC1 — Storage (DL1 A, DL5 A).** Migration **`0247_member-designations.sql`** (or the next free number after re-checking `origin/main`
AND the 13-6 branch — it holds `0244`–`0246`; hand-written, journal entry only — snapshots stop at `0020`; journal `when` greater than
every existing entry's, 13-6's included) creates `member_designations`:
- columns per DL1; FK `member_id` → `members.member_id` `ON DELETE CASCADE` (as `0031`); `designation` NULLABLE with
  `CHECK (designation IS NULL OR char_length(designation) BETWEEN 2 AND 80)` and `CHECK (designation IS NULL OR designation !~ '[0-9]{7}')`
  (the `0161` `workplace_requests_typed_name_check` backstop shape — a literal ASCII backstop, WEAKER than `hasSevenDigitRun`: `९८७६५४३`
  or `98765 43` pass the CHECK; the app rule is authoritative, as `workplace.ts`'s own doc says of `0161`);
- RLS ENABLED + FORCED, the two `twt_app` policies of `0031` on `pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`;
- grants: `GRANT SELECT, INSERT` to `twt_app`; `GRANT UPDATE ("designation")` to `twt_app` (column-scoped — the erasure, `0161`'s
  shape); `GRANT SELECT` to `twt_service` (the export's jobs login — `0227` / `0241` precedent; footgun #76(e)); ⛔ DELETE granted to anyone
  (a DELETE is refused by the missing grant, 42501 — the `0031` / `0161` posture);
- guard `member_designations_guard()` as a `BEFORE INSERT OR UPDATE` trigger (⛔ DELETE — a trigger refusing DELETE would also fire on the
  `ON DELETE CASCADE` from `members` that live-DB test cleanups rely on): INSERT with `designation IS NULL` refused; UPDATE allowed ONLY
  when `OLD.designation IS NOT NULL AND NEW.designation IS NULL AND (to_jsonb(NEW) - 'designation') IS NOT DISTINCT FROM (to_jsonb(OLD) -
  'designation')`; otherwise `RAISE … USING ERRCODE = 'integrity_constraint_violation'` (23000) — the `0164` shape;
- index `(pariwar_id, member_id, created_at DESC, designation_id DESC)`.
The migration header names the SQLSTATE per operation (footgun #81(e)): a NULL INSERT or any other UPDATE → 23000 (guard, before the
CHECKs); a CHECK breach on INSERT → 23514; a DELETE or a cross-tenant INSERT → 42501.
Domain declarations: `packages/domain/src/schema/member_designations.ts` (`designation: piiColumn(3, 'member_designation')('designation')`,
`packages/domain/src/encryption/column.ts`) exported from the schema index; `packages/domain/src/policies/member-designations-rls.ts` (two
`pgPolicy` with `.link(...)`, `appRole` — `member-postings-rls.ts` is the model) exported from `policies/index.ts`; a branded
`MemberDesignationId` in `packages/domain/src/ids/index.ts` (the `PostingId` precedent).
Inventories that must name the new table / column (each turns RED or goes stale otherwise):
- `packages/logger/src/censor-keys.ts` — `'designation', // tier 3 (member_designations)` in `CENSOR_KEYS` (⚠ RED otherwise:
  `packages/logger/tests/censor-derivation.test.ts` scans every `piiColumn(…)('<col>')`); a side effect wanted: any log key `designation`
  is censored;
- `docs/runbooks/personal-data-breach-response.md` — the appendix's "Members:" line gains `member_designations` (Task 10 / AC10).

**AC2 — The rule for a valid designation (DL2 A).** One server function `isValidDesignationText` + `normaliseDesignationText` in
`packages/domain/src/member/designation.ts`, and a client mirror in `apps/mobile/lib/designation.ts`, RULE FOR RULE (the workplace pair is
the model; ⛔ "line for line" — the client writes the filler characters literally). The shared cases live in a pure data module both
suites import by relative path (e.g. `packages/contracts/tests/fixtures/designation-cases.ts` — `apps/mobile` does ⛔ depend on
`@twt/domain`), limited to ASCII and Devanagari digits (the client folds only those — `apps/mobile/lib/workplace.ts` `asciiDigits`; the
server's `foldDigitsToAscii` folds every `\p{Nd}`); a non-Devanagari-digit leg runs server-side only. The rule,
in order (⭐ the strip is a TEST, ⛔ a transform — `apps/api/src/modules/kyc/name-render.ts` `normalisePublicName` and its recorded
`प्रज्‍ञा` → `प्रज्ञा` bug are the reason; the domain cannot import that API file, so copy its character classes):
1. `normaliseDesignationText` (what is STORED): NFC; trim invisibles and whitespace from the EDGES only; remove bidi
   embedding/override/isolate controls U+202A–U+202E and U+2066–U+2069 everywhere; collapse runs of whitespace to one space. ⛔ ZWJ
   (U+200D) / ZWNJ (U+200C) inside a word are KEPT — they select half-form vs conjunct in Devanagari.
2. `isValidDesignationText` on the normalised value: 2 to 80 **code points** (`[...s].length`, the DB's `char_length`); on a COPY with
   the workplace `INVISIBLE_RE` class (`[\p{Cf}\p{M}ᅟᅠㅤﾠ⠀]`) removed, something visible remains AND at least
   one letter (`\p{L}`); ⛔ a seven-digit run — by CALLING `hasSevenDigitRun` (`packages/domain/src/member/workplace.ts`, ONE function;
   the client mirrors its line); ⛔ a URL — `URL_RE = /(https?:\/\/|www\.)\S/i`; ⛔ an email — `EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/`
   (Hermes-safe — ⛔ lookbehind; ⛔ detector exists in the repo today; written once in the domain file and copied line for line into
   `apps/mobile/lib/designation.ts`).
⛔ Truncation (a refusal, never a cut — footgun #58(a)). Legs (both sides): invisible-only; bidi-wrapped (stored without the controls);
joiner-only; **a ZWJ inside `प्रज्‍ञा` survives in the stored value**; digits-only; a seven-digit run; a URL (`https://…`, `www.…`); an
email (`a@b.in`); 1 and 81 code points refused, 2 and 80 accepted — the 80 built as `('प्रधानाध्यापक' + ' ').repeat(5)` (70 code points)
`+ 'क'.repeat(10)` = 80, with `'क'.repeat(11)` as the 81 control (build every INVISIBLE / CONTROL character with `String.fromCharCode` —
Trap 7; visible Devanagari may be literal). `apps/mobile` already calls `.normalize('NFKD')` / `('NFKC')` in production code
(`lib/phone-normalize.ts`, `lib/known-people.ts`, `lib/nominee-links.ts`), so Hermes supports it; the client keeps the NFC line — confirm a
Devanagari conjunct survives it on the emulator (Task 9).
*(2026-12-25, CR2-P3: every control character `\p{Cc}` is refused, U+0000 among them.)*

**AC3 — The write and read routes (DL3 A, DL8 A).** In `apps/api/src/modules/life-events/`: `POST /api/v1/member/life-events/designation`
(member session; `Idempotency-Key` header; per-member write rate limit as the posting route — `routes.ts` `config.rateLimit` with
`perMemberKey`, `hook: 'preHandler'`), body `MemberDesignationRequest` `{ designation: string }` `.strict()` (contract
`packages/contracts/src/members/designation.ts`, size bound only — `z.string().max(1000)`, the `TypedText` precedent; the RULE is AC2's,
server-side); `MemberDesignationResponse` `{ designation: string | null }` `.strict()` serves both routes, and the replay `safeParse`s the
stored body against it (as the posting route does with `LifeEventsSummaryResponse`); the idempotency key prefix is
`life_events.designation_update:${pariwarId}:${memberId}:${key}` (⛔ the posting prefix). The order is `updatePosting`'s, exactly (`life-events/handlers.ts`): (1) the idempotency claim, BEFORE any transaction; (2)
the scope transaction; (3) `assertMemberExistsAndNotTerminal` — member exists → `claimDomain.lockAndReadDeathReport(scopeTx.client, …)`
(the claim-intake lock FIRST; ⛔ take any other advisory lock before it; ⛔ a bare `isDeathReportStanding`) → terminal state; (4) the AC2
rule; (5) INSERT; (6) COMMIT; (7) `recordResult` ([[project_idempotent_write_handler_shape]]); (8) ONE audit line — action minted in the
DL entry and added to the `AuthAuditEventType` union in `apps/api/src/audit/audit-sink.ts` (⛔ the text in its context). ⛔ Posting lock
(⛔ posting row touched); ⛔ domain event (⛔ consumer — a write-only event is footgun #7's tell). Answers `200 { designation }` (the
posting route answers 200 and the idempotency store keeps only the body — a 201 would replay as 200). `GET
/api/v1/member/life-events/designation` → `200 { designation: string | null }` (the newest row; `null` when none or erased), `Cache-Control:
private, no-store`. OpenAPI (`packages/contracts/scripts/emit-openapi.ts`): register `MemberDesignationRequest` /
`MemberDesignationResponse` as components (the member-language block registers components only); ⛔ life-events path is in the spec today
(the posting route is undocumented) — if paths are wanted, the `MemberJoiningNextStepResponse` `registerPath` block is the path model and
these become the first life-events paths; then `pnpm contracts:emit-openapi`; ⛔ hand-edit `openapi/v1.yaml`; `pnpm contracts:check-openapi-determinism` verifies. api-client (the
`createMemberAuthClient` shape, `packages/api-client/src/index.ts`): `lifeEventsDesignation(signal?)` and
`lifeEventsUpdateDesignation(input, { idempotencyKey })` (the `lifeEventsUpdatePosting` signature). Per-outcome table, each row traced to its
guard (footgun #89(b)):

*(2026-12-25, CR2-P5: since CR1-P1 the store holds `{ designationId }`, ⛔ the body; a replay reads the row and answers 409
`life_events.member_terminal` if it was erased.)*

| Caller / world | Answer | Answered by |
|---|---|---|
| ⛔ session | 401 | `requireMemberSession` (valid body sent — footgun #67(g)) |
| rate limit exceeded | 429 | `config.rateLimit` preHandler |
| body fails the contract (extra key, ⛔ string, > 1000) | 400 | zod, before the handler |
| ⛔ `Idempotency-Key` | 400 `life_events.idempotency_key_required` | `requireIdempotencyKey` |
| same key, first call still running | 409 `life_events.idempotency_in_progress` | idempotency claim |
| same key replayed after success | the first answer, ⛔ a second row; 409 `life_events.member_terminal` once that row is erased (CR1-P1; dated 2026-12-25, CR2-P5) | idempotency store (the row's ID) + the row |
| member not found | 409 `life_events.member_not_found` | `assertMemberExistsAndNotTerminal` |
| a death report stands | 409 `life_events.death_reported` | same guard — `lockAndReadDeathReport` |
| member terminal | 409 `life_events.member_terminal` | same guard |
| rule fails (AC2) | 422 `life_events.designation_invalid` | handler |
| valid | 200, one row | handler |
| member in ANOTHER Pariwar's row | invisible | RLS + `pariwar_id` |

**AC4 — The signup step (DL3 A; PQ2 A; PQ4 B — the `purpose` line is ONLY *"The Trust uses this to confirm who you are."*).** `apps/mobile/app/(signup)/designation.tsx` + a shared
`apps/mobile/components/designation/DesignationForm.tsx`: title, body, retired hint, purpose line, one text field (label `field_label`,
`autoCapitalize` off, `maxLength` ⛔ set — AC2 refuses), *Continue* (`designation:continue`) enabled only by a client-valid value. Errors
map through ONE helper `designationErrorKey(err)` exported from `apps/mobile/lib/designation.ts`: 422 → `error_invalid`;
`lifeEventsDeathReportedKey(err)` when non-null (the 409 `life_events.death_reported` → `common:lifeEvents.error_death_reported`,
unchanged); any other 4xx / 5xx / network failure → `save_failed`. ⭐ Only that lib file imports `death-report-copy` — the screens and the
component do ⛔ (the import path trips the microcopy `report` rule in any `code_globs` file; the lib file stays out of `code_globs`, as
every current importer — `WorkplacePicker.tsx`, `(life-events)/address.tsx`, `medical.tsx`, `(withdrawal)/index.tsx` — already is). The
message is spoken once by `announce()`
(`apps/mobile/lib/announce.ts`, 3.15b), focus kept on the field (3.15a, `3-15a-assisted-step-error-spoken-once-and-focus-kept.md`);
prefilled from `GET` when a value exists (a returning person). Saved ⇒ `router.replace('/(signup)/nominees')` (inline literal — typed
routes). `WIZARD_STEPS` gains `'designation'` after `'workplace'`; `workplace.tsx`'s `onSaved` goes to `'/(signup)/designation'`.
⚠ RED on this change, update in the same commit: `apps/mobile/tests/unit/workplace.test.ts` "sits between kyc and nominees" — its title
and its `toEqual([...WIZARD_STEPS])` array (footgun #90(b)). Copy: a new namespace `designation` — registered in
`packages/i18n/src/catalog.ts` (the imports, both `en` / `hi` maps AND `KNOWN_NAMESPACES` — `catalog-registration.test.ts` checks the
third list) and declared `"member-facing"` in `packages/i18n/locales/classification.json` (the `workplace` / `nominee_link` precedent);
hi + en, keys as ruled at PQ4 B (0.2 table; parity: `pnpm i18n:check`). Microcopy (`microcopy.yaml` — read the LISTS, ⛔ the header, footgun
#22(a)): `packages/i18n/locales/{hi,en}/designation.json` go in `copy_globs`; the `.tsx` screens and the component go in `code_globs`
(`.tsx` files *"stay OUT of copy_globs"* — `(signup)/assisted.tsx` is the precedent); every tone regex run over the final values
(#88(c)). `apps/mobile/` changes ⇒ a `friction-budget.md` disposition row for THIS step (the gate fires on any `apps/mobile/` diff —
`scripts/friction-budget/lib.ts`; footgun #64(f)).
*(2026-12-25, `-636`, Trustee-ratified: a refused value is told why, one message per reason — `error_empty` / `error_short` / `error_long` /
`error_number` / `error_contact` / `error_invalid` — on leaving the field or the keyboard's done key, ⛔ while typing.)*

**AC5 — Returning to joining (`-633` Q2 A; 3.18; Q5 A).** `getJoiningNextStep` (`packages/domain/src/member/joining-next-step.ts`) returns
`'designation'` after the workplace check and before `nominees` when the member has ⛔ row in `member_designations` with a non-null value
(an erased value cannot occur in a not-joined state — erasure moves the member to `anonymized`, for which `getJoiningNextStep` returns
`null`). The three lockstep lists
gain it in the same position: `JOINING_NEXT_STEPS`, `MEMBER_JOINING_NEXT_STEPS` (`packages/contracts/src/members/joining-next-step.ts` —
⇒ re-emit OpenAPI, AC3), `FINISH_JOINING_HREFS` (`apps/mobile/components/fee/JoiningFeeHomeCard.tsx`); their lockstep tests
(`apps/api/tests/unit/joining-next-step-lockstep.test.ts`, `packages/contracts/tests/members-joining-next-step.test.ts`,
`apps/mobile/tests/unit/joining-fee-home-card.test.ts`) stay green once all lists move together — and the card test's hand-listed
`STEPS` table gains a `['designation', 'pending-fee']` row (it would ⛔ go red without it, but would ⛔ cover the step either). ⚠ RED on this
change, update in the same commit: `packages/domain/tests/integration/member/joining-next-step.spec.ts` — `seedFixture` gains a
`designation` flag (included in `ALL`); the WALK and EDGES tables' rows that have a posting but no designation now expect
`'designation'`; add a WALK row "a posting, no designation ⇒ designation" and an EDGE row "only the designation missing ⇒ designation";
the "lockstep with the gate" leg's `['workplace','payment']` gains `'designation'`. ⛔ `evaluateLockInGate` change. The field-worker joining
checklist (13.3f — `packages/domain/src/member-attribution/read.ts` `workplaceGivenSql`, `packages/contracts/src/field-workers/self.ts`
`workplaceGiven`): ⭐ `-633` Q5 A — Task 5 adds a `designationGiven: z.boolean().nullable()` line in the same shape (the read's
`designationGivenSql` — a non-null row in `member_designations`; the contract; the worker's screen line *after* the school / office line;
its copy — "Designation: given / not yet", hi + en drafted and shown to BigDev FIRST, keys in the field-worker app's namespace) and the
13.3f lockstep leg in `joining-next-step.spec.ts` moves with it (`next === 'payment' ⇒ all four` → all five, a `designation` key in its
`toEqual`). The worker learns only given / not yet — ⛔ the value (the cost as put). Every `.strict()` fixture of that contract changes.

**AC6 — Life Events (DL4 A).** `apps/mobile/app/(life-events)/designation.tsx` renders `DesignationForm` with the current value prefilled,
save ⇒ the screen STAYS and shows `life_events.saved`, spoken once per save (the workplace screen's
precedent; an edit clears it; the header's back returns to the panel — CR1-P6); a card on `(life-events)/index.tsx` with `label: life_events.row`, `desc: life_events.desc` and
`recorded: undefined` (status line hidden — the known-people card's pattern; ⛔ `LifeEventsSummaryResponse` change). The 409
`life_events.death_reported` shows `common:lifeEvents.error_death_reported` through `lifeEventsDeathReportedKey` (unchanged — DL8 A
reuses the code). The friction-budget row of AC4 covers this screen too.

**AC7 — The In Memoriam read (`-627` item 14; DL7 A).** `packages/domain/src/pool/public-read.ts` gains `DECEASED_DESIGNATION(now)`,
written exactly as `DECEASED_WORKPLACE_NAME(now)`: `FROM ${memberDesignations} d WHERE d.member_id = "claims"."deceased_member_id" AND
d.pariwar_id = "claims"."pariwar_id" AND d.created_at <= COALESCE(${DRIVE_CLOSED_AT(now)}, ${now}) ORDER BY d.created_at DESC,
d.designation_id DESC LIMIT 1` — ⛔ aliasing `pools` / `claims`. Its doc cites `-625` Q3 / `-627` item 14 / this story and says it uses the
district's instant (change one, check the other). `InMemoriamRollEntry` gains `designation: string | null`; `listInMemoriamRoll` selects
it. The 11b.6 source fence (`packages/domain/tests/pool/in-memoriam-roll-source-fence.test.ts`) adds `${ROOT_FILE}#DECEASED_DESIGNATION`
to its presence list; its `members` regex `(?<![\w$])members(?![\w$])` does ⛔ match `member_designations` / `memberDesignations` (verified
at v1.1). The handler (`apps/api/src/modules/public-pages/handlers.ts`, the `inMemoriam` map) passes it through `normalisePublicName` and
spreads it only when non-empty — the workplace's exact pattern — replacing the *"⛔ no storage yet; row `3-20` owes the read"* comment with
a dated line. An `[anonymized]` member's whole entry is already dropped by the name sentinel; an erased designation (NULL) is absent. ⛔
Contract, render or page change (`in-memoriam.ts`'s `designation` stays `z.string().min(1).optional()`; its doc comment and the matrix
description `public-vs-private-matrix.yaml` `in-memoriam` `designation` get DATED lines — *"filled from `member_designations` by row
`3-20`"* — ⛔ rewritten; `pnpm pii:check` reads that matrix).

**AC8 — The staff screens (`-633` Q3 B — the COMPLETE list: four surfaces; placement per DL10, `-632` dated line).** (i) The identity-check detail: `packages/contracts/src/members/identity-check.ts` gains a SIBLING of
`posting` — `designation: z.string().nullable()` (⛔ inside the `.strict()` `posting` object, which is `null` when there is no posting row);
the domain read `memberDomain.readIdentityCheckDetail` (`packages/domain/src/member/identity-validation.ts`) and the API `getDetail`
(`apps/api/src/modules/identity-checks/handlers.ts`) return the CURRENT designation **for every member, as `posting` is** — `-504`'s
rule as built withholds only `identity` and `masked_mobile` while a check is not awaited, and the posting (hence the designation beside
it) is shown to every member; `null` when there is none or it was erased; `IdentityCheckDetailPage.tsx` renders a line beside the posting
line (its `.filter(Boolean)` join), with `noDesignation` when `null` (the `noPosting` precedent, `identity-checks/i18n-en.ts`). (ii) The
death-claim membership check: `MembershipCheckPreviewResponse` (`packages/contracts/src/claims/membership-check.ts`, `.strict()` + `superRefine`)
gains `latest_designation: string | null`, read with `getMemberDesignationLatest` beside `latest_posting_district` (which is the member's
latest posting, resolved by the preHandler — `claims.nominee-name-check.routes.ts` / `claims.membership-check.handlers.ts`; DL8 freezes
the member's own writes once a report stands, so "latest" is "as at the report" for the member's own entries); `MembershipCheckControl.tsx`
(`apps/admin/src/modules/claim-verification/`) renders it. Admin copy (English, each module's `i18n-en.ts`) approved by BigDev; the admin
microcopy gate scans `apps/admin/src/**` copy, test ids AND comments — "report" is banned there ([[project_microcopy_gate_scans_admin_code]]).
(iii) Member search / status (`apps/admin/src/modules/member-status/`): `MemberSearchResultItem` (`packages/contracts/src/members/validity.ts`,
`.strict()`) gains `designation: z.string().nullable()` (the CURRENT value; `null` when none or erased), filled by the member-search read;
`MemberSearchResults.tsx` shows it beside each result (to tell apart two people with the same name) and `MemberStatusPanel.tsx`'s identity
header — which renders FROM the selected search result, inside `{identity && !vm.identitySuppressed && …}` — shows a "Designation" line
there. `identitySuppressed` is set only for the MEMBER's own variant of the shared presenter (`packages/ui/src/member-status/presenter.ts`;
`false` for admin), so the designation is ⛔ added to the member's own `(membership)` screen by this AC. (iv) The helpdesk ticket detail
(`apps/admin/src/modules/helpdesk/`): `HelpdeskAdminTicketDetailResponse` (`packages/contracts/src/helpdesk/admin.ts`, extends
`HelpdeskQueueItem`) gains `subject_member_designation: z.string().nullable()` — ⚠ on the DETAIL schema only, ⛔ on `HelpdeskQueueItem`
(DL10: ⛔ on the queue); the ticket detail read fills it when `subject_member_id` is non-null (else `null`); `HelpdeskDetailShell.tsx`
renders a "Member's designation" line when non-null. `HelpdeskTransitionResponse` aliases the detail schema — the transition handlers return
the field too. ⛔ Any other staff screen (Q3 B is the complete list). ⚠ Each new key on a `.strict()` response breaks fixtures at test time
([[project_contracts_tests_outside_tsc]]): `packages/contracts/tests/claims-membership-check.test.ts`,
`apps/api/tests/integration/claims/membership-check.spec.ts`, `apps/admin/tests/membership-check.test.tsx`, and the identity-check
contract / API / admin tests (grep `posting:` in each `tests/`); the member-search fixtures (grep `maskedMobile` in `packages/contracts/tests`,
`apps/api/tests`, `apps/admin/tests`); the helpdesk detail / transition fixtures (grep `subject_member_id` in the same three).
*(2026-12-25, CR2-P1: the search results list shows it only where member search asks; the helpline intake and helpdesk operator lookups ⛔.)*

**AC9 — Data rights (DL5 A, DL6 A).** Export: a NEW exported read `readMemberDesignations` in `packages/domain/src/data-export/assemble.ts`
(the `readPartnerOfferInterests` shape — its own function so the jobs-login leg runs exactly it), OLDEST first (`asc(createdAt),
asc(designationId)`), mapped to `profile.designations: { designation: string | null, recordedAt: Iso8601Datetime }[]`; `ProfileSection`
(`packages/contracts/src/data-export/data-export.ts`, `.strict()`) gains the strict array; `apps/jobs/src/data-export.ts` strict-parses it
unchanged. `apps/jobs/tests/data-export.test.ts` is a LIVE-DB test (it seeds SQL and runs `runDataExportBuild`) — it stays green when
`assemble.ts` and `ProfileSection` change together; add a seeded designation to it. Jobs-login leg: copy
`packages/domain/tests/integration/data-export/partner-offer-interests.spec.ts`'s TR34 shape — `CREATE ROLE … NOLOGIN BYPASSRLS IN ROLE
twt_app, twt_service`, `SET LOCAL ROLE`, call `readMemberDesignations`, then revoke SELECT from BOTH roles inside a savepoint and expect
42501 (#76(e), #83(b)) — that proves the read touches `member_designations`; add the control that makes the `twt_service` GRANT
load-bearing: revoke from `twt_app` ONLY and expect the read still to succeed. ⚠ Roster Row 26 (the production jobs login's role) is OPEN —
the leg proves the GRANT, ⛔ production. Erasure: `anonymizeMember` (`packages/domain/src/member/anonymize.ts`) sets every
`member_designations.designation` for the member to NULL in the same transaction (one statement, WHERE `pariwar_id` AND `member_id` AND
`designation IS NOT NULL` — the `workplace_requests` statement's filter; without it the strict guard would abort a re-run on already-erased
rows); its doc-block's retained/erased list gains the line. ⚠ RED on this
change, update in the same commit: `packages/domain/tests/member/rtbf-anonymize.test.ts` — `toHaveLength(39)` → 40, `new
Set(tables).size).toBe(36)` → 37, the no-claims leg's `toHaveLength(35)` → 36, `memberDesignations` added to the table list, each comment
gaining the house *"Story 3.20 — N → N+1: `member_designations`"* line; plus a statement-shape leg modelled on the 6.36a
`workplace_requests` leg (the SET, the WHERE on `pariwar_id`, `member_id` and `designation IS NOT NULL`). A live leg seeds rows the way production writes them
(#70(e)), runs `anonymizeMember` on a `withdrawn` member and proves the text gone, the row kept, and the guard refusing any other UPDATE
(23000) and a second write of a non-null value onto an erased row.

**AC10 — Records at landing (each records commit alone).** `architecture.md` §2.7 dated line (DL1 — naming the amended directory-model
sentence) and §2.12 dated line (DL5 — the Tier 3 retention departure); `deferred-work.md`: a dated line under `11b.6-D4` — *"the re-homed
read: DISCHARGED by row `3-20`, <SHA>"* (⛔ "closed by decision", ⛔ deleted — [[feedback_closure_language_precision]]) and the same on row
`3-20`'s OWES line; `3.20-D2` only if DL4 ≠ A; the field-worker draft remains row `13-9`'s (its row block already carries the note — ⛔
re-written); roster: DL9's new row (minted by the DL entry) and dated lines on Rows 73 (f) / 74 (j) (the roll's line now carries a
designation; still behind `IN_MEMORIAM_ENABLED`); the breach runbook's "Members:" line; the sprint ledger entry. Merged ≠ live.

## Tasks / Subtasks

- [x] **Task 0 (governance FIRST — AC0)** — 0.1 DL entry ✅ `-632` (`251e79816`) · 0.2/0.3 routing note (PQ1–PQ5, C1–C4) ✅ `9ca730672`, SENT ✅ 2026-12-24, ruling recorded ✅ `-633` (`7c3e86510`, `7e9c16458`); C1 ✅ option A, `2026-12-25-634` (`52d1a245f`) · 0.4 Niyamavali
  re-run ✅ (`-632`'s dated line). Before each governance commit: `git fetch origin`, `git worktree list`, `git show <each local and remote story branch>:.decision-log.md
  | grep -m1 '^### Decision'` AND a grep for the highest id (13-6's log is not in date order at its head) — take the next free id.
- [x] **Task 1 — storage (AC1)**: migration + journal, schema file + index export, policy file + index export, branded id, RLS / grants /
  guard / CHECKs / index, `CENSOR_KEYS`. Live legs in `packages/domain/tests/integration/rls/member-designations-policy-regression.spec.ts`:
  INSERT; a NULL INSERT refused (23000); other-column UPDATE refused (23000); erasure UPDATE allowed; un-erase refused; DELETE refused
  (42501); cross-tenant INSERT refused (42501) and cross-tenant read empty — run the tenant legs as `twt_app` AND confirm they fail without
  the policy (#83(b), #87); the CHECKs (1 / 81 code points, a seven-digit run) refused (23514) by a raw INSERT as superuser.
- [x] **Task 2 — the rule + routes (AC2, AC3)**: domain `designation.ts` (`normaliseDesignationText`, `isValidDesignationText`,
  `recordMemberDesignation`, `getMemberDesignationLatest`); contract + index export; the two routes + handlers in `life-events/` (the
  `updatePosting` order); audit union; `emit-openapi.ts` + re-emit; api-client; the login-wall walk covers it (session-guarded ⇒ ⛔
  allow-list edit — `apps/api/tests/integration/login-wall.spec.ts` walks `getCollectedRoutes`).
- [x] **Task 3 — the In Memoriam read (AC7)**: fragment, entry type, select, handler map, fence presence list, dated comments. Update the
  domain exact-shape leg (`packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts` "the name ciphertext, the district, ⛔ no
  workplace and ⛔ no date by default" — its `toEqual` gains `designation: null`) and add legs modelled on its workplace legs: a value
  shows; a value recorded AFTER the drive closed does ⛔ show (the closed-vs-live leg's instant); the newer of two rows wins; an erased
  value is absent; another Pariwar's row is ⛔ read. API leg (`apps/api/tests/integration/public-pages/in-memoriam.spec.ts`): seeded
  designation on the wire; a bidi / zero-width-wrapped value normalised (the CR1-P2 leg's shape); exact bodies updated. Seed the roll
  gate ON (`IN_MEMORIAM_ENABLED`) or every leg is vacuous (footgun #12).
- [x] **Task 4 — the signup step (AC4)** — ruled (Q2 A, Q4 B): screen, component, `WIZARD_STEPS` + `workplace.test.ts`, `workplace.tsx`
  next route, copy namespace + catalog (three lists) + classification + microcopy globs, friction-budget row. Mobile tests: the progress
  header counts it; Continue disabled until valid; 422 / 409 death-reported / other 409 / network copy; prefill; the next route. ⚠ Make the
  test `t` return locale-distinct words and check the tamagui mock carries the a11y props asserted (#71(d)).
- [x] **Task 5 — resume + the worker's checklist line (AC5)** — ruled (Q2 A, Q5 A): the domain rule, three lists, the lockstep tests, the
  `joining-next-step.spec.ts` tables, the card test's `STEPS` row; `designationGiven` (read, contract, worker screen, copy — Hindi to
  BigDev first) and the 13.3f lockstep leg.
- [x] **Task 6 — Life Events (AC6)** — ruled (Q4 B).
- [x] **Task 7 — staff screens (AC8)** — ruled (Q3 B): (i) identity check, (ii) membership check, (iii) member search results + status
  panel, (iv) helpdesk ticket detail — each with its contract, read, render and fixtures.
- [x] **Task 8 — data rights (AC9)**: `readMemberDesignations`, `ProfileSection`, the jobs test seed, the jobs-login leg, the anonymize
  statement + its unit counts + live leg.
- [x] **Task 9 — verification (cross-cutting, AC1–AC9)**: `pnpm turbo lint` + `pnpm turbo test` before the PR ([[feedback_run_turbo_lint_and_test_before_pr]]);
  `pnpm --filter @twt/api typecheck` (4 GB) and each touched package's typecheck after writing tests
  ([[feedback_typecheck_after_writing_tests]]); live-DB suites ([[index_ci_and_db_tests]]); `pnpm contracts:check-openapi-determinism`;
  `pnpm pii:check`; `pnpm i18n:check`; `pnpm microcopy:test` + `pnpm microcopy:check` (root gates outside turbo —
  [[project_ci_root_gates_and_ubuntu_runner]]); the friction-budget gate; mutants on every load-bearing leg, each paired with the leg it
  turns RED (say "proven RED" only for legs actually mutated — [[feedback_say_proven_red_only_for_legs_actually_mutated]]); the emulator
  pass yourself ([[feedback_run_emulator_pass_without_asking]]): join → workplace → designation (a Devanagari value with a conjunct; the
  NFC line on Hermes) → nominees; kill mid-step → "Continue joining" lands on designation; Life Events change; TalkBack non-blocking
  (`-568`).
- [x] **Task 10 — records (AC10)** at review / landing.

### Review Findings

Code review round 1 — 2026-12-25, baseline `2abf09699` → `da5f87697`. Full review: Blind Hunter, Edge Case Hunter and
Acceptance Auditor, followed by source/caller verification and deduplication. **0 decision-needed, 6 patch, 0 defer, 1 dismissed.**
No implementation patches applied. These are engineering corrections; none needs a new Trustee Panel decision. The authorized
carried work (C1, the resume device leg after 13.6 lands, and Task 10 landing records) remains carried.

**Disposition (2026-12-25):** BigDev selected **2 — Leave as action items**. CR1-P1–CR1-P6 remain unchecked;
0 issues fixed. Story and sprint row: `review` → `in-progress`. Records only; implementation unchanged.

- [x] [Review][Patch] **CR1-P1 — HIGH: erase the designation's idempotency-cache copy and prevent replay/recreation after RTBF**
  [`apps/api/src/modules/life-events/handlers.ts:770`]. The handler stores `{ designation }` in `idempotency_keys.result` for
  24 hours, but `anonymizeMember` clears only `member_designations.designation`. The replay at handler line 734 returns before
  the terminal-state guard. Reproduced through the actual API with a fresh member: save `Teacher` → 200; real withdrawal,
  `anonymizeMember` and RTBF projection; GET → `{ designation: null }`; replay the original key with the still-valid access
  JWT → 200 `{ designation: 'Teacher' }`; a fresh key → 409 `life_events.member_terminal`. A separate rollback-only DB probe
  confirmed the retained cache text. AC9 / `-632` DL5 A; invariant families 1, 6 and 9. Cover both existing completed keys and
  the post-commit `recordResult` racing erasure; preserve duplicate-write protection without retaining/re-disclosing erased text.
- [x] [Review][Patch] **CR1-P2 — MEDIUM: ignore save completion when the field has a newer edit**
  [`apps/mobile/components/designation/DesignationForm.tsx:100`]. The field stays editable while a POST runs. Submit `Clerk`,
  type `Head Teacher` before it answers, then resolve the first save: signup still advances to nominees and discards the new
  edit; Life Events instead displays/announces “updated” beside text that has not been saved. The signup path was reproduced
  with a held promise against the actual component; the Life Events callback was traced. Track the submitted revision and
  suppress stale success/navigation, keeping input focus. AC4 / AC6; invariant families 2 and 13(d).
- [x] [Review][Patch] **CR1-P3 — MEDIUM: ignore asynchronous save completion after the form unmounts**
  [`apps/mobile/components/designation/DesignationForm.tsx:99`]. Leaving signup while the POST is pending does not cancel or
  invalidate its completion callback; it later calls the signup screen's `router.replace('/(signup)/nominees')` after the
  member has left. Reproduced by submitting, unmounting, and resolving the held promise: `router.replace` still runs. The GET
  has an unmount guard; the POST needs equivalent lifecycle handling for success/error/UI effects. AC4.
- [x] [Review][Patch] **CR1-P4 — MEDIUM: reject U+0000 before attempting to store a designation**
  [`packages/domain/src/member/designation.ts:63`]. `Head` + U+0000 + `Teacher` passes the normalizer, domain rule, mobile mirror
  and request contract. PostgreSQL text rejects it with SQLSTATE 22021. Reproduced through the actual POST: 500 and no row,
  rather than the typed 422 refusal. Add the storage-validity check to both validation rules and the shared cases. AC2 / AC3.
- [x] [Review][Patch] **CR1-P5 — MEDIUM: preserve field focus when submitting with the keyboard**
  [`apps/mobile/components/designation/DesignationForm.tsx:130`]. `onSubmitEditing` invokes the save, but neither
  `submitBehavior="submit"` nor `blurOnSubmit={false}` is supplied and no failure path restores focus. The installed Tamagui
  native Input forwards both props unchanged; the installed React Native TextInput defaults a single-line field to
  `blurAndSubmit`. Thus keyboard submission blurs before a local/server/network refusal, contrary to AC4's focus-kept
  requirement. Verified from the installed native implementations; no new device-focus run claimed. The render mock omits
  `onSubmitEditing` and cannot catch this path. AC4 / 3.15a; invariant family 13.
- [x] [Review][Patch] **CR1-P6 — LOW: reconcile AC6's navigation wording with the accepted completion behavior**
  [`_bmad-output/implementation-artifacts/3-20-designation-asked-at-registration.md:350`]. AC6 says save → saved line “and back”;
  the implementation, render test and Completion Notes explicitly stay on the screen and announce the saved line. Update the
  acceptance wording to the recorded stay-and-announce behavior so subsequent audits do not evaluate conflicting instructions.
  This navigation detail is an engineering choice under the routing template §0, not an unanswered Panel ruling.

**Verification:** 667 existing tests passed: mobile 210; domain unit/source-fence 95; contracts 163; logger derivation 7;
API live integration 112; domain live integration 80. Live suites used the existing local test DB on :5433 and
`--no-file-parallelism`; initial sandbox EPERM connection failures were rerun successfully with approved local access.
Three additional temporary reproduction tests passed (pending edit, unmount redirect, NUL → API 500); temporary files were
removed. The independent cache reproduction used real domain transitions and the API, as described in CR1-P1. These are
defect reproductions, not patch-regression passes. No new full turbo, device or browser verification is claimed.

**Invariant-checklist disposition (touched families):**

| Family | Verdict / evidence |
|---|---|
| 1 — state/terminal guards | **REAL GAP:** CR1-P1 replay after erasure. Fresh writes covered by `member-designation.spec.ts` terminal/death/intake-race legs; no new reducer event. |
| 2 — concurrency/idempotency | **REAL GAP:** CR1-P2 stale UI success. Server replay/pending/release legs plus the existing real multi-client `idempotency/keyed-store.spec.ts` concurrent claim/run tests cover duplicate prevention by composition. |
| 3 — tenant/actor boundaries | **Covered by test/construction:** designation policy-regression cross-tenant/unscoped probes and API foreign-Pariwar read; verified member token supplies both IDs, strict input accepts only text. |
| 4 — event consumers | **Not constructible here:** AC3 deliberately introduces no domain event or event consumer; audit carries identifiers only. |
| 5 — DB backstops | **Covered by test:** `member-designations-policy-regression.spec.ts` directly checks guard, grants, CHECKs, RLS ENABLE/FORCE, per-command/fail-closed policies, index and FK cascade. |
| 6 — projections/snapshots | **REAL GAP:** CR1-P1 cached plaintext survives erasure. Other field-picked reads covered by roll close-time/erased-value, search decoy/correlation and export ordering/isolation tests. |
| 7 — aggregates | **Covered by construction:** scalar subqueries and `EXISTS` add no join fan-out; existing deduplication/count paths remain intact. |
| 8 — audit/attribution | **Covered by test/construction:** API one-audit/no-text/replay legs; member mutation, not an admin write, and AC3 specifies post-commit audit. |
| 9 — deliberate bypasses | **REAL GAP:** CR1-P1 replay bypass exposes erased text. Other departures (resume-only predicate, no lock-in change/event/posting lock) are documented. |
| 10 — closure honesty | **Covered with CR1-P6 record correction:** known carried work and un-attested device/browser/TalkBack legs are disclosed. |
| 11 — policy meaning | **Covered:** member-facing predicate sentence and `-632`'s dated Task 0.4 Niyamavali check; server lock-in exclusion is explicit. |
| 12 — cross-member ownership | **Covered by construction/test:** token-derived member scope, scoped cache prefix, explicit member/tenant read predicates, loaded claim/ticket subject IDs, search decoy and export isolation tests. |
| 13 — semantic accessibility | **REAL GAP:** CR1-P5 keyboard focus and CR1-P2 stale success announcement. Native controls have labels/real handlers; error/saved announcements otherwise have render coverage. No new grouping/measurable-role gap found. |

**Dismissed (1):** transaction-start timestamps versus last commit order. Concurrent overlapping calls can linearize in either
order, and the specified current-value rule explicitly orders by `created_at`, then `designation_id`; no additional failing
contract was established. Duplicate reports across review layers were merged, not counted as dismissals.

#### Round 2 — 2026-12-25, `59edbdc04` → `56a7567a1`

Code diff without tests, `openapi/` and records (2,231 lines; tests read for coverage). Blind Hunter, Edge Case Hunter, Acceptance
Auditor; no layer failed. **1 decision-needed, 6 patch, 3 defer, 7 dismissed.** CR1-P1..P6: fixes present, no new defect found in them
(CR1-P1 leaves the AC3 text stale — CR2-P5). No test, device or browser run by this round.

- [x] [Review][Decision] **CR2-D1 — MEDIUM: an invalid value leaves *Continue* greyed with no reason.** `disabled={busy || !valid}`
  (`DesignationForm.tsx:163`, as AC4 says), so `error_empty` / `error_invalid` are reachable only from the keyboard's submit; and
  `error_invalid` ("Please write it in letters") does not fit an over-long value, a phone number or a link. A required joining step.
  **Decided 2026-12-25 (BigDev: *"3"*):** a message for each reason. The new words go to the Trustee Panel (Hindi drafts to BigDev
  first); the note
  `trustee-panel-routing-note-2026-12-25-3-20-designation-error-words.md` is written (`4bec0bff7`) and SENT (2026-12-25, BigDev: *"note sent"*); RULED
  option A (`-636`, `ef86f27b2`); built `5bdb78b7a`.
- [x] [Review][Patch] **CR2-P1 — HIGH: designation also shows on the helpline death-claim intake and the helpdesk operator search**
  [`apps/admin/src/modules/member-status/MemberSearchResults.tsx:54`]. The shared component is reused by `HelplineClaimPage.tsx:311`
  and `HelpdeskOperatorPage.tsx:126`; `-633` Q3 B is the complete list and DL10 places the helpdesk on the ticket detail only. Make it
  opt-in from `MemberSearchPage`, with a negative test on each of the other two pages (their fixtures set `designation: null`).
- [x] [Review][Patch] **CR2-P2 — LOW: Life Events keeps "updated" beside a failed second save**
  [`apps/mobile/components/designation/DesignationForm.tsx:115`]. A save clears only the error; the saved line is cleared only by an edit.
- [x] [Review][Patch] **CR2-P3 — LOW: control characters other than U+0000 are stored** [`packages/domain/src/member/designation.ts:70`,
  `apps/mobile/lib/designation.ts`]. A value carrying U+0001 or U+007F passes both rules; refuse `\p{Cc}` in both, with shared cases.
- [x] [Review][Patch] **CR2-P4 — LOW: no API test reads `designation` from member search** [`apps/api/tests/integration/member-validity.spec.ts`].
  A handler that always answered `null` would pass (AC8 (iii)).
- [x] [Review][Patch] **CR2-P5 — LOW: AC3 and the route description still describe the pre-CR1-P1 replay** [AC3 text and outcome table;
  `packages/contracts/scripts/emit-openapi.ts`]. A replay after erasure answers 409 `life_events.member_terminal`.
- [x] [Review][Patch] **CR2-P6 — LOW: dead `listMemberDesignations` and a wrong fixture path** [`packages/domain/src/member/designation.ts:139`,
  `:10`]. No caller (the export has its own read); the comment cites `designation-cases.ts`, the file is `.json`.
- [x] [Review][Defer] **CR2-W1 — contact details can pass the rule onto the public line** [`designation.ts:48`, `workplace.ts:115`] —
  deferred: the rule is as AC2 specifies and the digit check is shared with workplace text.
- [x] [Review][Defer] **CR2-W2 — no staff path corrects or takes down a designation** — deferred, pre-existing: no staff path writes a
  posting or address either.
- [x] [Review][Defer] **CR2-W3 — a failed `recordResult` leaves the same key answering "in progress"**
  [`apps/api/src/modules/life-events/handlers.ts:809`] — deferred, pre-existing shared handler shape; an edit mints a new key.

**Dismissed (7):** joined members not asked (`-633` Q1 A); an old key replaying after another device's change; duplicate history rows
(each save is a row, as specified); "Continue" on the Life Events button (as specified); a slow prefill; transaction-start ordering
(dismissed in round 1); a resume passing nominees again (needs pre-3.20 data; no member has joined).

**CR2-P1..P6 closed 2026-12-25** (`c57d72604`). Designation in the search results is opt-in from member search only; a save clears the
"updated" line; both rules refuse every control character; member search has an API leg; AC3 and the route description name the
erased-replay 409; the dead read is gone. The new legs for P1–P4 each went RED with its fix reverted. After: turbo typecheck + lint
42/42; admin 3069, mobile 3864, contracts 2079 passed; the two API specs 19 passed (:5434). ⛔ Not run: `ci:local`, device, browser.

#### Review of the patches — 2026-12-25, `56a7567a1` → `5bdb78b7a`

Three layers, none failed; no high-severity finding. Fixed in `6ee1674a3`: a prefill now clears a line raised over the empty field; leaving
after the done key no longer speaks twice; an edit made during a save is told why; the route description names control characters;
the member-search API leg seeds two rows; the search page has its own leg. **Not changed:** (1) hiding the Android keyboard with the
system back control leaves the field focused, so no line shows until the person leaves the field or presses done (`-636` names those
two); ⛔ not checked on a device; (2) a long number in another script's digits gets the *"could not be read"* line from the server
(`-636` leaves the server's refusal wording); (3) a blur during a back navigation may speak a line (inferred).

## Dev Notes

### What exists (read before editing — current state, change, keep)

- **Wizard** — `apps/mobile/lib/wizard-steps.ts`: `['tc','assisted','kyc','workplace','nominees','medical','whatsapp','payment']`; the
  header `(signup)/_layout.tsx` computes "Step N of M" from it with `indexOf` / `length`. Typed routes refuse computed hrefs ⇒ each screen
  hard-codes its next route. `(signup)/workplace.tsx` is 18 lines: `<WorkplacePicker submitLabel onSaved={() =>
  router.replace('/(signup)/nominees')} />` — CHANGE only the literal. KEEP the picker untouched (shared with `(life-events)/posting.tsx`).
- **Resume (3.18)** — `getJoiningNextStep`: state ∈ `pending-kyc` / `pending-fee`; tc → assisted/kyc → workplace (`getMemberPostingLatest
  === null`) → nominees → medical → payment; `whatsapp` never resumed. `JOINING_NEXT_STEPS` =
  `['tc','assisted','kyc','workplace','nominees','medical','payment']`. Other consumers of the enum: `member-home/handlers.ts`,
  `useJoiningNextStepQuery.ts`, the api-client — they pass it through. The workplace is a RESUME requirement only — ⛔ in
  `evaluateLockInGate`; designation copies that exactly. Every member today joins on their own phone (⛔ field-worker draft code exists —
  row `13-9` is backlog), so `getJoiningNextStep` serves everyone.
- **Posting write** — `apps/api/src/modules/life-events/handlers.ts` `updatePosting`: (1) idempotency claim before any tx → (2) scope tx →
  (3) `assertMemberExistsAndNotTerminal` (member exists → `claimDomain.lockAndReadDeathReport` — `packages/domain/src/claim/death-report-lock.ts`:
  *"⛔ Take ⛔ other advisory lock before this call (intake → anything else)"* → terminal state) → (4) `lockMemberPostingWrites` → (5) insert,
  event `member.posting_updated`, summary → (6) COMMIT → (7) `recordResult` → (8) audit. `requireIdempotencyKey`,
  `releaseClaimWithRetry` and `assertMemberExistsAndNotTerminal` are closure-local in `createLifeEventsHandlers` — the designation
  handlers live in the same closure (DL8 A) to reuse them; ⛔ posting lock, ⛔ event. `apps/api/tests/unit/erasure-and-death-report-fence.test.ts`
  keeps ⛔ list of callers — a new caller keeps it green unedited.
- **In Memoriam (11b.6, landed)** — `listInMemoriamRoll` (`packages/domain/src/pool/public-read.ts`): `selectDistinctOn` over `pools ⋈
  claims` (unaliased), LEFT JOIN `memberKycProfiles`, WHERE Pariwar / `SAHYOG_DRIVE_VISIBLE_POOL_STATES` / `NAME_PUBLICATION_AUTHORISED(now)` /
  `NO_LATER_ALIVE_FINDING`; `DECEASED_DISTRICT(now)` and `DECEASED_WORKPLACE_NAME(now)` pick the newest posting with `created_at <=
  COALESCE(DRIVE_CLOSED_AT(now), now)`. The word `designation` does ⛔ appear in that file. Its only API caller is `handlers.ts`' roll handler.
  Contract `in-memoriam.ts`: `designation: z.string().min(1).optional()` (⛔ `null`, ⛔ `''`). Render: `MemorialRecord.astro` prop,
  `in-memoriam-render.ts` joins `[district, monthYear, workplaceName, designation]` with ` · `, `in-memoriam.astro` gates by
  `visible('designation')`. ⇒ Only the domain read and the handler change.
- **Erasure** — `anonymizeMember` RETAINS `member_postings` and Tier 3; NULLs `workplace_requests` typed text in one statement under its
  guard's erasure arm (`0164` `CREATE OR REPLACE FUNCTION workplace_requests_guard()`; column nullable since `0161`). Its header calls
  `assemble.ts` "the authoritative checklist" — export and erasure move together. `memberDomain.ANONYMIZED_SENTINEL` exists but is ⛔ used
  here (NULL is simpler: GET answers `null`, the roll treats it as absent). RTBF is refused while a death report stands (`rtbf-legality.ts`).
- **Export** — `assemble.ts` exports postings oldest first with `recordedAt` into `profile`; `ProfileSection` and its `postings` items are
  `.strict()`; `apps/jobs/src/data-export.ts` parses `profile.json` with it. The jobs process connects with `SERVICE_DATABASE_URL`
  (`apps/jobs/src/boot.ts`) — in production `twt_service_login` (BYPASSRLS, member of `twt_service`, `0007`); `apps/jobs/src/data-export.ts`'s
  comment saying `twt_app` is stale. `member_postings` is granted to `twt_app` only — the partner-offer spec's "KNOWN GAP" leg records the
  export already failing 42501 under a `twt_service`-only login (Row 26 OPEN).
- **Staff screens** — `IdentityCheckDetailPage.tsx` renders `[d.posting.district, d.posting.workplace_name].filter(Boolean).join(' · ')`
  (contract `identity-check.ts` `posting`: `.strict()` `{ district, workplace_name }` or `null`; `getDetail` holds back only `identity` /
  `masked_mobile` while not awaited); `MembershipCheckControl.tsx` renders `preview.latest_posting_district`.
- **Mobile death-report copy** — `apps/mobile/lib/death-report-copy.ts` `lifeEventsDeathReportedKey` maps `life_events.death_reported` and
  `medical.death_reported` to `common:lifeEvents.error_death_reported`; test `apps/mobile/tests/unit/death-report-refusal-announcements.test.ts`.
- **Designation today** — ⛔ column, table, request contract or domain code (grep, case-insensitive, `packages` + `apps`): only the
  matrix yaml (In Memoriam field + "never on this surface" notes on directory / sahyog), `in-memoriam.ts`, comments (`directory.ts`,
  `matrix.ts`, `news_posts.ts`, `handlers.ts`), the public render and tests.

### Traps (inherited — each has bitten this codebase)

1. **Never alias `pools` / `claims`** in the roll SQL — `NAME_PUBLICATION_AUTHORISED` correlates to the bare names (11b.6 Trap 1); a
   same-named outer column makes a correlated subquery a tautology ([[project_epic6_drizzle_correlated_subquery_bug]]).
2. **The roll's source fence bans the word `members`** in code (it strips TS comments and SQL `--` comments; a `/* */` inside an SQL
   template survives). Import `schema/member_designations.ts`, ⛔ `schema/members.ts`; `memberDesignations` / `member_designations` do ⛔
   match its regex.
3. **The microcopy `report` rule** (`\breport\b` — it matches between hyphens): a `code_globs` file that imports
   `'../../lib/death-report-copy'` trips it, and so would an admin comment like "a death report stands" in `apps/admin/src/**`
   ([[project_microcopy_gate_scans_admin_code]]). `life_events.death_reported` itself does ⛔ match. ⛔ importer of `death-report-copy`
   is in `code_globs` today — keep it that way: only `apps/mobile/lib/designation.ts` imports it (AC4's `designationErrorKey`); ⛔ an
   allow-list entry.
4. **`.strict()` responses + fixtures outside tsc** — every response gaining a key breaks fixtures only at test time
   ([[project_contracts_tests_outside_tsc]]); grep `tests/` for exact `toEqual` bodies (#31(a), #90(b)).
5. **A new required export key** — strict-parsed in jobs ([[project_data_export_sections_strict_parsed]]).
6. **Append-only guard + erasure column** — REPLACE the guard function when the erased column set changes
   ([[project_append_only_guard_names_erasure_columns]]); test DDL on a `pg_temp` clone ([[project_test_only_ddl_use_pg_temp_clone]]).
7. **Unicode escapes land raw** in written files — build the test characters with `String.fromCharCode`
   ([[project_unicode_escapes_written_raw]]).
8. **`vitest -t` is a regex** — a `(c)` in a name skips everything with rc 0 ([[project_vitest_t_filter_regex_false_green]]).
9. **Tenant legs under RLS** — production jobs run BYPASSRLS; a cross-tenant leg run as `twt_app` can pass with the binding removed —
   run it the way the reader runs and prove it RED without the binding (#83(b), #87).
10. **Worktree** — run everything from this worktree by ABSOLUTE path; the hook path is the main checkout's
    ([[project_hookspath_absolute_main_checkout]], [[feedback_worktree_session_never_cd_to_main_checkout]]).
11. **A death-report check that is not `lockAndReadDeathReport`** races a first claim intake — the guard's whole point (6.20 D3, 6.38).

### Testing

Domain live-DB: `packages/domain/tests/integration/member/designation.spec.ts` (new), the RLS policy-regression spec (Task 1), the roll
spec legs (Task 3), the `joining-next-step.spec.ts` tables (Task 5), the anonymize live leg and the jobs-login leg (Task 8). Domain unit:
`rtbf-anonymize.test.ts` counts + statement shape. Logger: `censor-derivation.test.ts` green with the new key. API live-DB:
`apps/api/tests/integration/member-designation.spec.ts` (every AC3 table row, valid bodies on the 401 leg) + the in-memoriam spec.
Contracts: `packages/contracts/tests/members-designation.test.ts`. Mobile unit: the step, the form, the Life Events screen,
`workplace.test.ts`, the lockstep card test. Jobs: the live export test's seed. Admin: the two screens (PQ3). The client/server rule pair
gets a shared table of cases run against BOTH (drift fails one side).

### Project structure

New: `packages/domain/migrations/0247_member-designations.sql` (number per AC1), `packages/domain/src/schema/member_designations.ts`,
`packages/domain/src/policies/member-designations-rls.ts`, `packages/domain/src/member/designation.ts`,
`packages/contracts/src/members/designation.ts`, the handlers + routes inside `apps/api/src/modules/life-events/` (DL8 A — the guard and the
codes are closure-local there), `apps/mobile/app/(signup)/designation.tsx`, `apps/mobile/app/(life-events)/designation.tsx`,
`apps/mobile/components/designation/DesignationForm.tsx`, `apps/mobile/lib/designation.ts`, `packages/i18n/locales/{hi,en}/designation.json`.

### Parallel work (checked 2026-12-24, v1.1)

Worktrees: `11b-6-in-memoriam-roll` (landed — done), `13-6-field-worker-anti-fraud` (in review, UNPUSHED; holds Decisions `-628` / `-630` /
`-631`, migrations `0244`–`0246`, ledger letters `ah` / `ai` — `ai` taken during this validate pass; its own diff touches `packages/domain/src/schema/index.ts` — a trivial merge here).
It shares `.decision-log.md`, the ledger and the migration journal ⇒ re-check before each commit; the later lander relabels.

### Previous story intelligence (11b.6, 3.19b, 6.36a, 6.38)

11b.6 left the In Memoriam seam ready (wire, matrix, render) and the CR1-P2 lesson: normalise visible text, never `.trim()`; legs for
invisible-only, bidi and joiner input — and `normalisePublicName`'s own history: an interior strip once rewrote a published Devanagari name.
Its review rounds also pinned the source fence and the two-Pariwar isolation leg — add designation to both. 3.19b: a new member route
states every outcome in a table. 6.36a: the workplace pair, the typed-text guard / CHECK / erasure shape this story copies. 6.38: the
after-death lock (`lockAndReadDeathReport`) and its copy key.

### Git intelligence (last commits on `main`)

`2abf09699` / `208f7bb49` / `e9ca28b88` — 11b.6 landing and review fixes (the In Memoriam roll, KMS-outage legs, the horizon,
Retry-After). Pattern: governance commits alone, records commits alone, code commits by task.

### Latest tech

⛔ new library. Expo Router typed routes, TanStack Query, zod, Drizzle as already pinned in the repo; use their in-repo usage as the
reference (Context7 only if a NEW API is reached for).

### References

`-626` item 1, item 4, "Not decided here", dated line · `-625` Q3, item 5, Policy meaning · `-627` item 14, IM9 · `-424` Q2 (b) A · `-579`
Q1 A · `-132` cl.1, cl.3 · `-133` cl.2, cl.3 · `-330` SW2, SW7, SW28 · `-306` · `-504` · `-508` Q3 · `-585` §0 · `-155` cl.3 · `-425` DL2 ·
`-568` · `architecture.md` §2.7, §2.12, §2.13.1 · `trustee-panel-routing-note-2026-12-24-11b-6-in-memoriam-follow-up.md` (F1 as put) ·
`trustee-panel-routing-note-TEMPLATE.md` · `11b-6-in-memoriam-roll-consent-governed-revocable-invariant.md` AC2 (v), Trap 1 ·
`3-18-return-to-unfinished-joining.md` · `docs/launch-gate-inventory/inventory-roster.md` Rows 17, 26, 31, 48, 73, 74 · `deferred-work.md`
`11b.6-D4`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), Claude Code, `bmad-dev-story 3.20` (2026-12-24 / 25).

### Debug Log References

- **2026-12-25 — full live suites on the REBASED tree** (a new `postgres:16.16-alpine` on `:5434`, migrated through `0248`; serial): domain
  10386 passed / 1 skipped, events 60, queue 13, jobs 2665, API 4596 passed / 2 skipped; 0 failed.
- **2026-12-25 — emulator pass 2 (`Pixel_9`, Hindi, dev client built from this worktree; served bundle grep: `submitBehavior: "submit"` 1).** A
  member signed up by the real routes; identity, Terms consent and workplace SEEDED by SQL (⛔ walked in the app). *Continue joining* →
  *"चरण 9 में से 5"*, *"आपका पद"*; `Cler` typed, app force-stopped, relaunched (the cold start asks whose phone it is; "my own phone") →
  *Continue joining* → designation again. ⇒ the owed resume leg is DONE. P5: Enter on `k` → *"यह पद पढ़ा नहीं जा सका…"*, field
  `focused=true`; Enter with the network off → *"सहेजा नहीं जा सका…"*, field `focused=true`. P2: the API held, Enter on `erk`, `X` typed, API
  released → the step stayed, the field kept `erkX`, the stored value was `erk`; the next save → `erkX`, nominees (*"चरण 9 में से 6"*).
  P1: both stored results are `{ designationId }` only. ⚠ `adb input text` dropped the first letters of `Clerk` (typed right after a delete;
  cause not traced). ⛔ Seen on the device: P3 (left mid-save), the erased replay (both covered by tests), the worker's checklist line, the four admin
  screens. TalkBack: not run (`-568`).

- **2026-12-25 — REBASED onto `origin/main` `59edbdc04` (13.6 landed), by a verified rebuild, ⛔ `git rebase`:** 22 commits, messages and
  authors kept; per commit every file's changed lines equal the original's except `_journal.json` (`idx` 244 → 248; tag and `when`
  unchanged) and `openapi/v1.yaml` (re-emitted: anchors renumber). `-632` / `-633` byte-identical, every entry of `main`'s log untouched.
  `baseline_commit` `2abf09699` → `59edbdc04`. Old tip: `backup/3-20-pre-rebase-2026-12-25`. SHA map below.
- **2026-12-25 — CR1-P1..P6 closed (`e7d491bac`; P6 in the records commit).** RED before the fix: API — the stored result, the
  erasure-between-commit-and-`recordResult` race, U+0000 (500); mobile — P2 ×3 (step success, step failure, Life Events), P3 success,
  P5 ×2, U+0000 ×2; domain — U+0000 ×2. ⚠ The P3 FAILURE leg passed before the fix (React runs no effect after an unmount): a guard, ⛔
  proof. GREEN after: mobile 68/68, domain 38/38 (rule + RTBF live), API 13/13 (live, `:5433`).
  Whole tree: `turbo lint typecheck` 42/42; `turbo test` (no DB) 39/39; `pii:check`, `i18n:check`, `microcopy:test`, `microcopy:check`,
  `friction:test`, `friction:check`, `contracts:check-openapi-determinism` all rc 0.
  ✅ Since RUN (the two entries above). As written then: OWED on the rebased tree: the full live suites (a fresh DB carrying `0244`–`0248`), the resume device leg (13.6 has landed), and a device
  look at P5 (keyboard submit keeps focus) — ⛔ run.

- **Live DB.** Docker was down when Tasks 1–3 were committed (their live legs were written, run owed). 2026-12-24: a fresh
  `postgres:16.16-alpine` `twt-test-pg` on :5433, `db:migrate` (migration `0248`); the owed legs ran — domain 90/90 (policy
  regression 8, roll 34, rule 35, source fence 13), API 26/26 (designation routes 11, In Memoriam 15). ⚠ The shell's `DATABASE_URL`
  (:5432) is stale (no `0248`): an API run against it failed 25 legs on a missing column — every later run names :5433 explicitly.
- **Full suites (Task 9), on a fresh :5433:** `turbo lint` 21/21 (after `2ae53f0e3` — `no-misleading-character-class` on the copied
  edge class, suppressed with `name-render.ts`'s own reason); `turbo test` (no DB) rc 0; API live 4524 passed / 2 skipped / 0 failed;
  jobs 2584/2584; domain live, first run 10330 / 3 failed — that run used `--poolOptions.threads.singleThread`, which the package's
  `forks` pool IGNORES, so files ran in parallel (the 3.18 read-only leg counts the WHOLE `events_log` — 313 → 315 while it read; the
  field-worker log spec hit the 5 s timeout, then an aborted transaction). Both files 32/32 alone, three times. Serial re-run
  (`--poolOptions.forks.singleFork`): 10332 passed / 1 failed — `announcement-activity-read.spec.ts`, known failure #18 (committed
  `cycle_freeze_commits` from earlier full runs on the same container outrank its cycles); the same spec on a BRAND-NEW container
  (:5434): 1/1. ⇒ 3.20 caused none of the four reds; the parallel-run pair is unproven beyond "passes serially and alone".
- **Root gates:** `pii:check`, `i18n:check`, `microcopy:test`, `microcopy:check`, `friction:test`, `friction:check`,
  `contracts:check-openapi-determinism` — all pass on the final tree. Typecheck: domain, contracts, api-client, api (4 GB), admin,
  mobile, jobs.
- **Mutants (each paired with the leg it turned RED; restored and `cmp`/grep-checked):** Task 4 — the Continue gate, the untouched-prefill
  guard; Task 5 — the resume line (4 RED), the `IS NOT NULL` filter in `designationGivenSql` (2 RED), the worker screen line (4 RED);
  Task 6 — the card's hidden status line, the edit-clears-saved hook; Task 7 — the member-search correlation dropped (the decoy leg RED);
  Task 8 — the erasure filter dropped (2 RED), the SET made a no-op (RED). Task 1's five were the earlier session's (its commit message).
- **Emulator pass (`Pixel_9`, Hindi, 2026-12-25, dev client built from this worktree; served bundle grep: `designation-continue` 1,
  `designation-saved` 1):** a fresh member signed up through the app — the header reads *"चरण 9 में से 1"* (9 steps). Deep link
  `twtp05://designation` → *"चरण 9 में से 5"*, the ruled Hindi title, question, retired hint and the Q4 B purpose line only; Continue
  `enabled=false` empty (uiautomator), `enabled=true` after typing "Head Teacher"; Continue → POST 200 → the nominees step
  (*"चरण 9 में से 6"*). A conjunct with an interior ZWJ (`प्रज्` + U+200D + `ञा प्रधानाध्यापक`, built with `chr(0x200D)`) saved through the
  REAL route by curl (the same member signed in by the real OTP routes, another device id): POST 200, read back with the ZWJ. Relaunched
  → `twtp05://designation` opened Life Events → *"मेरा पद"*: the field prefilled WITH the ZWJ (the half-form shows; the tree's text holds
  U+200D) and Continue `enabled=true` ⇒ the app's rule, `normalize('NFC')` included, ran on Hermes and accepted it; Continue → POST 200,
  *"आपका पद बदल दिया गया है।"* shown, the stored value still carries the ZWJ. The Life Events panel shows *"मेरा पद"* with its description
  after Workplace and ⛔ status line. ⛔ RUN on the device: "kill mid-step → *Continue joining* lands on designation" (it needs a member
  past Terms / identity / workplace; a fresh DB has no published Terms, so Home's card opens `tc`) — the rule is covered by the live
  `joining-next-step.spec.ts` walk and the card's href by `joining-fee-home-card.test.ts`, ⛔ by a device; the field worker's checklist
  line and the four admin screens were ⛔ seen on a device / browser either. TalkBack: not run (non-blocking, `-568`).

### Rebase SHA map (2026-12-25, `2abf09699` base → `59edbdc04`) — records written before this rebase cite the LEFT column

| Before | After | Commit |
|---|---|---|
| `c139f66a7` | `955985d01` | /s/t/o/r/y/(/3/./2/0/)/:/ /c/r/e/a/t/e/d/ /-/ /a/ /m/e/m/b/e/r/'/s/ /d/e/s/i/g/n/a/t/i/o/n/ /a/s/k/e/d/ /a/t/ /r/e/g/i/s/t/r/a/t/i/o/n/ /(/-/ |
| `2e028445f` | `706b87777` | /s/t/o/r/y/(/3/./2/0/)/:/ /v/a/l/i/d/a/t/e/d/ /-/ /v/1/./0/ /-/>/ /v/1/./1/ /(/B/i/g/D/e/v/:/ /"/a/l/l/"/)/;/ /n/u/m/b/e/r/s/ /r/e/-/t/a/k/e/ |
| `251e79816` | `b71834574` | /d/e/c/i/s/i/o/n/(/3/./2/0/)/:/ /2/0/2/6/-/1/2/-/2/4/-/6/3/2/ /-/ /a/u/t/h/o/r/-/c/o/m/m/i/t/ /(/B/i/g/D/e/v/)/:/ /D/L/1/-/D/L/9/ /a/l/l/ /a/ |
| `4b279fda4` | `2df9ad194` | /r/e/c/o/r/d/s/(/3/./2/0/)/:/ /T/a/s/k/ /0/./1/ /d/o/n/e/ /-/ /D/e/c/i/s/i/o/n/ /-/6/3/2/ /(/2/5/1/e/7/9/8/1/6/)/ /r/e/c/o/r/d/e/d/ /i/n/t/o/ |
| `9ca730672` | `68b659c7c` | /n/o/t/e/(/3/./2/0/)/:/ /T/r/u/s/t/e/e/ /P/a/n/e/l/ /r/o/u/t/i/n/g/ /n/o/t/e/ /-/ /d/e/s/i/g/n/a/t/i/o/n/ /a/s/k/e/d/ /a/t/ /r/e/g/i/s/t/r/a/ |
| `a4e4f7eae` | `97cd9535c` | /r/e/c/o/r/d/s/(/3/./2/0/)/:/ /t/h/e/ /P/a/n/e/l/ /n/o/t/e/ /S/E/N/T/ /(/B/i/g/D/e/v/:/ /"/n/o/t/e/ /s/e/n/t/"/)/ /-/ /f/r/o/m/ /9/c/a/7/3/0/ |
| `7c3e86510` | `e0f30d814` | /d/e/c/i/s/i/o/n/(/3/./2/0/)/:/ /2/0/2/6/-/1/2/-/2/4/-/6/3/3/ /-/ /T/R/U/S/T/E/E/-/R/A/T/I/F/I/E/D/ /(/D/R/ /+/ /K/B/,/ /r/e/l/a/y/e/d/)/:/ / |
| `7e9c16458` | `c6e55eaee` | /d/e/c/i/s/i/o/n/(/3/./2/0/)/:/ /-/6/3/3/ /d/a/t/e/d/ /l/i/n/e/ /-/ /T/R/U/S/T/E/E/-/R/A/T/I/F/I/E/D/ /(/D/R/ /+/ /K/B/,/ /r/e/l/a/y/e/d/)/:/ |
| `483dcc994` | `fc7fc2f43` | /d/e/c/i/s/i/o/n/(/3/./2/0/)/:/ /-/6/3/2/ /d/a/t/e/d/ /l/i/n/e/ /-/ /D/L/1/0/ /(/B/i/g/D/e/v/)/:/ /d/e/s/i/g/n/a/t/i/o/n/ /o/n/ /t/h/e/ /m/e/ |
| `dcc03de1f` | `08c1091e9` | /r/e/c/o/r/d/s/(/3/./2/0/)/:/ /t/h/e/ /r/u/l/i/n/g/ /i/n/t/o/ /t/h/e/ /n/o/t/e/ /a/n/d/ /t/h/e/ /s/t/o/r/y/ /-/ /-/6/3/3/ /(/7/c/3/e/8/6/5/1/ |
| `a3d9658e4` | `7e5ef5a22` | /d/e/c/i/s/i/o/n/(/3/./2/0/)/:/ /-/6/3/2/ /d/a/t/e/d/ /l/i/n/e/ /-/ /T/a/s/k/ /0/./4/,/ /t/h/e/ /N/i/y/a/m/a/v/a/l/i/ /r/e/-/r/u/n/ /(/A/I/-/ |
| `fac5456a1` | `d8e65ab8c` | /f/e/a/t/(/3/./2/0/)/:/ /T/a/s/k/ /1/ /-/ /m/e/m/b/e/r/_/d/e/s/i/g/n/a/t/i/o/n/s/ /s/t/o/r/a/g/e/ /(/0/2/4/8/)/:/ /a/p/p/e/n/d/-/o/n/l/y/ /T/ |
| `261953190` | `54694f2cb` | /f/e/a/t/(/3/./2/0/)/:/ /T/a/s/k/ /2/ /-/ /t/h/e/ /d/e/s/i/g/n/a/t/i/o/n/ /r/u/l/e/ /(/s/e/r/v/e/r/ /+/ /a/p/p/ /m/i/r/r/o/r/,/ /o/n/e/ /s/h/ |
| `e7c98a58c` | `274740a42` | /f/e/a/t/(/3/./2/0/)/:/ /T/a/s/k/ /3/ /-/ /t/h/e/ /I/n/ /M/e/m/o/r/i/a/m/ /d/e/s/i/g/n/a/t/i/o/n/ /r/e/a/d/ /(/-/6/2/7/ /i/t/e/m/ /1/4/)/:/ / |
| `7f68fa15d` | `793183b57` | /f/e/a/t/(/3/./2/0/)/:/ /T/a/s/k/ /4/ /-/ /t/h/e/ /s/i/g/n/u/p/ /s/t/e/p/:/ /(/s/i/g/n/u/p/)///d/e/s/i/g/n/a/t/i/o/n/./t/s/x/ /b/e/t/w/e/e/n/ |
| `997cf12e6` | `6f82a3e0e` | /f/e/a/t/(/3/./2/0/)/:/ /T/a/s/k/ /5/ /-/ /r/e/s/u/m/e/ /t/o/ /t/h/e/ /d/e/s/i/g/n/a/t/i/o/n/ /s/t/e/p/ /a/n/d/ /t/h/e/ /f/i/e/l/d/ /w/o/r/k/ |
| `85c847494` | `7c019b80f` | /f/e/a/t/(/3/./2/0/)/:/ /T/a/s/k/ /6/ /-/ /L/i/f/e/ /E/v/e/n/t/s/ /-/>/ /M/y/ /d/e/s/i/g/n/a/t/i/o/n/ /(/-/6/3/2/ /D/L/4/ /A/)/:/ /t/h/e/ /s/ |
| `495fa8c6c` | `ae3a5b9e0` | /f/e/a/t/(/3/./2/0/)/:/ /T/a/s/k/ /7/ /-/ /t/h/e/ /s/t/a/f/f/ /s/c/r/e/e/n/s/ /(/-/6/3/3/ /Q/3/ /B/,/ /t/h/e/ /c/o/m/p/l/e/t/e/ /l/i/s/t/;/ / |
| `d288d3ffa` | `1d526d832` | /f/e/a/t/(/3/./2/0/)/:/ /T/a/s/k/ /8/ /-/ /d/a/t/a/ /r/i/g/h/t/s/ /(/-/6/3/2/ /D/L/5/ /A/,/ /D/L/6/ /A/)/:/ /t/h/e/ /e/x/p/o/r/t/'/s/ /d/e/s/ |
| `2ae53f0e3` | `cce2528f1` | /f/i/x/(/3/./2/0/)/:/ /l/i/n/t/ /-/ /n/o/-/m/i/s/l/e/a/d/i/n/g/-/c/h/a/r/a/c/t/e/r/-/c/l/a/s/s/ /s/u/p/p/r/e/s/s/e/d/ /d/e/l/i/b/e/r/a/t/e/l/ |
| `da5f87697` | `69e831653` | /r/e/c/o/r/d/s/(/3/./2/0/)/:/ /d/e/v/-/s/t/o/r/y/ /-/>/ /R/E/V/I/E/W/ /-/ /T/a/s/k/s/ /1/-/8/ /b/u/i/l/t/ /a/n/d/ /v/e/r/i/f/i/e/d/ /(/l/i/v/ |
| `09497b4c5` | `83e04efdc` | /r/e/c/o/r/d/s/(/3/./2/0/)/:/ /r/e/t/a/i/n/ /s/i/x/ /r/e/v/i/e/w/ /f/i/n/d/i/n/g/s/ /a/s/ /a/c/t/i/o/n/ /i/t/e/m/s/ |

### Completion Notes List

- 2026-12-25: ✅ Resolved review finding [HIGH] CR1-P1 — the idempotency store holds `{ designationId }`, ⛔ the text; a replay reads the
  row, and an erased row answers 409 `life_events.member_terminal` (a fresh write's answer).
- 2026-12-25: ✅ Resolved review findings [MEDIUM] CR1-P2, CR1-P3 — a save's answer acts only while the form is mounted AND the field holds
  the text sent; CR1-P4 — U+0000 refused by both rules (422); CR1-P5 — `submitBehavior="submit"`. ✅ [LOW] CR1-P6 — AC6's wording.
- 2026-12-25: C1 asked again on its own — `trustee-panel-routing-note-2026-12-25-3-20-designation-same-for-every-pariwar.md`
  (`8f3a9c234`), SENT (`3b55215bb`).
- 2026-12-25: C1 RULED — option A, `2026-12-25-634` (Trustee-ratified, DR + KB; `52d1a245f`): one detail, the same in every Pariwar, in ⛔
  directory. ⛔ Code change (the build is option A). Task 0 closed. ⚠ AC10's `architecture.md` §2.7 dated line cites `-634` at landing.

- 2026-12-25 dev-story: Tasks 1–8 built and committed on the branch (`fac5456a1`, `261953190`, `e7c98a58c` — the earlier session;
  `7f68fa15d`, `997cf12e6`, `85c847494`, `495fa8c6c`, `d288d3ffa`, `2ae53f0e3` — this one). Migration is **`0248`** (13-6's unpushed
  branch holds `0247`; the later lander renumbers).
- Task 5 — the worker's checklist words approved by BigDev as drafted (2026-12-24): *"Designation given: yes / not yet"* /
  *"पद बताया: हाँ / अभी नहीं"*. An offline copy saved before the line is cleared (the 13.3f precedent).
- Task 6 — saved ⇒ the screen STAYS and speaks *"Your designation has been updated."* once per save (the workplace screen's
  precedent), ⛔ `router.back()` (it would drop the ruled `life_events.saved` line); an edit clears it.
- Task 7 — the admin words approved by BigDev as drafted (2026-12-24). Member search reads the designation in the SAME query (a
  correlated subquery with a literal outer reference); the helpdesk designation is on the DETAIL and the transition answers only.
- Task 8 — the jobs-login leg proves 0248's `twt_service` GRANT is load-bearing (revoked from `twt_app` only ⇒ still reads); roster
  Row 26 stays OPEN. As `twt_app` an UPDATE of another column is refused FIRST by the column-scoped grant (42501), as the owner by
  the guard (23000) — both asserted.
- Task 9 — everything but ONE device leg (resume via *Continue joining*), recorded un-attested in the Debug Log. ⛔ ticked. BigDev
  (2026-12-25): *"run the leg after 13.6 has landed"*.
- Review: BigDev (2026-12-25) — move to review with C1 carried (Task 0 open for it; asked again with the next note); Task 10 at landing.
- Task 0 — ⛔ ticked: C1 (the confirm) is still unanswered by the Panel (it blocks no task, v1.4).
- Task 10 — the landing records (AC10), by its own text at landing — ⛔ ticked.

- v1.0 2026-12-24: Ultimate context engine analysis completed - comprehensive developer guide created. Task 0 OPEN.
- v1.1 2026-12-24: validated (three verifiers + a review of this rewrite); every finding applied (BigDev: "all"). Task 0 still OPEN.
- v1.4 2026-12-24: RULED `-633` (Q1 A, Q2 A, Q3 B, Q4 B, Q5 A); DL10 on `-632`; AC4 / AC5 / AC8 and Tasks 4–7 written to the ruling. C1 unanswered.
- v1.3 2026-12-24: the routing note committed (`9ca730672`) and SENT (BigDev: "note sent"); awaiting the ruling.
- v1.2 2026-12-24: Task 0.1 DONE — Decision `-632` (`251e79816`); PQ1 fact re-confirmed; Hindi drafts approved as drafts. Tasks 1, 2, 3 and 8 may start (0.3 item 5); 4–7 wait on the Panel.

### File List

New: `packages/domain/migrations/0248_member-designations.sql`, `packages/domain/src/schema/member_designations.ts`,
`packages/domain/src/policies/member-designations-rls.ts`, `packages/domain/src/member/designation.ts`,
`packages/contracts/src/members/designation.ts`, `packages/contracts/tests/fixtures/designation-cases.json`,
`packages/contracts/tests/members-designation.test.ts`, `packages/domain/tests/member/designation.test.ts`,
`packages/domain/tests/integration/rls/member-designations-policy-regression.spec.ts`,
`packages/domain/tests/integration/data-export/member-designations.spec.ts`, `packages/domain/tests/integration/member/designation-rtbf.spec.ts`,
`apps/api/tests/integration/member-designation.spec.ts`, `apps/mobile/app/(signup)/designation.tsx`,
`apps/mobile/app/(life-events)/designation.tsx`, `apps/mobile/components/designation/DesignationForm.tsx`, `apps/mobile/lib/designation.ts`,
`apps/mobile/lib/designation-i18n.ts`, `apps/mobile/tests/unit/designation.test.ts`, `apps/mobile/tests/unit/designation-step-render.test.ts`,
`apps/mobile/tests/unit/designation-life-events-render.test.ts`, `packages/i18n/locales/{en,hi}/designation.json`.

Modified — domain: `migrations/meta/_journal.json`, `src/ids/index.ts`, `src/schema/index.ts`, `src/policies/index.ts`,
`src/member/index.ts`, `src/member/joining-next-step.ts`, `src/member/identity-validation.ts`, `src/member/search-read.ts`,
`src/member/anonymize.ts`, `src/member-attribution/read.ts`, `src/pool/public-read.ts`, `src/data-export/assemble.ts`; tests
`integration/member/joining-next-step.spec.ts`, `integration/member-attribution/read.spec.ts`, `integration/member/search-projection.spec.ts`,
`integration/pool/in-memoriam-roll.spec.ts`, `member-attribution/sql-builders.test.ts`, `member/rtbf-anonymize.test.ts`,
`pool/in-memoriam-roll-source-fence.test.ts` (all under `packages/domain/`).
Modified — contracts: `src/members/{index,identity-check,joining-next-step,validity}.ts`, `src/claims/membership-check.ts`,
`src/helpdesk/admin.ts`, `src/field-workers/self.ts`, `src/data-export/data-export.ts`, `src/public-pages/in-memoriam.ts`,
`public-pages/public-vs-private-matrix.yaml`, `scripts/emit-openapi.ts`; tests `claims-membership-check.test.ts`, `field-worker-self.test.ts`,
`helpdesk.test.ts` (all under `packages/contracts/`); `openapi/v1.yaml`.
Modified — API: `src/audit/audit-sink.ts`, `src/modules/life-events/{handlers,routes}.ts`, `src/modules/public-pages/handlers.ts`,
`src/modules/field-worker-self/people.ts`, `src/modules/identity-checks/handlers.ts`, `src/modules/claims/claims.membership-check.handlers.ts`,
`src/modules/member-validity/handlers.ts`, `src/modules/helpdesk/handlers.ts`; tests `integration/public-pages/in-memoriam.spec.ts`,
`integration/field-worker-people.spec.ts`, `integration/claims/membership-check.spec.ts`, `integration/identity-checks/identity-checks.spec.ts`,
`integration/helpdesk/responder-console.spec.ts`, `unit/field-worker-checklist-lockstep.test.ts` (all under `apps/api/`).
Modified — admin: `src/modules/identity-checks/{IdentityCheckDetailPage.tsx,i18n-en.ts}`,
`src/modules/claim-verification/{MembershipCheckControl.tsx,i18n-en.ts}`, `src/modules/member-status/{MemberSearchResults,MemberStatusPanel}.tsx`,
`src/modules/helpdesk/{HelpdeskDetailShell.tsx,i18n-en.ts}`; tests `fee-bank-dates`, `helpdesk-operator-console`, `helpdesk-responder-console`,
`helpline-claim-page`, `helpline-console`, `identity-checks-reason-hint`, `identity-checks`, `identity-documents-review`, `member-status-panel`,
`membership-check` (`.test.tsx`, under `apps/admin/tests/`).
Records (C1): `.decision-log.md`, `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-24-3-20-designation.md`,
`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-25-3-20-designation-same-for-every-pariwar.md`.
Modified — mobile: `app/(signup)/workplace.tsx`, `app/(life-events)/index.tsx`, `app/(field-worker)/field-worker/people.tsx`,
`components/fee/JoiningFeeHomeCard.tsx`, `lib/wizard-steps.ts`, `lib/field-worker-people-snapshot.ts`; tests `workplace.test.ts`,
`joining-fee-home-card.test.ts`, `field-worker-people-render.test.ts`, `field-worker-people-snapshot.test.ts` (all under `apps/mobile/`).
Modified — other: `apps/jobs/tests/data-export.test.ts`, `packages/api-client/src/index.ts`,
`packages/api-client/tests/field-worker-people-client.test.ts`, `packages/i18n/src/catalog.ts`, `packages/i18n/locales/classification.json`,
`packages/i18n/locales/{en,hi}/field_worker_app.json`, `packages/logger/src/censor-keys.ts`, `docs/runbooks/personal-data-breach-response.md`,
`microcopy.yaml`, `friction-budget.md`.
Records: this story file, `_bmad-output/implementation-artifacts/sprint-status.yaml`.

### Change Log

- 2026-12-24 v1.0 — created (bmad-create-story 3.20). Row backlog → ready-for-dev. Task 0 (DL1–DL9, PQ1–PQ4) OPEN.
- 2026-12-24 v1.1 — validated (`bmad-create-story validate 3.20`; BigDev: "all"). Numbers re-taken against the unpushed 13-6 branch
  (`-632`, `0247`, ledger `aj`). DL8 re-framed: `-424` Q2 (b) A applies as ruled; the route moves into `life-events/` and calls
  `lockAndReadDeathReport` through the existing guard (⛔ `isDeathReportStanding`). `-626` item 4 quoted whole; the directory-attribute
  departure (`-132` cl.1 / `-133` cl.3 / §2.7) carried to the Panel as confirm line C1; told lines C2–C4; PQ5 (the `-579` checklist,
  conditional on PQ2 = A); PQ2 / PQ4 cover field-worker drafts. AC2 rewritten (the strip is a test — joiners kept; the seven-digit rule;
  code points; a buildable 80-code-point leg). AC1: nullable column + guard + CHECKs + grants (UPDATE column, `twt_service`), ⛔ DELETE
  trigger, policy file, branded id, `CENSOR_KEYS`. Five tests that turn red named (censor derivation, `rtbf-anonymize` counts,
  `workplace.test.ts`, `joining-next-step.spec.ts`, the card `STEPS` row). AC3 outcome table completed, 200 ⛔ 201, OpenAPI via
  `emit-openapi.ts`. AC8 (ii) uses the latest designation (⛔ `getMemberDesignationAt`); AC8 (i) follows `posting`'s visibility. DL5 cites
  §2.12; DL6 matches the postings shape and corrects `-504`'s type; DL9's hold re-stated (Row 17 closed; `IN_MEMORIAM_ENABLED`; owners).
  Two new keys drafted (`continue`, `life_events.desc`); task dependencies per PQ. A review of this rewrite found 19 more (1 HIGH — told
  line C2 omitted the field worker who types the draft; the ledger letter moved to `aj`; the URL / email regexes; the shared-case module;
  one error helper so no scanned file imports `death-report-copy`; the SW2 precedent re-described; the erasure filter `designation IS NOT
  NULL`; the CHECK's weakness stated; contract / OpenAPI / prefix names) — all applied.
- 2026-12-24 v1.2 — Task 0.1 DONE: DL1–DL9 all (A) in Decision `2026-12-24-632` (author-commit, `251e79816`, alone). PQ1's fact
  re-confirmed (*"no member has joined"*); Hindi drafts approved as drafts (*"Hindi is fine"*). DL9's row = roster Row 77.
- 2026-12-24 v1.3 — the routing note (PQ1–PQ5 as Q1–Q5, C1–C4) committed ALONE `9ca730672` and SENT (BigDev: *"note sent"*); E4
  re-run after the send, all as expected. ⛔ Ruled yet.
- 2026-12-24 v1.4 — RULED: `-633` (Trustee-ratified, DR + KB, `7c3e86510`) Q1 A, Q2 A, Q3 B (wider than our A); its dated line
  (`7e9c16458`) Q4 B (the `purpose` line loses the In Memoriam sentence), Q5 A (the worker's checklist line). DL10 (BigDev, `-632` dated
  line `483dcc994`): member search results + status panel; helpdesk ticket detail, ⛔ the queue. AC4, AC5, AC8 and Tasks 4–7 rewritten to
  the ruling; `not_now` dropped; Policy meaning now states the ruled predicate. ⏳ C1 (the confirm) unanswered — DL1 stays "built to the
  reading, routed"; it blocks no task.
- 2026-12-25 v1.5 — dev-story: Tasks 1–8 built (Tasks 1–3 by an earlier session, their live legs run here); Task 9 all but
  one device leg (resume via *Continue joining* — un-attested); Tasks 0 (C1) and 10 (landing) open by their own text. Two copy sets
  approved by BigDev as drafted (the worker's line; the admin words). Row stays in-progress.
- 2026-12-25 v1.6 — row in-progress → REVIEW (BigDev: move to review, C1 carried). The owed device leg (resume via *Continue joining*)
  runs after 13.6 has landed (BigDev). Ledger `2026-12-25c`.
- 2026-12-25 v1.7 — code review round 1: 0 decision-needed, 6 patch (1 high, 4 medium, 1 low), 0 defer, 1 dismissed.
  BigDev selected option 2, leave as action items; CR1-P1–CR1-P6 remain unchecked. 667 existing focused tests passed plus
  3 temporary defect reproductions; the cache retention/replay defect independently reproduced through real domain transitions
  and the API. No implementation fixes. Story and sprint row review → in-progress; ledger `2026-12-25e`. Records only.
- 2026-12-25 v1.8 — REBASED onto `59edbdc04` (verified rebuild; SHA map; `baseline_commit` moved). Addressed code review findings — 6 items
  resolved (CR1-P1–P6, `e7d491bac`; AC6 wording). C1 note sent, ⛔ ruled. Row stays in-progress: the full live suites and the resume device leg
  are owed on the rebased tree. Ledger `2026-12-25f`.
- 2026-12-25 v1.9 — C1 RULED: option A (`2026-12-25-634`, `52d1a245f`, alone); Task 0 ticked; ⛔ code change. Ledger `2026-12-25g`.
- 2026-12-25 v2.0 — Task 9 DONE (full live suites on the rebased tree, 0 failed; the resume device leg). Row in-progress → REVIEW; Task 10
  (landing records) open by its own text. Ledger `2026-12-25h`.
- 2026-12-25 v3.0 — LANDED on `main` by fast-forward (PR #415, `59edbdc04..7ed130ad4`; `ci.yml` PR run `51734162635` and `main` run
  `51737741117`, 44/44 on `7ed130ad4`). Task 10 done; review → done. **Not live:** Row 77 (a), (b) open; `IN_MEMORIAM_ENABLED` off. **Not
  run:** `ci:local` on the final tree (advisory); a device or screen-reader pass of the per-reason messages (`-636`). Ledger `2026-12-25m`.
