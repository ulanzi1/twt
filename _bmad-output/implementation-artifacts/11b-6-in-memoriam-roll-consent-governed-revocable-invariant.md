---
baseline_commit: 2962f5d28
---

<!--
⭐ BASELINE: `2962f5d28` — `records(3.19b): LANDED on main by fast-forward …` = `origin/main` at creation (fetched 2026-12-24).
Every code claim below was read at `2962f5d28` (perishable). Re-diff `packages apps scripts docs/launch-gate-inventory` from `2962f5d28`
at Task 0.1 (STOP 1).
⚠ No `file:NNN` pointer in this file points into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` (all newest-first).
Cite those by decision id / clause / item / row key only. Code pointers (`file:NNN`) are perishable — re-read the FUNCTION they name.
⭐ NUMBERS — taken 2026-12-24 at `2962f5d28` across EVERY local + remote branch and EVERY worktree (main, 3-19b, 6-22d, this one).
Re-take ALL of them at Task 0.1 and again immediately before each write (`-366` decision 6: a number belongs to the first COMMIT):
  next decision id **`-625`** (`main` ends at `-621`; ⚠ the 6.22d branch `story/6-22d-fraud-register-refer-impose-lift-and-member-ban`
  holds `-622`…`-624`, unmerged — they land first unless re-taken; footgun #88 (a)) · this story needs THREE ids at least: the Panel
  ruling (Task 0.5), the author-commit (Task 1), possibly a ruling on IMP4 · migration ⛔ none expected (latest `0240_disaster-decisions-and-two-account-end.sql`)
  · `PERMISSION_CATALOG_VERSION` unchanged (a public route, ⛔ no admin permission) · ADR ⛔ none · launch-gate roster ⛔ no new row
  (`-155` cl.3: Row 17 extends to 11b.6; Rows 73 (f) / 74 (j) already name it) · ledger: `main` holds `2026-12-24b`, the 6.22d branch
  holds `2026-12-24c`…`2026-12-24h` (it took `h` during this story's validate, tip `f5de23f9f`) ⇒ this creation is **`2026-12-24i`** —
  ⚠ the 6.22d branch is moving hourly: re-read its first ledger line immediately before the commit and take the next free letter.
⭐ WORKTREE: `.claude/worktrees/11b-6-in-memoriam-roll`, branch `story/11b-6-in-memoriam-roll-consent-governed-revocable-invariant`
(created from `2962f5d28`; upstream `origin/main` — push the FIRST time with an explicit refspec
`git push -u origin story/11b-6-in-memoriam-roll-consent-governed-revocable-invariant:story/11b-6-in-memoriam-roll-consent-governed-revocable-invariant`,
[[project_story_branch_upstream_is_main]]). A peer interactive session shares the main checkout ⇒ ⛔ never `cd` there; use absolute paths
inside this worktree. `hooksPath` is ABSOLUTE ([[project_hookspath_absolute_main_checkout]]) — the main checkout's hook runs.
⭐ LETTERS: `IM1–IM11` = this story's build decisions (the author's); `IMP1–IMP4` = this story's questions for the Trustee Panel
(⛔ no prior `IM<n>` / `IMP<n>` in `.decision-log.md` — `grep -c '\bIMP\?[0-9]\+\b'` = 0 at creation). Other stories' letters are
cited qualified (`11b.9 D5`, `11b.1 D2(a)`, `11b.5 MV1`, `11b.5c MC5`, `11b.8 DL3`).
⚠ PRIVATE CORPUS: `docs/legal/` is ABSENT from this repository by design (`-167`). Cite by section number only; ⛔ never paste its text
into a tracked file (footgun #67).
⚠ THE KEY SAYS "CONSENT-GOVERNED-REVOCABLE". Do ⛔ not rename the row, the file or the heading — the epics block dated 2026-08-29 says
so in terms: the title is historical provenance; the live invariant is MEMBER-AUTHORED VISIBILITY (`-160` cl.3/cl.6, `-162` cl.2).
-->

# Story 11b.6: In Memoriam Roll (member-authored visibility; the key's "consent-governed-revocable" is historical)

Status: done

## ⭐ GLYPH REGISTER — read this before any clause below

⭐ = do this / the load-bearing fact · ⚠ = a hazard or a cost · ⛔ = a prohibition, and in THIS file it is always followed by its own
negator word (*not*, *no*, *never*, *none*). A ⛔ with no negator is a defect: infer the sense from the cited source, note it. A ⛔ inside a
QUOTED source text keeps that source's own glyphs — ⛔ not a defect of this file.

## PREFLIGHT — ⛔ no code before (1) the Panel's ruling on IMP1–IMP3 and (2) Task 1's author-commit

⭐⭐ **THIS STORY IS GATED ON THE TRUSTEE PANEL.** Three things the roll must show or decide are disclosures about a dead person that no
ruling covers: **who** is listed (which death fact), **what name** appears and in what form, and **what else** appears beside it. The
template's §0 puts all three with the Panel (*"what the Trust DISCLOSES about a person"*). ⚠ `-616` item 2's relayed Panel words are only
*"this type of questions should be decided at ours level"* — that it does ⛔ not reach disclosure questions is OUR reading of that line and
the template's precedent line, ⛔ not the Panel's text. Task 0 collects BigDev's answers to IM1–IM11 (ours), shows him the Hindi drafts, then writes ONE routing note from the
template for IMP1–IMP3 (+ IMP4 if BigDev routes it). Code starts only after the ruling is transcribed and Task 1's author-commit lands.

### ⚖️ RULED — what binds the build (this block WINS over any plan text below that still reads otherwise)

| Ruling | What it means for this story |
|---|---|
| ⭐⭐ **`2026-12-24-625`** (Trustee-ratified, DR + KB — THIS story's note) + its 2026-12-24 dated line (author's) | **Q1 A** who is listed (AC1 as written). **Q2 B** the name in the Sahyog Drive page's form — `resolvePublicNamePresentationMode` per Pariwar (IM3). **Q3 WIDENED:** district + month and year of death + school / office / institution + designation (AC2). **Q4 A:** `/sahyog` stops listing a drive once a finding is recorded on its claim — **built HERE** (dated line (c); AC15). ⚠ Designation has ⛔ no source ⇒ ⛔ not built (`11b.6-D4`), asked in the follow-up note with the Q3 C correction and F2 (the Sahyog Vivran page after a finding) — `trustee-panel-routing-note-2026-12-24-11b-6-in-memoriam-follow-up.md`. Supersedes `-330` SW2's *"⛔ never public"* for In Memoriam only. |
| **`2026-08-28-160` cl.3 / cl.4 / cl.6 / cl.7** (Trustee-ratified, with counsel) **+ cl.11** (⚠ *"[Author-committed routing, ⛔ NOT trustee-ratified]"* — its own label) | cl.3: the per-subject consent lever (C-5) is superseded *"WHOLLY AS A MECHANISM"*; the member's own name after death rests on *"the member's T&C acceptance (express post-death clause)"*. cl.4(a) *"T&C acceptance is sufficient as the member's own basis for publication of the member's own name after death"*; cl.4(b) *"Absent that clause in the accepted version, the basis does ⛔ not exist."* cl.4(e): the kill switch *"remains — ⛔ but it is an emergency operational control, ⛔ NOT a consent mechanism."* cl.6: *"NO FAMILY VETO OVER THE MEMBER'S OWN NAME"* — removed deliberately; ⛔ never restore it. cl.7 lifts the publication hold on *"11b.6 (In Memoriam)"* — ⚠ its follow-up adds *"⛔ but its own per-subject gate question is untouched here"* (answered by `-162` below). cl.11 (author-commit): until the clause is pinned *"⛔ no names render at all"*. ⚠ cl.4's sentences speak of the **name**, but cl.3's table gives *"Member's own name / PII"* to the member's T&C basis and `-162` cl.1 says *"own name and personal information"* ⇒ the basis is ⛔ not name-only; what ELSE may show is IMP3's question of what the clause and the Panel allow, ⛔ not whether a basis exists. |
| **`2026-08-28-162` cl.1 / cl.2 / cl.5** | cl.1: the deceased member's name and personal information → the member's T&C clause (*"clause 14"* = the clause's number in the **unratified T&C draft v0.2**, ⛔ not a ratified numbering). cl.2: the `in_memoriam_listing` box is *"RETIRED — ⛔ NOT REINTERPRETED"*. cl.5 (author-commit): the enum value and old rows are preserved ⇒ **write-never / read-never**. Follow-up: *"Stories 11b.3 and 11b.6 must ⛔ not reintroduce a per-subject gate for member- or nominee-owned data"*. |
| **`2026-08-29` 11b.9 D5** (story `11b-9-…` / `-162` consequences) | D5 says only: 11b.6 is built to the NEW basis *"from the start, ⛔ never switched afterwards"* (and 11b.9 edits ⛔ no 11b.6 file). ⚠ "REUSES the predicate, ⛔ never re-derives it" and "fail-closed in every direction" are the **epics.md `### Story 11b.6` 2026-08-29 block's** ACs (author text) — binding as the epic, ⛔ not as D5. |
| **`2026-08-24-155` cl.3 / `-159` D3 / `-160` cl.4(e)** — the per-Pariwar publication switch | `-155` cl.3: Row 17's posture extends to 11b.1 · 11b.3 · **11b.6**, *"⛔ no new launch-gate roster rows are minted"*. ONE switch, `memberDomain.resolveDirectoryPublicationEnabled` (`packages/domain/src/member/directory-publication.ts`), read FIRST; off ⇒ the SAME empty body a genuinely empty roll returns. ⚠ An absent row means ENABLED (fail-open; inherited, ⛔ not changed here). |
| **`2026-09-02-173` (d)** + **`2026-10-29-416` §2** + the `matrix.ts` fence | `-173` (d): *"IT DOES ⛔ NOT REACH 11b.6 (In Memoriam) … In Memoriam owes its own when it is authored."* `-416` §2: *"… In Memoriam keep their rules, and `NAME_PUBLICATION_AUTHORISED` is unchanged."* `packages/contracts/src/public-pages/matrix.ts` (`RULED_TIER1_PUBLIC_EXCEPTIONS` comment): *"THE `11b.6` (In Memoriam) HALF STANDS UNCHANGED … keeps first-name + last-initial until it has a ruling of its own"* and *"⛔ ADDING TO THIS LIST IS A RULING, NEVER A CODE CHANGE."* ⇒ ⭐ the deceased name on THIS surface needs its OWN Panel ruling before ANY form renders (IMP2). ⚠ The "first-name + last-initial" form was held by the author's 2026-08-19 epics reconciliation and `-159`'s fence (author-commit) — ⛔ never Panel-ruled for this surface. ⭐⭐ `public-vs-private-matrix.yaml`, the `sahyog-drive.deceased_member_name` field's `scope:` — In Memoriam must *"seek their OWN Panel ruling — and ⛔ when they do, cite grounds (1) and (3) above, ⛔ never (2)"* (ground (2) reasons FROM `/members`; ground (3) is the one-word-name gap) ⇒ binds the IMP2 note. ⚠ **`2026-08-21-145` RD3 (ratified by `-146`)**: the shielded resolver returns `''` for a one-word name, and the helper *"was authored for In Memoriam / Sahyog, where first-name-only IS the shield"* — `handlers.ts` says ⛔ do ⛔ not re-implement that branch. |
| **`2026-10-29-420` MV1** (author-commit) + **`-431` §4** + **`-428` Not covered** | 11b.6 builds `<MemorialRecord>`. *"no public date exists and none is ruled"* ⇒ a Panel question before any date renders (IMP3). The family's words, photo, photo description and kinship list are scoped to `sahyog-vivran` (and the member app) ONLY — ⛔ none of them is part of an In Memoriam entry. |
| **`2026-08-23-154`** (AI-11a-2, ⚠ AUTHOR-COMMIT — the epics text calls it a "RULING"; it is ⛔ not Trustee-routed) | cl.2: public-tier-only; the authenticated tier deferred onto the browser-member-token trigger ([[project_no_browser_member_token_surface]]). ⚠ `-154` itself has ⛔ no block (iii) and ⛔ no overlay sentence. The *"`account-frozen` OVERLAY PREDICATE, ⛔ never `members.state`"* reading is **epics.md `### Story 11b.6` author text** (the RECONCILED 2026-08-23 block item (2), the AI-11a-2 block item (iii), the 2026-08-29 block item (iii)); the decision text is `-155` cl.3 (*"Each 11b surface also owes its OWN death exclusion … ⛔ Nothing is inherited"*). The overlay half of the epic reading is DEPARTED FROM (named in Task 1; replaced by IMP1's death fact + IM2's fragment, PREMISE CORRECTIONS (1)); `-155` cl.3's obligation STANDS and is recorded MET only at landing (AC13). |
| **`2026-12-19-615`** (11b.8) + roster **Rows 73 (f) / 74 (j)** | Before THIS surface goes live: re-run the Real Data Test and the accessibility audit over it. ⚠ GO-LIVE legs, ⛔ not done-legs: record them OPEN at landing (story done ≠ gate closed — 11b.8 DL1). Declaring the route with `renders: true` makes the `a11y-axe` job demand a case per render branch. |

⭐ **What this story is, in one paragraph.** A public page, `/in-memoriam`, that lists the Pariwar's members who have died — one quiet
line per person, newest first, filterable by district, paginated, ⛔ no counts, ⛔ no ranking, ⛔ no links. A person appears only if
**their own accepted Terms** carry the post-death publication clause (the SAME predicate that names them on the Sahyog Drive page), a
**death fact the Panel chooses** holds (IMP1), and ⛔ no finding made after that claim was filed says they are alive (IM2). The entry
shows **only what the Panel rules** (IMP2 name form; IMP3 district / dates / anything else). The roll is **empty everywhere today for
TWO independent reasons** — (1) counsel's clause is pinned into ⛔ no effective T&C version, and (2) ⛔ no pool ever leaves `spawned`
(PREMISE 5) — **correct, expected, and observable in server diagnostics**. A server switch (IM9) keeps it empty in production until
Rows 73 (f) / 74 (j) are re-run.

### ⚠⚠ FIVE PREMISE CORRECTIONS — the epic's text vs the code at `2962f5d28` (each traced; re-verify at Task 0.1)

1. **"Read the `account-frozen` overlay" would put the WRONG people on the roll — both ways.** `packages/domain/src/member/overlay.ts`:
   the freeze starts at `claim.intake_initiated` (an UNVERIFIED report — a living member wrongly reported would be listed) and LIFTS at
   `ACCOUNT_UNFREEZE_EVENT_TYPES = ['claim.settled', 'claim.denied_no_appeal', 'claim.closed']` (a member whose claim was PAID would
   drop OFF the roll); `ACCOUNT_STICKY_FREEZE_EVENT_TYPE = 'claim.member_found_guilty'` keeps a LIVING member frozen forever.
   `directory-read.ts`'s `NOT_DECEASED` doc-block already records the overlay/death-report divergence. ⇒ there is ⛔ **no set-based
   "IS deceased" predicate** in the tree. The epic's surviving half — ⛔ never `members.state` ([[project_death_is_an_overlay_not_a_state]])
   — STANDS; the "read the overlay" half is replaced by the Panel's IMP1 choice. ⭐ Named in Task 1 as a departure from the epics.md
   `### Story 11b.6` overlay reading (the three author blocks named in the RULED table's `-154` row) — ⛔ not from `-154`, which has no
   such text.
2. **"Reuse the 11b.9 predicate" constrains the query SHAPE.** `NAME_PUBLICATION_AUTHORISED(now)` (`packages/domain/src/pool/public-read.ts`)
   is a correlated SQL fragment over the bare table names `"pools"` and `"claims"` (*"⛔ every consumer must select
   `.from(pools).innerJoin(claims, …)` UNALIASED"*; *"A SECOND COPY WOULD BE THE DEFECT"*). A roll keyed on `members` cannot call it.
   ⇒ IM1: the roll is built FROM `pools ⋈ claims`, which ties it to "a Sahyog Drive was opened" — the IMP1 (A) fact. ⚠ `DRIVE_CLOSED_AT`
   and `DECEASED_DISTRICT` correlate on the same bare names. Every existing consumer SELECTS the predicate as a column; the roll is the
   first to put it in WHERE (fine — same correlation).
3. **"Searchable" has no name-search substrate.** `public-read.ts` (`sahyogDrivePredicate` doc): *"There is NO name filter …
   `member_kyc_profiles` carries no blind index and envelope encryption gives every name its own DEK."* 11b.1 D2(a) deferred name search
   for the same reason. ⚠ `kyc/public-name.ts`'s header (*"Tier-1 ciphertext plus a Tier-2 blind index everywhere"*) is STALE — ⛔ do
   ⛔ not trust it. ⇒ IM5.
4. **"Withdrawal runs through revocation of the member's own `tc_acceptance`" has no writer.** `revokeConsent` exists
   (`packages/domain/src/consent/write.ts`) but ⛔ no production route revokes a `tc_acceptance` (`DpdpaRevocableConsentType` holds only
   the publication types); the subject is dead. The predicate HONOURS `revoked_at` (point-in-time window) — build and test that leg —
   ⚠ but the only operable withdrawal lever today is the per-Pariwar switch. ⛔ Never write "a revoked acceptance removes the listing"
   as a live member-facing promise; it is a property of the predicate, ⛔ not an operable path (11b.9's open deferral).
5. **⭐⭐ No pool ever reaches a visible state in production.** ⛔ Nothing in `packages/` or `apps/` EMITS `pool.opened_for_contributions`,
   `pool.closed` or `pool.settled` — they exist only as registry entries (`pool/events.ts`), reducer arms (`pool/state.ts`) and readers'
   constants. The only pool emitter is `pool/spawn.ts` (`pool.spawned`); the drive scheduler is unbuilt Epic 7 work. ⇒
   `SAHYOG_DRIVE_VISIBLE_POOL_STATES` matches ⛔ no row today: `/sahyog` and this roll are both empty for a reason SEPARATE from the
   clause gate. ⚠ Record it as a fact about today's code, ⛔ never as a safeguard — it lifts the day a producer ships, and nothing in
   this story would notice. It also means: a pool sits in `spawned` (⛔ not visible) between approval and the drive opening; and ⛔ no
   path moves a pool backwards (the reducer is forward-only, `current_state` is projector-written, `pools` has ⛔ no DELETE grant).

### STOP conditions — run at Task 0.1 (any one ⇒ stop and ask BigDev)

1. Any file under `packages/domain/src/pool/public-read.ts`, `packages/domain/src/member/{overlay,directory-read,directory-publication}.ts`,
   `packages/domain/src/claim/death-report.ts`, `packages/domain/src/kyc/{public-name,name,presentation-policy}.ts`,
   `packages/contracts/src/public-pages/`, `packages/contracts/public-pages/public-vs-private-matrix.yaml`,
   `apps/api/src/modules/public-pages/`, `apps/api/src/config.ts`, `apps/public/src/{pages,components,lib}/`,
   `apps/public/tests/a11y/`, `packages/i18n/locales/`, `microcopy.yaml`, `friction-budget.md` or
   `docs/launch-gate-inventory/inventory-roster.md` changed since `2962f5d28` — re-read what moved before continuing.
2. A decision entry ADDED since `2962f5d28` touches this surface:
   `git diff 2962f5d28..origin/main -- .decision-log.md | grep '^+' | grep -i -E "memoriam|11b-6|11b\.6|memorialrecord|NAME_PUBLICATION|public-disclosure|deceased.*(public|name)"`
   — any hit ⇒ read it whole; stop if it rules on who is listed, the name form, dates, or the publication basis. (⛔ Never the whole-file
   grep — "In Memoriam" hits dozens of historical entries.) ⚠ Also grep every `trustee-panel-routing-note-*` dated after the baseline
   for `memoriam` / `11b-6` (footgun #15), and the 6.22d branch's new entries (`-622`…`-624`, fraud register / member ban — IM2's
   "found alive" events may move there).
3. The clause id `niy.public-disclosure.member-information` (`SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID`) gained a production writer, seed or
   migration (`git grep -n "public-disclosure.member-information" -- packages apps scripts ':!*test*' ':!*fixture*'` shows at the baseline
   exactly FOUR hits: the definition `public-read.ts` + three COMMENT mentions in `public-vs-private-matrix.yaml`, `matrix.ts`,
   `sahyog-vivran.ts`; and `SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID` is used only inside `public-read.ts` — any new hit, read it) — the roll is then ⛔ not inert, and IM9's switch becomes the only hold. Report it; ⛔ do ⛔ not proceed past Task 0 without BigDev.
4. `in-memoriam` is already declared in `public-vs-private-matrix.yaml`, or any `inMemoriam` / `InMemoriam` / `in-memoriam` production
   identifier exists (`git grep -n -i "inMemoriam\|in-memoriam\|IN_MEMORIAM" -- packages apps scripts ':!*test*'` — at the baseline the
   only production hits are comments + the retired enum value `in_memoriam_listing`).
5. `RULED_TIER1_PUBLIC_EXCEPTIONS` gained or lost an entry, or its In Memoriam fence sentence changed.
6. A peer row moved onto the shared read `pool/public-read.ts` (`NAME_PUBLICATION_AUTHORISED`, `DECEASED_DISTRICT`) — agree with its
   session who changes the shared file first.
7. A producer of `pool.opened_for_contributions` / `pool.closed` / `pool.settled` landed (PREMISE 5) — the roll and `/sahyog` stop being
   empty for that reason; re-check IM11 / IMP4 before continuing.

## Story

As **anyone visiting the Trust's public site**,
I want a quiet roll of the Pariwar's members who have died — a name and a place, newest first, with nothing that ranks or counts them,
so that the Trust remembers its members in public as an institution, without asking any family to speak at the worst moment of their life.

As **a member, while alive**,
I want to appear on that roll only on the permission I gave myself when I accepted the Terms — and only in the form and with the details
the Trust has ruled it may show,
so that what is said about me after I die is what I agreed to, and nobody — my family included — has to decide it for me.

## 📜 Policy meaning (AI-10-1 — read before the ACs)

⭐ **This story introduces no predicate that gates a member's access to a benefit, and changes none.** In the member's terms: *whether a
member who has died appears on the public In Memoriam page changes nothing that any member, family or nominee receives — it is never read
by a claim, a contribution, a pool, a nominee check, an eligibility rule or the directory.* ⚠ `-625` Q4 A's conjunct on `/sahyog` (AC15)
also gates only a DISCLOSURE (what the public drive page lists) — ⛔ no benefit; the drive itself, its contributions and the claim are
untouched. ⚠ The NEW predicate (IM1/IM2 + IMP1:
*"a Sahyog Drive was opened for this member's death, ⛔ no finding made after that claim was filed says they are alive, and their own
accepted Terms carry the posthumous publication clause"*) gates a DISCLOSURE, ⛔ not a benefit — which is exactly why its population goes to the Panel (IMP1), ⛔ not into a
told line (footgun #82).
⭐ **Checked against the Niyamavali** (main checkout's private `docs/legal/niyamavali.md` + `.hi.md`, sha256 `f9174635…` / `dfe81796…`,
grep `memoriam|memorial|श्रद्धांजलि|स्मृति|publish|प्रकाश` at creation): **Part 10, the claim-time consent bullet, item (c)** still makes
*In Memoriam* inclusion a claim-time consent (explicit — default opt-in is ⛔ not permitted — with a path to withdraw) — ⚠ **pre-`-162` and
superseded** (the 11b.4 routing note `trustee-panel-routing-note-2026-10-23-11b4-family-memorial-five-questions.md`, evidence **E2** —
author text, and `-391`'s Status says it is ⛔ not recorded whether that evidence was shown — called the same sentence one that *"binds
⛔ nothing"*). **§6.5** (post-decision visibility) says denials are visible only to the family and in the audit trail — ⭐ it SUPPORTS
IMP1 (A): a member whose claim was denied has no drive and is ⛔ never listed; ⚠ but §6.5's own *"(consent-gated)"* on the memorial is
stale after `-162` the same way, and its *"reversals are publicly visible"* is IMP4 (B)'s evidence. ⇒ Result: **two stale sentences
(Part 10 (c), §6.5's "consent-gated"), two required rulebook amendments, ⛔ not a blocker** ([[feedback_niyamavali_rulebook_not_spec]]:
unratified, ⛔ no power to conflict). Recorded in Task 1's entry and as owed amendments at landing. ⚠ `ux-design-specification.md`'s claim-time-consent line for *"(c) In Memoriam inclusion"* and its
*"A bereaved family that wants no public memorial must be able to choose"* are stale the same way (`-160` cl.6) — recorded, ⛔ not edited
here. **Re-run the grep at Task 0.1** and record the result.

## 🎯 What already EXISTS — read at `2962f5d28` (re-verify at Task 0.1)

| Need | What exists | Reuse? |
|---|---|---|
| The publication basis | `NAME_PUBLICATION_AUTHORISED(now)` — `packages/domain/src/pool/public-read.ts` (EXISTS over `consent_records` `tc_acceptance` → `terms_and_conditions_pinned_clauses` → `clause_versions.clause_id = SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID`, three `pariwar_id` scopes, validity window). Callers: `listPublicSahyogDrivePools`, `sahyog-vivran-read.ts`. | ⭐ CALL it, unaliased `pools ⋈ claims` (IM1). ⛔ Never copy it. |
| "Is the Pariwar provisioned?" diagnostic | `poolDomain.isSahyogDrivePublicationClausePinned(db, pariwarId)` (same file). ⚠ `logNamePublicationBasisAbsence` (`handlers.ts`) is a PRIVATE module function that fires only when rows come back with `namePublicationAuthorised === false`, with hard-coded `'sahyog-drive: …'` messages — with the predicate in WHERE it ⛔ never fires for the roll | ⭐ AC12 calls `isSahyogDrivePublicationClausePinned` directly when the roll is empty, with its own message — ⛔ never in the response (no oracle). Do ⛔ not export or reuse the sahyog logger. |
| The drive set | `SAHYOG_DRIVE_VISIBLE_POOL_STATES = ['live', 'closed', 'settled']` + `sahyogDrivePredicate` (same file). `listPublicSahyogDrivePools(db, pariwarId, { limit, offset, now, …filters })` — offset paging; the handler computes `offset = (page-1)*limit`; `clampLimit` (default 25, cap 50). ⚠ ⛔ No producer moves a pool into these states today (PREMISE 5) | ⭐ The roll's population is drawn from these pools (IM1); the read takes the same `{ limit, offset, now, district }` shape. |
| District | `DECEASED_DISTRICT(now)` (same file; `member_postings.district` as at `COALESCE(DRIVE_CLOSED_AT(now), now)`; `DRIVE_CLOSED_AT` = the LATEST close/settle event, **structurally NULL for a `live` pool** ⇒ a live drive's district is the latest posting AT READ TIME and can change, and it moves again at settlement; correlates on bare `"claims"`; `pii_tier: 3`, public on `/sahyog`) | ⭐ Reuse if IMP3 allows district. |
| "A death report stands" | `claim/death-report.ts`: `standingReportWhereFor` is PRIVATE; exported are `isDeathReportStanding` (one member) and `noStandingDeathReportSql(pariwarId: SQL, memberId: SQL)` (a correlated `NOT EXISTS`, ignores `now`). Released only by an innocent finding; a guilty finding never releases | ⚠ ⛔ NOT used by the roll (IM2): once a drive is visible it adds nothing but a hole. |
| "Found alive" | `claim_fraud_investigation_steps` (`pariwar_id`, `claim_case_id`, `step IN ('found_innocent','found_guilty')`, `acted_at`) — the shape `claim/read.ts` and `one-payment-per-death.ts` already correlate on. Both outcomes require an `alive_confirmation` (0197 coherence CHECK) ⇒ either finding means the MEMBER was alive at the claim. ⚠ The N1 fence (`apps/api/tests/unit/erasure-and-death-report-fence.test.ts`) pins the literal `'member_found_innocent'` and `CLAIM_NOMINEE_FINDING_KINDS` to named files | ⭐ IM2's one fragment, keyed on the STEP values (⛔ never the N1-pinned literal), in `public-read.ts`. ⛔ Not `overlay.ts`'s `stickyFrozenMemberSql` (member-keyed: drops a genuinely dead member found guilty on an EARLIER false report). |
| Name resolution | `kyc.resolvePublicMemberName(mode, storedName)` (`kyc/public-name.ts`; the `shielded_name` arm wraps `splitFirstNameLastInitial`, `kyc/name.ts` — the ONLY first-name + last-initial formatter; a mononym resolves to `''` — `-145` RD3, ratified `-146`); `resolvePublicNamePresentationMode(db, pariwarId)` (`kyc/presentation-policy.ts`, defaults `full_name`) | ⭐ Reuse per the IMP2 ruling (IM3); a "one-word name shown whole" ruling = a SECOND call with `'full_name'`, ⛔ never hand formatting. ⛔ Never `resolvePoolIdentity` (hard-codes the shielded form, ⛔ not for public pages) or `resolveMemberFacingDeceasedName` (members only). |
| Decrypt | `encryption.decryptKycField` → `decryptTier1` (one `kms.auditHook('decryptDek')` per FIELD, `envelope.ts`); `DIRECTORY_DECRYPT_CONCURRENCY = 8` (`apps/api/src/modules/kyc/bounded-decrypt.ts`); the `[anonymized]` sentinel check after decrypt in `sahyogVivran` (⚠ `sahyogDrive` LACKS it) | ⭐ Copy `sahyogVivran`'s order: basis in SQL → decrypt bounded → sentinel check. |
| Kill switch | `memberDomain.resolveDirectoryPublicationEnabled` — read first in `sahyogDrive` (`handlers.ts`), same empty body | ⭐ Same placement. |
| Public route module | `apps/api/src/modules/public-pages/{routes,handlers}.ts` — 4 GETs under `/api/v1/p/:pariwarId/public-pages/…` (the Pariwar from the path + `openScopeTx`): `memberDirectory`, `sahyogDrive`, `sahyogVivran`, `sahyogVivranMemorialPhoto`, all `limits.search`; `routes.ts`'s header lists the FIVE controls of a public collection route (control 2 = a bounded `limit`) and says a collection route that cannot reuse all five unchanged *"needs its own ruling"*; the old "NO SECOND ROUTE" fence now reads *each new route pays its own price* (a `login-wall.spec.ts` allowlist entry, a written defence, a rate-limit choice). `sahyogDrive` also calls `evaluateDirectoryAbuse` (`abuse-rules.ts`, `DirectorySurface = 'member-directory' \| 'sahyog-drive'`; `directory-abuse-rules.yaml`) | ⭐ A fifth GET (IM6) reusing the FIVE controls unchanged. |
| Page precedent | `apps/public/src/pages/sahyog.astro` (`PublicShell noindex`, `parsePageParams` — cap 50 / horizon 200, refuse ⛔ not clamp; `Cache-Control: public, max-age=60, s-maxage=300` + `Vary: Accept-Language`; `no-store` on 400; 503 + `Retry-After` on outage); fetcher `apps/public/src/lib/sahyog.server.ts` (4 s, one attempt, `is…Response` guard); `lib/sahyog-render.ts`; `PUBLIC_BULK_EXPORT_IS_FORBIDDEN` (`lib/pagination.ts`) | ⭐ Mirror the shape. ⚠ Trap 6 of 11b.14: the hand-typed literal guard in `*.server.ts` is invisible to typecheck. |
| Remembrance-not-analytics | `apps/public/tests/sahyog-invariant.test.ts` (wording present in THREE places: page frontmatter, render module, `directory-abuse-rules.yaml`) + `sahyog-render.test.ts` (no sort control, no ranking) | ⭐ Twin them for the roll (AC6), all three places. |
| Memorial components | `PortraitFrame.astro`, `FamilyMemorial.astro` (header assigns `<MemorialRecord>` to 11b.6, MV1); source guards `family-memorial-source.test.ts` / `portrait-frame-source.test.ts` (`CLASS_ATTR`, `strayStyleForms()`), `memorial-token-references.test.ts`; the no-`set:html` `TOUCHED` list | ⭐ `<MemorialRecord>` follows these guards (AC5). ⛔ No photo on this surface. |
| Retired consent scan | `apps/api/tests/unit/memorial-retired-consent-values.test.ts` (`RETIRED_CONSENT_VALUES = ['sahyog_vivran_publication', 'in_memoriam_listing']`, with a planted-fixture bite). ⚠ `SCANNED_EXTENSIONS` has ⛔ no `.astro` ⇒ a root pointing at an `.astro` file resolves to 0 files and the "resolves to real files" leg FAILS | ⭐ Extend its roots to the new files AND add `.astro` to `SCANNED_EXTENSIONS` (AC9). |
| a11y / audit | `apps/public/tests/a11y/{routes.ts,axe.pw.ts,stub-api.ts}` (`coverageErrors()` fails a `renders: true` route with no case; `UNSCANNED_STATES`; `stub-api.ts` stubs only `member-directory` / `sahyog-drive` / `sahyog-vivran`); `apps/public/tests/web-audit/web-audit.pw.ts` (hand-written page list); `friction-budget.md` (per-story disposition blocks) | ⭐ AC11. `data-testid` is ⛔ never allowed in `apps/public`. |
| Server switch precedent | `MEMORIAL_AUTHORSHIP_ENABLED` (`apps/api/src/config.ts`, `memorialAuthorshipEnabled`, `env === '1'`, OFF by default, the `TURNSTILE_FAIL_OPEN` shape) — an ENV variable, ⛔ not a `FLAG_DEFAULTS` registry flag; `governance_boundary.yaml` / the capability bar govern registry flags only (checked); `apps/api/tests/integration/_setup.ts` `TEST_ENV` sets it to `'1'` | ⭐ IM9's shape (⛔ no capability-bar entry needed, footgun #80); `TEST_ENV` gains `IN_MEMORIAM_ENABLED: '1'`. |

**What does NOT exist (checked by grep at `2962f5d28`):** ⛔ no In Memoriam page, route, contract, i18n namespace or matrix surface
(the YAML records it *"REMAINS UNDECLARED"*); ⛔ no `<MemorialRecord>` anywhere; ⛔ no set-based "IS deceased" predicate; ⛔ no name blind
index; ⛔ no production writer of the clause id (only its definition — the gate is PROVISIONING-INERT, footgun #12); ⛔ no production
revocation of `tc_acceptance`; ⛔ no public date of birth or death (both Tier-1: `member_kyc_profiles.dob_ciphertext`,
`claim_death_certificate_reviews.accepted_date_ciphertext`; `claims` carries ⛔ no death date; the OCR date is empty in v1); ⛔ no
FR-19 close-of-cycle producer (C-4 — the architecture's *"Cycle close … In Memoriam updated"* has ⛔ no producer; the roll reads the drive
set instead, which needs none).

**Will turn RED or vacuous when `in-memoriam` is declared (footguns #24(b) / #31) — RE-PLANT, ⛔ never delete:**
`apps/public/tests/matrix.server.test.ts` (the undeclared-surface case), `apps/public/tests/integration/public-pages/scrape-test.spec.ts`
(the undeclared-surface negative control — *"THE NEXT STORY TO DECLARE A SURFACE OWES THIS CASE THE SAME CHECK"*),
`packages/contracts/tests/public-pages.test.ts` (its `in-memoriam` case), `packages/contracts/tests/public-pages-matrix-schema.test.ts`
(the hypothetical `in-memoriam` YAML that pins "no full-name exception" — it must KEEP throwing for the forms the ruling does ⛔ not
authorise; ⚠ it plants TWO field ids — `in-memoriam.deceased_name` and `in-memoriam.deceased_member_name` — so AC7 NAMES the field
(`deceased_member_name`, the sahyog-drive spelling) and only that case flips).
**Will turn RED on the story's own change — EXACT lists to EXTEND, ⛔ not controls to move (footgun #90 (b)):**
`apps/api/tests/integration/forced-pagination.spec.ts` (every GET whose response carries `items` must declare a bounded `limit` — IM6) ·
`packages/contracts/tests/public-pages.test.ts`'s exact sorted route list (append `/in-memoriam`) and its *"EXACTLY the ten ruled Tier-1
public exceptions"* leg (→ eleven; list AND title) · `packages/i18n/tests/catalog-registration.test.ts` (`KNOWN_NAMESPACES`). Grep the
whole test tree for `in-memoriam` again at Task 0.1 (at the baseline ⛔ no other test uses it as the undeclared subject).

## 🧭 Build decisions IM1–IM11 (the author's — answered by BigDev at Task 0.2) and Panel questions IMP1–IMP4

⭐ **§0 run on each.** IM1–IM11 change *how* the roll is built, ⛔ never *who* or *what* is disclosed — ours. IMP1–IMP3 are *who is
disclosed* and *what is disclosed about them* — the Panel's. ⚠ A mixed question is split: IM1 (the query shape) is ours, IMP1 (the death
fact it implies) is theirs; IM3 (the resolver call) is ours, IMP2 (the form) is theirs. Where an IM answer is conditional on a ruling, the
condition is written in.

### IM1 — The roll's population is drawn from the Sahyog Drive set (`pools ⋈ claims`, unaliased)

- ⭐ **(a)** Select `.from(pools).innerJoin(claims, …)` UNALIASED, `pools.current_state IN SAHYOG_DRIVE_VISIBLE_POOL_STATES`, same Pariwar,
  AND `NAME_PUBLICATION_AUTHORISED(now)` (in WHERE) AND IM2's fragment — the one predicate, called. One row per
  `claims.deceased_member_id`, keeping the EARLIEST pool (`pools.created_at`, then `pools.pool_id`).
  **Shape (Postgres: `DISTINCT ON` needs an ORDER BY that LEADS with the distinct key, so "one per member" and "newest first" cannot share
  one level):** an INNER `selectDistinctOn([claims.deceasedMemberId])` over the UNALIASED `pools ⋈ claims`, carrying every predicate and
  the district filter in ITS WHERE and selecting the fields + the order key with `.as()` (raw `sql` fields need `.as()`), wrapped by
  `.as('roll')`; an OUTER select from `roll` with IM4's ORDER BY, `clampLimit`-ed `.limit()` and `.offset()`. ⭐ The derived table's alias
  names the DERIVED table, ⛔ not `pools`/`claims` — the correlation inside is untouched (Trap 1 forbids aliasing the BASE tables only).
  **Can two visible pools name one member?** Traced at validate: ⛔ not by any code path (pools spawn only for claims committed by
  `commitCycleFreeze`, the only `claim.approved` emitter; `planCycleSpawn` refuses a duplicate `claimCaseId`; an approved claim cannot be
  re-committed; two claims of one death are held apart by OP2 + OP3's recheck under the Pariwar `disaster.commit` lock) — ⚠ but ⛔ no DB
  constraint forbids it (`pools_claim_case_id_idx` is non-unique; nothing is unique on `claims(pariwar_id, deceased_member_id)`;
  `handlers.ts` already notes *"a member with more than one Sahyog Drive pool"*). ⇒ the dedup is an application-invariant BACKSTOP, kept.
  **Why:** the only way to reuse the predicate without forking it; ties the roll to a fact the Trust already publishes. **Why ours:** the
  query shape. **Cost:** the roll can list only people who had a drive — ⇒ IMP1 (A)'s cost, put to the Panel.
- (b) A member-keyed generalisation of the predicate. **Cost:** edits the gate both live surfaces share (`-416` §2: *"unchanged"*) — a
  change to a ratified surface's gate for a convenience; ⛔ not chosen unless the Panel picks IMP1 (B)/(C).

### IM2 — Nobody the Trust has found ALIVE after the drive's claim was made is ever listed (BigDev chose (a) at validate, 2026-12-24)

⭐ **What "found alive" is (traced at validate).** There is ⛔ no `claim.member_found_innocent` EVENT. A finding is a
`claim_fraud_investigation_steps` row with `step = 'found_innocent'` or `'found_guilty'` (plus a `claim_nominee_findings` row of kind
`member_found_innocent` / `member_found_guilty`, and the events `claim.nominee_lock_released` / `claim.member_found_guilty`). BOTH outcomes
require an `alive_confirmation` (`in_person` / `video_call` / `ground_inspection`, the 0197 coherence CHECK) ⇒ either one means the MEMBER
was alive when that claim was made. Claimant / nominee guilt is a DIFFERENT finding (`nominee_disqualified`; row 6.22b) and says nothing
about the member. ⛔ None of `closed` / `denied` / `denied_no_appeal` / `claim.reversed` / a suspicion refusal / `claim.fraud_flagged`
means "alive"; ⛔ no "withdrawn" event or "cancelled" intake status exists. The 6.22d branch's `member.fraud_ban.imposed` / `.lifted`
(migration 0241, unmerged) FOLLOW a guilty finding and touch ⛔ no claim, pool or release rule. A finding moves ⛔ no pool (N5).

- ⭐ **(a) — CHOSEN.** ONE conjunct, a NEW correlated fragment beside the predicate in `public-read.ts` (e.g. `NO_LATER_ALIVE_FINDING`):
  ⛔ no `claim_fraud_investigation_steps` row `s` with `step IN ('found_innocent','found_guilty')` for this member
  (`s.pariwar_id = "claims"."pariwar_id" AND s.deceased_member_id = "claims"."deceased_member_id"` — the steps table carries both,
  indexed together by `claim_fraud_investigation_steps_deceased_member_idx`, so ⛔ no second `claims` is joined) that was RECORDED at or
  after this drive's claim was filed (`s.acted_at >= "claims"."created_at"`) — on ANY claim of the member, the pooled claim itself
  included. ⭐ The test is on the FINDING's time (`acted_at`), ⛔ never the other claim's filing time: a finding recorded after the drive's
  claim was filed means the member was alive after it (both outcomes need an `alive_confirmation`), whichever claim it sits on. ⭐ Keyed on the STEP values, the shape
  `claim/read.ts` / `one-payment-per-death.ts` already use — ⛔ never the literal `'member_found_innocent'` or `CLAIM_NOMINEE_FINDING_KINDS`
  (the N1 fence pins both to named files). This covers a finding on the pooled claim, a later finding on a second claim, and KEEPS a
  member who genuinely died after an EARLIER false report (6.22d's `icp.ts`: a guilty member's *"LATER death report"* is real; under
  `-623` Q1 B a guilty-but-unbanned member keeps their membership, so a later genuine claim can be approved and get a drive). It also
  excludes a member whose EARLIER claim (filed before the drive's claim, e.g. denied) receives a finding AFTER the drive's claim was filed
  — reachable: a flag is allowed on a claim in any state, and `one-payment-per-death.ts` records findings on already-closed claims.
  **Why ours:** the build of a Panel-chosen population; the population itself is IMP1 (A)'s text, which names this exclusion in plain
  words. **Cost:** one correlated `NOT EXISTS` per candidate pool (bounded by the Pariwar's drive count, ⛔ not the page); a finding
  RECORDED late — the alive check really happened before the drive's claim, but `acted_at` is after it — leaves a genuinely dead member
  off the roll (fails CLOSED: an omission, ⛔ never a living person on a memorial); and the same PERSON's separate membership (a different
  `member_id`) in ANOTHER Pariwar is invisible to a per-Pariwar roll (`members.member_id` is a global key with one `pariwar_id`, and RLS
  hides the other Pariwar's steps) — a residual, recorded as `11b.6-D3` (only the 6.22d ban crosses Pariwars).
  ⚠ BigDev chose "the time-ordered finding" at validate; the `acted_at` form is that choice as the plain-words sentence states it — show
  it to him at Task 0.2 and record his confirmation.
- (b) `overlay.ts`'s `stickyFrozenMemberSql` (guilty ever ⇒ excluded) + `NOT noStandingDeathReportSql(...)`. **Cost:** member-keyed — a
  member found guilty ONCE is never listed even after a later genuine death; and the death-report leg adds nothing once a drive is
  visible except a HOLE (if the pooled claim was found innocent but another claim of the member has no finding, the report still
  "stands" ⇒ listed). ⛔ Not chosen — rejected (BigDev, validate).
- (c) Rely on pool state alone (what `/sahyog` does). **Cost:** a living person could stand on a memorial roll. ⛔ Not chosen — rejected.

### IM3 — Name resolution follows the IMP2 ruling, through the existing resolver

- ⭐ **(a)** If IMP2 (A): `resolvePublicMemberName('shielded_name', …)` with the mode FIXED (⛔ not the Pariwar's mode). If IMP2 (B):
  `resolvePublicNamePresentationMode` per Pariwar, as `/sahyog`. Order: basis in SQL → decrypt bounded (`DIRECTORY_DECRYPT_CONCURRENCY`)
  → the `[anonymized]` sentinel check (copied from `sahyogVivran`) → resolve. An entry whose name resolves empty (mononym under the shielded
  form; decrypt failure; sentinel) is handled exactly as IMP2's ruling says (left out, or the one-word name shown — the latter by a SECOND
  `resolvePublicMemberName('full_name', …)` call for that entry only, ⛔ never hand-formatted, `-145` RD3) — ⛔ never a blank line,
  ⛔ never a placeholder. ⚠ A dropped entry makes a page shorter than `limit`, so a short page is ⛔ never the end signal: the domain read
  asks for `limit + 1` rows BEFORE decrypt and the response carries `hasMore` (a boolean, ⛔ never a count). ⚠ `/sahyog` pages from a
  `total` (`sahyog-render.ts`: `hasNext = page*limit < total`, `pastEnd` from `total > 0`) — the roll has ⛔ no total (IM4), so its render
  module derives next / past-end from `hasMore` and the page number instead. **Cost:** one KMS decrypt + one audit line per entry per uncached page (≤ 50).

### IM4 — Order and pages

- ⭐ **(a)** Newest drive first by the kept pool's `pools.created_at` DESC (the spawn instant — ⚠ `pools` has ⛔ no "opened" column; the
  opening is the `pool.opened_for_contributions` EVENT, which nothing emits today, PREMISE 5), then `claims.deceased_member_id` as the
  tie-break — ⛔ never by a count, ⛔ never by name, which is ciphertext. ⚠ `/sahyog` orders by `DRIVE_CLOSED_AT` (live first), ⛔ not by
  spawn; the roll's order is its own and is named in Task 1. ⚠ `pools.created_at` is `defaultNow()`, so drives spawned in one cycle
  commit TIE — the member-id tie-break orders them arbitrarily but stably (AC3's tie leg seeds exactly this). `parsePageParams` (cap 50, horizon 200, refuse ⛔ not clamp), the page size
  `/sahyog` uses. ⛔ No total headline (*"N members have died"* is an engagement metric); a page indicator only if `/sahyog` shows one.
  **Cost:** the order reveals the sequence of drives — already public on `/sahyog`.

### IM5 — "Searchable" = the district filter; name search deferred

- ⭐ **(a)** One exact-match district filter (`DECEASED_DISTRICT(now)`, trimmed, case-folded — `/sahyog`'s), offered only if IMP3 allows
  district. Name search deferred to a named trigger (a blind-index story), recorded as `11b.6-D2`. **Why:** no substrate (PREMISE 3);
  decrypt-then-filter is banned (11b.1 Trap 2: an amplification attack the cache cannot help). **Why ours:** a finding aid, ⛔ not a
  disclosure — every listed fact is already on the page. **Cost:** a visitor cannot type a name; the epic AC's "searchable" is NARROWED,
  named in Task 1.
- (b) Build a name blind index. **Cost:** new Tier-2 data about every member, a public oracle ("is X on the roll?"), a migration and a
  backfill — a disclosure question in its own right. ⛔ Not here.
- (c) No filter at all. **Cost:** a long roll with only pages.

### IM6 — Transport: a fifth public-pages GET

- ⭐ **(a)** `GET /api/v1/p/:pariwarId/public-pages/in-memoriam` (the existing prefix — re-read at Task 0.1), handler `inMemoriam` in
  `createPublicPagesHandlers`, contract `packages/contracts/src/public-pages/in-memoriam.ts`, exported from
  `packages/contracts/src/public-pages/index.ts`: `.strict()` query copied from `PublicSahyogDriveQuery` —
  `page: z.coerce.number().int().positive().max(<the roll's horizon, = PUBLIC_SAHYOG_DRIVE_PAGE_HORIZON's value>).optional()`,
  `limit: z.coerce.number().int().positive().max(PUBLIC_SURFACE_PAGE_SIZE_CAP).optional()` (⭐ REQUIRED — `forced-pagination.spec.ts`
  fails any `items` GET without a bounded `limit`), `district` exactly as sahyog's (trim, 1..120, exact match); response
  `{ items: [{ name, district? }], hasMore }` — fields exactly as ruled, ⛔ no `total` (IM4: no count headline). OpenAPI re-emitted (⛔ never
  hand-edited), `limits.search`, an allowlist entry + written defence in `apps/api/tests/integration/login-wall.spec.ts` stating that the
  FIVE controls of `routes.ts`'s header are reused UNCHANGED (else `routes.ts` says the route *"needs its own ruling"*). Unknown params
  REFUSED (400, `no-store` — each would mint an edge-cache key). ⛔ No member id, claim id, pool id or drive token on the wire.
  **The abuse counter:** `sahyogDrive` calls `evaluateDirectoryAbuse`; the roll does the SAME (`DirectorySurface` gains `'in-memoriam'`,
  `directory-abuse-rules.yaml` gains its block, which also carries AC6's invariant wording) — a public unauthenticated list without it
  would be the one surface the abuse rules do ⛔ not see.

### IM7 — The page's address

- ⭐ **(a)** `/in-memoriam` (`apps/public/src/pages/in-memoriam.astro`), matrix id `in-memoriam` (the id every fence and test already
  uses). ⚠ `architecture.md`'s `memoriam.astro` is superseded in part by name — recorded in Task 1.
- (b) A Hindi slug (`/shraddhanjali`). **Cost:** every fence, test and matrix comment names `in-memoriam`; two names for one surface.

### IM8 — `<MemorialRecord>` is the epic's single roll entry

- ⭐ **(a)** `apps/public/src/components/MemorialRecord.astro`, props exactly the ruled fields (`{ name, district? }`), static inline token
  styles (⛔ no `class` — `apps/public` has no Tailwind pipeline; ⛔ no `<style>` block; ⛔ no `style={{}}`; ⛔ no `set:html`), ⛔ no photo,
  ⛔ no `<PortraitFrame>`, ⛔ no link. Of the three readings (UX-DR17 per-claim page · UX §11 full anatomy · the epic's single entry), the
  epic's is chosen and named in Task 1; `FamilyMemorial.astro` / `sahyog-vivran-render.ts` / `[driveToken].astro` comments that point
  `<MemorialRecord>` at 11b.6 get a dated line saying the per-claim page is ⛔ not refactored. ⚠ This DECLINES 11b.4a item (9)'s ask
  (refactor `FamilyMemorial.astro` markup *"into `<MemorialRecord>`"*) and leaves the `<MemorialRecord>` half of 11b.3's "FOUR PRODUCERS"
  item ownerless ⇒ both get a disposition at Task 1 (AC0 (iv)) — ⛔ never "discharged" wording. **Why no link:** the Sahyog Vivran page lives
  at an UNGUESSABLE token (11b.10); a public roll linking to it would publish every token at once. ⛔ Never add one.
- (b) The UX §11 anatomy (portrait, dates, parichay, kinship, shraddhanjali, contribution summary). **Cost:** every one of those is either
  barred from this surface by the matrix or has no ruled source.

### IM9 — A server switch holds the roll empty until go-live

- ⭐ **(a)** `IN_MEMORIAM_ENABLED` (env, OFF by default, the `MEMORIAL_AUTHORSHIP_ENABLED` shape in `apps/api/src/config.ts`); off ⇒ the
  API answers the SAME empty body as a genuinely empty roll (⛔ no oracle). Its closure: Rows 73 (f) / 74 (j) re-run over this surface.
  **Why:** pinning counsel's clause for `/sahyog` lights THIS roll in the same instant (one predicate) — without a switch the roll goes
  live un-audited. **Cost:** one more env var; a `config.ts` test; `_setup.ts` `TEST_ENV`. ⚠ **A departure to NAME in Task 1:** `-159` D3
  (author-commit) says *"⛔ No new column, ⛔ no new flag"* for the publication posture — IM9 adds a second lever. It is a go-live hold
  (an env var, ⛔ not a registry flag, ⛔ not a consent mechanism, ⛔ not a second kill switch: the per-Pariwar switch stays THE
  operational control, `-160` cl.4(e)).
- (b) No switch; rely on the roster legs. **Cost:** the clause pinning is the go-live act for two surfaces at once. ⛔ Not recommended.

### IM10 — Copy, Hindi-first, and the empty page

- ⭐ **(a)** A new namespace `in-memoriam` (`packages/i18n/locales/{hi,en}/in-memoriam.json`), added BY NAME to `microcopy.yaml`
  `copy_globs`; keys: page title, one intro line, the district filter label, and ONE neutral empty line (*"No names are listed here."* —
  ⛔ never "coming soon", ⛔ never a reason, ⛔ never a count). ⚠ **A departure to NAME in Task 1:** the 11a.5 third path says *"render
  nothing when empty"*; a PAGE that rendered nothing would be a blank document, so the roll renders its heading + intro + the one empty
  line, and the empty LIST renders nothing (⛔ no placeholder rows). Copy follows Pattern 4 (dignified validation), the epic's AC. Pagination words
  reused from `sahyog-shared` if they fit, else minted here. Hindi drafted first and **shown to BigDev before the Panel note goes out**
  ([[user_bigdev_reads_hindi_member_copy]]). ⚠ Run all six `microcopy.yaml` tone regexes and the support-category gate over the new keys
  AND comments (*"post-death"* failed `pool-support-category-invariant` at 11b.9 — write *"posthumous"*). ⛔ No "Shradhanjali" ceremonial
  numerals (`numerals.ceremonial_globs` stays empty unless BigDev says otherwise).

### IM11 — The `/sahyog` index can carry a member later found alive (found at authoring; reachability traced at validate)

⭐ **2026-12-24 — RULED and HOMED:** `-625` Q4 A (the drive leaves `/sahyog` at a finding on its claim), built by THIS story (`-625`
dated line (c); AC15). (a) below is kept as written; `11b.6-D1` is recorded CLOSED by this story at landing, ⛔ never opened.

`sahyogDrivePredicate` filters on pool state only and reads ⛔ no finding. ⭐ **REACHABLE in the code** ([[feedback_trace_reachability_before_escalating]]):
(1) a claim is committed `approved` and its pool spawned; a fraud flag gates nothing today (`2026-11-21-477` Q7 A — a flagged claim waits at
approval until a finding — is ruled but unbuilt, row `6-22f`; even built, it does ⛔ not cover a flag raised AFTER approval) and a flag is
allowed on a claim in any state; (2) once a drive is `live`, `flagClaimForFraudInvestigation` → `recordFraudFinding` can land; (3) an
`approved` claim is ⛔ not closable and the finding moves ⛔ no pool (N5); (4) ⛔ nothing retracts a pool (forward-only reducer,
projector-written `current_state`, ⛔ no DELETE grant, migration 0071); (5) `/sahyog` keeps naming the member. ⚠ **LATENT** only because no
pool ever opens today (PREMISE 5). The same case is already carried by sprint row `6-22c` (backlog; `-438` item 1, DL0: *"a claim already `approved` / `settled` when the member is found alive (N4, N5 — a drive raised for a living member"*) —
cross-reference it, ⛔ do ⛔ not file a second obligation for the same fix.
- ⭐ **(a)** Record `11b.6-D1` in `deferred-work.md` (Trigger: a producer of `pool.opened_for_contributions` ships, or the IMP4 ruling),
  pointing at `6-22c`; ⛔ not fixed here (changing what `/sahyog` shows is a narrowing — the Panel's, footgun #89); offer it to the Panel
  as **IMP4** in the same note.
- (b) Fix `/sahyog` here. **Cost:** a ratified surface's population changed inside an unrelated story. ⛔ Not without IMP4's ruling.

### Panel questions IMP1–IMP4 — DRAFT SHAPE ONLY (the note is written at Task 0.3 from the template; ⛔ not here)

| | The question (plain words) | The one fact that decides it | Options (each with its cost) | Our reading |
|---|---|---|---|---|
| **IMP1** | Who appears on the roll? | Every person who would appear is ALREADY named, on the same permission, on the Sahyog Drive page — and today ⛔ no one appears on either page (counsel's clause is unpinned, and ⛔ no drive has ever opened). | **A** — the Trust approved the claim for their death and its Sahyog Drive has opened (an opened drive is ⛔ never withdrawn), and ⛔ never anyone the Trust has found alive after that claim was made. *Cost:* a member who died but whose claim was refused (an excluded cause, a lapse), or for whom ⛔ no claim was ever filed, is ⛔ never remembered here; and the drive page itself keeps naming a member later found alive unless IMP4 (if routed) rules otherwise. · **B** — only once the drive has closed (the architecture's own timing: *"Cycle close … In Memoriam updated"*). *Cost:* a name appears days later than on the drive page; nothing closes a drive in the code yet, so the roll stays empty until that ships. · **C** — only once the drive's money has been paid out. *Cost:* weeks later; nothing settles a drive in the code yet, so the roll stays empty until that ships. · **D** — from the day a claim is filed. *Cost:* a living member wrongly reported appears on a public memorial; ⛔ not recommended. | **A** — it adds no new person to what is public, and keeps refused claims private (the rulebook's §6.5). |
| **IMP2** | What name appears, and in what form? | This roll has held "first name + last initial" since August 2026 by the authors' choice, ⛔ never by your ruling — and the shielded form you ratified in August (`-145` RD3 / `-146`) drops a one-word name to nothing. ⚠ Argue from the matrix's grounds (1) and (3), ⛔ never ground (2) (`/members`) — the matrix requires it; and say plainly that both grounds argue FOR the full name on the drive page: ground (1) (verification) has ⛔ no purpose on a memorial, and ground (3) (the one-word-name gap) is met by A's "shown whole" sub-choice. | **A** — first name + last initial; a one-word name is dropped (⛔ not shown) or shown whole — say which. *Cost:* the roll and the drive page show the same person differently; one-word names are lost or shown in full. · **B** — the Pariwar's chosen form, as on the drive page (full name by default). *Cost:* a THIRD permanent public place carrying the full legal name of every listed member (after the drive page's archive and the per-claim Sahyog Vivran page). · **C** — ⛔ no names (no roll). | ~~**A**, one-word names shown whole~~ ⇒ **B** (BigDev 2026-12-24, preparing the note: *"Recommend full name (B)"* — the Panel ruled the FULL NAME for the same people on `/sahyog` (`-179` cl.2) and Sahyog Vivran (`-173` Q2); both resolve through the Pariwar's mode). A stays offered, with "one-word names shown whole". |
| **IMP3** | What else appears beside the name? | The member's own Terms are the basis for their name AND personal information after death (`-160` cl.3, `-162` cl.1) — the question is what the Trust chooses to show; ⛔ no date of birth or death is held anywhere except private identity / claim records; the district already appears on the drive page. | **A** — district only. *Cost:* a bare line; ⛔ no dates; a live drive's district can change if a posting is written while it is open. · **B** — district + month and year of death (from the Trust's accepted certificate review). *Cost:* a new public use of a private record; a District Admin's entry becomes public. · **C** — district + school + designation (the requirement's list). *Cost:* those are Pariwar-chosen directory details ⛔ no ruling has made public for the dead. | **A**. |
| **IMP4** (IM11 is REACHABLE in the code — traced at validate; BigDev's call to route it) | Should the Sahyog Drive page stop naming a member the Trust has found alive? | A finding — innocent OR guilty, both mean the person lived — moves ⛔ no pool, and ⛔ nothing removes a drive once open; the page reads only the drive's state. Latent until drives open. Nearest ratified precedent: `-620` (*"shown again only when a District Admin finds the member alive and innocent"*). | **A** — remove the drive from the page at either finding. *Cost:* the public record of a real claim that was paid out on a false report disappears. · **B** — leave as is (the drive stays the record of the claim; rulebook §6.5: *"reversals are publicly visible"*). *Cost:* a living person stays named as the subject of a death drive. | **A**. |

⚠ The template's ORDER binds the note (question → one fact → options with costs → stakes → trust → plain English → EVIDENCE last).
⚠ The note must say what is **ratified and NOT asked**: the basis (`-160` cl.3/cl.4), no family veto (`-160` cl.6), the kill switch
(`-160` cl.4(e)); public-tier only (`-154` cl.2, author-commit — say so). ⚠ It must say the roll is **empty until counsel's clause is
pinned AND drives open**, so nothing is exposed today. ⚠ Quote each ONE FACT from its first sentence (footgun #85).

### Questions for BigDev (Task 0.2)

1. IM1, IM3–IM11 — each ⭐ as recommended? (any other letter changes AC1–AC12 as noted in each.) IM2 is ANSWERED: (a), BigDev at the
   validate pass 2026-12-24 — record it verbatim with the rest.
2. IMP2's one-word-name sub-choice for the draft: left out, or shown whole?
3. IMP4: route it to the Panel in the same note? (IM11 is reachable in the code — traced at validate; latent until drives open.)
4. The Hindi drafts of the four `in-memoriam` keys — approve before the note goes out (the note quotes the empty line).
5. Does the page get a link from the public shell's navigation in this story? (⭐ recommendation: ⛔ no — added with go-live, IM9.)

### ✅ BigDev's answers (Task 0.2, 2026-12-24, AskUserQuestion — verbatim)

| Question | Answer (verbatim) | Effect |
|---|---|---|
| 1 — IM1, IM3–IM11 | *"All as recommended (Recommended)"* | Every IM is its ⭐ option; ACs unchanged. |
| 1b — IM2's exact form | *"Confirm recorded-time form (Recommended)"* | IM2 (a) as written: excluded on a finding RECORDED (`acted_at`) at or after the drive's claim was filed, on any claim of the member. |
| 2 — IMP2's one-word-name sub-choice (for the draft) | *"Shown whole (Recommended)"* | The note's IMP2 (A) reads "one-word names shown whole". |
| 3 — route IMP4 | *"Route it (Recommended)"* | IMP4 goes in the same note; `11b.6-D1` points at `6-22c`. |
| 4 — the Hindi drafts | *"Approve as drafted (Recommended)"* | Approved (below); minted at Task 5. |
| 5 — a navigation link | *"No, add it at go-live (Recommended)"* | ⛔ No nav link in this story; added with IM9's go-live. |
| 6 — IMP2's RECOMMENDATION (asked while preparing the note, Task 0.3) | *"Recommend full name (B)"* | The note recommends B (the drive page's form); A offered with one-word names shown whole. If B is ruled: IM3 uses `resolvePublicNamePresentationMode` per Pariwar (as `/sahyog`), AC7's field carries `presentation_policy_ref`. |

**Approved copy (namespace `in-memoriam`, Hindi first):** `page.title` स्मृति में / In Memoriam · `page.intro` ट्रस्ट के वे सदस्य जो अब हमारे बीच नहीं रहे। हम उन्हें आदर के साथ याद करते हैं। / Members of the Trust who are no longer with us. We remember them with respect. · `filter.district.label` जिला / District · `empty.body` यहाँ कोई नाम दर्ज नहीं है। / No names are listed here. Pagination words REUSED from the drive page (पिछला / अगला / पृष्ठ). स्मृति में, ⛔ not श्रद्धांजलि: the family memorial uses श्रद्धांजलि for the family's own tribute. All six `microcopy.yaml` tone rules run over the eight strings at approval: ⛔ no hit.

## Acceptance Criteria

### AC0 — Governance before code (Tasks 0–1)

(i) BigDev's answers to the five questions are recorded verbatim (story + ledger). (ii) The Panel note for IMP1–IMP3 (+IMP4) is written
from `trustee-panel-routing-note-TEMPLATE.md` as `trustee-panel-routing-note-2026-12-NN-11b-6-in-memoriam.md`, every E4 command run before
sending, committed ALONE; BigDev sends it (*"shown to Panel" = sent*, [[feedback_shown_to_panel_means_sent]]). (iii) The ruling is
transcribed verbatim into the note's ⏳ block and into `.decision-log.md` as its own id, committed ALONE. (iv) Task 1's author-commit
entry records IM1–IM11 as answered, the ruling's consequences, the §0 split, the Niyamavali result, and NAMES each departure: the
epics.md `### Story 11b.6` overlay reading (PREMISE 1 — ⛔ not "`-154` block (iii)", which does not exist), the epic AC's "searchable"
(IM5), the `<MemorialRecord>` reading (IM8), `architecture.md`'s `memoriam.astro` (IM7) and its *"Cycle close … In Memoriam updated"*
timing (IMP1 unless B is ruled), the epic's C-4 *"survives untouched"* (the drive set replaces an FR-19 producer), the 11a.5 *"render
nothing when empty"* (IM10), `-159` D3's *"⛔ no new flag"* (IM9), the order key (IM4), the epic's "revocation removes the listing" as a
predicate property only (PREMISE 4). It gives each epic AC the story does ⛔ not build a disposition (met / not applicable / vacuous, one
line each): Pattern 4 dignified-validation copy (met, IM10); accessibility per Story 0.10 (met, AC11); the audit chain preserving
acceptance / revocation transitions per Story 2.7 (vacuous — ⛔ no acceptance or revocation is written here); Story 1.5 PII encryption +
Story 3.12 RTBF patterns (met — decrypt + sentinel, AC2). It records the 11b.1 section's item (j) disposition (its Trigger *"Story 11b.3
or 11b.6 authoring"* has fired: *moot for this surface — `-162` cl.2 retired the box; ⛔ no `in_memoriam_listing` row is read or
written*), and dispositions 11b.4a item (9) and 11b.3's "FOUR PRODUCERS" `<MemorialRecord>` half (IM8: **closed by decision** — the
per-claim refactor is declined; `<MemorialRecord>` is built as the roll entry). Plus a **Not covered** list (the authenticated tier; name
search; dates unless ruled; any In Memoriam use of family material; the same person's separate membership in another Pariwar, `11b.6-D3`). Committed ALONE.
⛔ No code file is touched before (iii) and (iv) land.

### AC1 — Who is listed (IM1, IM2, IMP1 — written for IMP1 (A); re-cut at Task 1 if the ruling differs)

A member is on the roll of Pariwar P at instant `now` **iff ALL** hold: (i) a pool of P in `SAHYOG_DRIVE_VISIBLE_POOL_STATES` (`live`,
`closed`, `settled` — ⚠ ⛔ no production producer today, PREMISE 5; tests seed the state) exists for a claim naming them;
(ii) `NAME_PUBLICATION_AUTHORISED(now)` holds on that `pools ⋈ claims` row — called, unaliased; (iii) IM2's fragment: ⛔ no
`found_innocent` / `found_guilty` step for them in P RECORDED (`acted_at`) at or after this drive's claim was filed; (iv)
`resolveDirectoryPublicationEnabled(P)` is on; (v) `IN_MEMORIAM_ENABLED` is on. One entry per member (the earliest pool kept).
**Fail-closed legs, each its own test with a PRESENCE control first:** no `tc_acceptance` · a REVOKED one (`revoked_at <= now`) · an
accepted version that does ⛔ not pin the clause · a Pariwar with ⛔ no pinned clause · a pin in ANOTHER Pariwar · a claim with no pool ·
a pool in `spawned` · an innocent finding on the drive's own claim · a guilty finding on the drive's own claim · a finding on an EARLIER
claim of the member RECORDED AFTER the drive's claim was filed · a finding on a LATER claim · switch off · env off ⇒ **not listed**.
**Inclusion legs (each would fail a naive member-keyed rule):** a guilty finding RECORDED before the drive's claim was filed ⇒
**listed**; two visible pools for one member ⇒ **one** entry. (⛔ No "another Pariwar" leg: a claim in Pariwar Q cannot name P's
`member_id`, so such a row has ⛔ no writer — `11b.6-D3` is recorded, ⛔ never seeded.) ⛔ No leg reads `members.state`, ⛔ none reads the overlay, and ⛔ none names the literal `'member_found_innocent'`
(a source-scan test pins the first two; the N1 fence the third).

### AC2 — What an entry shows (IM3; `-625` Q2 B, Q3 — re-cut 2026-12-24 to the ruling)

(i) **The name** in the Sahyog Drive page's form: `resolvePublicMemberName(await resolvePublicNamePresentationMode(tx, P), stored)` —
the Pariwar's mode, as `/sahyog`; an entry whose name resolves empty (a mononym under a Pariwar's shielded mode; decrypt failure;
`[anonymized]`) is LEFT OUT — ⛔ never a blank line or placeholder (`-145` RD3 fails closed). (ii) **The district** via
`DECEASED_DISTRICT(now)` — the posting as at the drive's latest close/settle event, and for a `live` drive as at the read (a leg for
each). (iii) **The month and year of death**: from the drive claim's CURRENT accepted death-certificate review
(`claim_death_certificate_reviews.accepted_date_ciphertext`, Tier-1, decrypted per entry, AFTER the basis holds); only month + year
reach the wire — the DAY is ⛔ never sent (the API reduces it; the wire field is a month-year, ⛔ never a full date); ⛔ no accepted review ⇒ the
field is absent and the line shows ⛔ no date (a leg). (iv) **The school / office**: the name of the workplace on the SAME posting
`DECEASED_DISTRICT` reads (`member_postings.workplace_id` → `workplaces`); ⛔ no workplace (an "isn't listed" request, or ⛔ none) ⇒
absent (a leg). (v) **Designation — shown when present** (`-626` F1: asked at registration; dated line: *"Show when present (Recommended)"*): an
optional wire field + matrix field (`designation`, `pii_tier: 3`) + the render; ⛔ no storage exists yet, so the domain read does ⛔ not
select it — row `3-20` OWES that one selection (its minting text) — and it is ABSENT for every entry until then (API / render legs stub
a value; ⛔ never a placeholder).
(vi) ⛔ Nothing else: ⛔ no photo, words, photo description, kinship, nominee, amount, member / claim / pool id, drive token or link.
(vii) Every decrypt only AFTER the basis holds in SQL, bounded at `DIRECTORY_DECRYPT_CONCURRENCY`.

### AC3 — The read (IM4, IM5, IM6)

`.strict()` query (`page`, `limit` bounded by `PUBLIC_SURFACE_PAGE_SIZE_CAP`, `district`) — `forced-pagination.spec.ts` green with the
route EXAMINED; unknown params / `?format=csv` / `limit` over the cap / `page` past the horizon ⇒ 400 `no-store`
(`PUBLIC_BULK_EXPORT_IS_FORBIDDEN`); past the end ⇒ 200 empty; outage ⇒ 503 + `Retry-After`, ⛔ never "empty"; switch off / env off /
inert / genuinely empty ⇒ the IDENTICAL cacheable `{ items: [], hasMore: false }` body (a byte-compare leg across all four). Order per IM4, stable across
pages (a leg with ties). The route has a `login-wall.spec.ts` allowlist entry with its written defence (the five controls reused
unchanged), `limits.search`, and `evaluateDirectoryAbuse` with an `'in-memoriam'` surface.

### AC4 — The page (IM7, IM10)

`apps/public/src/pages/in-memoriam.astro` in `PublicShell noindex`; `Cache-Control: public, max-age=60, s-maxage=300` + `Vary:
Accept-Language` when cacheable, `no-store` on 400; Hindi-first; empty ⇒ the heading, the intro and the ONE empty line — ⛔ no
placeholder rows, ⛔ no "coming soon". ⛔ No KMS in `apps/public` (`no-kms-in-public.test.ts` stays green). Any new `@twt/*` dependency
⇒ `astro.config.mjs` `vite.ssr.noExternal` (footgun #60 — only the built image crashes otherwise).

### AC5 — `<MemorialRecord>` (IM8)

As IM8 (a). A source-guard test (twin of `portrait-frame-source.test.ts`: ⛔ no `class`, ⛔ no stray style forms, ⛔ no `set:html`, a literal
allow-list); added to the no-`set:html` `TOUCHED` list by hand; token references checked by `memorial-token-references.test.ts` or its twin.

### AC6 — Remembrance, not analytics

⛔ No sort control, ⛔ no counts headline, ⛔ no "most viewed", ⛔ no share / like / react, ⛔ no analytics beacon. The invariant wording
appears in all THREE places `sahyog-invariant.test.ts` checks — the page frontmatter, the render module, and the roll's block in
`directory-abuse-rules.yaml` — mechanised by a twin of `sahyog-invariant.test.ts` + `sahyog-render.test.ts`.

### AC7 — The matrix declares the surface

`public-vs-private-matrix.yaml` gains `in-memoriam` (`route: /in-memoriam`, `renders: true`, `search_indexing_policy` as `/sahyog`,
`cache_policy: edge_cacheable` explicitly, `paginated: true`, fields exactly the ruled ones, each `tier: public` — the name
`deceased_member_name`, `pii_tier: 1`, with a `tier1_public_exception` carrying its required `decision` (`2026-12-24-625`),
`rationale` (cite the matrix's grounds (1)/(3) and `-625` Q2, ⛔ never ground (2)) and `scope`, and a `presentation_policy_ref` (the
Pariwar's mode, as the sahyog-drive field); `death_month_year`, `pii_tier: 1`, its own `tier1_public_exception` (`-625` Q3); the
district, `workplace_name` and `designation` (optional — absent until row `3-20` stores values), `pii_tier: 3`). `RULED_TIER1_PUBLIC_EXCEPTIONS` gains TWO pairs, `in-memoriam.deceased_member_name` and
`in-memoriam.death_month_year`, each citing `2026-12-24-625` — the entries follow the ruling, ⛔ never the reverse;
`public-pages.test.ts`'s "EXACTLY the ten" leg becomes twelve (list + title) and its exact route list gains `/in-memoriam`. The matrix's "REMAINS UNDECLARED" notes and the `matrix.ts`
fence sentence get DATED lines (⛔ never rewritten). `pii-scrape` and `matrix.server` gates green.

### AC8 — The negative controls are re-planted, ⛔ not deleted

Each `in-memoriam`-as-undeclared case (the four files listed above) moves to a subject no sibling will declare, keeps a presence control,
and is proven RED by a mutation; `public-pages-matrix-schema.test.ts` keeps throwing for every form the ruling does ⛔ not authorise.

### AC9 — The retired box stays retired

⛔ No `in_memoriam_listing` read, write or reference in the new code; `memorial-retired-consent-values.test.ts`'s roots extended to the
new files AND `.astro` added to its `SCANNED_EXTENSIONS` (else the `.astro` roots resolve to 0 files and its "resolves to real files" leg
fails), its planted-fixture bite still RED-then-green.

### AC10 — Copy

IM10 (a); `pnpm microcopy:test` green with the namespace scanned (a config READ of `copy_globs`, ⛔ not its header — footgun #22(a)).

### AC11 — Accessibility and real-data instruments

`apps/public/tests/a11y/routes.ts` gains a case per render branch (entries · empty · 400 · 503 · past-end — or each named in
`UNSCANNED_STATES` with its reason), asserted through shipped markup, served by a NEW handler in `apps/public/tests/a11y/stub-api.ts`
(it stubs only the three existing surfaces); `apps/public/tests/web-audit/web-audit.pw.ts`'s page list gains the route; `friction-budget.md`
gains a `**Story 11b.6 disposition …**` block. Rows 73 (f) / 74 (j) stay OPEN (go-live legs).

### AC12 — The inert state is observable, ⛔ never in the response

When the roll comes back EMPTY, the handler calls `poolDomain.isSahyogDrivePublicationClausePinned(tx, P)` and, if ⛔ not pinned, logs
at `info` with its OWN `'in-memoriam: …'` message (server only; ⛔ never the private sahyog `logNamePublicationBasisAbsence`, which never
fires with the predicate in WHERE). Cost: one extra query per uncached empty page. A leg proves the response bytes are identical with and
without the log.

### AC13 — Nothing goes live; the records say exactly what moved (Task 9, at LANDING only)

`IN_MEMORIAM_ENABLED` stays off. Dated lines: Row 17 carry (4) — quoting it VERBATIM: *"Each of those surfaces additionally owes
~~its own per-subject consent gate and~~ **its own death/overlay exclusion**; ⛔ neither is inherited from `/members`, and ⛔ neither is
discharged by this closure"* — saying the exclusion is MET for 11b.6 by AC1 (iii) (⛔ no finding after the drive's claim) on a drive-backed
population, ⛔ not by the overlay (PREMISE 1); Rows 73 (f) / 74 (j) OPEN for this surface. `deferred-work.md`: the 11b.5 header pointer, 11b.4a
item (9) and 11b.3's "FOUR PRODUCERS" `<MemorialRecord>` half carry dated lines citing Task 1's **closed by decision** (IM8 — ⛔ never
"discharged"); the Story 0.9 grief-grammar item that moved `<MemorialRecord>` to 11b.6 gets a carry-over line (still UN-ATTESTED against
0.9 — ⛔ not closed); the 11b.1 section's item (j) carries a pointer to its Task 1 disposition. Recorded with Triggers: `11b.6-D1`
(IM11 — points at `6-22c`), `11b.6-D2` (name search), `11b.6-D3` (a finding on the same person's separate membership in another Pariwar is invisible to the roll),
`11b.6-D4` (designation) CLOSED by this story's wire / matrix / render half, its read re-homed BY NAME to row `3-20` (`-626` dated line). `11b.6-D1`
is CLOSED by this story (AC15, `-625` Q4 A) — ⛔ never recorded open. The Niyamavali
Part 10 (c) and §6.5 "(consent-gated)" sentences and the UX stale lines recorded as owed amendments.

### AC14 — Done means a clean gate on the committed tree

`ci:local` 44/44 on a fresh DB (its own container; `DATABASE_URL` set on the command, [[project_prepush_hook_inherits_5432]]);
`pnpm microcopy:test`; `pnpm contracts:check-openapi-determinism` (emit with `contracts:emit-openapi`, ⛔ never hand-edit); the built-server render spec (build, spawn `entry.mjs`, stub API —
`family-memorial-render.spec.ts`'s shape) RAN and PASSED in `integration-tests`; `a11y-axe` green with the new cases. "Proven RED" is
written only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### AC15 — `/sahyog` stops listing a drive at a finding on its claim (`-625` Q4 A, built here)

`sahyogDrivePredicate` (`pool/public-read.ts`) gains ONE conjunct: ⛔ no `claim_fraud_investigation_steps` row with
`step IN ('found_innocent','found_guilty')` on the drive's OWN claim (`s.pariwar_id = "pools"."pariwar_id"` AND
`s.claim_case_id = "pools"."claim_case_id"`) — as put, the drive's claim only (⛔ not IM2's any-claim rule), with ⛔ no time bound.
It reaches BOTH callers, `listPublicSahyogDrivePools` and `countPublicSahyogDrivePools`, so the page's list and its `total` drop the
drive together (a leg asserts both). Legs, each with a presence control: an innocent finding on the drive's claim ⇒ gone; a guilty one ⇒
gone; a finding on ANOTHER claim of the member ⇒ still listed (Q4 A's scope); a `flagged` step alone ⇒ still listed. ⚠ Grep and update
the existing pins: `packages/domain/tests/integration/pool/{sahyog-drive-public-read,sahyog-totals}.spec.ts`,
`apps/api/tests/real-data-test/real-data-world.test.ts` (footgun #90 (b)). The Sahyog Vivran page is ⛔ not changed (F2 is asked in
the follow-up note). ⛔ Never the N1-pinned literal. Task 1 names the change of a ratified surface's population, citing `-625` Q4.

### AC16 — The Sahyog Vivran page stops at a finding on its claim (`-626` F2 A, built here)

BOTH public reads of the per-claim page gain the SAME conjunct as AC15 (⛔ no `found_innocent` / `found_guilty` step on the drive's OWN
claim, keyed on the STEP values): `readPublicSahyogVivran` (`packages/domain/src/pool/sahyog-vivran-read.ts`) and
`memorial.readPublicMemorialPhotoTarget` (`packages/domain/src/memorial/public-read.ts`, the photo route). A hidden page answers EXACTLY
as a token naming ⛔ no visible drive (the same 404 bytes — ⛔ no "found alive" oracle; a byte-compare leg). One fragment, shared with
AC15 — ⛔ never a copy (export it from `pool/public-read.ts`; check `memorial/` may import `pool/` without a cycle,
[[project_type_only_import_cycle_trap]]). Legs with presence controls: innocent / guilty on the drive's claim ⇒ 404 (page AND photo); a
finding on another claim ⇒ still shown; `flagged` alone ⇒ still shown. ⚠ Update the existing pins (footgun #90 (b)):
`packages/domain/tests/pool/sahyog-vivran-read.test.ts`, `apps/api/tests/integration/public-pages/{sahyog-vivran,sahyog-vivran-memorial-photo}.spec.ts`,
`packages/domain/tests/integration/memorial/{members-app-read,takedown}.spec.ts` (the members' app memorial read is ⛔ not changed by
F2 — it is ⛔ public; keep it untouched and say so in a leg).

## Tasks / Subtasks

- [x] **Task 0 — Preflight and the Panel (AC0)**
  - [x] 0.1 `git fetch origin`; re-diff from `2962f5d28`; run STOPs 1–7; re-take every number (decision id AND ledger letter, on every
        branch — the 6.22d branch moves hourly); re-run the Niyamavali grep; RE-CONFIRM the three traces done at validate (IM1's
        two-pools answer, IM2's "found alive" list incl. the 6.22d branch, IM11 REACHABLE) — any change ⇒ stop and re-cut; grep the test
        tree for `in-memoriam`.
  - [x] 0.2 BigDev answers Questions 1–5 (AskUserQuestion); record verbatim; show the Hindi drafts.
  - [x] 0.3 Write the routing note from the template (IMP1–IMP3, +IMP4 if routed); run its E4 commands; commit ALONE.
        ⇒ `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-24-11b-6-in-memoriam.md` (Q1–Q4), E4 run 2026-12-24: all seven as expected.
  - [x] 0.4 BigDev sends it; record "sent" only on his word. ⇒ SENT 2026-12-24 (BigDev: *"note sent"*); channel, time and the text as sent
        ⛔ not recorded; E4 re-run after the send on `1bd7fced7`, 7/7 as expected.
  - [x] 0.5 Transcribe the ruling (⏳ block + its own decision id), commit ALONE; re-cut AC1/AC2/AC7 to the ruling if it differs from A/A.
        ⇒ `2026-12-24-625` (`f1237a621`, ALONE); BigDev's (a)–(d) as its dated line (`a87d73c3b`, ALONE); AC2 / AC7 re-cut, AC15 added.
  - [x] 0.6 The follow-up note (`…-2026-12-24-11b-6-in-memoriam-follow-up.md`, `998484ab9`): BigDev sends; record "sent" on his word; its
        ruling transcribed as its own id. ⇒ SENT 2026-12-24 (BigDev: *"follow up sent"*; channel, time and the text as sent ⛔ not
        recorded; E4 re-run after the send, 6/6 as expected). ⇒ RULED `2026-12-24-626` (`6a8ea260a`, ALONE) — F1 at registration, F2 A; BigDev's
        answers as its dated line (`2e777dba3`): row `3-20` minted, 11b.6 shows designation when present, 11b.6 builds F2 A (AC16). ⚠ Only designation (F1) and the Sahyog Vivran page (F2) wait on it — ⛔ not Task 1 or the build.
- [x] **Task 1 — The author-commit entry (AC0 (iv))**, committed ALONE; ledger line; row `ready-for-dev` → `in-progress`.
      ⇒ Decision `2026-12-24-627` (`be4bc0ae2`, ALONE, additive 51 lines); `-625` (e) the widened line: BigDev *"One quiet line
      (Recommended)"* (name; then district · month and year · school / office · designation, absent ones left out, ⛔ no labels);
      ledger `2026-12-24o`; row → `in-progress`.
- [x] **Task 2 — Domain read (AC1, AC2 (ii)–(iv), (vii), AC3 order, AC15)**: the death-date ciphertext and the workplace name selected
      in the same read (the accepted review joined on the drive's claim; the workplace on `DECEASED_DISTRICT`'s posting); AC15's conjunct
      on `sahyogDrivePredicate` + its legs ⚠ *(corrected at code review round 2, CR2-P9 — the text as ticked read "and the three existing test files it moves"; **no existing test file was moved** — the Debug Log records that no spec pinned the old predicate, so `sahyog-drive-public-read`, `sahyog-totals` and `real-data-world` are unchanged and the legs are new, in `in-memoriam-roll.spec.ts` and the photo spec)*; AC16 on both Sahyog Vivran reads; `listInMemoriamRoll(db, pariwarId, { limit, offset, now, district })` (the
      `listPublicSahyogDrivePools` shape) asking for `limit + 1` rows to derive `hasMore` (IM3) and IM2's NEW fragment, both in `packages/domain/src/pool/public-read.ts` (beside the predicate
      — ⚠ a new file would invite a copy); IM1's derived-table shape; `clampLimit`-clamped (`domain-accessor-invariants` gate); live-DB
      legs for every AC1 row incl. the presence controls and the inclusion legs; pools seeded INTO visible states (⛔ no producer
      exists to drive them there, PREMISE 5); fixtures via `seedTcVersion` / `seedPinnedClause`
      (`packages/domain/tests/integration/_helpers.ts`; ONE T&C version per Pariwar — `terms_and_conditions_versions_pariwar_current_uq`);
      the clause literal ⛔ never hard-coded in a test.
- [x] **Task 3 — Contract (AC3)**: `packages/contracts/src/public-pages/in-memoriam.ts` (query with the bounded `limit`, IM6), `.strict()`,
      exported from `public-pages/index.ts`; OpenAPI re-emitted (`pnpm contracts:emit-openapi`).
- [x] **Task 4 — API (AC1 (iv)(v), AC2, AC3, AC12, IM9)**: `IN_MEMORIAM_ENABLED` in `config.ts` (+ test) and `_setup.ts` `TEST_ENV`;
      handler `inMemoriam` (switch → env → abuse counter → domain read → (empty ⇒ basis diagnostics) → bounded decrypt → sentinel →
      resolve); route; `abuse-rules.ts` `DirectorySurface` + `directory-abuse-rules.yaml` block; `login-wall.spec.ts` entry + defence;
      `forced-pagination.spec.ts` green with the route examined; the byte-identical-empty leg across the four empty causes.
- [x] **Task 5 — Copy (AC10)**: namespace hi/en; `packages/i18n/src/catalog.ts` imports + `KNOWN_NAMESPACES`
      (`catalog-registration.test.ts`); `microcopy.yaml` `copy_globs`; tone + support-category scans.
- [x] **Task 6 — Page + component (AC4, AC5, AC6)**: `in-memoriam.server.ts` fetcher (`is…Response` guard — the hand-typed literal set
      updated, footgun #9), `in-memoriam-render.ts`, `MemorialRecord.astro`, `in-memoriam.astro`; source guards; invariant twins; the
      built-server render spec.
- [x] **Task 7 — Matrix + re-planted controls (AC7, AC8, AC9)**: declare the surface; the exception pair; dated fence lines; re-plant the
      four controls with mutation proofs; extend the exact lists in `public-pages.test.ts` (routes; ten → eleven exceptions); extend the
      retired-consent scan (roots + `.astro` in `SCANNED_EXTENSIONS`).
- [x] **Task 8 — Instruments + gates (AC11, AC14)**: a11y cases + the `stub-api.ts` handler; `web-audit/web-audit.pw.ts`; `friction-budget.md` block; `ci:local` 44/44,
      `microcopy:test`, the render spec, `a11y-axe`.
- [x] **Task 9 — Records at LANDING only (AC13)**. ⇒ ✅ DONE 2026-12-24 after the fast-forward (PR #413, `8c84557cb..208f7bb49`; PR run `51592674172` and
      main run `51598839058`, 44/44 on exactly `208f7bb4`; `code-escrow-mirror` red on the push for its recorded cause — the mirror secrets are unset).
      Roster Row 17 pointer (carry (4) quoted verbatim; the exclusion MET for 11b.6 by AC1 (iii) on a drive-backed population, ⛔ not by the overlay),
      Rows 73 (f) / 74 (j) dated, both OPEN; `deferred-work.md`: the 11b.5 header, 11b.4a item (9) and 11b.3's FOUR PRODUCERS half CLOSED BY DECISION
      (`-627` item 8, ⛔ never "discharged"), the Story 0.9 item carried UN-ATTESTED, 11b.1 item (j) DISPOSED (moot for this surface), and the section
      "Recorded at landing": `11b.6-D1` / `-D4` CLOSED (D4's read → row `3-20`), `-D2` / `-D3` OPEN with Triggers, the Niyamavali / UX owed amendments.
      ⛔ Nothing is live: `IN_MEMORIAM_ENABLED` is off.

### Review Findings

**Code review round 1 — 2026-12-24, reviewed `8c84557cb..f1acdba44`.** All three layers completed (Blind Hunter,
Edge Case Hunter, Acceptance Auditor). Final triage: **0 decision-needed, 6 patch, 0 defer, 2 dismissed**.
Severity reflects observed consequences: five medium items and one low item; no high-severity runtime defect established.
Panel-template §0 applied: these are engineering corrections and explicitly required verification, so no Panel question is owed.
The three verification findings below describe missing proof; the corresponding runtime code is currently correct by inspection.

**Disposition (BigDev, 2026-12-24):** option **2**, leave all six findings as action items. CR1-P1 through CR1-P6
remain unchecked; no implementation patch applied. Story and sprint row return from `review` to `in-progress`.
⇒ **RESOLVED 2026-12-24 (`bmad-dev-story 11b.6`, review continuation):** all six fixed, one commit each, every new leg RED on
its mutant (Debug Log); `ci:local` 44/44 on `19182530d`. The sibling 429 fold in `/sahyog` and the Sahyog Vivran page is
recorded as `11b.6-CR1-W1` / `-W2` in `deferred-work.md` (`afbec5426`, BigDev: *"yes, record it"*), ⛔ changed here.

- [x] [Review][Patch] **CR1-P1 (medium): Keep throttling distinct from an invalid query.** ⇒ ✅ FIXED `df911ca3b` (2026-12-24, dev-story round 2; Debug Log).
  [`apps/public/src/lib/in-memoriam.server.ts:47`] — Every upstream 4xx becomes `reason: 'rejected'`; the page then returns
  HTTP 400 with “That request could not be read.” A valid request throttled by the route's `limits.search` (429) therefore
  receives query-error copy and loses the upstream `Retry-After`. Root reproduced the fetch result with a 429 response carrying
  `Retry-After: 60`. Reserve the invalid-query state for an actual 400; handle throttling with an appropriate retry status/header
  and keep it `no-store`. Unexpected upstream authorization/routing failures should use the outage path. Add a fetch/page
  regression for a valid request receiving 429. Source: Blind Hunter; AC3/AC4 error-state discipline.
- [x] [Review][Patch] **CR1-P2 (medium): Normalize optional visible text before joining the detail line.** ⇒ ✅ FIXED `859bcb47f` (2026-12-24, dev-story round 2; Debug Log).
  [`apps/api/src/modules/public-pages/handlers.ts:696`] — `.trim()` leaves Unicode format controls untouched. The existing
  staff workplace name validator accepts both an all-zero-width name (`U+200B`) and an interior bidi override (`U+202E`): root
  verified both through `AdminWorkplaceRenameRequest.safeParse`. Such a stored workplace survives the API's truthiness check;
  the detail line can contain a blank segment/separator, or bidi controls that reorder neighbouring details. Use the existing
  visible-text normalizer for district/workplace text (preserving meaningful script joiners), leaving an empty result absent.
  Add regressions for invisible-only and bidi-control workplace values and a legitimate joiner-bearing value.
  Source: Blind Hunter; AC2/AC5's absent-detail and faithful-render constraints.
- [x] [Review][Patch] **CR1-P3 (medium): Deliver AC1's forbidden-dependency source guard.** ⇒ ✅ FIXED `d1895be13` (2026-12-24, dev-story round 2; Debug Log).
  [`packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts:192`] — AC1 expressly promises a source-scan test pinning
  that the roll never reads `members.state` or the account overlay. No such guard exists in the new tests or elsewhere for
  `listInMemoriamRoll`. The current implementation avoids both, but the stated architectural regression fence is missing.
  Add the narrowly scoped guard with planted forbidden dependencies that prove it detects each change; comments naming
  the prohibited alternatives must not be mistaken for executable reads. Source: Acceptance Auditor; AC1.
- [x] [Review][Patch] **CR1-P4 (medium): Exercise the photo read's full finding outcome/scope matrix.** ⇒ ✅ FIXED `985e03df6` (2026-12-24, dev-story round 2; Debug Log).
  [`apps/api/tests/integration/public-pages/sahyog-vivran-memorial-photo.spec.ts:278`] — The added photo test exercises only
  an innocent finding on the drive's own claim. The guilty, other-claim and flagged-only legs in the domain suite call
  `readPublicSahyogVivran`, never `readPublicMemorialPhotoTarget` or the photo endpoint. AC16 explicitly requires those
  cases for both reads. Extend the photo legs with presence controls: guilty on the own claim yields the same 404 bytes/headers
  as an unknown token; another-claim finding and a flag alone retain the photo. Keep the member-app parity assertion.
  Source: Acceptance Auditor; AC16. The shared fragment is currently wired correctly.
- [x] [Review][Patch] **CR1-P5 (medium): Prove candidate isolation with eligible rolls in two Pariwars.** ⇒ ✅ FIXED `dbcac9725` (2026-12-24, dev-story round 2; Debug Log).
  [`packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts:182`] — The roll helper and listed-member fixture
  hardcode Pariwar A. The “clause pinned by ANOTHER Pariwar” case checks clause correlation without an eligible B roll
  candidate, so it cannot prove that B's otherwise publishable entries are excluded from A's roll. Seed complete eligible
  members/drives/acceptances in both Pariwars and assert that each scoped read returns its own entry and excludes the other.
  Source: Acceptance Auditor; invariant family 3 **REAL GAP**, treated at the same severity as the other verification
  omissions. Current SQL has explicit tenant predicates and RLS; no cross-tenant leak was observed.
- [x] [Review][Patch] **CR1-P6 (low): Preserve the supplied year when formatting a month.** ⇒ ✅ FIXED `19182530d` (2026-12-24, dev-story round 2; Debug Log).
  [`apps/public/src/lib/in-memoriam-render.ts:47`] — `Date.UTC(year, ...)` maps years 0000–0099 into 1900–1999.
  Those years pass the transport pattern and the existing calendar-date check. Root reproduced
  `formatMonthYear('0099-03', 'en') === 'March 1999'`. Construct the UTC date without the two-digit-year special case
  and test a year below 0100. Low practical relevance for this member population, but the renderer currently changes accepted
  data. Source: Blind Hunter + Edge Case Hunter (deduplicated).

**Dismissed after tracing (2):** (1) an empty post-decrypt page with `hasMore: true` is not a navigation defect: the actual
title says only “Nothing on this page” and the Next link remains; the stronger “end of list” body is not rendered.
(2) deployment/Turbo forwarding of the new switch is not a build-acceptance defect here: the story deliberately keeps it off,
and activation belongs to the separately open go-live work. This review does not attest to deployment activation.

**Invariant verdicts:** family 3 **REAL GAP** (CR1-P5; no actor mutation applies to this public read); family 6
**covered-by-test** (API exact key set and widened line; domain closed/live posting and same-posting workplace legs);
family 7 **covered-by-test** (AC15 list/total parity and one-entry dedup); family 9 **covered-by-construction**
(explicit unauthenticated-route defence and login-wall allowlist); family 10 **covered-by-construction** (named deferrals,
Task 9 landing-only, go-live legs open), with production-driven visible-pool transitions and operative T&C revocation
**not-constructible-in-this-system** (no producer/writer; fixtures honestly seed the substrate); family 13
**covered-by-construction** (real form, links, semantic list/headings, textual states and alerts) and **covered-by-test**
(six recorded a11y cases and the built-server render states). Untouched families skipped.

**Root validation:** **215 tests passed across 14 files**: public unit/source checks 60; contracts 94; domain roll integration
27; API In Memoriam/photo/forced-pagination integration 27; built-server render 7. Live tests used the existing story test DB
on port 5442. Initial sandbox-only DB attempts failed with `EPERM`; the permitted reruns passed. Focused Node reproductions
confirmed CR1-P1/P2/P6. Full `ci:local` and the browser accessibility audit were not re-run by this review; the development
run's evidence remains recorded above. No implementation patch applied; Task 9 and go-live legs remain open.

**Code review round 2 — 2026-12-24, reviewed `main...baeeee8aa` (code diff: `packages apps scripts microcopy.yaml friction-budget.md`, 4374 lines).**
All three layers completed (Blind Hunter 15 findings, Edge Case Hunter 7, Acceptance Auditor 10 + checklist verdicts; 32 raw → merged).
Final triage: **0 decision-needed, 9 patch, 5 defer, 11 dismissed**. No high-severity runtime defect; the Acceptance Auditor found no AC outright
violated (AC0 / AC1 / AC4 / AC6 / AC7 / AC8 / AC10 / AC12 / AC15 / AC16 MET; AC2 / AC3 / AC9 / AC11 PARTIAL — test-bite gaps; AC13 correctly open).
Panel-template §0 applied to every item: all are "the code / test should do X" with no change to what a person sees or is owed, so no Panel question is owed.
Checklist verdicts: family 3 covered-by-test (CR1-P5 two-Pariwar roll); 5 covered-by-construction (no migration; `DISTINCT ON` backstop); 6 covered-by-test;
7 covered-by-test; 9 covered-by-construction; 10 covered-by-construction; 11 covered-by-construction (member sentence checked against `-625` item 5 / `-627` item 2;
the designation half is untrue until row 3-20 stores a value — recorded by `-626`); 13 covered-by-test, with the list-semantics note (P8). Families 1, 2, 4, 8, 12 not touched (read-only route).

- [x] [Review][Patch] **CR2-P1 (medium): The "OFF by default" go-live hold is never tested as off.** [`apps/api/tests/integration/public-pages/in-memoriam.spec.ts:194-198`; `apps/api/src/config.ts:430`] — only `'0'` and the test-env `'1'` are asserted; no `loadConfig` leg with `IN_MEMORIAM_ENABLED` UNSET. A mutant `!== '0'` (default on) passes every test, and a production deploy that forgets the variable would publish the roll — this flag is the story's only go-live guard (IM9, AC13 "stays off"). Add an unset / empty / `'true'` ⇒ `false` leg beside the `'1'` ⇒ `true` presence control. Source: Acceptance Auditor.
- [x] [Review][Patch] **CR2-P2 (medium): "CURRENT accepted review" is half tested — a Tier-1 date.** [`packages/domain/src/claim/public-certificate-date.ts`; `packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts` (accepted vs rejected only)] — no leg for a SUPERSEDED accepted review (`superseded_at` set) nor an accepted review of an OLDER upload after a re-upload. Dropping either conjunct leaves every test green, and the Debug Log mutants M1–M8 do not include them. Add both legs, each beside a presence control (the current accepted review shows its month), and the two mutants. Source: Acceptance Auditor (AC2 (iii)).
- [x] [Review][Patch] **CR2-P3 (medium): A KMS outage is never driven through the roll's API.** [`apps/api/src/modules/public-pages/handlers.ts:~647-690`; `apps/api/tests/integration/public-pages/in-memoriam.spec.ts`] — the handler's doc-block promises an outage is never served (and edge-cached) as an empty roll, for BOTH the name decrypt and the date decrypt, but no test drives either. Deleting either `throw err` leaves the suite green. Add a leg per decrypt that makes the KMS throw a non-`INVALID_ARGUMENT` status and asserts a 5xx (not `{items: [], hasMore: false}`), beside a per-envelope-failure control (code 3 ⇒ the entry left out, 200). (The Blind Hunter's worry that other failures are cached as empty is DISMISSED: `withKmsOutageClassification` classes every non-code-3 failure as `KmsOutageError`.) Source: Acceptance Auditor + Blind Hunter.
- [x] [Review][Patch] **CR2-P4 (low): The `'in-memoriam'` abuse partition has no test.** [`apps/api/src/modules/public-pages/handlers.ts:618`; `apps/api/tests/unit/directory-abuse-rules.test.ts:324-396`] — the partition legs cover the two older surfaces; no test mentions `surface: 'in-memoriam'`. Deleting the `evaluateDirectoryAbuse` call, or sharing another surface's counter, stays green (IM6). Add a leg: the same key on `in-memoriam` and `members` / `sahyog` does not share a counter. Source: Acceptance Auditor.
- [x] [Review][Patch] **CR2-P5 (low): A page with `hasMore: true` and no visible entry still says "No names are listed here" / "Nothing on this page".** [`apps/public/src/lib/in-memoriam-render.ts:~119-126`; `apps/public/src/pages/in-memoriam.astro:~150-181`] — an entry the API leaves out (no profile, bad envelope, the erasure sentinel, a mononym under a shielded form) makes a page short; when EVERY entry of a page is left out the wire answer is `{items: [], hasMore: true}`, the page renders `empty.body` (page 1) or the past-end title (page > 1) AND a Next link — a statement the roll contradicts one line below, edge-cached for five minutes. Round 1 dismissed the page > 1 body as "not a navigation defect"; ⚠ that reasoning did not cover page 1's `empty.body`, which IS a false statement. Same state when the matrix hides `deceased_member_name` and `entries` is forced to `[]`. Fix: `pastEnd` and the empty line require `!hasMore` (the view carries it); with `hasMore` and nothing to show, render the navigation alone. No new copy. Add the `items: []` + `hasMore: true` leg (pure render test + one built-server leg). Source: Edge Case Hunter + Blind Hunter.
- [x] [Review][Patch] **CR2-P6 (low): `Retry-After: 0` is echoed to the client.** [`apps/public/src/lib/in-memoriam.server.ts:36-39`] — `^\d{1,5}$` accepts `0` / `00`, and the page answers 429 with `Retry-After: 0`, an invitation to retry at once against a throttled upstream. Clamp to at least `DEFAULT_RETRY_AFTER_SECONDS`' floor (≥ 1) and add `0`, `00` and a 5-digit leg to the fetcher test. Source: Blind Hunter + Edge Case Hunter.
- [x] [Review][Patch] **CR2-P7 (low): The retired-consent scan does not cover the roll's API handler.** [`apps/api/tests/unit/memorial-retired-consent-values.test.ts:67-74`] — AC9's roots name the page, component, lib, contract, i18n and two domain files but not `apps/api/src/modules/public-pages/handlers.ts` / `routes.ts`, where the roll's request logic lives. Grep is clean today; this is an unfenced door. Add the two files (if a pre-existing mention in the shared `handlers.ts` makes the scan red, scope the root to the roll's handler range instead and say so). Source: Acceptance Auditor (AC9).
- [x] [Review][Patch] **CR2-P8 (low): The roll's list loses its list role in Safari / VoiceOver; two render branches are not named in the a11y case table.** [`apps/public/src/pages/in-memoriam.astro:162,199`; `apps/public/tests/a11y/routes.ts`] — `.memoriam__list { list-style: none }` on a `<ul>` drops the list semantics there ("list, N items" is never announced); add `role="list"` (and the same on `.memoriam__pagination-list`). And AC11 asks a case per render branch or a name in `UNSCANNED_STATES`: the CR1-P1 429 branch (outage markup, a strict duplicate) and the `?lang=` hidden input are in neither — name both with their reasons. Source: Edge Case Hunter + Acceptance Auditor (checklist 13 note).
- [x] [Review][Patch] **CR2-P9 (low): Task 2's ticked text claims work the diff does not contain.** [story `Tasks / Subtasks`, Task 2] — it ticks "the three existing test files it moves" (`sahyog-drive-public-read`, `sahyog-totals`, `real-data-world`); the diff moves none, and the Debug Log says no spec pinned the old predicate. Correct the Task text to say so (family 10 — closure honesty). Records only. Source: Acceptance Auditor.

- [x] [Review][Defer] **CR2-W1: The roll query evaluates its correlated subqueries for the whole eligible set on every request.** [`packages/domain/src/pool/public-read.ts:~1519-1558`] — the inner `DISTINCT ON` select has no `LIMIT`; `DECEASED_DISTRICT`, `DECEASED_WORKPLACE_NAME` (each embeds `DRIVE_CLOSED_AT`) and the certificate-date fragment sit in its select list, and the outer district filter / page `LIMIT` apply after. Cost grows with the roll, not the page; `?district=nonexistent` and past-end pages are the cheapest to repeat. The district filter being outer is a NAMED deviation in the Debug Log (the district comes through a subquery). — deferred: the roll is a small, held-off (`IN_MEMORIAM_ENABLED`) page, edge-cacheable and behind the abuse counter; the fix restructures the query (page the member-keyed set first). Trigger: roster Row 17 go-live, or a roll over ~1,000 listed members, whichever comes first.
- [x] [Review][Defer] **CR2-W2: The district filter compares the raw stored value; the page shows a normalised one.** [`packages/domain/src/pool/public-read.ts:~1558` vs `apps/api/src/modules/public-pages/handlers.ts:~705`] — SQL `trim(lower(…))` strips ASCII space only; `normalisePublicName` strips bidi controls / all-invisible; a district stored with a stray format character is displayed one way and filtered another, so typing it as shown returns nothing. — deferred: needs a stored-value fixture that staff entry normally forbids, and the fix shape is a choice (normalise at write, or in SQL). Trigger: the next story that touches staff workplace / district entry, or Row 73 (f) / 74 (j) real-data run.
- [x] [Review][Defer] **CR2-W3: A death date is published with no plausibility check.** [`apps/api/src/modules/public-pages/handlers.ts` `monthYearOf`; `IN_MEMORIAM_MONTH_YEAR_PATTERN`] — any `\d{4}` year with a real-looking month passes (`2062-03`, `0026-03`); a District Admin's typo is published beside the name. Year `0000` is already left out by the renderer. The source is a human-accepted certificate review (6.21a), so the check belongs where the date is accepted. — deferred: a validation rule on the review's accepted date (reject a date after "now") also protects the claim record. Trigger: the next story that touches `death-certificate-review-persist.ts`, or Row 73 (f) run.
- [x] [Review][Defer] **CR2-W4: Every empty answer costs a second query and an `info` log line.** [`apps/api/src/modules/public-pages/handlers.ts:~637,1636`] — `logInMemoriamInertState` runs `isSahyogDrivePublicationClausePinned` whenever the roll is empty (past-end, filtered-empty, an inert Pariwar), per unauthenticated request, un-sampled. AC12 requires the inert state to be observable. — deferred: the route is off by default; a log-once-per-process guard is a small follow-up once the volume is known. Trigger: Row 17 go-live.
- [x] [Review][Defer] **CR2-W5: Names and detail lines carry no `lang` / `dir="auto"`; the filter form has no `role="search"`; `role="alert"` content that is server-rendered on load is not reliably announced.** [`apps/public/src/components/MemorialRecord.astro`; `apps/public/src/pages/in-memoriam.astro`] — not a checklist-13 (a)–(d) breach. — deferred to the accessibility audit the story already feeds. Trigger: roster Row 74 (j) (the real-device / screen-reader leg).

**Dismissed (11):** Blind 2 (non-`KmsOutageError` decrypt failures cached as empty — `withKmsOutageClassification` classes every non-INVALID_ARGUMENT KMS failure as an outage); Blind 4 (cache lag after a finding — `Cache-Control: public, max-age=60, s-maxage=300` is AC4's text, the sibling posture, and no edge exists in this repo yet); Blind 8 (unconsumed non-OK body — the sibling fetchers' shape, bodies are tiny JSON); Blind 10 (the 429 reusing the outage words — CR1-P1's own decision); Blind 11 / 12 (brittle assertion style); Blind 13 (the allow-list names both `PublicInMemoriam*` keys exactly); Blind 14 (strict `=== '1'` flag parse — the `MEMORIAL_AUTHORSHIP_ENABLED` shape; the unset-default leg is CR2-P1); Blind 15 (English fallback title only when the passport row is missing — not reachable in a provisioned Pariwar); Edge 5 (matrix-gating in the API payload — the same pattern as `/sahyog`, ruled by the matrix, the page is the render authority); Auditor 7 (`TOUCHED` twin — intent met); Auditor 8 (the AC12 test carries the provisioned-nobody byte compare); Auditor 9 (a `delisted` workplace is shown — recorded as deliberate in the `DECEASED_WORKPLACE_NAME` doc-block); Auditor 10 folded into CR2-P9.

**Code review round 3 — 2026-12-24, reviewed the UNCOMMITTED round-2 patch set against `baeeee8aa` (11 files + 1 new, 487 diff lines).**
All three layers completed (Blind Hunter 14, Edge Case Hunter 5, Acceptance Auditor 6; 25 raw → merged). Final triage: **0 decision-needed, 9 patch, 1 defer, 11 dismissed**.
No AC or ratified decision is contradicted (the Auditor: P5 and P6 respect IM10 and `2026-08-21-144` cl.5; no copy key changed). Panel-template §0 applied: every item is "the code / test / record should do X", no Panel question.

- [x] [Review][Patch] **CR3-P1 (low): P5 leaves a blank dead end at the page horizon.** [`apps/public/src/lib/in-memoriam-render.ts:122-129`; `in-memoriam.astro:158`] — at page 200 with `{ items: [], hasMore: true }`: `canGoForward` is false (no Next), `pastEnd` is false (`!hasMore`), `continues` is true (no empty line) ⇒ the visitor sees the heading, intro, filter and a Previous link with no statement. Before CR2-P5 page 200 showed the past-end notice. Fix: `continues` is `canGoForward` (there IS a Next link to carry on to); `pastEnd` requires `!continues`; add the horizon leg (page 199 ⇒ continues + Next; page 200 ⇒ past end). Source: Edge Case Hunter + Blind Hunter + Acceptance Auditor.
- [x] [Review][Patch] **CR3-P2 (low): With the name hidden by the matrix, `continues` and the Next link still draw from the unfiltered API answer.** [`apps/public/src/pages/in-memoriam.astro:118,158,174`; `in-memoriam-render.ts`] — `entries` is forced to `[]` at page level when `deceased_member_name` is hidden, but `hasMore` still drives `continues` (the one empty line is dropped) and `nextHref` (a blank page that advertises more — the "ONE answer, discloses none" rule, IM10). Fix: `buildInMemoriamView` takes a `nameVisible` flag (default true); `false` ⇒ the view is built from `{ items: [], hasMore: false }` — exactly the empty roll — and the page passes `show.name`. Unit leg: name hidden + `hasMore: true` ⇒ no `continues`, no `nextHref`, `entries: []`. Source: Edge Case Hunter.
- [x] [Review][Patch] **CR3-P3 (low): The two KMS-outage legs assert only `500` and the absence of names.** [`apps/api/tests/integration/public-pages/in-memoriam.spec.ts`, CR2-P3 legs] — any throw would give a 500 with no names; `not.toBe(EMPTY)` cannot fail after `toBe(500)`. Assert the spy WAS consumed (`toHaveBeenCalled`), the body has no `items` key, and drop the vacuous line. Source: Edge Case Hunter + Blind Hunter. (The call-order worry for the date leg is DISMISSED: the per-envelope control uses the same `failTheSecond` mechanism and proves call 2 is the date — name stays, date absent.)
- [x] [Review][Patch] **CR3-P4 (low): The unit partition leg proves less than its title.** [`apps/api/tests/unit/directory-abuse-rules.test.ts`, CR2-P4 leg] — every surface restarts at `at = i * 10`, so time runs backwards across surfaces, and only "each surface has a line" is asserted. Extend the existing "two SURFACES on one IP do NOT share a counter window" shape with `in-memoriam` as a third surface (40 pages on the directory, then 3 pages on the roll ⇒ nothing fired), and give the dedupe leg forward offsets. Add the "rate rule did not fire" assertion the directory twin has to the route leg. Source: Blind Hunter + Acceptance Auditor.
- [x] [Review][Patch] **CR3-P5 (low): P6's fetcher legs.** [`apps/public/tests/in-memoriam-client.test.ts`] — CR2-P6 asked for `0`, `00` AND a 5-digit leg; no accepted 5-digit value (`99999`) is exercised (`999999999` is 9 digits and rejected), and the header loop stops at the first failing value. Add `99999` ⇒ 99999, `' 7 '` ⇒ 7, `'07'` ⇒ 7, and make the header cases `it.each`. Source: Acceptance Auditor + Blind Hunter + Edge Case Hunter.
- [x] [Review][Patch] **CR3-P6 (low): The `role="list"` assertions depend on attribute order.** [`apps/public/tests/integration/public-pages/in-memoriam-render.spec.ts`] — `class=…[^>]*role=` fails on a reorder with no behaviour change. Use lookaheads on the same `<ul` tag. Source: Blind Hunter.
- [x] [Review][Patch] **CR3-P7 (info): Stale comments after P6 / P8.** [`apps/public/tests/a11y/routes.ts` MEMORIAM header; `apps/public/src/lib/in-memoriam.server.ts` doc comments] — the header lists "the hidden `lang` input" among scanned states while `UNSCANNED_STATES` says it is not scanned; the fetcher's two doc comments still say "whole seconds; anything else ⇒ 60" although `0` now also ⇒ 60. Reword. Source: Acceptance Auditor.
- [x] [Review][Patch] **CR3-P8 (low): The "which review wins" case is untested.** [`packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts`, CR2-P2 legs] — the realistic pair is an OLDER accepted review superseded by a NEWER live accepted review on the same upload; the newer date must be the one carried. Without it a mutant that drops `superseded_at IS NULL` can be masked by `LIMIT 1` order. Add the pair (two dates), assert the newer. Source: Blind Hunter.
- [x] [Review][Patch] **CR3-P9 (medium, records): Round 2 left no Debug Log, Completion Notes or File List entry.** [story `Dev Agent Record`] — round 1 had all three; the new file `apps/api/tests/unit/in-memoriam-config.test.ts` and the other round-2 files are not in the File List, and the mutants named in the v1.9 row (P1 `!== '0'` RED on 7 legs; P3 both `throw err`; P4 surface; P6; P7; P2 two conjuncts; P5 pre-fix source) cannot be re-derived from the records. Add them (checklist 10, closure honesty). The ledger line is taken at the records commit. Source: Acceptance Auditor.

- [x] [Review][Defer] **CR3-W1: `Retry-After` has no magnitude cap.** [`apps/public/src/lib/in-memoriam.server.ts` `retryAfterSecondsOf`] — a 5-digit value (≤ 99999 s ≈ 27.8 h) is echoed on the page's own 429. — deferred: pre-existing design from CR1-P1 (the API's own hint is passed through, 1–5 digits), the API's real windows are minutes, and a cap is a number someone must choose. Trigger: Row 17 go-live.

**Dismissed (11):** Blind 2 (a page with `hasMore` and nothing nameable renders a different DOM from "nobody listed" — the alternative is the false line "No names are listed here"; discloses no person and no count; accepted by the Auditor); Blind 4 / Edge 5 (the `n === 2` call order — the per-envelope control uses the same mechanism and proves call 2 is the date); Blind 5 (`mockRejectedValueOnce` under concurrency — the assertions hold either way); Blind 7 (`x-forwarded-for` — the directory twin does the same); Blind 9 (`continues` naming — nit); Blind 10 (the `UNSCANNED_STATES` entries are prose — the entries are accurate, the Auditor checked; the stale header is CR3-P7); Blind 11 (the retired-consent scan over whole shared files — the finding asked for it, a hit is loud, and a narrower region would be a worse fence); Blind 13 (the config test's cast env — a new required variable fails loudly, which is the point); Blind 14's `NOW + 60s` half (current upload is decided by the document key, not time); Edge 3 → CR3-W1; Blind 6 duplicate of CR3-P5.

## Dev Notes

### Traps

1. **⛔ Never alias the BASE tables `pools` or `claims`** in the roll query — `NAME_PUBLICATION_AUTHORISED`, `DRIVE_CLOSED_AT` and
   `DECEASED_DISTRICT` all correlate by bare name; an alias silently breaks them (the predicate then reads FALSE for everyone — a green,
   empty roll). ⭐ A DERIVED table over the unaliased join (IM1's shape) is fine: its alias names the derived table, ⛔ not the base tables.
   ⚠ Any SECOND `claims` / `pools` inside a nested fragment MUST carry its own alias, or it shadows the outer one and the comparison becomes a
   tautology ([[project_epic6_drizzle_correlated_subquery_bug]]); only the outer pair stays bare. (IM2's fragment reads the steps table
   alone, so it needs ⛔ no second `claims`.)
2. **The predicate's coupling to `member-terms.handlers.ts`** (`consentArtifactRef: tcVersionId`): if that writer changes, the roll empties
   silently. Don't touch it; know it.
3. **Day-one empty is CORRECT.** Every parity / presence test must seed the clause pin itself; a suite that never pins proves nothing
   (footgun #12 — vacuous green).
4. **Overlay ≠ deceased** (PREMISE 1). ⛔ Never "simplify" AC1 to `evaluateAccountOverlay` / `listAccountFrozenMemberIds`
   (`listAccountFrozenMemberIds` cannot even list a cohort without an explicit member list).
5. **⛔ No link to the Sahyog Vivran page** — it would publish every unguessable token (11b.10).
6. **`sahyogDrive` lacks the `[anonymized]` sentinel check; `sahyogVivran` has it.** Copy the latter. (Erasure is refused while a death
   report stands — `member/rtbf-legality.ts` — so it is near-unreachable; keep the check anyway.)
7. **The four response states must be byte-distinguishable only where 11b.1 allows** — empty-by-switch, empty-by-env, empty-by-inert and
   empty-by-nobody are ONE body; 503 is ⛔ never "empty".
8. **Copy and comments are scanned** — the support-category gate fails on *"post-death"* even in a comment; the microcopy gate scans
   comments and test ids too ([[project_microcopy_gate_scans_admin_code]] — the same family).
9. **`vitest -t` is a regex** — a `(` in a test name skips everything with rc 0 ([[project_vitest_t_filter_regex_false_green]]).
10. **Dates in tests:** read `today` from the DB ([[project_ist_vs_utc_test_date_window]]); `DECEASED_DISTRICT(now)` is frozen at the
    drive's LATEST close/settle event for a closed/settled drive and is "as at `now`" for a live one — seed postings before the instant
    each leg means. IM2 compares the finding's `acted_at` with the drive's `claims.created_at` — seed BOTH explicitly, ⛔ never by insert order.
11. **⛔ Never the literal `'member_found_innocent'` or `CLAIM_NOMINEE_FINDING_KINDS`** in the new fragment or its tests — the N1 fence
    (`erasure-and-death-report-fence.test.ts`) pins them to named files; key on `claim_fraud_investigation_steps.step`.
12. **A green roll test proves nothing about production reach** — ⛔ no producer opens a drive (PREMISE 5); the legs seed the state.

### Architecture compliance

Public pages read through `apps/api/src/modules/public-pages/` over HTTP; `apps/public` never touches KMS or the DB. Domain owns the SQL;
contracts own the wire (`.strict()`); the domain ⛔ never calls a contracts helper ([[project_contracts_domain_bundle_boundary]]).
`cache_policy` is per-surface and declared, never inferred. Death is ⛔ never read from `members.state`.

### Library / framework

Astro (as `apps/public` pins it), Fastify routes with `limits.search`, Drizzle `sql` fragments, Zod `.strict()`. ⛔ No new dependency
expected; ⛔ no `@twt/ui` component (headless presenters only, and none is needed for a two-field entry).

### File structure (NEW / UPDATE — verify each path at Task 0.1)

- NEW: `packages/contracts/src/public-pages/in-memoriam.ts` · `apps/public/src/pages/in-memoriam.astro` ·
  `apps/public/src/components/MemorialRecord.astro` · `apps/public/src/lib/{in-memoriam.server.ts,in-memoriam-render.ts}` ·
  `packages/i18n/locales/{hi,en}/in-memoriam.json` · tests beside each · the routing note.
- UPDATE: `packages/domain/src/pool/public-read.ts` (`listInMemoriamRoll` + IM2's fragment) ·
  `apps/api/src/modules/public-pages/{handlers,routes,abuse-rules}.ts` + `directory-abuse-rules.yaml` · `apps/api/src/config.ts` ·
  `apps/api/tests/integration/{login-wall.spec.ts,_setup.ts}` · `packages/contracts/src/public-pages/index.ts` ·
  `packages/contracts/public-pages/public-vs-private-matrix.yaml` · `packages/contracts/src/public-pages/matrix.ts` (one exception pair + a
  dated line) · `packages/contracts/tests/public-pages.test.ts` (exact lists) · the OpenAPI output · `packages/i18n/src/catalog.ts` ·
  `microcopy.yaml` · `apps/public/tests/a11y/{routes.ts,stub-api.ts}` · `apps/public/tests/web-audit/web-audit.pw.ts` · `friction-budget.md`
  · the four re-planted tests · `memorial-retired-consent-values.test.ts` (roots + `SCANNED_EXTENSIONS`) · dated comment lines in
  `FamilyMemorial.astro`, `sahyog-vivran-render.ts`, `[driveToken].astro`.
- `sahyogDrivePredicate` IS touched — ONE conjunct, `-625` Q4 A (AC15). ⛔ NOT touched: `NAME_PUBLICATION_AUTHORISED`'s body · `member-terms.handlers.ts` · `overlay.ts` ·
  `directory-read.ts` · the 11b.3/11b.9 surfaces' behaviour.

### Testing standards

Live-DB domain legs (`packages/domain/tests/integration/`, the `seedTcVersion` / `seedPinnedClause` helpers); API integration legs
(`apps/api/tests/integration/public-pages/`, `_fixture.ts`); `apps/public` unit tests + the built-server render spec (`skipIf(!DATABASE_URL)`
— it RUNS in `integration-tests`); every absence assertion preceded by a presence control; a mutation per load-bearing leg, named in the
Debug Log; test DDL via a `pg_temp` clone only ([[project_test_only_ddl_use_pg_temp_clone]]).

### COST (footgun 18 — BUILT? / SCOPE? / COST?)

- **KMS:** ≤ 2 decrypts (name + death date) + 2 `decryptDek` audit lines per listed entry per uncached page (≤ 100); `audit/write.ts`'s deployment-wide
  advisory lock SERIALISES them — the edge cache (`s-maxage=300`) is what bounds it; a district filter mints a new key per value.
- **SQL:** two correlated predicates (basis, IM2's no-later-finding) + the district fragment, evaluated over EVERY candidate pool of the
  Pariwar before `DISTINCT ON`, ORDER BY and LIMIT/OFFSET — bounded by the Pariwar's drive count, ⛔ not the page size (offset paging adds the
  skipped rows; the 200-page horizon caps it). The edge cache bounds the rate.
- **Withdrawal latency:** the switch takes effect at the edge only after `s-maxage=300` per page per PoP (inherited, C-5 (i)).

### Previous story intelligence (11b.9, 11b.1, 11b.14, 11b.5, 11b.4a, 11b.8, 11b.5c — all done)

11b.9: one predicate, ⛔ never copied; D5 builds 11b.6 on the new basis from the start; the inert state is logged, ⛔ never returned. 11b.1:
refuse-don't-clamp paging, no bulk export, the five remembrance bans, name search deferred for want of a substrate. 11b.14: widening a
public list touches five sites, two invisible to typecheck. 11b.5 / 11b.4a: Astro components with static inline token styles; inert
Tailwind; `noExternal`; render specs build and spawn the server. 11b.8: `renders: true` ⇒ a scan case per branch; Rows 73/74 are go-live
legs. 11b.5c: the governance-before-code shape this file mirrors.

### Git intelligence (last 5 commits on `main`)

`2962f5d28`, `64ee81109`, `d807307e5`, `3aea962f4`, `a6d0eb2b9` — all Story 3.19b records (home fee cards hidden while a death report
stands; the claim module's death-report predicate CALLED, never re-typed — the same discipline IM1 needs: `NAME_PUBLICATION_AUTHORISED` called, ⛔ never re-typed). ⛔ No change to the public
pages since 11b.22.

### References

`-160` cl.3/4/6/7 (+ cl.11, author-commit) · `-162` cl.1/2/5 · `2026-08-24-155` cl.3 · `-159` D3 · `-173` (d) · `-416` §2 · `-420` MV1 ·
`-428` Not covered · `-431` §4 · `-154` cl.2 (⛔ no block (iii)) · `-145` RD3 / `-146` · `-477` Q7 A · `-620` · `-623` Q1 B (6.22d branch) ·
`-223` · `-615` AC11 · `-616` item 2 · the 11b.4 routing note E2 · sprint rows `6-22c` / `6-22f` · the matrix YAML `sahyog-drive.deceased_member_name` `scope:` · epics.md `### Story 11b.6` (all dated blocks) · PRD FR-78 (`planning-artifacts/prds/prd-TWT-2026-05-22/prd.md`; *"First-name +
last-initial + school + district + designation. Respectful framing."* — ⛔ no dates) · roster Rows 17 (carry 4), 73 (f), 74 (j) ·
`deferred-work.md` 11b.4a item (9), the 11b.5 section header, the 11b.1 section item (j), 11b.3's "FOUR PRODUCERS" item, the Story 0.9
grief-grammar carry-over · `trustee-panel-routing-note-TEMPLATE.md`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 11b.6`, 2026-12-24.

### Debug Log References

- **Task 0.1 (2026-12-24, at `d3efb3c11`; `origin/main` = `2962f5d28`, unmoved):** STOP 1 clean (⛔ no listed path changed on
  `origin/main`). STOP 2 clean on `origin/main` (0 matching `+` lines); the 6.22d branch's new entries (`-622`…`-624`) touch ⛔ none of
  who-is-listed / name form / dates / basis; its one new routing note (`…-2026-12-23-6-22d-member-ban.md`) names ⛔ neither In Memoriam,
  11b.6 nor `/sahyog`. STOP 3: the four expected hits (definition + three comments), ⛔ no writer. STOP 4: only the retired enum value
  and comments. STOP 5: ⛔ no change to `matrix.ts`. STOP 6: the 6.22d branch changes ⛔ none of `pool/`, `death-report.ts`,
  `overlay.ts`, `public-pages/`; it edits only the DOC-BLOCK of `claim_fraud_investigation_steps.ts` (`FRAUD_INVESTIGATION_STEPS` stays
  `['flagged','found_innocent','found_guilty']`) ⇒ IM2 unaffected. STOP 7: ⛔ no producer of `pool.opened_for_contributions` /
  `pool.closed` / `pool.settled`. Traces re-confirmed (⛔ no code moved since validate). Test tree `in-memoriam`: the four named files +
  `apps/public/tests/integration/public-pages/scrape-test.spec.ts` (named) — and `_bmad-output/test-artifacts/atdd-scaffolds/asr-08-pii-scrape-gate.spec.ts`
  (a scaffold outside every test root; ⛔ not run). Numbers: next decision id `-625`; ledger letters held `a`,`b`,`c`,`h`,`i` ⇒ next `j`.
  Niyamavali sha256 unchanged (`f9174635…` / `dfe81796…`).

- **dev-story start (2026-12-24): REBASE onto `origin/main` `3c00f3619`** (Story 6.22d landed, 43 commits; STOP 1 over the move: only
  `inventory-roster.md` (Row 75), `friction-budget.md` (the 6.22d block) and `common.json` (6.22d keys) changed — ⛔ none of this
  story's surfaces; STOP 2: 0 new decision lines name In Memoriam). Backup `backup/11b-6-pre-rebase-2026-12-24` = `c0026d5cb`.
  ⚠ The first attempt put the `-625` dated line INTO 6.22d's `-622` entry (git matched the `---` separator context) — reset to the
  backup and redone with each commit's `.decision-log.md` rebuilt as its own entries over `main`'s. Verified: per-commit numstat
  identical; every changed file's `+`/`-` lines identical; the `-625` / `-626` entries byte-identical; `main`'s entries untouched;
  YAML parses (350 rows). **SHA map — the SHAs cited above (and in the ledger, the routing notes' records and `-625` / `-626`)
  are the PRE-rebase ones; read them through this table:**

  | Pre-rebase | On `3c00f3619` | Commit |
  |---|---|---|
  | `d3efb3c11` | `c4427cb3e` | story CREATED and VALIDATED (v1.1) |
  | `c28edcb04` | `2ff4c3b8d` | the Panel routing note |
  | `1bd7fced7` | `e1c2f14a4` | Task 0.1–0.3 records |
  | `2f4c6a512` | `331b41ac4` | note SENT |
  | `f1237a621` | `7cf9a8b0a` | Decision `-625` |
  | `a87d73c3b` | `f26de27e2` | `-625` dated line |
  | `998484ab9` | `57b4d3e7f` | the follow-up note |
  | `22bf000b4` | `a38b05e8a` | Task 0.5 records |
  | `5bd0c6903` | `a6a940540` | follow-up SENT |
  | `6a8ea260a` | `95a59ac1b` | Decision `-626` |
  | `2e777dba3` | `c71ed8339` | `-626` dated line |
  | `b9f4bb80f` | `ad73cc2f4` | Task 0.6 records |
  | `c0026d5cb` | `3c58b5390` | AC7 designation field |

- **Task 2 (2026-12-24, `a68ef618d`) — domain read + AC15 + AC16 domain halves.** `listInMemoriamRoll` and three fragments in
  `pool/public-read.ts` (`NO_LATER_ALIVE_FINDING`, `NO_FINDING_ON_DRIVE_CLAIM`, `DECEASED_WORKPLACE_NAME`) + `ALIVE_FINDING_STEPS`;
  the certificate-date fragment `ACCEPTED_CERTIFICATE_DATE_CIPHERTEXT` lives in a NEW `claim/public-certificate-date.ts`
  because the `pool-support-category-invariant` gate fails on the category token anywhere under `pool/` (comments included).
  Live (fresh `postgres:16.16-alpine`, 243 migrations, port 5442): `in-memoriam-roll.spec` 27/27. **Mutants (each RED, then
  restored):** M1 drop `NO_LATER_ALIVE_FINDING` (4 legs) · M2 drop the `acted_at` bound (the inclusion leg) · M3 drop the basis
  (5 legs) · M4 `/sahyog` without the conjunct (2) · M5 Sahyog Vivran without it (2) · M6 inner-join the workplace (1) · M7 keep
  the latest drive (1) · M8 `hasMore` from a full page (1). Existing pool + memorial suites 46 files / 754 green.
  ⚠ **Deviation (named):** the district filter runs on the OUTER level over the district the entry SHOWS (IM1 put it in the
  inner WHERE) — with two drives for one member, the inner placement could match a district the kept drive does not show.
  ⚠ The name ciphertext is LEFT-joined and the API leaves an entry with no profile out (one place decides "left out").
  ⚠ `sahyog-totals.ts` (11b.7's Pariwar counts) is ⛔ not touched: it counts every pool in every state by design and is ⛔ not
  a listing; ⛔ no existing spec pinned the old `/sahyog` / Sahyog Vivran predicates (46 files green after the change).
- **Task 3 (`969db30f1`) — contract.** `PublicInMemoriamQuery` / `Entry` / `Response`; `workplace-never-public.test.ts`
  narrowed BY RULING to an exact allow-list. Contracts 114 / 2046. OpenAPI re-emitted at Task 4: ⛔ no diff — the public-pages
  routes are not registered in the contracts OpenAPI registry (the `/sahyog` precedent); determinism check passed.
- **Task 4 (`108460176`) — API.** ⚠ **Deviation (named):** `IN_MEMORIAM_ENABLED` is checked BEFORE the transaction opens
  (Task 4 wrote "switch → env"); both answer the same body, so ⛔ nothing a caller can see changes, and an off roll costs ⛔ no
  read. `in-memoriam.spec` 10/10. **Mutants RED:** A1 no hold · A2 no sentinel check · A3 the full date on the wire · A4 no
  inert log · A5 a literal `full_name` · A6 no switch · P1 the photo read and P2 the page read without the conjunct (the AC16
  leg added to `sahyog-vivran-memorial-photo.spec.ts`). `rate-limit-key.spec`'s exact registration count 4 → 5 (footgun #90 (b)).
- **Task 5 (`b2abbb95c`) — copy.** Two keys beyond the four approved at Task 0.2 were needed for the 503 state (the drive
  page's outage words name drives): `outage.title` / `outage.body`, **approved by BigDev 2026-12-24 (AskUserQuestion):
  *"Approve as drafted (Recommended)"*.** Reused, ⛔ copied: `sahyog-drive` `filter.submit`, `pagination.*`,
  `rejected.title` / `rejected.body`, `past_end.title` (its `past_end.body` names drives — ⛔ used).
- **Tasks 6 + 7 (`8325ef6af`, ONE commit — the route-coverage leg fails on whichever of page / declaration lands alone).**
  ⚠ The fetcher validates with `PublicInMemoriamResponse.safeParse` — ⛔ no hand-typed literal guard (11b.14 Trap 6).
  ⚠ The page asks the matrix for every field and each verdict gates its own prop (mutant B4 SURVIVED the first source leg,
  which only pinned the call; tightened, then RED). The re-planted negative controls moved to `tribute-wall` (a surface ⛔ no
  story plans) with presence halves; each proven RED by pointing it back at the now-declared `in-memoriam` / allowlisting the
  synthetic pair. ⚠ The pii-scrape gate reads the page's FIRST `Cache-Control` — the cacheable branch is written first
  (`/sahyog`'s shape). Built-server `in-memoriam-render.spec` 7/7; apps/public unit 42 / 884; `pii:check` passed.
- **Task 8 (`33817020c`) — instruments.** `a11y-axe` local: 232 scans, 24 of them `/in-memoriam` (6 states × 2 languages × 2
  widths), 0 violations. `web-audit.pw.ts` page list gains the route — ⛔ NOT RUN (it writes go-live evidence; Rows 73 (f) /
  74 (j) stay OPEN). Friction-budget gate passed (AC-4: the 11b.6 disposition recorded).
- **Gates at review (2026-12-24, tip `33817020c`):** `ci:local` **PASSED 44/44** on a FRESH `postgres:16.16-alpine` (port 5443,
  243 migrations, its own container; `DATABASE_URL` on the command) — local, ⛔ GitHub; the new DB specs skip in the static
  `test` job by design and RAN in `integration-tests` (domain 27, api 10 + the photo spec 11, the built-server render 7).
  `microcopy:test` 16 / 453 and `microcopy:check` passed; `pii:check` passed; `contracts:check-openapi-determinism` passed;
  `a11y-axe` green inside the run. ⛔ Not pushed; GitHub `ci.yml` not run.

- **SECOND REBASE (2026-12-24, BigDev: *"rebase it"*) onto `origin/main` `8c84557cb`** (6.22d's landing records + Decision `-629`;
  `3c00f3619..8c84557cb` touched ⛔ no code — `.decision-log.md`, the 6.22d story, `sprint-status.yaml`, `inventory-roster.md`).
  Backup `backup/11b-6-pre-rebase-2-2026-12-24` = `80bab43f9`. Same method as the first rebase (each commit's `.decision-log.md`
  rebuilt as its own entries `-625`/`-626`/`-627` over `main`'s; rerere off); two ledger-prepend conflicts, `inventory-roster.md`
  merged clean. Verified: 22 → 22 commits, subjects and per-commit numstat identical, every changed file's `+`/`-` lines identical,
  the three entries byte-identical, `main`'s entries (`-629` down) untouched, YAML 350 rows (row `review`). ⛔ No code moved on
  `main`, so the code and its test results are unchanged (`ci:local` 44/44 stands for this content; ⛔ not re-run on the new base).
  Decision ids: `-627` (ours) sits above `main`'s `-629` in the newest-first log — ids are unique on every ref (`-628` is 13.6's
  branch). **SHA map — every SHA cited above for this story (Debug Log, Completion Notes, Change Log, ledger lines `2026-12-24i`…`y`)
  is PRE-this-rebase; the first map (further up) maps the earliest ones to the middle column of this one:**

  | Before (on `3c00f3619`) | On `8c84557cb` | Commit |
  |---|---|---|
  | `c4427cb3e` | `5b48a3f4a` | records(11b.6): story CREATED and VALIDATED (v1. |
  | `2ff4c3b8d` | `feeef4da9` | governance(11b.6): Trustee Panel routing note - |
  | `e1c2f14a4` | `26c7a0adb` | records(11b.6): Task 0.1-0.3 - preflight clean, |
  | `331b41ac4` | `5f5f132ad` | records(11b.6): Panel note SENT 2026-12-24 (BigD |
  | `7cf9a8b0a` | `3eb96d9da` | governance(trustee): Decision 2026-12-24-625 - S |
  | `f26de27e2` | `653f991e4` | governance(author): Decision 2026-12-24-625 date |
  | `57b4d3e7f` | `9a8ef8522` | governance(11b.6): Trustee Panel follow-up note |
  | `a38b05e8a` | `ced8f58c2` | records(11b.6): Task 0.5 - story re-cut to Decis |
  | `a6a940540` | `c4e28722f` | records(11b.6): follow-up Panel note SENT 2026-1 |
  | `95a59ac1b` | `23b0d3755` | governance(trustee): Decision 2026-12-24-626 - S |
  | `c71ed8339` | `d349ea6cf` | governance(author): Decision 2026-12-24-626 date |
  | `ad73cc2f4` | `431c735f8` | records(11b.6): Task 0.6 RULED (-626) - row 3-20 |
  | `3c58b5390` | `72c2f4682` | records(11b.6): AC7 names the designation field |
  | `be4bc0ae2` | `d1b91ef23` | governance(author): Decision 2026-12-24-627 - St |
  | `9ab73ac37` | `6b94d7bd7` | records(11b.6): dev-story started - branch rebas |
  | `a68ef618d` | `9700fbedc` | feat(11b.6): Task 2 - the In Memoriam roll's dom |
  | `969db30f1` | `8d89007a8` | feat(11b.6): Task 3 - the In Memoriam contract ( |
  | `108460176` | `978c84ed8` | feat(11b.6): Task 4 - the In Memoriam API route |
  | `b2abbb95c` | `f4dafa871` | feat(11b.6): Task 5 - the in-memoriam copy names |
  | `8325ef6af` | `2c6823784` | feat(11b.6): Tasks 6 + 7 - the /in-memoriam page |
  | `33817020c` | `81b01a0bb` | test(11b.6): Task 8 - the instruments (AC11): a1 |
  | `80bab43f9` | `152847d34` | records(11b.6): dev-story complete - row in-prog |

- **Review round 1 follow-ups (2026-12-24, `bmad-dev-story 11b.6`, review continuation; base `6bbe5a97c`).** One commit per
  finding; every new leg proven RED by restoring the pre-fix code or a named mutant, then restored (`cmp`-checked).
  · **CR1-P1 `df911ca3b`** — `fetchInMemoriam`: 400 ⇒ `rejected`; 429 ⇒ `throttled` + `retryAfterSeconds` (the upstream
    `Retry-After` as 1–5 digits, else 60); any other 4xx ⇒ `bad_response` (outage). The page answers 429 + that header +
    `no-store` + the outage words. NEW `apps/public/tests/in-memoriam-client.test.ts` (6); the built-server spec +3 (429, 403,
    the 400 presence control). Pre-fix fetcher + page restored ⇒ 5 legs RED.
  · **CR1-P2 `859bcb47f`** — the handler's district / workplace through `normalisePublicName` (⛔ `.trim()`). API spec +1 live
    leg (U+200B-only workplace absent; U+202E/U+2066 removed from district and workplace; a ZWJ school name byte-for-byte).
    RED pre-fix; a district-only mutant RED.
  · **CR1-P3 `d1895be13`** — NEW `packages/domain/tests/pool/in-memoriam-roll-source-fence.test.ts` (13): the roll's CLOSURE by
    the TS AST across relative imports (22 declarations today, through `claim/public-certificate-date.ts` and
    `claim/death-certificate-approval.ts`), comments removed by the parser + SQL `--` comments; forbidden: the `members`
    table, `member/overlay.ts` (its exports by name, its event strings, entering it). 8 planted reads caught, 3 non-reads
    clean. Scanner mutants RED: no cross-module walk (4), no SQL-comment strip (1), no parser strip (1).
  · **CR1-P4 `985e03df6`** — photo spec +3 legs through the PHOTO ROUTE and the PAGE: guilty on the own claim ⇒ unknown-token
    bytes/headers (members' app unchanged); innocent + guilty on two OTHER claims ⇒ still served, then the own claim hides
    it; a flag alone ⇒ still served. Mutants on `readPublicMemorialPhotoTarget` only: conjunct dropped (3 RED), member-keyed
    (the other-claim leg RED), `flagged` counted (the flag leg RED).
  · **CR1-P5 `dbcac9725`** — `seedListed` takes a Pariwar; +2 legs with a COMPLETE eligible roll in A and B (same district):
    each scoped read is exactly its own (and the district filter); with RLS bypassed each is still its own. Mutant (both
    explicit tenant predicates removed): the bypassed leg RED (other Pariwars' rows leak); the scoped leg stays green (RLS).
  · **CR1-P6 `19182530d`** — `formatMonthYear` sets the year with `setUTCFullYear`; year 0000 ⇒ `null` (`Intl` has no year 0 —
    it prints "1"). +1 leg; RED pre-fix (`March 1999`); the year-0 guard RED on its own mutant (`May 1`).
  · ⚠ Local runs of the built-server spec need `?sslmode=disable` on `DATABASE_URL` (production mode turns SSL on) and run
    outside the sandbox (`EPERM` otherwise — the review's note).
  · **Gate:** `ci:local` **PASSED 44/44 on the first attempt** at `19182530d` on a FRESH `postgres:16.16-alpine` (port 5443,
    its own container `twt-11b6-ci-pg`); `integration-tests` ran domain roll 29, API In Memoriam 11 + photo 14, the built-server
    render 10; `a11y-axe` green. Local, ⛔ GitHub; ⛔ not pushed. `afbec5426` (records only, `deferred-work.md`) follows it.

  · **Review round 2 (2026-12-24, working tree, ⛔ not committed).** Story DB: the story's own `postgres` container, port 5442
    (`DATABASE_URL=postgres://twt_dev_app:devpass@localhost:5442/twt_dev`; the built-server spec needs `?sslmode=disable`).
    · **CR2-P1** NEW `apps/api/tests/unit/in-memoriam-config.test.ts` (9 legs: `'1'` ⇒ on; unset, `''`, `'0'`, `true`, `TRUE`, `yes`,
      `' 1'`, `'1 '` ⇒ off). Mutant `=== '1'` → `!== '0'` ⇒ **7 legs RED** (unset, `''`, `true`, `TRUE`, `yes`, `' 1'`, `'1 '`; `'0'` stays green).
    · **CR2-P2** domain roll spec +2: a SUPERSEDED accepted review; an accepted review of an OLDER upload after a re-upload — each beside
      a live / current-upload control on the same page. Mutants on `public-certificate-date.ts`: `superseded_at IS NULL` dropped ⇒ the
      superseded leg RED; the `upload_id =` conjunct dropped ⇒ the re-upload leg RED.
    · **CR2-P3** API spec +2: a KMS outage (gRPC 14) on the NAME decrypt and on the DATE decrypt ⇒ 500, each beside a code-3
      (`INVALID_ARGUMENT`) per-envelope control (entry left out / date left out, 200). Mutants on `handlers.ts`: either `throw err`
      for `KmsOutageError` replaced by `if (false)` ⇒ that leg RED.
    · **CR2-P4** API spec +1 (a deep page emits `directory.abuse_suspected` with the locator `in-memoriam:deep_page_access:p90:l…`, ⛔ the
      directory / drive prefixes; a first page emits nothing) and a unit leg. Mutant `surface: 'member-directory'` in the handler ⇒ the
      route leg RED.
    · **CR2-P5** `InMemoriamView.continues`; the empty line and the past-end notice need `!continues`. Unit +1, built-server +1. Both RED
      with the pre-fix source (restored from a copy — ⚠ a `git checkout` of a mutated file ALSO reverts the uncommitted fix; this run
      lost the P5 source edit that way once and re-applied it, then re-ran every leg).
    · **CR2-P6** `retryAfterSecondsOf`: `0` / `00` ⇒ the 60 s default. Mutant (echo `0`) ⇒ the junk-value leg RED.
    · **CR2-P7** `handlers.ts` / `routes.ts` added to the retired-consent scan; a planted `in_memoriam_listing` in `routes.ts` ⇒ 2 legs RED
      (the scan and its teeth leg); restored.
    · **CR2-P8** `role="list"` on both lists + a built-server assertion; three states in `UNSCANNED_STATES`. **CR2-P9** Task 2 text.
  · **Review round 3 (2026-12-24, working tree, ⛔ not committed)** — the round-2 patches reviewed (three layers), nine patches:
    · **CR3-P1** `continues` is "a Next link exists" (`hasMore` and page < the horizon); `pastEnd` needs `!continues`. Unit +1 (page 199
      ⇒ continues + Next; page 200 ⇒ the past-end notice). Mutant (`continues: data.hasMore`) ⇒ RED.
    · **CR3-P2** `buildInMemoriamView(…, nameVisible = true)`: a hidden name is the EMPTY roll (`{ items: [], hasMore: false }`), the page
      passes `visibilityOf('in-memoriam', 'deceased_member_name', 'public').visible`. Unit +1 (page 1 and 2; `toEqual` the empty-roll view
      beside a name-visible presence control). Mutant (flag ignored) ⇒ RED.
    · **CR3-P3** both KMS-outage legs now assert the spy was consumed (`toHaveBeenCalled` / `failedAt === 2`) and the body has no `items`;
      the vacuous `not.toBe(EMPTY)` is gone. Mutants re-run in round 2's list ⇒ still RED.
    · **CR3-P4** the unit partition legs rewritten: the 40-directory-then-3-roll-pages counter leg, and a three-surface dedupe leg with
      the clock moving FORWARD across surfaces; the route leg asserts `rapid_pagination` did not fire. Mutants on `abuse-rules.ts`:
      the window key without the surface ⇒ the two dedupe legs RED; `in-memoriam` mapped onto `sahyog-drive`'s window ⇒ the new dedupe
      leg RED. ⚠ **The counter-window legs (the new 40-then-3 one AND the existing two-surface one it copies) stayed GREEN under the
      shared-window mutant** — they do not bite the partition on their own; the dedupe legs do. Recorded, ⛔ not fixed.
    · **CR3-P5** the `Retry-After` cases are `it.each` (10 values; `99999` ⇒ 99999, `' 7 '` and `'07'` ⇒ 7 are the accepted edges).
    · **CR3-P6** the `role="list"` assertions use lookaheads on one `<ul` tag (checked both ways in node).
    · **CR3-P7** the a11y header comment and the fetcher's two doc comments reworded. **CR3-P8** domain roll spec +1: an older superseded
      review and a newer live one on the same upload ⇒ the newer date; mutant (`superseded_at IS NULL` dropped) ⇒ this leg AND the
      round-2 superseded leg RED. **CR3-P9** this record.
  · **Gate (round 3, working tree):** `apps/public` 44 files / 915 tests; `apps/api` unit + `in-memoriam.spec` + `login-wall.spec`
    130 files / 1646 passed, 1 skipped; domain roll spec 32 / 32; `astro check` 0 errors; api + domain `tsc` clean; eslint clean on every
    touched file. ⛔ Full `ci:local` NOT re-run since `19182530d`; ⛔ nothing committed; ⛔ no ledger letter taken (taken at the records commit).

### Completion Notes List

- Story created by `bmad-create-story 11b.6` at `2962f5d28` — ultimate context engine analysis completed; comprehensive developer guide
  created. ⛔ No code, ⛔ no decision id taken, ⛔ no Panel note written.
- Validated 2026-12-24 (`bmad-create-story validate 11b.6`, v1.1) at the same baseline (an ancestor of HEAD; `origin/main` unmoved).
  BigDev chose IM2 (a), the time-ordered finding, and "apply all". Still ⛔ no code, no decision id, no Panel note.
- **Dev-story 2026-12-24 (Claude Opus 5.5):** Tasks 1–8 DONE; Task 9 (records at LANDING) open by its own text. Built: the
  In Memoriam roll end to end (domain read → contract → API route behind `IN_MEMORIAM_ENABLED` → `/in-memoriam` page →
  `<MemorialRecord>`), the matrix surface + two ruled Tier-1 pairs, `-625` Q4 A on `/sahyog`, `-626` F2 A on the Sahyog Vivran page
  and photo route. Every AC1 fail-closed leg has a presence control; every load-bearing leg was MUTATED and went RED (named in the
  Debug Log) — one leg (B4) survived its first mutant and was tightened.
- **BigDev's answers this session (verbatim):** `-625` (e) the widened line — *"One quiet line (Recommended)"* (in `-627`); the
  two outage keys — *"Approve as drafted (Recommended)"*.
- **Owed / carried, ⛔ done here:** the designation READ is row `3-20`'s (the field is absent for every entry until then — `-626`
  dated line); Rows 73 (f) / 74 (j) OPEN (go-live; `IN_MEMORIAM_ENABLED` stays off; `web-audit` not run); no navigation link
  (go-live); name search `11b.6-D2`; the other-Pariwar finding `11b.6-D3`. AC13's landing records (Row 17 carry (4), the
  deferred-work dispositions, `11b.6-D1` / `-D4` closed, the Niyamavali / UX owed amendments) are Task 9's.
- ⚠ **Landing note:** `origin/main` moved to `8c84557cb` during the build (6.22d landing records + `-629`). The branch needs a rebase
  before the fast-forward; `-627` is unique on every ref (`-628` is 13.6's branch, `-629` main's) — ⛔ renumber.

- **Review continuation 2026-12-24 (Claude Opus 5.5):** CR1-P1 – CR1-P6 resolved —
  ✅ Resolved review finding [medium]: CR1-P1 throttling distinct from an invalid query ·
  ✅ Resolved review finding [medium]: CR1-P2 visible-text normalisation of the details ·
  ✅ Resolved review finding [medium]: CR1-P3 AC1's forbidden-dependency source fence ·
  ✅ Resolved review finding [medium]: CR1-P4 the photo read's full AC16 matrix ·
  ✅ Resolved review finding [medium]: CR1-P5 two-Pariwar candidate isolation ·
  ✅ Resolved review finding [low]: CR1-P6 the supplied year preserved.
  Three runtime fixes (P1, P2, P6) and three proof-only items (P3, P4, P5 — tests only; the runtime code
  was already correct, as the review said). Recorded, ⛔ fixed: `11b.6-CR1-W1` / `-W2` (the same 429 fold in `/sahyog` and the
  Sahyog Vivran page — the latter's 404 carries an edge-cacheable header; inert, no edge). Task 9 stays open by its own text
  (landing only); the branch needs no rebase today (`origin/main` still `8c84557cb`).

- **Review continuation 2 / 3 2026-12-24 (Claude Sonnet 5.5):** round 2 — CR2-P1 – CR2-P9 resolved (test-bite gaps for the go-live flag, the
  "current accepted review" conjuncts, the KMS outage through the API, the abuse partition, the retired-consent scan's API roots;
  runtime changes: `continues` on an empty page with a roll behind it, `Retry-After: 0` ⇒ 60 s, `role="list"`); round 3 reviewed those
  patches — CR3-P1 – CR3-P9 resolved (the horizon dead end, a hidden name is the empty roll, stronger outage / partition / `Retry-After` /
  `role="list"` legs, comments, the newer-review-wins leg, this record). Recorded, ⛔ fixed: `11b.6-CR2-W1`…`W5`, `11b.6-CR3-W1`
  (`deferred-work.md`). ⚠ Recorded, ⛔ fixed: the counter-window legs of `directory-abuse-rules.test.ts` do not bite a shared window
  (the dedupe legs do) — pre-existing for the two older surfaces. Task 9 stays open by its own text; the row stays `review`;
  ⛔ nothing committed.

### File List

**Records:** `.decision-log.md` (`-625`, `-626`, `-627`) · the two routing notes · this story · `sprint-status.yaml` ·
`docs/launch-gate-inventory/inventory-roster.md` (Task 0.6).
**Domain:** NEW `packages/domain/src/claim/public-certificate-date.ts`, `packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts` ·
M `packages/domain/src/pool/public-read.ts`, `packages/domain/src/pool/sahyog-vivran-read.ts`, `packages/domain/src/memorial/public-read.ts`,
`packages/domain/src/schema/workplaces.ts` (dated line).
**Contracts:** NEW `packages/contracts/src/public-pages/in-memoriam.ts`, `packages/contracts/tests/public-pages-in-memoriam.test.ts` ·
M `packages/contracts/src/public-pages/{index,matrix}.ts`, `packages/contracts/public-pages/{public-vs-private-matrix,directory-abuse-rules}.yaml`,
`packages/contracts/tests/{public-pages,public-pages-matrix-schema,workplace-never-public}.test.ts`.
**API:** NEW `apps/api/tests/integration/public-pages/in-memoriam.spec.ts` · M `apps/api/src/config.ts`,
`apps/api/src/modules/public-pages/{handlers,routes,abuse-rules}.ts`, `apps/api/tests/integration/{_setup,login-wall.spec}.ts`,
`apps/api/tests/integration/public-pages/{rate-limit-key,sahyog-vivran-memorial-photo}.spec.ts`, `apps/api/tests/unit/memorial-retired-consent-values.test.ts`.
**Public:** NEW `apps/public/src/pages/in-memoriam.astro`, `apps/public/src/components/MemorialRecord.astro`,
`apps/public/src/lib/{in-memoriam-render,in-memoriam.server}.ts`, `apps/public/tests/{in-memoriam-render,in-memoriam-invariant,memorial-record-source}.test.ts`,
`apps/public/tests/integration/public-pages/in-memoriam-render.spec.ts` · M `apps/public/src/components/FamilyMemorial.astro`,
`apps/public/src/lib/sahyog-vivran-render.ts`, `apps/public/src/pages/sahyog-vivran/[driveToken].astro` (dated lines),
`apps/public/tests/{matrix.server,memorial-token-references}.test.ts`, `apps/public/tests/integration/public-pages/scrape-test.spec.ts`,
`apps/public/tests/a11y/{routes,stub-api,axe.pw}.ts`, `apps/public/tests/web-audit/web-audit.pw.ts`.
**Copy / gates:** NEW `packages/i18n/locales/{hi,en}/in-memoriam.json`, `scripts/microcopy/in-memoriam.test.ts` · M `packages/i18n/src/catalog.ts`,
`microcopy.yaml`, `friction-budget.md`.
**Review round 1 follow-ups (2026-12-24):** NEW `apps/public/tests/in-memoriam-client.test.ts`,
`packages/domain/tests/pool/in-memoriam-roll-source-fence.test.ts` · M `apps/public/src/lib/{in-memoriam.server,in-memoriam-render}.ts`,
`apps/public/src/pages/in-memoriam.astro`, `apps/public/tests/in-memoriam-render.test.ts`,
`apps/public/tests/integration/public-pages/in-memoriam-render.spec.ts`, `apps/api/src/modules/public-pages/handlers.ts`,
`apps/api/tests/integration/public-pages/{in-memoriam,sahyog-vivran-memorial-photo}.spec.ts`,
`packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts`, `_bmad-output/implementation-artifacts/deferred-work.md`.

**Review rounds 2 and 3 (2026-12-24, ⛔ uncommitted):** NEW `apps/api/tests/unit/in-memoriam-config.test.ts` · M `apps/public/src/lib/{in-memoriam-render,in-memoriam.server}.ts`,
`apps/public/src/pages/in-memoriam.astro`, `apps/public/tests/{in-memoriam-client,in-memoriam-render}.test.ts`,
`apps/public/tests/integration/public-pages/in-memoriam-render.spec.ts`, `apps/public/tests/a11y/routes.ts`,
`apps/api/tests/integration/public-pages/in-memoriam.spec.ts`, `apps/api/tests/unit/{directory-abuse-rules,memorial-retired-consent-values}.test.ts`,
`packages/domain/tests/integration/pool/in-memoriam-roll.spec.ts`, this story, `_bmad-output/implementation-artifacts/deferred-work.md`.

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-24 | 1.0 | Created (`bmad-create-story 11b.6`, baseline `2962f5d28`, worktree `.claude/worktrees/11b-6-in-memoriam-roll`). Three read-only traces (governance, code, prior stories + footguns #24–#92), key claims spot-checked by hand. Four premise corrections (overlay ≠ deceased; the predicate's `pools ⋈ claims` shape; no name-search substrate; no `tc_acceptance` revocation writer). IM1–IM11 proposed; IMP1–IMP3 (+IMP4) drafted for a Panel note at Task 0.3. Row `backlog` → `ready-for-dev`. |
| 2026-12-24 | 1.1 | Validated (`bmad-create-story validate 11b.6`; three read-only traces — code, governance, reachability — with the load-bearing findings re-checked by hand). **Who is listed:** IM2 rewritten — the "death report stands" leg (near-vacuous once a drive is visible, with a hole) and the member-keyed guilty leg (dropped a member who genuinely died after an earlier false report, 6.22d `icp.ts` / `-623` Q1 B) replaced by ONE time-ordered fragment on `claim_fraud_investigation_steps` — ⛔ no finding RECORDED (`acted_at`) at or after the drive's claim was filed (BigDev: IM2 (a); the `acted_at` form, ⛔ not the other claim's filing time, came from the pass's own re-review: a filing-time rule listed a member whose EARLIER claim was found alive later — re-confirm at Task 0.2); AC1 re-cut with inclusion legs; residual `11b.6-D3` (the same person's separate membership in another Pariwar). Paging: `hasMore` from a `limit + 1` look-ahead (⛔ no `total`). Trap 1: a nested second `claims` must be aliased. **PREMISE 5 added:** ⛔ no producer moves a pool into a visible state — both pages empty for a second reason; STOP 7. **IM11 REACHABLE** (traced; latent; points at `6-22c`); IMP1 re-worded (B = close, C = paid, D = filed; B/C costs corrected), IMP2 cites the matrix grounds rule and `-145` RD3, IMP3 the wider basis, IMP4 both findings + `-620`. **Build:** bounded `limit` (`forced-pagination.spec.ts`), derived-table query shape, order key `pools.created_at`, `listPublicSahyogDrivePools`-shaped read, AC12 via `isSahyogDrivePublicationClausePinned`, `.astro` in the retired-value scan (and the right value names), the abuse counter, exact-list tests and missing files (catalog, stub-api, contracts index, `TEST_ENV`). **Citations:** `-155` re-dated 08-24; `-154` has no block (iii) (the overlay reading is epics author text); `-160` cl.11 author-commit; 11b.9 D5 and `-616` item 2 narrowed to their words; "binds nothing" re-attributed to the 11b.4 note E2; Niyamavali §6.5 (⛔ not §5) and Part 10 (c) re-worded, a second owed amendment. **Task 1 departures** widened (architecture timing, C-4, 11a.5, `-159` D3, four epic ACs); AC13 closure words (closed by decision, ⛔ never "discharged"; Row 17 verbatim; two missing deferred items). Ledger letter re-taken `h` → `i` (the 6.22d branch took `h` mid-pass). |
| 2026-12-24 | 1.2 | Task 0 run: 0.1 preflight clean; 0.2 BigDev's answers (verbatim); 0.3 note `c28edcb04`; 0.4 SENT; 0.5 the ruling `2026-12-24-625` (`f1237a621`) — Q1 A, Q2 B, Q3 widened (district + month/year of death + school/office/institution + designation), Q4 A — and BigDev's (a)–(d) as its dated line (`a87d73c3b`). Re-cut: AC2 (Pariwar's name mode; death month/year from the accepted review, the day never sent; the workplace; designation ⛔ not built, `11b.6-D4`), AC7 (two Tier-1 exceptions; twelve), AC15 NEW (`/sahyog` drops a drive at a finding on its claim — built here), IM11 homed, KMS cost doubled. Follow-up note `998484ab9` (the Q3 C correction, F1 designation's source, F2 the Sahyog Vivran page) — Task 0.6, not yet sent. |
| 2026-12-24 | 1.3 | Task 0.6: the follow-up note RULED, `2026-12-24-626` (`6a8ea260a`) — F1 designation asked at registration (memorial, verification, identification), F2 A. BigDev's answers as its dated line (`2e777dba3`): row `3-20-designation-asked-at-registration` minted (owes the In Memoriam designation read), 11b.6 shows designation when present (AC2 (v), AC7), 11b.6 builds F2 A — AC16 NEW (both Sahyog Vivran reads, the same conjunct as AC15). `11b.6-D4` closed at landing with its read re-homed to `3-20`. |
| 2026-12-24 | 1.4 | dev-story started: branch rebased onto `origin/main` `3c00f3619` (SHA map in the Debug Log); Task 1 — Decision `2026-12-24-627` (`be4bc0ae2`), `-625` (e) decided (*"One quiet line"*); Status `in-progress`; row `in-progress`. |
| 2026-12-24 | 1.5 | dev-story: Tasks 2–8 built and committed (`a68ef618d`, `969db30f1`, `108460176`, `b2abbb95c`, `8325ef6af`, `33817020c`) — the roll end to end, `-625` Q4 A and `-626` F2 A, the matrix surface + two ruled pairs, re-planted controls, a11y cases; two outage keys approved by BigDev; `ci:local` 44/44 on a fresh DB. Status `review`; Task 9 (landing records) open. |
| 2026-12-24 | 1.6 | Second rebase onto `origin/main` `8c84557cb` (BigDev: "rebase it"); 22 commits replayed, content identical per commit; SHA map in the Debug Log. Status stays `review`. |
| 2026-12-24 | 1.7 | Code review round 1: all three layers completed; 0 decisions, 6 patch items (five medium, one low), 0 deferred, 2 dismissed. BigDev selected option 2, leave as action items; CR1-P1 through CR1-P6 remain unchecked. Root reran 215 targeted tests across 14 files, all passed; full CI and the browser accessibility audit not re-run. Story and sprint row `review` → `in-progress`; records only. |
| 2026-12-24 | 1.8 | Addressed code review findings — 6 items resolved (Date: 2026-12-24): CR1-P1 `df911ca3b`, CR1-P2 `859bcb47f`, CR1-P3 `d1895be13`, CR1-P4 `985e03df6`, CR1-P5 `dbcac9725`, CR1-P6 `19182530d`; every new leg RED on its mutant. `11b.6-CR1-W1` / `-W2` recorded in `deferred-work.md` (`afbec5426`, BigDev: "yes, record it"). `ci:local` 44/44 at `19182530d` on a fresh DB, first attempt. Status and sprint row `in-progress` → `review`; Task 9 (landing) open by its own text. Not pushed. |
| 2026-12-24 | 1.9 | Code review round 2 (`bmad-code-review 11b.6`, `main...baeeee8aa`): all three layers completed; 0 decisions, 9 patch, 5 deferred (`11b.6-CR2-W1`…`W5`, `deferred-work.md`), 11 dismissed. BigDev selected "apply every patch". CR2-P1 (the `IN_MEMORIAM_ENABLED` default-off leg, new `apps/api/tests/unit/in-memoriam-config.test.ts`; mutant `!== '0'` RED on 7 legs) · P2 (superseded review + older-upload legs, `in-memoriam-roll.spec.ts`; each conjunct's mutant RED) · P3 (KMS outage on the name and on the date decrypt through the API, each beside a code-3 control; both `throw err` mutants RED) · P4 (the `in-memoriam` abuse partition: a route-level leg + a unit leg; mutant `surface: 'member-directory'` RED) · P5 (`continues` in the view; an empty page with `hasMore` says neither "no names" nor "nothing on this page"; pure + built-server legs; RED on the pre-fix source) · P6 (`Retry-After: 0` ⇒ the 60 s default; mutant RED) · P7 (`handlers.ts` / `routes.ts` in the retired-consent scan; a planted value RED) · P8 (`role="list"` on both lists; three states named in `UNSCANNED_STATES`) · P9 (Task 2's ticked text corrected). Root reran: api unit + integration legs, domain roll spec 31/31, `apps/public` 44 files / 904 tests, `astro check` 0 errors, api + domain `tsc` clean, eslint clean on every touched file. ⛔ Full `ci:local` NOT re-run; ⛔ nothing committed; the row stays `review` (Task 9's landing records are open by their own text). |
| 2026-12-24 | 2.0 | Code review round 3 (the round-2 patches, three layers): 0 decisions, 9 patch, 1 deferred (`11b.6-CR3-W1`), 11 dismissed; BigDev selected "apply every patch" and CR3-P1…P9 are applied — the horizon dead end (`continues` = a Next link exists), a hidden name is the empty roll (`nameVisible`), stronger KMS-outage / partition / `Retry-After` / `role="list"` legs, the newer-review-wins leg, the stale comments, and the Debug Log / Completion Notes / File List for rounds 2 and 3. Every new leg shown RED on its mutant except the counter-window legs (recorded, ⛔ fixed). Root: `apps/public` 915 tests, `apps/api` unit + in-memoriam + login-wall 1646, domain roll spec 32/32, `astro check` 0 errors, `tsc` and eslint clean. ⛔ Full `ci:local` NOT re-run; ⛔ nothing committed; the row stays `review`. |
| 2026-12-24 | 2.1 | LANDED on `main` by fast-forward (PR #413, `8c84557cb..208f7bb49`; PR run `51592674172`, main run `51598839058`, both 44/44 on exactly `208f7bb4`); Status `done`, row review → done; Task 9 ticked — the landing records (AC13) written in the records commit that follows the landing. ⚠ Lines above that say "not pushed" / "nothing committed" are as of their own commit and PREDATE the landing. ⛔ Nothing is live: `IN_MEMORIAM_ENABLED` off; Rows 73 (f) / 74 (j) OPEN. |
