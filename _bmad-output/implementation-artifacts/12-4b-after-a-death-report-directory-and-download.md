---
baseline_commit: bad19ca7
---

<!--
PINNED: `bad19ca7` = `origin/main` (2026-12-03, after `git fetch origin`; Story 3.16a's landing record). The story lives on branch
`story/12-4b-after-a-death-report-directory-and-download` in its OWN worktree (`.claude/worktrees/12-4b-death-report-directory-download`).
Every `apps/` / `packages/` claim below was derived at the pin on 2026-12-03 by reading the code — treat each as perishable:
re-locate by FUNCTION, never by line, at Task 0.1.

STATUS: ready-for-dev (2026-12-03 — v1.5). ⭐ `-549` Q2 B's build ADDED to this story (BigDev: *"Add it to Story 12.4b"*):
QE11–QE16 accepted (*"all proposed"*) — author-commit `2026-12-03-550` (`5579e2d9`), committed ALONE. ⭐ v1.7: Tasks 0–6 DONE
(code `4a94277f`, `898058fa`, `4d2a0ae2`); row in-progress → review; `ci:local` 40/41 (the one red: `@twt/api` typecheck OUT OF
MEMORY at the default heap — pre-existing, the base needs more — re-run with a 4 GB heap 20/20). NEXT: code review; then the PR;
Task 7 at landing.
Earlier: Task 0 DONE: QE1–QE10 accepted as proposed and ASK-1 / ASK-2 ROUTED (BigDev:
*"proposal accepted, build note for panel"*); author-commit `2026-12-03-548` (`a09badfa`) and the routing note (`16c40d6a`) each
committed ALONE; the note SENT 2026-12-03 and RULED — Decision `2026-12-03-549` (`bf58c0c9`; DR + KB: *"Q1 A, Q2 B"*): the consent
record and activity log stay complete (description corrected, nothing built); a download prepared before the report and not yet
collected is cancelled (TO BUILD — owner: this story, BigDev's choice).

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS ("No …", "Do NOT …", "is NOT …"), so a
skim cannot invert them. (`⛔` appears only inside quotations of rulings and code comments that use it.)

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first
files. Cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints. Legal
files (`docs/legal/*`, git-ignored, main checkout) are cited by NAME and described in our own words — never pasted. Grep them by
ABSOLUTE path ([[feedback_worktree_session_never_cd_to_main_checkout]]).

LETTERS: G = found facts · QE = build decisions · ASK = a question for BigDev at Task 0.2 · PQ = a proposed Panel question · I =
invariants · TR = traps · KD = carried to other owners. `KD-1` / `KD-3` with no story prefix are STORY 12.4's carried items (this
story discharges them); this story's own carried items are `12.4b-KD1…`.

NUMBERS — read 2026-12-03 across every ref (all heads and remotes) and the worktree list. Each is a FLOOR; a number belongs to the
first COMMIT on any branch (`-366` decision 6).
- Decisions: newest on every ref was `2026-12-02-547` ⇒ this story's author-commit is **`2026-12-03-548`** (`a09badfa`). Any later
  entry (e.g. the PQ1 / PQ2 ruling) is **≥ `-549`** — re-grep every ref first.
- Migrations: newest is `0228_identity-document-sets-superseded` (3.16a). ⭐ This story needs NO migration (no table, no grant, no
  column, no index — G9).
- Roster: highest row is Row 63. ⭐ This story adds NO row: it is Row 63 leg (b) (and a dated line on Row 54 (b)).
- RBAC: no key, no role. Contracts: no change (G13). Member-facing wording: none (I6).
- Ledger: `main` holds `2026-12-03a`..`d`; this story's creation and validation entries hold `2026-12-03e` and `f` ⇒ its next entries are **≥ `2026-12-03l`** (`g` Task 0, `h` the sending, `i` the ruling, `j` the hold added, `k` `-550`). Next decision ≥ `-551`.
-->

# Story 12.4b: After a Death Report — the Public Directory and the Data Download `[GOVERNANCE]`

Status: review

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

The Panel ruled on 2 December (`2026-12-02-544`, Trustee-ratified, DR + KB) two things Story 12.4 surfaced. **Q1 B:** a member
whose death report stands stays OFF the public member directory also after the claim is paid, denied or closed — listed again
only if the report is found to be mistaken. Today the directory's `NOT_DECEASED` reads only the account-frozen overlay, which
LIFTS on `claim.settled` / `claim.denied_no_appeal` / `claim.closed`, so a settled member reappears (pinned as intended by
`directory-read.spec.ts`). **Q2 B:** while the death report stands, the member's data download leaves out the partner offers
they showed interest in (`partnerOfferInterests`) and the partner forms they opened (`partnerOfferVisits`). Today
`assemble.ts` includes both for every member. This story builds both rulings by CALLING the one death-report rule
(`packages/domain/src/claim/death-report.ts`) in two places — the directory roster predicate (its set form) and the export
assembler (its scalar form) — and changes nothing a member reads. It also brings back to BigDev two things the ruling did not
cover, found while tracing: the download's consent file and activity log still record a member's offer interest (ASK-1), and a
download prepared BEFORE the report can be fetched after it (ASK-2).

## ⭐ Names at a glance

| Thing | Name (proposed — QE) |
|---|---|
| Directory predicate (EXISTING file) | `packages/domain/src/member/directory-read.ts` — the current overlay fold is renamed `NOT_ACCOUNT_FROZEN(now)` (text unchanged; it stays the set twin of `evaluateAccountOverlay`); `NOT_DECEASED(now)` becomes `NOT_ACCOUNT_FROZEN(now) AND noStandingDeathReportSql(sql\`"members"."pariwar_id"\`, sql\`"members"."member_id"\`)` (QE1, QE2) |
| The rule called (EXISTING, unchanged) | `packages/domain/src/claim/death-report.ts` — `noStandingDeathReportSql` (set form) and `isDeathReportStanding` (scalar) |
| Export gate (EXISTING file) | `packages/domain/src/data-export/assemble.ts` `assembleMemberExport` — one `isDeathReportStanding(client, pariwarId, memberId)` read; when it is `true`, both sections are `[]` and neither offer read runs (QE5) |
| Specs | `packages/domain/tests/integration/member/directory-read.spec.ts` (the "reappears" leg replaced + new legs); `…/member/overlay-three-readers.spec.ts` (header only); `packages/domain/tests/integration/data-export/partner-offer-interests.spec.ts` (new describe); `apps/jobs/tests/data-export.test.ts` (one strict-parse leg, offer rows seeded); `apps/api/tests/integration/public-pages/member-directory.spec.ts` (one route leg) |
| Decisions built on | `-146` / `-147` (Trustee), `-438` item 6, `-486` R4 A, `-537` Q2 A, `-542`, `-543`, **`-544`** (Trustee — Q1 B, Q2 B) · this story's author-commit **≥ `-548`** |
| Download hold (`-549` Q2 B — QE11–QE16, PROPOSED) | `packages/domain/src/data-export/` — `isExportHeldByDeathReport` (calls `listStandingDeathReports`) and `cancelHeldExport`; checked at every hand-over point and both request routes (G17) |
| Roster | Row 63 leg (b) (MET at landing) · Row 54 (b) dated line · Row 17 untouched (closed) |

## Story

As **a family whose member's death has been reported to the Trust**,
I want **the member to stay off the public directory, and the member's data download to leave out the partner offers they showed
interest in and the partner forms they opened, for as long as the death report stands — also after the claim is settled**,
so that **the Trust neither lists a member who has died nor shows partner marketing to the family, until the report is found to
be mistaken.**

## 📜 Policy meaning (AI-10-1)

**This story CHANGES an existing predicate** — the public directory's exclusion (`NOT_DECEASED`) gains a conjunct — **and adds a
content rule to the data download.** Neither gates a benefit the Trust owes (being listed on the directory and partner offers are
not benefits), but both decide what is shown about a person and to whom, so the note is written in full.

**In a member's terms (the directory):** *"Once a claim is opened saying you have died, you are not shown on the Trust's public
member list, and you stay off it after the claim is paid, refused or closed — you are listed again only once the report is found
to be mistaken and your account is no longer frozen."*

**In a member's terms (the download):** *"Once a claim is opened saying you have died, your data download leaves out the partner
offers you showed interest in and the partner forms you opened, and stays that way after the claim is settled — until the report
is found to be mistaken."* ⭐ As corrected by `-549` Q1 A (Trustee-ratified): it leaves out WHICH offers and WHICH forms, but your
consent record and activity log stay complete. And `-549` Q2 B: a copy prepared before the claim was opened, and not yet
collected, is cancelled; a new copy follows this rule.

Each part is ratified, not new:
- "off … after the claim is paid, refused or closed … listed again only once the report is found to be mistaken" = `-544` Q1 B,
  verbatim as ruled: *"Stay off while the death report stands: listed again only if the report is found to be mistaken."*
- "and your account is no longer frozen" = `-146` Q1 (*"a member whose account is frozen following a reported death is EXCLUDED
  from the public directory"*), which `-544` EXTENDS and keeps. The two compose: the overlay half (`-146`) and the death-report
  half (`-544`) each keep the member off. The only case where they differ: an innocent finding on an `approved` claim — the
  report is released, the claim is not closed by the finding (row `6-22c`), so the member stays off until a lifting event. The
  staff path for a closable claim does both at once (`recordFraudFinding` writes the finding AND `claim.closed` — G5).
  ⚠ Q1 B's ratified "what changes for a person" reads *"A member whose death is reported never reappears — unless they are found
  alive, when they come back at once."* "At once" is NOT literally true on an `approved` claim — and the Panel was TOLD so before
  it ruled: the routing note's "How much to trust" → "Corrected in this note" says the finding closes the claim *"so the member
  does come back at that moment — except on a claim already approved for payment, which a finding does not close."* So the
  composition is the ruling as put, not a narrowing of it. The member sentence's ending "and your account is no longer frozen"
  follows `-545` item 2 (Story 12.4's policy sentence varied by name to the same ending, code unchanged). Do NOT "align" the
  build with "at once" by dropping the overlay half — that would drop `-146`.
- "found to be mistaken" = the innocent finding (`member_found_innocent`; `-438` item 6: *"the leaf releases on INNOCENCE only"*).
  A GUILTY finding does not release the report.
- The download sentence = `-544` Q2 B, verbatim: *"Leave both out while the death report stands."* — "both" =
  `partnerOfferInterests` AND `partnerOfferVisits`. ⚠ The download half has NO freeze conjunct: Q2 B is keyed on the death report
  alone, so after an innocent finding on an `approved` claim the two sections come back while the account is still frozen. That is
  the ruling as put; recorded so nobody "aligns" it with the directory.
- ⚠ **Closure precision.** The words "says nothing about partner offers" are in the RATIFIED OPTION itself, not only in a
  session-written gloss: Q2 B's "what changes for a person", as put to the Panel and quoted in `-544` item 2, is *"The download
  says nothing about partner offers once a death is reported; if the report is found mistaken, they come back."* — and `-544`'s
  policy-meaning sentence repeats it (*"your data download says nothing about partner offers"*). As built here (the two ruled
  sections — "both", as `-544` defines it), that description is NOT yet wholly true: `consent_records.json` keeps the `module_lead_handoff` consent
  rows and `audit_history.json` keeps the member's `module.lead_*` lines (G11). The member-terms sentence above says only what is
  built. The gap is ASK-1 — never "aligned" by building beyond the ruling ([[feedback_supersede_never_reinterpret]]).
- The `-146` member-facing sentence is UNCHANGED (`-544`: *"The adopted sentence of `-146` is UNCHANGED"*).

**Checked against the Niyamavali:** 2026-12-03, grep of `niyamavali.md` and `niyamavali.hi.md` (main checkout, absolute path) for
directory / member list / deceased / partner / offer / portability / data and Hindi निर्देशिका / सूची / मृत्यु / पार्टनर / साझेदार /
ऑफ़र / पोर्टेबिलिटी: no clause on publishing a member directory or listing (or not listing) a deceased member (the `सूची` hits are
the contributor list, the donor roster and the IMA list); no clause on partner offers (English and Hindi: 0); Part 10 states in
general terms that the Trust honours access, correction, portability and erasure, subject to lawful retention (our words), and the
termination rule routes statutory rights after termination through an identity-verified administrative route. **Result: SILENT on
the directory after a death and on partner-offer records in the download; Part 10's general right of access is counsel's question
(roster Row 54 (b)), already carried by `-544`'s "Not covered".** The Niyamavali is a rulebook, not a spec, and is never a blocker
([[feedback_niyamavali_rulebook_not_spec]]).

## The rulings this story builds on (quoted, never paraphrased)

- **`-544` Q1 — B** (Trustee-ratified, DR + KB): *"Stay off while the death report stands: listed again only if the report is
  found to be mistaken."* What changes for a person, as put: *"A member whose death is reported never reappears — unless they are
  found alive, when they come back at once."* (the `approved`-claim exception was disclosed in the note — Policy meaning, ⚠ line).
  Recorded consequence: *"the public directory's exclusion of a member whose death is reported no longer
  ends when the claim is paid, denied or closed; it ends only when the report stops standing (an innocent finding — `-438` item
  6). The adopted sentence of `-146` is UNCHANGED."* It EXTENDS `-146` Q1; `-146` is kept as written; it discharges `-147` cl.3's
  routing.
- **`-544` Q2 — B**: *"Leave both out while the death report stands."* What changes for a person, as put: *"The download says
  nothing about partner offers once a death is reported; if the report is found mistaken, they come back."* — "both" =
  `partnerOfferInterests` AND `partnerOfferVisits` (`-544`: *"as the question put them"*). It SUPERSEDES `-537` Q2 A IN PART, *"for a member whose death report stands ONLY"*.
- **`-544`, what is owed** (its own text): *"(Q1) `NOT_DECEASED` … also excludes a member while `isDeathReportStanding` (calling
  `death-report.ts`'s set form — ⛔ a copy of its SQL), and `directory-read.spec.ts`'s "a SETTLED claim releases the freeze — the
  member reappears" leg flips (a settled claim keeps the member OFF; an innocent finding puts them back);
  `overlay-three-readers.spec.ts` … is kept true — the death-report conjunct is ADDED beside the overlay reader, ⛔ folded into it.
  (Q2) `assemble.ts` returns EMPTY `partnerOfferInterests` and `partnerOfferVisits` for a member whose death report stands (the
  sections stay in the strict-parsed `ProfileSection` — an empty array, ⛔ a missing key)."*
- **`-544` Not covered**: counsel's Row 54 (b) question (*"if counsel says the records must be given, Q2 returns to the Panel"*);
  `-486` R2 C's 90-day removal; what a GUILTY member's download holds; *"the wording of any member-facing line about the directory
  after a death (none is proposed; the `-146` sentence is unchanged)."*
- **`-146` Q1** (Trustee): *"a member whose account is frozen following a reported death is EXCLUDED from the public directory."*
  Adopted sentence: *"You appear on the public directory while your membership is active or in waiting-period. You stop appearing
  if your membership is suspended — and you stop appearing once your death has been reported to the trust, from the moment a claim
  naming you is opened."* And: *"The directory continues to disclose ⛔ no reason for any omission."*
- **`-147` cl.3** (Trustee): *"Any future change that introduces a new source/reason for account-frozen must re-examine the
  directory exclusion predicate and the ratified member-facing sentence, and route the resulting policy question if necessary."*
- **`-537` Q2 A** (Trustee, 12.3) — *"ONE rule for the app and the data download"* — superseded in part by `-544` Q2 B, for a
  death-reported member only. For every other member it stands.
- **`-438` item 6** (author-commit, 6.22): *"the leaf releases on INNOCENCE only. `isDeathReportStanding` is ⛔ edited: a member
  found GUILTY stays locked…"*
- **`-543`** (author-commit) mints roster Row 63 `directory-after-death-report-ruled`: the public directory is not exposed until Q1
  is ruled AND built. (a) MET by `-544`; (b) — the build, landed — is THIS story.

### ⭐ The `-147` cl.3 re-examination — recorded here (this story CHANGES the predicate)

- **Does this story add a source or reason for account-frozen?** No. `member/overlay.ts`'s constants are unchanged; no freeze
  event is added; the overlay half of `NOT_DECEASED` keeps its text (QE1).
- **The predicate:** changed AS RULED (`-544` Q1 B) — a standing death report also excludes.
- **The sentence (`-146`):** unchanged, as ruled. It promises when a member STOPS appearing; it says nothing of reappearing
  (`-438`'s own reading), so keeping them off longer makes no promise false.
- **Routing:** already done — `-544` discharges `-147` cl.3's routing for this question. Nothing further is routed BY THIS
  re-examination. (ASK-1 / ASK-2 are about the download, not the directory.)

### §0 — whose decision is each edge (`trustee-panel-routing-note-TEMPLATE.md` §0)

| Edge | Whose | Why |
|---|---|---|
| Off the directory while the death report stands (Q1 B) | ⭐ Panel — RULED (`-544`) | what the Trust shows the public about a person; built as ruled |
| The two offer sections empty while the report stands (Q2 B) | ⭐ Panel — RULED (`-544`) | built as ruled |
| Where the conjunct lives, its name, whether it is as-of `now` (QE1–QE4) | author | how the code carries a ruled rule; no change to what a person sees |
| Where the export gate lives (assembler vs job vs request handler) (QE5) | author | it must run at BUILD time to obey "while the report stands"; an engineering placement |
| The download's consent file and activity log still show offer interest (ASK-1) | ⭐ Panel's, if pursued | leaving them out WIDENS Q2 B beyond "both" and narrows the full consent history the download carries — §0 "a ratified clause extended / narrowed" and "what the Trust discloses". Building it on our own reading of `-544`'s policy sentence would be reinterpretation ([[feedback_supersede_never_reinterpret]]) |
| A download built before the report, fetched after (ASK-2) | ⭐ Panel's, if not built literally | "while the report stands, the download leaves out…" read literally reaches a stale artifact; accepting the window decides what is handed over; expiring it at fetch is an author's BUILD of the literal words but grows the story across every delivery path (G12) |
| The routing note's E3 error (G14) | author — recorded | a correction of the evidence, not of the ruling; it strengthens Q2's deciding fact |

## FOUND FACTS (G) — derived at `bad19ca7`, 2026-12-03 (re-verify each by function at Task 0.1)

- **G1 — `NOT_DECEASED` today** (`packages/domain/src/member/directory-read.ts`, the `const NOT_DECEASED = (now: Date) => sql\`…\``
  above `directoryRosterPredicate`): `NOT stickyFrozenMemberSql(…, now)` AND `NOT EXISTS` a claim STREAM in `events_log` whose
  latest freeze / unfreeze event (`ACCOUNT_FREEZE_EVENT_TYPE` vs `ACCOUNT_UNFREEZE_EVENT_TYPES`, `occurred_at <= now`, `DISTINCT ON
  (e.stream_id)`) is the freeze. Its JSDoc says: *"⛔ THIS IS THE SET-BASED FORM OF `evaluateAccountOverlay`, ⛔ NOT A SECOND
  POLICY. It must stay observationally equivalent to that evaluator"*. Used ONCE: `directoryRosterPredicate(pariwarId, now)` =
  `and(pariwar, state ∈ DIRECTORY_VISIBLE_MEMBER_STATES, NOT_UNDER_SANCTION, NOT_DECEASED(now))`, shared by
  `listPublicDirectoryMembers` (Drizzle select, `innerJoin(memberKycProfiles)`, a raw-SQL district subquery, `ORDER BY member_id`,
  `clampLimit` 25 / 50, offset paging) and `countPublicDirectoryMembers`. Outer columns are written literally as
  `"members"."member_id"` (the file header explains why — [[project_epic6_drizzle_correlated_subquery_bug]]).
- **G2 — the rule to call** (`packages/domain/src/claim/death-report.ts`, a leaf: imports only drizzle-orm, `../db.js`,
  `../ids/index.js`): private `standingReportWhereFor(pariwarId: SQL, memberId: SQL)` = `c.pariwar_id = … AND c.deceased_member_id =
  … AND NOT EXISTS (claim_nominee_findings f … f.kind = 'member_found_innocent')`. Exports: `noStandingDeathReportSql(pariwarId:
  SQL, memberId: SQL): SQL` = `NOT EXISTS (SELECT 1 FROM claims c WHERE <that>)` — its JSDoc: the caller passes its own column
  references; aliases `c` / `f` are the fragment's own and may repeat outside it; *"The list is an unlocked snapshot and the gate
  runs under the claim-intake lock, so they can differ for an instant while a claim is being filed"*. And
  `isDeathReportStanding(db: Db, pariwarId, memberId): Promise<boolean>`. Tables: `claims` (ANY state) and
  `claim_nominee_findings`. It takes **no time bound**.
  - Set-form precedent from `member/`: `member/identity-validation.ts` passes ``noStandingDeathReportSql(sql`m.pariwar_id`,
    sql`m.member_id`)``; also `kyc/identity-documents.ts`. Scalar callers include `marketplace/lead-handoff.ts`
    (`readMemberStandingP2toP5`'s P5 — 12.3 / 12.4), `member/rtbf-legality.ts`, `claim/icp.ts`, `claim/nominee-lock.ts`.
- **G3 — a `claims` row exists exactly when a claim stream does.** `claim/project.ts` `projectClaimState` INSERTs the `claims` row
  on the stream's FIRST event, in the same transaction as the event (then UPDATEs). So in production a `claim.intake_initiated`
  event and its `claims` row appear together; the death-report conjunct is therefore never weaker than the overlay's freeze. ⚠ But
  the existing directory legs seed `events_log` ONLY (no `claims` row) — TR1.
- **G4 — the "reappears" leg** (`packages/domain/tests/integration/member/directory-read.spec.ts`, describe *"public directory
  roster — the account-frozen half"*): *"a SETTLED claim releases the freeze — the member reappears"* — `enterAppScope`,
  `seedDirectoryMember`, the local `openClaim` (a `seedEvent` of `claim.intake_initiated`), a `seedEvent` of `claim.settled`
  (`eventVersion: 2`), `expect(ids).toContain(member)`. It never creates a `claims` row ⇒ **after the change it stays GREEN**
  (TR1). The as-of leg (*"⚠ the freeze is AS-OF `now` — a claim opened AFTER the read instant does not hide the member"*) is also
  events-only and also stays green. Helpers: `seedClaim(tx, pariwarId, { deceasedMemberId, claimCaseId? })` in
  `packages/domain/tests/integration/_helpers.ts` (sets `app.claim_state_writer` around its INSERT). Precedent for "a claims row,
  then intake, then settled": `packages/domain/tests/integration/marketplace/partner-form-visit.spec.ts`'s `death_reported` case.
- **G5 — `recordFraudFinding(client: pg.PoolClient, input)`** (`claim/fraud-investigation-persist.ts`): needs
  `flagClaimForFraudInvestigation` first; writes the finding and CLOSES a closable claim in one transaction; an `approved` /
  `settled` claim is not closed (`closed: false`). Usage to copy: `overlay-three-readers.spec.ts`'s `investigate()` helper and its
  `driveClaimTo` / `claimAt` / `emitClaim` (real claims through the projector).
- **G6 — `overlay-three-readers.spec.ts`** (live): seven members (innocentClosed, guiltyClosed, guiltyAfterDeniedNoAppeal,
  guiltyAlreadyClosed, openFlagged, approvedInnocent, approvedGuilty), each with a REAL claim; asserts `getMemberAccountOverlay`,
  "absent from `listPublicDirectoryMembers`" and `listAccountFrozenMemberIds` agree. Under the new conjunct every expected value is
  UNCHANGED (innocentClosed: report released AND overlay lifted ⇒ still listed; every other row already hidden by the overlay). Its
  header says the guilty rows would flip *"in all three readers at once"* if 6.22's PQ1 were ruled A — after this story the
  DIRECTORY would NOT flip (a guilty finding does not release the report) ⇒ that sentence must be reworded (QE4).
- **G7 — the directory's caller:** `apps/api/src/modules/public-pages/handlers.ts` — `GET /api/v1/p/:pariwarId/public-pages/member-directory`,
  unauthenticated, rate tier `limits.search`, inside `openScopeTx` (`BEGIN` + `SET LOCAL ROLE twt_app` + the Pariwar scope — RLS
  applies to `claims` and `claim_nominee_findings`; `twt_app` holds SELECT on both). `now = deps.clock()` taken once (the "ONE
  INSTANT" comment) and passed to both the page and the count. The kill switch `resolveDirectoryPublicationEnabled` is read first
  (defaults enabled). `apps/public/src/pages/members.astro` renders it server-side with `Cache-Control: public, max-age=60,
  s-maxage=300` — pre-existing; a newly-hidden member can stay in a cache for up to five minutes (the same as for the freeze today).
  No other caller of `listPublicDirectoryMembers` / `countPublicDirectoryMembers` in `apps/` or `packages/` source.
- **G8 — the directory is not live.** Roster Row 17 is `closed` (`-155`); Row 63 holds go-live until (b) — this story — lands.
  Merge is not go-live ([[project_not_in_production_merge_is_not_golive]]).
- **G9 — no migration.** Indexes exist: `claims_deceased_member_id_idx` (migration `0051`) and
  `claim_nominee_findings_claim_case_id_idx`. The comparison `c.deceased_member_id = "members"."member_id"` is uuid = uuid (no
  cast — [[project_pg1616_leakproof_cast_index_qual]] does not apply).
- **G10 — the export today** (`packages/domain/src/data-export/assemble.ts` `assembleMemberExport(client: Db, enc, params)`):
  `partnerOfferVisits` is read inline (`marketplace_partner_form_visits` ⋈ modules) and `partnerOfferInterests` via the exported
  `readPartnerOfferInterests(client, { pariwarId, memberId })` (`marketplace_lead_handoffs` ⋈ modules ⋈ partners, left-joined to
  `consent_records`); both land in `profile`. There is NO death / frozen branch today. Contract:
  `packages/contracts/src/data-export/data-export.ts` `ProfileSection` (`.strict()`), both keys REQUIRED arrays — `[]` needs no
  contract change; a missing key fails the job's strict parse (`apps/jobs/src/data-export.ts`).
  - `assembleMemberExport` callers: `apps/jobs/src/data-export.ts` (production) and specs only.
  - `apps/api/src/modules/data-export/handlers.ts` carries: *"⛔ The guard goes in the CALLER, never in `assemble.ts` — the
    assembler is shared and must not learn lifecycle rules"* — written for a REFUSAL (an erased member's rebuild). QE5 departs from
    it, by name.
- **G11 — what else in the download records offer interest** (found 2026-12-03; NOT covered by `-544`):
  - `consent_records.json` — the full consent history of the member (`consentRecords` where `subjectId = member`), including every
    `module_lead_handoff` consent row (written by 12.3's lead route, `marketplace/lead-handoff.ts`; its `consentArtifactRef` is the
    lead id);
  - `audit_history.json` — every audit line where the member is the actor: `action`, `resourceLocator`, `responseStatus`,
    `recordedAt`, `actorRole` — including `module.lead_submitted`, `module.lead_handoff_recorded` and the withdraw line
    (`apps/api/src/modules/modules-shelf/handlers.ts`).
  - Not found in `event_stream.json`: `module.*` events live on the MODULE's stream (`stream_id = module_id`), not the member's.
  - ⭐ Task 0.1 re-enumerates every file of the ZIP by grep for `module` / `partner` / `offer` / `lead` before ASK-1's note goes out.
- **G12 — who gets the download, and when it is built.** The member from the app (`POST /api/v1/member/data-export`; refuses only
  `withdrawn` / `anonymized`) and staff (`POST /api/v1/p/:pariwarId/member-data-rights/export`; admin session + data-rights
  permission + step-up). Both enqueue the job; the ZIP is assembled at BUILD time, envelope-encrypted into `data_exports`, kept
  ~24 h, and delivered through member-direct or staff-mediated grants (`data-export/delivery.ts`). ⇒ An export built BEFORE a
  death report keeps both sections until fetched or expired (ASK-2).
- **G13 — the jobs login.** The job runs `withPariwarScope` (no `SET ROLE`); `claims` / `claim_nominee_findings` SELECT is granted
  to `twt_app` only (`0051`, `0119`). The production jobs login's posture is roster Row 26 (a), OPEN; under a `twt_service`-only
  login the WHOLE export is already 42501 (`members`, `consent_records` — `deferred-work.md` 12.3-W6). The new read adds two more
  tables of the same known gap; it creates no new class.
- **G14 — the routing note's E3 was incomplete.** It said *"the download is requested through staff, not from the app"* (Q2's
  deciding fact, labelled an inference) and E3 named only the staff route. The member's own app route exists (G12). This does not
  change the ruling's direction — it STRENGTHENS the deciding fact (the family holding the phone can request it). The note body
  stays unedited (template "after the Panel rules", item 2); the correction is recorded in the author-commit and disclosed in any
  next note's "How much to trust" (ASK-1).
- **G15 — fences.** `apps/api/tests/unit/erasure-and-death-report-fence.test.ts` (N1) scans `apps/api/src`, `apps/jobs/src`,
  `packages/domain/src` (comments stripped) for COPIES of the release SQL (`NOT EXISTS (…f.kind = 'member_found_innocent')`, an
  expected-count map) and for files naming the literal `'member_found_innocent'` / `CLAIM_NOMINEE_FINDING_KINDS`; TR1 there pins
  `death-report.ts`'s own imports. CALLING the exports adds nothing either scan sees ⇒ no registration. No module cycle:
  `death-report.ts` is a leaf; `member/` and `data-export/` already import across. Source fences live in the apps/api unit suite
  ([[project_source_fence_lives_in_api_unit_suite]]) — run it.
- **G16 — friction budget.** AC-4 fires only on `apps/mobile/` / `apps/public/` (`scripts/friction-budget/lib.ts`
  `MEMBER_FACING_PREFIXES`). This story touches neither ⇒ no disposition ([[project_friction_budget_baseline_ratchet]]). ⚠ If any
  task drifts into `apps/public/`, a disposition is owed.
- **G17 — where a download leaves the system** (traced 2026-12-03 at `bad19ca7`, for `-549` Q2 B). The ZIP is decrypted in EXACTLY
  two places (`decryptExportArtifact`): the app's `GET /api/v1/member/data-export/:id/download` (`data-export/handlers.ts`
  `download`) and the member-direct grant's `POST /api/v1/member-data-rights/delivery/:grantId/redeem`
  (`member-data-rights/handlers.ts` `redeemDelivery`). A STAFF-MEDIATED grant is never decrypted in code (`redeemDelivery`:
  *"A staff-mediated grant is handed over through the administrative process, not pulled down here"*) — its hand-over point is
  ISSUING it (`grantStaffMediatedDelivery`; likewise `grantMemberDirectDelivery`). Both already refuse an export whose `status`
  is not `ready` (409).
  - **The build instant.** The job sets `ready_at = now`, its `now` taken BEFORE `assembleMemberExport` reads the gate
    (`apps/jobs/src/data-export.ts`); `expires_at = now + DOWNLOAD_WINDOW_MS` (24 h); the vacuum flips past-window rows to
    `expired` and nulls the artifact. A claim's `created_at` is its filing instant (`listStandingDeathReports` → `filedAt`).
  - ⚠ **A held download BLOCKS a new one.** The member's `POST /api/v1/member/data-export` returns the ACTIVE export
    (`findActiveExport`: `pending` / `ready`-unconsumed) instead of creating one (a unique index backs it). So a held `ready`
    export, merely refused at download, would be handed back on every new request until its 24 h ran out — contradicting
    `-549` Q2 B's *"a new one can be prepared at once"*. The staff request route (`member-data-rights` `requestExport`) and the
    active-export reads (`GET …/data-export/:id`, `…/member-data-rights/export/active`) read the same active row.
  - **The redeem route has no client** (no page in `apps/public` / `apps/mobile` / `apps/admin` reads its errors); the app maps
    `data_export.expired` → `dataExport.expired` (en / hi, existing).
  - Untraced (`-549` Not covered): whether a member-direct grant issued late can be redeemed after the export's `expires_at`
    (`redeemDelivery` checks the artifact, not `expires_at`) — Task 3b.6 traces and records it; it is NOT this story's to fix
    unless it lets a HELD export out.

## ⚖️ Build decisions QE1–QE10 — PROPOSED (BigDev answers at Task 0.2; recorded in the author-commit ≥ `-548`)

- **QE1 — Keep the overlay half separate and named.** Rename the current fold to `NOT_ACCOUNT_FROZEN(now)` — text and JSDoc
  unchanged, so it stays *"the set-based form of `evaluateAccountOverlay`"* — and define `NOT_DECEASED(now)` as
  ``sql`(${NOT_ACCOUNT_FROZEN(now)} AND ${noStandingDeathReportSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`)})` ``.
  `directoryRosterPredicate` keeps calling `NOT_DECEASED(now)`. This is `-544`'s *"ADDED beside the overlay reader, ⛔ folded into
  it"*. The `NOT_DECEASED` JSDoc gains: it is the overlay set twin AND `-544` Q1 B's death-report conjunct; only the
  `NOT_ACCOUNT_FROZEN` half must stay equivalent to the evaluator. *Alternative rejected:* adding the conjunct inside the overlay
  fold — it would make the "equivalent to the evaluator" sentence false.
- **QE2 — The death-report conjunct is NOT as-of `now`.** `death-report.ts` takes no time and is not changed. `now` keeps bounding
  the overlay half only. Record it in the `listPublicDirectoryMembers` / `countPublicDirectoryMembers` JSDoc (the `now` option) and
  pin it with a leg (AC2 (g)). Why acceptable: the production caller passes `deps.clock()` (the present); a `claims` row is written
  with its first event (G3), so present-time reads agree. The page and the count already read other un-bounded columns
  (`members.state`, moderation) in two READ COMMITTED statements, so a claim filed between them can make them differ by one row
  for an instant — the same class as today, NOT a new one; no test.
- **QE3 — Replace the "reappears" leg with REAL claims** (`seedClaim` + events, or the projector helpers of
  `overlay-three-readers.spec.ts`). Title and legs in AC2. Keep the existing events-only legs (they pin the overlay half,
  including the Story 6.4 aggregate rule) and say so in the describe's header comment.
- **QE4 — `overlay-three-readers.spec.ts`: expected values unchanged; comments reworded.** No row is added there (a "settled, no
  finding" row would break its "all three agree" shape by design — that row lives in `directory-read.spec.ts`). Reword: the spec
  header (the directory reader is now the overlay twin AND the death report — and the "flip in all three at once" sentence for 6.22
  PQ1 becomes "the evaluator and the frozen list flip; the directory stays off while the report stands (`-544`)"); the matching
  sentences in `member/overlay.ts`'s header ("three readers … observationally equivalent") and `directory-read.ts`'s. ⚠ A comment
  is not evidence, but a false one misleads the next story — fix the words in the same commit.
- **QE5 — The export gate lives in `assembleMemberExport`, evaluated at BUILD time.** Call `isDeathReportStanding(client,
  pariwarId, memberId)` ONCE, before the two offer reads; when `true`, set both to `[]` and do NOT run either read (nothing about
  the offers enters the build). Not in the request handlers: the ZIP is built later by the job (G12), and the rule speaks of the
  download as handed over. Not in the job: the assembler is where the sections are defined and where every test drives it.
  `readPartnerOfferInterests` is NOT changed (its TR34 / KNOWN-GAP legs stay as they are). The handler comment in G10 is amended
  (a dated sentence: it governs REFUSALS on lifecycle; a ruled CONTENT rule for a section lives with the section) — a departure
  recorded BY NAME in the author-commit.
- **QE6 — Ordering race accepted.** A claim filed between the gate's read and the end of the build is not seen (READ COMMITTED,
  no lock). Same class as `noStandingDeathReportSql`'s own documented snapshot note (G2); the next export after the filing obeys
  the rule. No test.
- **QE7 — The jobs login: no migration, a dated line.** The two new tables join 12.3-W6's known gap (G13); a dated line under
  12.3-W6 and roster Row 26's pointer names `claims` and `claim_nominee_findings`. No KNOWN-GAP leg is added (the export is
  already 42501 under that posture; 12.3's leg pins it).
- **QE8 — Nothing else changes.** No contract change, no API route, no wording, no flag, no RBAC, no roster row, no `apps/public`
  change. The `-146` sentence and the directory's "no reason for any omission" stay.
- **QE9 — The `-147` cl.3 re-examination** is recorded as written above, with its result.
- **QE10 — The routing note's E3 correction** (G14) is recorded in the author-commit; the note body stays unedited.

## ⚖️ Build decisions QE11–QE16 — the download hold (`-549` Q2 B) — ACCEPTED as proposed (`-550`)

Ruled (`-549` Q2 B, Trustee): *"Hold it back: once a death is reported, a download prepared earlier and not yet collected is
cancelled; a new one can be prepared at once and follows the rule."* The person sees the existing expired message. BigDev chose
this story as its owner (*"Add it to Story 12.4b"*, 2026-12-03).

- **QE11 — "Prepared earlier" = built before a claim that still stands was filed.** An export is HELD when the member's death
  report stands AND some standing claim was filed at or after the export's `ready_at` (the job's build instant, taken before the
  gate read — G17). One domain helper, `isExportHeldByDeathReport(db, { pariwarId, memberId, readyAt })`, in
  `packages/domain/src/data-export/`, CALLING `listStandingDeathReports` (`death-report.ts` unchanged — N1). If the list comes back
  at its cap (`STANDING_DEATH_REPORTS_LIMIT`), treat as HELD (fail closed). A claim filed DURING a build ⇒ held (over-cancels;
  safe). Do NOT read it as "held whenever the report stands": an export built AFTER the report already leaves both sections out, and holding it
  would mean the family could never collect any download while the report stands — so that reading is NOT taken.
- **QE12 — Checked at every point a download is handed over or authorised:** (1) the app's download; (2) the member-direct redeem;
  (3) issuing a member-direct or staff-mediated grant (a staff-mediated grant is handed over administratively — issuing it IS the
  hand-over, G17). And at both REQUEST routes (member and staff) and the active-export reads — see QE14.
- **QE13 — The cancellation is persisted, then the EXISTING refusal answers.** `cancelHeldExport` flips the row to
  `status = 'expired'` and nulls the artifact (what the 24 h vacuum does) and that change COMMITS before the route answers:
  the app → 410 `data_export.expired` (the app shows `dataExport.expired`, en / hi — no new words); the redeem → the existing 404
  `member_data_rights.grant_not_found`; grant issuance → the existing 409 for an export that is not `ready`. ⚠ Every one of these
  routes rolls its scope transaction back on a throw — the flip must commit first (commit, then answer), or it is undone.
  No job change: a held export nobody tries to collect lingers encrypted until the vacuum, and is never handed over.
- **QE14 — A new download can be prepared at once.** In both request routes and the active-export reads, a held active export is
  cancelled (QE13) before the route decides "already active": the request then creates a NEW export (built under `-544` Q2 B's
  gate), and the reads report the held one as `expired`, never `ready`. Without this the held file is handed back on every new
  request for up to 24 h (G17 ⚠).
- **QE15 — One audit line per cancellation, never in a member's download.** Action `member_data_export.held_after_report`,
  NON-PII context `{ export_id }`, actor the system (NOT the member — `audit_history.json` reads only lines whose actor is the
  member, so it never reaches the family). Staff can see why a download ended early; the member-facing message gives no reason
  (`-549` Q2 B's cost, as put). ⚠ The microcopy gate does not scan `apps/api`; the action name is not member-facing.
- **QE16 — Released reports and the rest stay as ruled.** A cancelled download stays cancelled if the report is later released
  (`-549` Not covered — no restoration); a new one is prepared under the ordinary rule. No contract change, no migration, no new
  wording, no `apps/mobile` / `apps/public` / `apps/admin` change.

### ❓ ASKs for BigDev at Task 0.2 (the build of Q1 B / Q2 B does NOT wait on either)

- **ASK-1 — The download's other files still show offer interest (G11).** `-544` Q2 B ruled the two sections ("both"); the
  option the Panel APPROVED described its effect as *"The download says nothing about partner offers once a death is reported"*
  (and `-544`'s policy sentence repeats it). The consent file keeps the `module_lead_handoff` rows and the activity log keeps the
  `module.lead_*` lines, so the description the Panel approved is not yet true. Leaving those out too WIDENS the ruling and narrows
  the download's full consent and audit history — the Panel's (§0). Options:
  - **(a) Route PQ1 to the Panel** (recommended — the Panel approved a description the build does not meet, and should be told):
    one note from the template, opening on that fact (*"The option you approved said the download would say nothing about partner
    offers. As built, two of its files still do."*) — *"After a death is reported, should the download's consent record and
    activity log also leave out the lines about partner offers?"* — options A keep them (cost: the sentence the
    Panel ratified is not wholly true; the family sees the offer consents), B leave them out while the report stands (cost: the
    consent history and the activity log are no longer complete for that member; counsel's Row 54 (b) question widens), C keep
    them in the consent record but leave them out of the activity log (cost: hides little — the consent lines alone show offers
    were taken up). ⚠ The lines name NO offer and NO partner (`-548` item 12), so a "drop the names" option would change nothing
    (`-548` item 15). Our reading: A. The note also discloses G14 under "How much to trust". No member-facing words are proposed ⇒
    no Hindi.
  - **(b) Carry it** as `12.4b-KD1` with a trigger (Row 62's go-live, when offer records first exist in production), not routed now.
  - The two sections are built either way; the author-commit records that `-544`'s sentence holds in full only once this is
    settled (closure precision).
- **ASK-2 — A download built before the report, fetched after (G12).** Up to ~24 h. Options:
  - **(a) Route as PQ2 in the same note as PQ1** (recommended if ASK-1 is routed): *"A download prepared before the death was
    reported and not yet collected: hand it over as it is, or hold it back so a new one is prepared?"*
  - **(b) Build the literal rule now:** at every delivery path (member-direct and staff-mediated grants, G12), an artifact built
    before a standing report is expired instead of delivered, so a fresh one is built. Grows the story by every delivery path and
    their specs.
  - **(c) Carry it** as `12.4b-KD2` (trigger: Row 62's go-live). ⚠ Choosing to accept the window without the Panel is a disclosure
    decision — if (c), the author-commit says so plainly.
  - Today no member holds any offer record in production (offers are held by Row 62), so nothing is exposed while either ASK is
    open.

## Invariants (I)

- **I1 — One death-report rule.** Both halves CALL `death-report.ts` (`noStandingDeathReportSql` / `isDeathReportStanding`); no
  SQL naming `claim_nominee_findings` or `'member_found_innocent'` is added anywhere (N1, G15).
- **I2 — The overlay half is untouched.** `NOT_ACCOUNT_FROZEN(now)` is byte-identical in its SQL to today's fold; `overlay.ts` is
  unchanged except a comment.
- **I3 — Settlement does not bring a death-reported member back to the directory;** only the report's release (innocent finding)
  AND the overlay lifted do.
- **I4 — The download's two offer sections are `[]`, never a missing key,** while the report stands, and return as for any member
  once it does not.
- **I5 — Every other section of the download is unchanged** for a death-reported member — RULED (`-549` Q1 A: the consent record
  and activity log stay complete).
- **I6 — No member-facing word changes.** No i18n key, no copy, no `apps/public` / `apps/mobile` file.
- **I7 — The directory discloses no reason for an omission** (`-146`): a death-reported member is simply absent, indistinguishable
  from any other omission (no new field, no count of omissions).
- **I8 — A held download never leaves the system** (`-549` Q2 B): no route decrypts, grants or reports as `ready` an export built
  before a standing death report; a download built AFTER the report is never held; a new one can always be prepared at once.

## Acceptance Criteria

1. **AC1 — the directory predicate (QE1, QE2).** `NOT_DECEASED(now)` = `NOT_ACCOUNT_FROZEN(now)` AND
   `noStandingDeathReportSql(sql\`"members"."pariwar_id"\`, sql\`"members"."member_id"\`)`; `NOT_ACCOUNT_FROZEN`'s SQL is the old
   fold unchanged; `directoryRosterPredicate` unchanged in shape; both the page and the count use it.
2. **AC2 — `directory-read.spec.ts` (live DB; QE3).** The leg *"a SETTLED claim releases the freeze — the member reappears"* is
   REPLACED. With REAL claims (a `claims` row naming the member + its events, or the projector helpers — recipe in TR12), each leg
   asserting BOTH `listPublicDirectoryMembers` membership AND that `countPublicDirectoryMembers` moved by the same amount, AND the
   `getMemberAccountOverlay(…).accountFrozen` value in the table (it proves WHICH half holds the member — a leg whose overlay did
   not lift tests nothing new):

   | Leg | Seed | Directory | `accountFrozen` | Held by | Conjunct removed (mutant) |
   |---|---|---|---|---|---|
   | (a) | claim `settled` | OFF | `false` | death-report half | ⭐ RED |
   | (b) | claim `denied_no_appeal` | OFF | `false` | death-report half | ⭐ RED |
   | (c) | claim `closed`, no finding | OFF | `false` | death-report half | ⭐ RED |
   | (d) | innocent finding on a CLOSABLE claim (`recordFraudFinding` closes it) | ON | `false` | neither — POSITIVE CONTROL | green |
   | (e) | innocent finding on an `approved` claim | OFF | `true` | overlay half (row `6-22c`) | green |
   | (f) | `settled`, then a GUILTY finding | OFF | `true` | BOTH — the guilty finding writes `claim.member_found_guilty` = `ACCOUNT_STICKY_FREEZE_EVENT_TYPE`, read by the overlay half's `stickyFrozenMemberSql` | green |
   | (g) | a `claims` row naming the member, read with a `now` BEFORE the claim's events (QE2: the death-report half is not as-of `now`) | OFF | `false` | death-report half | ⭐ RED |
   | (h) | a claims row naming ANOTHER member, and one in ANOTHER Pariwar | ON | `false` | neither | green |

   Title for (a), e.g. *"⭐ a SETTLED claim keeps the member OFF while the death report stands"* (no parentheses — TR7). The
   existing events-only as-of leg stays and keeps passing. Seed with DB timestamps ([[project_db_clock_ordering_tests_tie]]); never
   `ALTER` a shared table ([[project_test_only_ddl_use_pg_temp_clone]]). ⭐ RED-first: with the conjunct removed, EXACTLY (a), (b),
   (c), (g) go RED; (d), (e), (f), (h) stay green — record the mutant run. A different red set means a leg is mis-seeded (most
   likely a lifting event without `deceased_member_id` — TR12), not that the table is wrong.
   - (i) **Through the route** — one leg in `apps/api/tests/integration/public-pages/member-directory.spec.ts`: a member with a real
     `settled` claim is absent from `GET /api/v1/p/:pariwarId/public-pages/member-directory` and from its total, beside a present
     control member. This is the only leg that runs the conjunct under the route's own `openScopeTx` (`SET LOCAL ROLE twt_app` +
     the Pariwar scope) — if the scope were missing, `claims` RLS would return no rows and the conjunct would pass everyone
     silently. RED under the same mutant.
3. **AC3 — `overlay-three-readers.spec.ts` stays green, expected values unchanged** (QE4); its header and the two source headers
   reworded as QE4 says.
4. **AC4 — the export gate (QE5).** In `assembleMemberExport`: one `isDeathReportStanding` read; standing ⇒
   `profile.partnerOfferInterests = []` and `profile.partnerOfferVisits = []`, and neither offer read runs; not standing ⇒ exactly
   today's behaviour.
5. **AC5 — the export spec (live DB).** A new describe in `packages/domain/tests/integration/data-export/partner-offer-interests.spec.ts`
   (reuse its `lead()` / `seedModule` / `seedPartner` / `seedLeadConsent` fixtures, and a `marketplace_partner_form_visits` row the
   way `apps/jobs/tests/data-export.test.ts` seeds one):
   - (a) a member with one interest and one visit and NO claim → both sections non-empty (the POSITIVE CONTROL);
   - (b) the same member with a claim naming them (open) → both `[]`, and both KEYS present (`'partnerOfferInterests' in profile`);
   - (c) the claim `settled` (overlay lifted) → still both `[]`;
   - (d) an innocent finding on a closable claim → both sections back;
   - (e) an innocent finding on an `approved` claim → both sections back (Q2 B has no freeze conjunct — the Policy meaning's ⚠ line);
   - (f) a guilty finding → both `[]`;
   - (g) I5 — ASK-1 is not built ahead of its answer: in ONE test, assemble the export, then add the claim with `seedClaim` (a bare
     `claims` row — the claim path itself writes no consent row and no member-actor audit line), assemble again, and assert
     `consent_records.json` and `audit_history.json` are deep-equal across the two builds — with the second build's two offer
     sections `[]` (so the claim was seen);
   - (h) for (b): no query naming `marketplace_lead_handoffs` or `marketplace_partner_form_visits` was issued — spy on the client's
     `query` (precedent: the `sqlTexts(spy)` helper in `packages/domain/tests/integration/member/identity-check-notice.spec.ts`;
     drizzle calls `client.query`, so the spy sees drizzle and raw SQL), with a control showing the same spy DOES see those tables
     for (a).
   ⭐ RED-first: removing the gate turns (b), (c), (f), (h) RED; (a), (d), (e) stay green.
6. **AC6 — the job's strict parse, through the production caller.** One leg in `apps/jobs/tests/data-export.test.ts`: a member
   who HAS one partner-offer interest and one partner-form visit (seed them as the file's existing Story 12.3 and Story 12.5b legs
   do) AND a claim naming them → the export builds and strict-parses (`ProfileSection` `.strict()`), with both keys present as
   `[]`. ⚠ Without the seeded offer rows `[]` proves nothing — every member with no offers gets `[]`. This is the only leg that
   runs the gate inside the job's own `withPariwarScope`; an unscoped `claims` read would return no rows and fail OPEN. The
   file's existing 12.3 / 12.5b legs are the positive control (same seeds, no claim, non-empty). ⭐ RED-first with the gate
   removed.
7. **AC7 — fences and gates green.** The apps/api unit suite (N1 fence, `erasure-and-death-report-fence.test.ts`, unchanged
   expected map), typecheck, eslint on changed files, and `ci:local` on a FRESH container (Task 6).
8. **AC8 — records at landing (Task 7).** Roster Row 63 (b) MET by a dated line naming the landing commit (and the row's
   `current_status` closed if (a) and (b) are both met — read its closing rule first); Story 12.4's KD-1 and KD-3 and Story 12.1's C4
   (the directory half) get "Closed by" lines; Row 54 (b) a dated line (Q2 B built; counsel's question still open); the epics stub
   a dated line; `deferred-work.md` 12.4b-PQ2 "Closed by" the landing. Nothing is recorded ahead of its evidence
   ([[feedback_record_unattested_no_backfill]]).
9. **AC9 — the hold (QE11–QE13).** `isExportHeldByDeathReport` is true exactly when the report stands AND a standing claim was filed
   at or after `ready_at`; at each hand-over point (G17 (1)–(3)) a held export is flipped to `expired` with its artifact nulled
   (COMMITTED), the existing refusal answers, and one QE15 audit line is written. A non-held export behaves exactly as today.
10. **AC10 — the hold's specs (live DB), each RED-first against the hold removed, each beside a positive control:**
   - (a) domain (`packages/domain/tests/integration/data-export/`): held ⇔ (report stands AND filed ≥ `ready_at`) — legs: no claim
     → not held; claim filed BEFORE `ready_at` → not held (built after the report — the ⭐ guard against holding every
     download); claim filed AFTER `ready_at` → held; that claim released by an innocent finding → not held; a GUILTY finding →
     still held; another member's claim / another Pariwar's → not held; at the cap → held;
   - (b) the app download (`apps/api/tests/integration/data-export/…`): held → 410 `data_export.expired`, the row is `expired`
     with a null artifact AFTER the response (the flip committed — query it from a fresh connection), one audit line; a
     non-held export of a death-reported member (built after the report) → 200, and its `profile.json` offer sections `[]`;
   - (c) the member-direct redeem: held → 404 `member_data_rights.grant_not_found`, row flipped; control → the ZIP;
   - (d) grant issuance, both channels: held → the existing 409, row flipped, NO grant row written; control → a grant;
   - (e) QE14 — with a held `ready` export, the member's `POST /api/v1/member/data-export` creates a NEW export (a different id,
     `pending`) and the held one is `expired`; the same for the staff request route; `GET …/data-export/:id` on the held id reports
     `expired`. ⭐ RED without QE14: the POST returns the held id.
11. **AC11 — the audit line never reaches the download.** For the member of AC10 (b), a later export's `audit_history.json` holds
   NO `member_data_export.held_after_report` line (actor ≠ member).

## Tasks / Subtasks

- [x] **Task 0 — governance FIRST (no code before 0.3)**
  - [x] 0.1 `git fetch origin`; `git diff --name-only bad19ca7..origin/main -- packages apps scripts`; re-locate G1–G16 by function;
        re-grep the NUMBERS on every ref and worktree ([[feedback_check_story_branches_before_analysis]],
        [[feedback_git_fetch_before_remote_reasoning]]). Re-enumerate G11 (every ZIP file that names an offer, a partner or a lead).
  - [x] 0.2 BigDev answers QE1–QE10 and ASK-1 / ASK-2. Record the answers verbatim. — 2026-12-03, presented in chat at BigDev's
        request; answer: *"proposal accepted, build note for panel"* ⇒ QE1–QE10 as proposed, ASK-1 (a), ASK-2 (a).
  - [x] 0.3 Write the author-commit `2026-12-03-548` (or the next free number) in `.decision-log.md` (newest first; anchor the insert
        on `^### Decision` — [[project_decision_log_writes_user_inserted]]): QE1–QE10 as answered; the `-147` cl.3 re-examination and
        its result; the departure from the export handler's "never in `assemble.ts`" comment (QE5), by name; the closure-precision
        line (`-544`'s policy sentence holds in full only once ASK-1 is settled); G14's correction; ASK-1 / ASK-2 as answered;
        **Supersessions: NONE** (`-544` is built, not varied); Not covered: whatever ASK-1 / ASK-2 leave open. Commit it ALONE.
  - [x] 0.4 ONLY IF ASK-1 and/or ASK-2 is answered "route": write ONE note from `trustee-panel-routing-note-TEMPLATE.md`
        (`trustee-panel-routing-note-2026-12-03-12-4b-download-after-a-death-report.md`), §0 gate first, the one deciding fact, honest
        costs on every option, "How much to trust" disclosing G14; run its E4 commands (an EMPTY result is a finding). Commit it ALONE,
        after the author-commit. BigDev sends it; record the sending in words when it happens ([[feedback_shown_to_panel_means_sent]]).
        Build NOTHING for PQ1 / PQ2.
  - [x] 0.6 BigDev answers QE11–QE16 (the download hold, `-549` Q2 B). Record the answers verbatim. — *"all proposed"*.
  - [x] 0.7 Author-commit `2026-12-03-550` (`5579e2d9`): QE11–QE16 as answered; BigDev's owner choice (*"Add it to Story 12.4b"*); the G17
        finding that a held download blocks a new one (QE14); the redeem's late-grant question carried to Task 3b.6. Commit it ALONE.
  - [x] 0.8 Records: `deferred-work.md` 12.4b-PQ2 a dated line (owner Story 12.4b, `-550`); epics dated line; ledger.
  - [x] 0.5 Records (additive only, `git diff --numstat` shows 0 deletions): `deferred-work.md` — a new section "Deferred from:
        story 12-4b-…" carrying `12.4b-KD1` / `12.4b-KD2` per ASK-1 / ASK-2's answers; a dated line under 12.3-W6 (QE7); epics.md a
        dated line under Story 12.4b naming the author-commit. Do NOT write any "Closed by" line yet.
- [x] **Task 1 — the directory predicate (AC1)**
  - [x] 1.1 `directory-read.ts`: rename the fold to `NOT_ACCOUNT_FROZEN(now)` (SQL unchanged — diff it); add `NOT_DECEASED(now)` as
        QE1; import `noStandingDeathReportSql` from `../claim/death-report.js` (check how `member/identity-validation.ts` imports it and
        match). Update both JSDocs and the `now` option's JSDoc (QE2).
  - [x] 1.2 Reword `overlay.ts`'s and `directory-read.ts`'s "three readers … equivalent" sentences (QE4). No logic change in
        `overlay.ts`.
- [x] **Task 2 — directory specs (AC2, AC3)**
  - [x] 2.1 Replace the "reappears" leg; add legs (a)–(h) per AC2's table (seed recipe TR12); update the describe header to say
        the events-only legs pin the overlay half. RED-first against the conjunct removed — the red set must be EXACTLY (a), (b),
        (c), (g); record it.
  - [x] 2.2 `overlay-three-readers.spec.ts`: header only (QE4); run it.
  - [x] 2.3 `apps/api/tests/integration/public-pages/member-directory.spec.ts`: add leg (i) (AC2); every existing leg green
        unchanged; (i) RED under the mutant.
- [x] **Task 3 — the export gate (AC4)**
  - [x] 3.1 `assemble.ts`: import `isDeathReportStanding` from `../claim/death-report.js`; gate both sections as QE5; a short
        comment citing `-544` Q2 B and the author-commit — and NOT the words "death report" in any file the microcopy gate scans
        (this file is not scanned; TR5).
  - [x] 3.2 Amend the comment in `apps/api/src/modules/data-export/handlers.ts` (QE5, dated).
- [x] **Task 3b — the download hold (AC9; QE11–QE15)**
  - [x] 3b.1 `packages/domain/src/data-export/`: `isExportHeldByDeathReport` (calls `listStandingDeathReports` — re-grep the N1
        fence's import pin for `data-export/` first) and `cancelHeldExport` (flip + null artifact, returns whether it flipped);
        export them through the package index the routes use.
  - [x] 3b.2 The app download (`data-export/handlers.ts` `download`): after the existing consumed / expired / ready guards and
        BEFORE the decrypt — held ⇒ cancel, commit, audit, 410 `data_export.expired`.
  - [x] 3b.3 The redeem (`member-data-rights/handlers.ts` `redeemDelivery`): BEFORE the decrypt — held ⇒ cancel, commit, audit,
        the existing 404.
  - [x] 3b.4 Grant issuance (`grantMemberDirectDelivery`, `grantStaffMediatedDelivery`): where the export row is read — held ⇒
        cancel, commit, audit, the existing 409; no grant row.
  - [x] 3b.5 QE14: both request routes (`data-export` `request`, `member-data-rights` `requestExport`) and the active-export reads
        cancel a held active export before deciding "already active". Keep the existing concurrency path (the unique-index
        winner) intact — re-read its comment.
  - [x] 3b.6 Trace (record in Completion Notes; do NOT fix unless it lets a HELD export out): can a member-direct grant be redeemed
        after its export's `expires_at`? (`-549` Not covered.)
- [x] **Task 4b — the hold's specs (AC10, AC11)** — RED-first against the hold removed in each route; record the mutant runs.
- [x] **Task 4 — export specs (AC5, AC6)** — legs (a)–(h) of AC5, the jobs leg of AC6. RED-first; record the mutant.
- [x] **Task 5 — fences** — run the apps/api unit suite (N1); confirm the expected-count map is unchanged.
- [x] **Task 6 — verification** — typecheck; eslint on changed files; the domain live specs above + `data-export.spec.ts` +
      `marketplace/partner-form-visit.spec.ts` + 12.3's shelf specs that call `isDeathReportStanding` (unchanged; a smoke run);
      `ci:local` on a FRESH `postgres:16.16` container, never `:5432` ([[project_prepush_hook_inherits_5432]],
      [[project_live_db_test_gotchas]]). Record every red with its job, and each re-run ([[project_ci_flakes_seen_2026_12_02]]).
- [ ] **Task 7 — records at landing (AC8)** — after the fast-forward (`scripts/land.sh --dry-run <pr>` first —
      [[feedback_land_prs_by_fast_forward]]) and `main`'s `ci.yml` result: Row 63 (b) MET (and the row closed if its rule says so);
      KD-1 / KD-3 / 12.1 C4 (directory half) "Closed by"; Row 54 (b) dated line; epics stub dated line; ledger. ⚠ Then re-read the
      roster for any OPEN row that still holds the directory's go-live — if none remains once Row 63 closes, RECORD that as an
      observation for BigDev (Row 17 is closed; the kill switch defaults enabled — G7); do not plan it
      ([[feedback_gap_analysis_observational]]).

## Dev Notes

### Current state (what this story changes, what must be preserved)

- **Changes:** one predicate in `directory-read.ts` (split + one conjunct); one gate in `assemble.ts`; the download hold (a domain
  helper + checks in the two export route modules — G17); comments in `overlay.ts`, `directory-read.ts`,
  `overlay-three-readers.spec.ts`, the export handler; specs.
- **Must be preserved:** the directory's state / moderation / KYC-join / district / paging behaviour (every other leg of
  `directory-read.spec.ts`); the overlay half exactly (the Story 6.4 aggregate, the sticky guilty leg, as-of `now`); the count and
  the page agreeing; every export section other than the two; `readPartnerOfferInterests` and its TR34 legs; `death-report.ts`
  byte-for-byte; every existing download / grant / request behaviour for a member with no standing report (one-time, 24 h,
  step-up, the three-part staff gate, the active-export idempotency and its unique-index race path).

### Traps (TR)

- **TR1 — An events-only seed cannot see the new conjunct.** `death-report.ts` reads `claims`, not `events_log` (G3, G4). Every new
  leg must create a `claims` row (`seedClaim`) or go through the projector; a leg that seeds only events tests the overlay half and
  passes whatever the new code does.
- **TR2 — The positive control.** "OFF" legs pass vacuously if the member would be absent anyway (no KYC row, wrong state, wrong
  Pariwar). Each describe carries an innocent-finding "back ON" leg, and `seedDirectoryMember` (member + KYC row) is the seed.
- **TR3 — `recordFraudFinding` needs a flagged claim** (`flagClaimForFraudInvestigation` first) and a `pg.PoolClient`, not the
  drizzle `tx` (G5). Copy `overlay-three-readers.spec.ts`'s `investigate()`.
- **TR4 — RLS.** Directory reads need `enterAppScope(client, pariwar)`; `claims` and `claim_nominee_findings` are RLS-scoped. A
  test that forgets the scope sees zero claims and the conjunct silently passes everyone.
- **TR5 — The microcopy gate** scans member-facing app code (`components/offer-shelf/`, `app/(offers)/`, admin code) and fails
  "report" in comments ([[project_microcopy_gate_scans_admin_code]]). This story edits none of those directories; if a change ever
  reaches one, write "death-reported".
- **TR6 — Clock ties.** Seed events with DB time or explicit, well-separated instants; one transaction's `now()` is constant
  ([[project_db_clock_ordering_tests_tie]]).
- **TR7 — `vitest -t` with parentheses matches nothing and exits 0** ([[project_vitest_t_filter_regex_false_green]]) — titles here
  contain "(`-544` Q1 B)"; filter on a paren-free fragment and require the expected pass count.
- **TR8 — Markdown in JSDoc.** `**cl.3**` contains `**/` and closes the comment ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR9 — A first-occurrence source pin** can be retargeted by a comment quoting a pinned call
  ([[project_source_pin_first_occurrence_comment_trap]]) — at the pin, the only apps/api unit test reading `directory-read.ts` is
  `directory-page-size-cap.test.ts` (it pins `DIRECTORY_PAGE_SIZE_CAP`, not the predicate); re-grep before renaming.
- **TR10 — The jobs test DB** (`apps/jobs/tests/data-export.test.ts`) runs on its own live DB port; follow its header, not the
  domain's.
- **TR11 — A killed `ci:local` leaves a dirty container** — rebuild it ([[project_live_db_test_gotchas]]).
- **TR12 — Seeding a claim the overlay can see LIFT.** The overlay fold matches events on `payload ->> 'deceased_member_id'`; a
  lifting event without that key never lifts the freeze, so the leg is held by the overlay half and tests nothing new (AC2's
  `accountFrozen` column catches it). Helpers: `claimAt` / `emitClaim` from `packages/domain/tests/integration/claim/_one-payment-fixtures.ts`
  and `driveClaimTo` from `_helpers.ts` (it reaches `verifier_approved` at most). `claimAt(…, 'settled')` and `claimAt(…, 'closed')`
  already put `deceased_member_id` on their lifting event; `claimAt(…, 'denied')` stops at `claim.verifier_denied`, so emit
  `denied_no_appeal` by hand — `emitClaim(client, pid, cid, mid, 'denied', 'denied', 'claim.denied_no_appeal', { deceased_member_id:
  mid })` — exactly as `overlay-three-readers.spec.ts` does. Use `{ bare: true }` unless the leg needs the nominee name-check
  fixtures.

### Carried to other owners (KD) — recorded at Task 0.5, per the ASK answers

- **12.4b-KD1** (ASK-1 (b) only) — the download's consent rows and audit lines about offers after a death report. Trigger: Row 62's
  go-live (offer records first exist in production) — or the Panel's PQ1 if routed.
- **12.4b-KD2** (ASK-2 (c) only) — a download built before the report, fetched after. Same trigger.
- **Observation (Task 7)** — after Row 63 closes, whether any OPEN roster row still holds the directory's go-live (G7, G8).

### Testing standards

Live-DB specs on a fresh `postgres:16.16` container, never the shell's `:5432`; every new leg RED-first against a mutant of its fix;
refusal / absence legs carry a positive control ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]); time in SQL;
assertions on MEMBERSHIP of ids the test seeded, not global counts — except count deltas the test itself caused.

### Project Structure Notes

- Updated: `packages/domain/src/member/directory-read.ts`, `packages/domain/src/member/overlay.ts` (comment),
  `packages/domain/src/data-export/assemble.ts`, `apps/api/src/modules/data-export/handlers.ts` (comment),
  `packages/domain/tests/integration/member/{directory-read,overlay-three-readers}.spec.ts`,
  `packages/domain/tests/integration/data-export/partner-offer-interests.spec.ts`, `apps/jobs/tests/data-export.test.ts`,
  `apps/api/tests/integration/public-pages/member-directory.spec.ts`; the hold: `packages/domain/src/data-export/` (a new
  helper file + the package index), `apps/api/src/modules/data-export/handlers.ts`,
  `apps/api/src/modules/member-data-rights/handlers.ts`, their integration specs, a new domain spec.
- Records: `.decision-log.md` (`-548`, `-549`, ≥ `-550`), `deferred-work.md`, `docs/launch-gate-inventory/inventory-roster.md` (Rows 63, 54, 26
  pointer), `_bmad-output/planning-artifacts/epics.md` (Story 12.4b dated lines), `sprint-status.yaml`.
- Not touched: `death-report.ts`, contracts, api-client, `apps/public`, `apps/mobile`, migrations.

### References

- `_bmad-output/planning-artifacts/epics.md` — Epic 12 header; "Story 12.4b"; Story 12.4.
- `.decision-log.md` — `-146`, `-147`, `-155`, `-438`, `-486`, `-537`, `-542`, `-543`, `-544`, `-545`.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-02-12-4-after-a-death-report.md` — RULED (Q1 B, Q2 B); E3 (G14).
- `_bmad-output/implementation-artifacts/12-4-grief-context-module-shelf-suppression.md` — the `-147` cl.3 re-examination, the
  directory trace (REACHABLE), G1 / G2, KD-1 / KD-3, TR8 / TR9.
- `_bmad-output/implementation-artifacts/deferred-work.md` — 12.4 KD-1..KD-4; 12.1 C4; 12.3-W6.
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 17, 26, 54, 62, 63.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), in Claude Code, on the story's own worktree.

### Debug Log References

- Live DB: a fresh `postgres:16.16-alpine` on `127.0.0.1:5471` (container `twt-12-4b-pg`), 228 migrations; recreated fresh before
  `ci:local`. Never `:5432` / `:5433`.
- `apps/api` `tsc --noEmit` aborts (SIGABRT) at the default heap — run with `NODE_OPTIONS=--max-old-space-size=4096`
  ([[project_api_build_tsc_at_default_heap_edge_8gb_mac]]); rc 0.
- Jobs leg first failures, fixed in the test: a lead on a `partner_form` offer is refused by a DB guard (12.5b I2) — the leg seeds a
  `trust_sends` offer for the interest; `claims.intake_channels` needs `::claim_intake_channel[]`.

### Completion Notes List

- **Task 1 (`4a94277f`).** `NOT_ACCOUNT_FROZEN(now)` = the old fold, renamed — its SQL diffed BYTE-IDENTICAL; `NOT_DECEASED(now)` =
  it AND `noStandingDeathReportSql("members"."pariwar_id", "members"."member_id")`, called. JSDoc on both halves, the `now` option
  (QE2), the module header; `overlay.ts` comments only (QE4).
- **Task 2 (`4a94277f`).** The "reappears" leg removed; a new describe with REAL claims, legs (a)–(h), each asserting the overlay
  verdict and the count; leg (i) in `member-directory.spec.ts` through the route's own scope. **Mutant (conjunct → TRUE):** (a)
  (b) (c) (g) RED, and **(h) RED too** — the leg carries its own control (the claim naming `other` DOES hide `other`, a
  death-report-only fact); its "does not hide this member" half stays green. Recorded in the spec's table; AC2's table listed (h)
  green. (d) (e) (f) green as predicted. (i) RED. `overlay-three-readers.spec.ts` green, expected values unchanged.
- **Task 3 (`898058fa`).** `assembleMemberExport`: one `isDeathReportStanding` read (`offerSectionsWithheld`); standing ⇒ both
  sections `[]`, neither offer read runs. Handler comment dated (QE5).
- **Task 4 (`898058fa`).** AC5 (a)–(h) in `partner-offer-interests.spec.ts` (real claims and findings; (g) before/after in one
  test — the consent file non-empty so the comparison is not vacuous; ⚠ the member has NO audit lines in this fixture, so the
  `audit_history.json` half of (g) compares two empty lists — the gate never touches that section's code); AC6 in
  `apps/jobs/tests/data-export.test.ts` with an interest + a visit seeded. **Mutant (gate = false):** AC5 (b) (c) (f) (h) RED and
  (g) RED (its "the claim was seen" assertion); (a) (d) (e) green; AC6 RED.
- **Task 3b (`4d2a0ae2`).** ⚠ **Shape, versus the story's wording:** one pre-step, `cancelHeldExports` (apps/api), in its OWN
  committed transaction, BEFORE each of the eight routes (app request / status / download; staff request / active read; both grant
  issuances; the redeem) — instead of a check inside each route. Each route's EXISTING code then answers (410 / 404 / 409; a new
  request finds no active export). Reason: the routes roll back on a throw, and the grant routes hold an idempotency key that a
  committed-then-refused act must not keep. Domain: `isExportHeldByDeathReport(readyAt, standing)` is PURE (the story named a
  db-reading signature) plus `cancelHeldExportsForMember(db, {pariwarId, memberId})` (the story's `cancelHeldExport`). ⚠ A `ready`
  row with NO `ready_at` (only a hand-made row) is HELD while a report stands — fail closed, beyond QE11's text. Audit: one
  `member_data_export.held_after_report` line per cancellation via `audit.writeAuditEntry(servicePool, { actorId: null })` —
  ⛔ `emitAuthAudit`, whose `actorId: null` falls back to the request's actor (the member).
- **Task 3b.6 — trace (`-549` Not covered), recorded, NOT fixed:** grant issuance checks the export's `status === 'ready'` only
  (not `expires_at`), and the redeem checks only that the artifact is present; the vacuum runs hourly (`15 * * * *`). So between an
  export's `expires_at` and the next vacuum (up to ~1 h), a member-direct grant can still be ISSUED and REDEEMED, and a grant
  issued just before expiry is redeemable for its own TTL after it. It does NOT let a HELD export out (the hold selects `ready`,
  uncollected rows with no expiry bound). Pre-existing (Story 10.21's surface) — `deferred-work.md` `12.4b-O1`.
- **Task 4b (`4d2a0ae2`).** Domain `death-report-hold.spec.ts` (10 legs); API `data-export/death-report-hold.spec.ts` ((b), (b2)
  control, (e1) request, (e2) status, AC11 through a real `assembleMemberExport`); `delivery-and-correction.spec.ts` ((c) redeem,
  (d) both issuances, (e) active read, (e) staff request). **Mutants:** helper always-false → 5 domain legs RED; pre-step no-op →
  all 6 route legs RED; EACH of the 8 call sites removed alone → exactly its own leg RED (a first draft ran a read before the
  request in the same leg, which would have hidden the request route's pre-step — split before the mutant runs).
  ⚠ **An existing leg changed:** `6.38 N8 — SEE stays open: the member-direct DELIVERY…` seeded a ready export (no `ready_at`)
  BEFORE filing the claim — exactly the sequence `-549` Q2 B cancels. Its intent (a member whose report stands can still be given
  their data) is kept with an export built AFTER the claim.
- **Task 5.** `apps/api` unit suite (`env -u DATABASE_URL`): 95 files, 1,252 passed / 1 skipped; the whole package: 108 files
  passed, 167 skipped (DB-gated). The N1 fence's expected-count map is unchanged (nothing copies the release SQL or names the
  finding kind).
- **Task 6.** Typecheck `@twt/domain`, `@twt/jobs`, `@twt/api` rc 0; eslint on every changed file rc 0. Domain smoke (data-export,
  member, death-report, release-rule-agreement, marketplace): 57 files, 698 passed.
  **`ci:local`** at `4d2a0ae2` on a FRESH `postgres:16.16-alpine` (:5471, 228 migrations), `NODE_OPTIONS` unset: **40 / 41** —
  `integration-tests` and every gate GREEN; the ONE red is `typecheck`: `@twt/api:typecheck` "JavaScript heap out of memory"
  (exit 137) at Node's ~2 GB default on this 8 GB Mac. ⚠ NOT this story's code — measured with `tsc --noEmit
  --extendedDiagnostics`: this branch 2,136,846 K, the base `bad19ca7` 2,469,195 K (the base is HEAVIER; both over the default).
  The API's `typecheck` script carries no heap flag (its `build` got 4 GB in 3.16-W12); `main` has stayed green on turbo cache
  hits. Re-run of the typecheck job alone with `NODE_OPTIONS=--max-old-space-size=4096`: **20 / 20**. A red followed by a green is
  NOT one green run — both recorded. `deferred-work.md` `12.4b-O2`; the fix (the same 4 GB flag on `typecheck`) is BigDev's call.

### File List

- `packages/domain/src/member/directory-read.ts`
- `packages/domain/src/member/overlay.ts` (comments)
- `packages/domain/src/data-export/assemble.ts`
- `packages/domain/src/data-export/death-report-hold.ts` (new)
- `packages/domain/src/data-export/index.ts`
- `apps/api/src/modules/data-export/death-report-hold.ts` (new)
- `apps/api/src/modules/data-export/handlers.ts`
- `apps/api/src/modules/member-data-rights/handlers.ts`
- `packages/domain/tests/integration/member/directory-read.spec.ts`
- `packages/domain/tests/integration/member/overlay-three-readers.spec.ts` (header)
- `packages/domain/tests/integration/data-export/partner-offer-interests.spec.ts`
- `packages/domain/tests/integration/data-export/death-report-hold.spec.ts` (new)
- `apps/api/tests/integration/public-pages/member-directory.spec.ts`
- `apps/api/tests/integration/data-export/death-report-hold.spec.ts` (new)
- `apps/api/tests/integration/member-data-rights/delivery-and-correction.spec.ts`
- `apps/jobs/tests/data-export.test.ts`
- `apps/api/package.json` (`typecheck` with a 4 GB heap — `0b95cd1c`, 12.4b-O2)
- Records: `.decision-log.md` (`-548`, `-549`, `-550`), `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-03-12-4b-download-after-a-death-report.md`,
  `_bmad-output/implementation-artifacts/deferred-work.md`, `_bmad-output/planning-artifacts/epics.md`,
  `_bmad-output/implementation-artifacts/sprint-status.yaml`, this story file.

### Change Log

- 2026-12-03 — v1.0: created by `bmad-create-story 12.4b` on `story/12-4b-after-a-death-report-directory-and-download` (own
  worktree), cut from `origin/main` `bad19ca7`. Ultimate context engine analysis completed - comprehensive developer guide created.
  Row backlog -> ready-for-dev. QE1–QE10 proposed; ASK-1 (the consent file and activity log) and ASK-2 (a download built before
  the report) for BigDev at Task 0.2. No code, no decision entry yet.
- 2026-12-03 — v1.1: validated (`bmad-create-story validate 12.4b`, BigDev: "all"). AC2 recast as a table of legs × which half
  holds each × the mutant; the red set CORRECTED to (a), (b), (c), (g) — a guilty finding writes the sticky freeze
  (`claim.member_found_guilty`), so (f) is held by the overlay half too and stays green under the mutant; AC2 (i) a route-level
  leg through `openScopeTx`; AC6 seeds an interest and a visit (else `[]` is vacuous) — the only leg through the job's
  `withPariwarScope`; AC5 (g) a before/after build in one test; TR12 the lifting-event seed recipe (`deceased_member_id` on the
  payload; `denied_no_appeal` by hand); Q1 B's and Q2 B's "what changes for a person" quoted — Q1's "at once" exception on an
  `approved` claim was disclosed in the note (composition stands; `-545` precedent), Q2's "says nothing about partner offers" is
  the APPROVED option's own text, which strengthens ASK-1 (a). Verified at `bad19ca7` (= `origin/main` after `git fetch`): the
  N1 fence counts copies and literals, not calls; `claims` / `claim_nominee_findings` SELECT + tenant RLS for `twt_app`; every
  `-544` quotation present. No code, not committed.
- 2026-12-03 — v1.2: Task 0 DONE. BigDev: *"proposal accepted, build note for panel"* (QE1–QE10 as proposed; ASK-1 (a), ASK-2 (a)).
  Author-commit `2026-12-03-548` (`a09badfa`) committed ALONE; the routing note
  `trustee-panel-routing-note-2026-12-03-12-4b-download-after-a-death-report.md` (`16c40d6a`) committed ALONE after it — PQ1 (our
  reading A: keep the consent / activity lines, record the corrected description), PQ2 (our reading B: cancel a download prepared
  before the report; the existing `dataExport.expired` message); E4 run at authoring, all 14 commands non-empty; WRITTEN, NOT
  SENT. Found at Task 0.1: the consent and audit lines carry NO offer or partner name, so ASK-1's draft option C was replaced
  (`-548` item 15); a partner-form visit writes no member audit line; a built download is collectable once for 24 h. Records:
  `deferred-work.md` 12.4b-PQ1 / PQ2 + a dated line under 12.3-W6; epics dated line; ledger `2026-12-03g`.
- 2026-12-03 — v1.3: the routing note SENT — BigDev, verbatim: *"Hindi is fine and sent"* (the Hindi of Q2 B's reused
  `dataExport.expired` message read before sending). Channel, time and text-identity not recorded. E4 re-run on `54b06a5f` (note
  unchanged since `16c40d6a`, no code change, `origin/main` still `bad19ca7`): 14/14 non-empty. Awaiting the ruling; the build
  does not wait on it.
- 2026-12-03 — v1.4: the Panel RULED — Decision `2026-12-03-549` (`bf58c0c9`, Trustee-ratified, DR + KB, relayed: *"by DR and KB /
  Q1 A, Q2 B"*), both our suggestions. Q1 A: the consent record and activity log stay complete; `-544`'s description corrected
  (supersedes its descriptions in part, not its rule); nothing built; Policy meaning and I5 updated. Q2 B: an uncollected download
  built before a standing report is cancelled at both delivery paths, the existing `dataExport.expired` message reused — TO BUILD;
  its owner (this story grown, or a new row) is BigDev's choice. Note's ⏳ block → RULED; deferred-work 12.4b-PQ1 Closed by,
  12.4b-PQ2 RULED / OPEN; ledger `2026-12-03i`.
- 2026-12-03 — v1.5: `-549` Q2 B's build ADDED to this story (BigDev: *"Add it to Story 12.4b"*). Traced at `bad19ca7`: the ZIP is
  decrypted only at the app download and the member-direct redeem; a staff-mediated grant's hand-over is its issuance; ⚠ a held
  `ready` export would block every new request for up to 24 h (the active-export rule) — QE14. QE11–QE16 PROPOSED; G17; I8;
  AC9–AC11; Tasks 0.6–0.8, 3b, 4b; AC8 adds 12.4b-PQ2's "Closed by". No code.
- 2026-12-03 — v1.8: 12.4b-O2 CLOSED (BigDev: *"add 4GB no issue"*) — `apps/api`'s `typecheck` runs tsc with a 4 GB heap, as its
  `build` does (`0b95cd1c`); verified uncached with `NODE_OPTIONS` unset, 16/16.
- 2026-12-03 — v1.7: dev-story — Tasks 1–6 DONE (`4a94277f` the directory, `898058fa` the download gate, `4d2a0ae2` the hold);
  mutant runs recorded per AC; the 6.38 N8 delivery leg re-seeded (an export built AFTER the claim); `12.4b-O1` (a late member-direct
  delivery, pre-existing) and `12.4b-O2` (the API typecheck heap) observed; `ci:local` 40/41 + the typecheck job re-run 20/20 at 4 GB.
  Row in-progress → review. Task 7 waits for the landing.
- 2026-12-03 — v1.6: QE11–QE16 accepted (BigDev: *"all proposed"*); author-commit `2026-12-03-550` (`5579e2d9`) committed ALONE.
  Task 0 DONE (0.6–0.8). deferred-work 12.4b-PQ2 dated line; ledger `2026-12-03k`. Next: Task 1.
