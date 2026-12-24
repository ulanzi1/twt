---
baseline_commit: 7253fb236
---

# Story 6.22d: The fraud register's member ban — a Pariwar Admin refers, a trustee imposes, the Super Admin lifts; the ban ends every membership

Status: done

<!-- v1.0 — created 2026-12-23 by `bmad-create-story 6.22d` in worktree `.claude/worktrees/6-22d-fraud-register-member-ban`, branch
`story/6-22d-fraud-register-refer-impose-lift-and-member-ban`, cut from `origin/main` `36b872922` and fast-forwarded to `7253fb236`
(`git fetch origin` 2026-12-23; the only commit between is a 3.19a records landing). ⚠ The branch's upstream was UNSET at creation
([[project_story_branch_upstream_is_main]]) — the first push takes an explicit refspec.
v1.1 — validated 2026-12-23 (`bmad-create-story validate 6.22d`, BigDev: "all"), re-traced at `7253fb236` (= `origin/main` after
`git fetch`) by three read-only verifiers (governance; domain + DB; API / admin / RBAC / copy) and the author; every critical finding
spot-checked by grep in the repo before it was applied; then a fresh fix-diff review of the rewrite (3 HIGH / 14 MEDIUM / 13 LOW,
all the pass's own) applied the same day.
v1.2 — 2026-12-23: DL0–DL15 ANSWERED, all A as recommended (BigDev: *"apply all and commit"*, confirmed as "DL0–DL15 as recommended");
recorded in author-commit `-622` (`1460b9aff`, committed ALONE). Task 0.2 and 0.4 done; 0.3, 0.5, 0.6 open.
v1.3 — 2026-12-23: the Panel note WRITTEN (`27d63aab3`, ⛔ sent); Task 0.3 done. Q4's Hindi approved by BigDev.
v1.4 — 2026-12-23: Task 0.5 records written (roster Row 75, `6.22d-D1`, `6.22d-F3`, four dated lines, the `epics.md` entry); Task 0
(0.1–0.6) done; the SENT line and the landing records stay owed.
v1.5 — 2026-12-23: the Panel note SENT (`dd41d8b00`); Task 0 complete. Awaiting the Panel's ruling on Q1–Q7.
v1.12 — 2026-12-24: LANDED on `main` by fast-forward (PR #412, `2962f5d28..3c00f3619`); Status done. Code review rounds 1–2 and the adversarial review of the round-2 patches are in the Review Findings; the landing records are in the Change Log row 1.12.
Re-locate every code claim by FUNCTION, not by line number — line numbers rot.

§0 GATE (the routing template's, applied FIRST): the SANCTION is the Panel's and is RULED (`-238` cl. 2–5, `-240` cl. 2, 3, 5, `-477`
Q1, Q3–Q6, `-480` F3–F5). WHAT this story builds, WHERE the record lives, WHICH keys exist and WHO holds them are the AUTHOR's (DL —
BigDev at Task 0.2). SEVEN edges decide what a person meets, or narrow / read a ratified text, and are NOT ruled — PQ1–PQ7, in ONE note.
Three facts the Panel ruled without knowing are TOLD, never asked (TL1–TL3) — and a TL line never carries a choice
([[feedback_told_line_must_not_carry_panel_choice]]).

GLYPH REGISTER: `⛔` negates the word it precedes · `⭐` emphasis / action · `⚠` a hazard. ⛔ `file:NNN` cites into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` — cite those by decision id / row key / phrase
([[feedback_story_validate_footguns]] #19). Bare `DLn` / `PQn` / `Gn` mean THIS story's; another story's is written `6.22 DL9`.

NUMBERS: this file claims none. Decision id, migration number, catalog version, roster row, ADR number and ledger letter are each "the
next free one" at the commit that takes it, READ LIVE across every branch and worktree (`git worktree list`, `git branch -a`,
`git show <branch>:<file>`). Snapshot at validation: newest decision on any branch `-621` (Story 3.19b's, on its worktree branch ⇒
`-622`), newest migration `0240` (⇒ `0241`), `PERMISSION_CATALOG_VERSION = 72` (keys 107), newest roster row 74, newest ADR `0051`,
newest ledger letter `2026-12-23m` (this story's validate line; `k` is its creation line; 3.19b's branch holds `i`, `j` and `l`).

LETTERS: **G** = found facts (G1–G17) · **N** = invariants (N1–N8) · **DL** = build decisions (DL0–DL15, ANSWERED — all A, `-622`) · **PQ** = Panel
questions (PQ1–PQ7) · **TL** = told lines (TL1–TL3) · **TR** = traps · **AC1–AC14**. -->

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** Story 6.22 built the investigation: a helpline operator flags a death claim, a District
> Admin confirms the member alive and finds them innocent or guilty. A guilty finding today keeps the member's death locks and freezes
> their account for ever — and does NOTHING else: no termination, no ban, no member event. This story builds what the Trustees ruled
> comes next (`-238`, `-240` cl. 5, `-477` Q5 / Q6): the member's **Pariwar Admin refers** a ban, **a Trustee Panel member imposes** it
> (never the person who referred it), the imposition **ends every membership** the person holds, and **only the Super Admin can lift
> it**. The ban is a record in a new register that row `6-22e` will later extend to filers (one register, not two — 6.22b E9).
> It does ⛔ bar anyone at joining: the Panel ruled no bar by mobile number until PAN or Aadhaar is collected (`-477` Q3 C), and
> no planned row collects a joining member's PAN (`-240` cl. 2) — the bar at joining stays THIS row's, owed with a trigger (DL12).

**What already ships and this story REUSES — rebuild none of it:**

- The guilty finding: `claim_nominee_findings` kind `member_found_guilty` (migration `0196`), written by `recordFraudFinding`
  (`packages/domain/src/claim/fraud-investigation-persist.ts`) through `recordMemberGuiltFinding` (`claim/nominee-lock.ts`); the step log
  `claim_fraud_investigation_steps` (`0197` / `0198`); the sticky freeze `ACCOUNT_STICKY_FREEZE_EVENT_TYPE` (`member/overlay.ts`).
- Termination: the domain writer `moderateMember` (`packages/domain/src/member/moderation/write.ts`, runs in the CALLER's tx) and its
  legal transitions (`status.ts`); the API handler's `performAction` (`apps/api/src/modules/member-moderation/handlers.ts`) with its
  notice enqueue and audit; `revokeAllMemberSessions` (exported from `member-auth.repo.ts`).
- The §8.8 appeal: `member_moderation_appeals`, `fileMemberModerationAppeal` / `decideMemberModerationAppeal`
  (`member/moderation/appeal-persist.ts`), the adjudicator exclusion `ModerationAppealAdjudicatorExcludedError` (`errors.ts`,
  `getAppealExclusionActorIds`).
- The actor-separation precedents: `ModerationAppealAdjudicatorExcludedError` (10.22), `fraud_investigation.finder_is_flagger` (6.22),
  and `holdsPariwarRole(db, actorId, pariwarId, role)` (`packages/domain/src/disaster-window/lock.ts`, `-598` DL2 — reads `role_grants`
  at `scope_dimension = 'pariwar'`, so a derived / global `super_admin` never counts).
- The intake door `resolveClaimIntakeDoor` (`claim/intake-door.ts`, Story 6.38) and its call sites in `claim/icp.ts`.
- The staff-email outbox PATTERN (6.25 / ADR-0040; its later uses ADR-0043 memorial take-down, ADR-0045 field-worker move) — the
  pattern, ⛔ the 6.25 table (DL10).
- The admin step-up: `requireStepUp(deps, actionContext: string)`; `StepUpPanel` (`apps/admin/src/modules/workplaces/StepUpPanel.tsx`);
  the context-constant precedent `FRAUD_FINDING_STEP_UP_CONTEXT` (contracts).
- 6.22's helpers: `hasVisibleText` (RB11, exported from `claims.fraud-investigation.handlers.ts`), the error-code pin
  `FRAUD_INVESTIGATION_ERROR_CODES` + `translateFraudRefusal` + `fraud-investigation-error-codes.test.ts`, the RB7 audited read.

## Story

As **the Trust** — a Pariwar Admin referring, a Trustee Panel member imposing, the Super Admin lifting —
I want **a member found guilty of taking part in a false death claim to be banned through three separate people's recorded acts, the
ban ending every membership they hold, and lifted only by the Super Admin**,
so that **the sanction the Trustees ruled (`-238` cl. 2: *"never joining or re-joining … Indefinite … ⛔ Not appealable … The Super
Admin may lift it"*) exists as a record, cannot be imposed or lifted by one person alone, and cannot be undone by a back door.**

⚠ **What this story does NOT yet guarantee (say so wherever it is described):** a banned person can still join again on a NEW mobile
number (`-477` Q3 C's accepted cost — and no planned row ends it, TL3); and the in-app copy and the decline / termination / appeal /
lock / disclosure behaviours are built to the SUGGESTED answers of PQ1–PQ7 and go live only when the Panel has ruled them (DL0, the new
roster row). *(2026-12-24: RULED — every PQ as suggested, `-623` (Trustee-ratified, DR + KB; `fe2300023`, alone); go-live still waits on Row 75 (b)–(g).)*

## The rulings this story builds on (quote, never paraphrase)

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| `-238` cl. 2 | *"BLACKLISTING IS A NEW SANCTION, ABOVE TERMINATION. It means **never joining or re-joining**. **Indefinite.** **⛔ Not appealable.** The **Super Admin may lift it.**"* | Trustee-ratified (DR + KB) |
| `-238` cl. 3 (as replaced by `-240` cl. 5) | *"operator flags → District Admin verifies and confirms → escalate to Pariwar Admin → … the Pariwar Admin **refers**, and the **STATE TRUSTEE imposes**."* | Trustee-ratified; the imposer re-ruled by `-477` Q5 A |
| `-238` cl. 5 | the member is *"terminated and blacklisted"* | Trustee-ratified |
| `-238` (the §8.8 narrowing) | *"a member may appeal the termination and ⛔ **not** the exclusion … The **Super Admin lift** is the only remedy."* | The transcriber's reading in the `-238` entry (⛔ a clause); its basis is cl. 2's ratified *"Not appealable"* |
| `-240` cl. 2 | *"REACH — filers only. The ban reaches **the person who filed**. Members are asked ⛔ **nothing** new"* — i.e. no row asks a JOINING member for PAN / Aadhaar | Trustee-ratified |
| `-240` cl. 3 | *"Only an **exact** identifier (PAN, Aadhaar token) may bar automatically."* | Trustee-ratified |
| `-240` cl. 5 | *"THE BAN IS TRUST-WIDE, AND IMPOSED ONE LEVEL UP. The Pariwar Admin **refers**; the **State Trustee imposes**; the **Super Admin may lift**."* (The entry's *"a Super Admin who both imposes and lifts leaves the lift checking ⛔ nothing"* is the transcriber's supersession note, ⛔ Panel text.) | Trustee-ratified |
| `-477` Q1 B | the guilty arm keeps the locks (*"they cannot leave or erase, and they stay off the public Member Directory"*); cost accepted: *"A member **wrongly** found guilty stays locked for ever."* The note put B as *"A guilty member stays locked **until the ban is decided**"* and the entry's Policy meaning repeats *"until the ban is decided"*; the REJECTED C was *"Lift on guilt only once the ban is imposed or declined."* ⇒ PQ5 | Trustee-ratified; BUILT by 6.22 (locks for ever) |
| `-477` Q3 C (widened) | *"No bar until PAN or Aadhaar is collected … Nothing changes at joining for now"* + *"but flag the mobile number so that membership approver would know."* Cost accepted: *"A member found guilty can rejoin, on any number, until legal advice clears the identifiers."* | Trustee-ratified |
| `-477` Q4 B | a barred joiner is told: ***"We cannot register this mobile number. If you think this is a mistake, please call the helpline."*** (English only ruled) | Trustee-ratified |
| `-477` Q5 A | *"A Trustee Panel member imposes … The ban is imposed by a trustee, never by the person who referred it."* Cost: *"…leaves one trustee to hear the appeal."* | Trustee-ratified |
| `-477` Q6 A | *"The ban ends every membership."* (the note's option label: *"End every membership."*) Cost: *"It ends memberships in Pariwars where they did nothing, without the warning and suspension the rulebook sets before a termination."* | Trustee-ratified |
| `-480` F3 A | *"When someone joins with a flagged number, the District Admin of their district is told — information only; the joining goes ahead."* Words NOT ruled (*"BigDev's to approve with the build, or a one-line confirm"*). | Trustee-ratified |
| `-480` F4 A | *"No separate appeal of the finding; the termination's appeal is the route once the ban is built."* As put, "What changes": *"A wrongly found member appeals the termination, as the rulebook allows."* Cost: *"Until the ban and termination are built, a wrongly found member has no route at all."* F4 B's cost (rejected): *"the one who imposes a ban … cannot hear the appeal"*. | Trustee-ratified |
| `-480` F5 B | when a ban ends a membership in another Pariwar, *"That Pariwar's Pariwar Admin is told."* As put, "Who learns what": ***"One admin per Pariwar."*** Cost: *"One more person learns"*. How / words NOT ruled. | Trustee-ratified |
| `-099` cl. 1 | §8.2: *"every ground on which the Trust may in fact suspend a member is authorised by this Niyamavali"* — financial fraud is ⛔ among them; §8.5: the termination grounds *"are stated separately from the grounds for suspension, and the two sets are not interchangeable"*; §8.5 ground 3: *"**Financial fraud** — obtaining, or attempting to obtain, Trust funds or benefits by deception."* + *"⛔ The six grounds are **not** a licence to invent further termination grounds in application code"*; §8.9 (tracked there): a new ground or sanction needs a Part 11 amendment | Trustee-ratified (cl. 1–7) |
| `-099` cl. 2 | §8.6 principle 2: *"Reason codes establish the ground; the Trustee Panel determines the sanction."* | Trustee-ratified |
| `-097` cl. 10 | §8.4a's table (tracked there): termination *"follows a prior suspension, absent an express Niyamavali exception"*; *"recoverable only by explicit Trustee reinstatement"* | Trustee-ratified |
| `-099` cl. 4 | Q4.1: *"the immediate path remains available where the governing rules permit the exception **and the authorised actor records the reason**"*; Q4.2: *"the Terminate control … gated by explicit re-confirmation. The confirmation must state that the seven-day dwell is still open and that the actor is invoking the immediate-termination route."* `ordinarilyResultsIn` per code is Q6 data (`reason-codes.ts`: *"⛔ no dev agent may substitute its own"*) | Trustee-ratified |
| `-121` cl. 10 | §8.8 (this entry is its only durable tracked copy): *"An allowed appeal **directs** that the act appealed against be undone; it does **not** itself undo it. Restoration from termination remains **an act of the Trustee Panel** (§8.4)"* | Trustee-ratified |
| `-423` Q3 B, `-430` Q2 A | a removed member's death claim is refused at the intake door (the door's `removed` arm, built by 6.38) | Trustee-ratified |
| `-561` (1) | *"ANY MEMBERSHIP OF THE NUMBER, IN ANY STATE (WITHDRAWN AND ENDED INCLUDED) — SUCH A NUMBER TAKES TODAY'S MEMBER PATH"* (the sign-up routing rule; `-571` Q1 A carries the same reading for field workers) | Trustee-ratified |
| `-127` cl. 6 | the `termination_access_block` flip is the Panel's own act (`-618` restates it) | Trustee-ratified |
| `-438` item 1 (6.22 DL0) | this row: *"refer → impose → lift (with decline arms), termination through `moderateMember`, the ban, **the bar at joining**, the register page, the member screen"*; *"`6-22d` mints its own keys"* (item 5, outside `-210`'s delegated mint, the `-421` QE6 / `-433` QE2 precedent; `-598` item 12 likewise); DL9 (c): a guilty member's later death reports skip the intake door — owed here | Author-commit |
| `-597` item 5 | the Trustee Panel is DR and KB *"as of now"* — two `trustee_panel` accounts | Trustee-ratified |
| `-210` cl. 2 | ⛔ delegated: *"anything touching `PERMISSION_CATALOG_VERSION`, a role, or a permission key"*; a member-visible reason code also fails its condition (b) (*"no member-facing behaviour"*) ⇒ PQ4 | Trustee-ratified |
| **NOT ruled** | PQ1 decline · PQ2 who terminates and how · PQ3 what an allowed appeal gives back · PQ4 the ground and what the member is told · PQ5 whether the locks outlast the ban's decision · PQ6 who in the other Pariwar learns what · PQ7 who may not lift | ⇒ PQ1–PQ7 *(2026-12-24: RULED, next row)* |
| `-623` (2026-12-24) | *"by DR and KB"* / *"Q1 B, Q2 A, Q3 A, Q4 A, Q5 A, Q6 A, Q7 A"* — PQ1 B, PQ2 A, PQ3 A, PQ4 A (incl. `ordinarilyResultsIn` = suspension, by choosing the row as put; English ratified, Hindi BigDev's), PQ5 A, PQ6 A, PQ7 A; narrows `-238`'s relayed *"will be … banned"* (PQ1) and widens `-480` F5 B's *"One admin per Pariwar"* (PQ6), by the Panel | Trustee-ratified (DR + KB) |

No decision after `-480` through `-621` names this row or changes its scope (governance pass; `-501` DL10 mentions the fraud register
without naming the row). No Panel note after 2026-11-21 routes here.

## 📜 Policy meaning (AI-10-1)

**This story introduces TWO new predicates that gate a benefit (1, 3), CHANGES ONE (2), and adds one record that gates nothing (4).**

1. **The ban (new).** *In the member's terms:* **"If the Trust's investigation found that you took part in a false death claim, and a
   trustee then bans you, every membership you hold with the Trust ends at once, you cannot be given it back while the ban stands, and
   only the Super Admin can lift the ban."** ⚠ *Also true:* you can still join again on a mobile number the Trust has never held for
   you — and no planned build stops that (TL3); the ban itself cannot be appealed — only the ending of each membership can (§8.8,
   `-480` F4 A).
2. **A trustee's restore refused while a ban stands (changes the existing restore predicate — adds a conjunct, DL7).** *In the member's
   terms:* **"While you are banned, no trustee can give you your membership back on their own; the Super Admin must lift the ban
   first."** Whether an ALLOWED APPEAL is also held back is PQ3 (built to its suggestion: yes).
3. **The intake door for a banned member (new conjunct, DL8).** *In the family's terms:* **"A death claim for a member the Trust has
   banned — even after the ban is lifted, until a membership is given back — is refused at the helpline, the same as for any member
   whose membership the Trust ended."**
4. **The mobile flag (new, gates NOTHING).** *In the joiner's terms:* **"If your mobile number once belonged to a banned member, the
   District Admin is told when you join; your joining is not stopped."** ⚠ Unreachable today (G9, TL1) — DL11.

**Checked against the Niyamavali** (private copy, read by absolute path; a rulebook, ⛔ ratified spec, never a blocker —
[[feedback_niyamavali_rulebook_not_spec]]; quote only what `-097` / `-099` / `-121` already track):
- (1) **CONSISTENT for the termination; AT ODDS for the suspension step; SILENT on the ban.** A false death claim is *"obtaining, or
  attempting to obtain, Trust … benefits by deception"* — §8.5 ground 3 (`-099`) ⇒ PQ4's suggestion uses that ground. But the system
  needs a suspension before any termination (G3), and §8.2 (as tracked in `-099`) lists every suspension ground — financial fraud is
  ⛔ one — while §8.5 says the two sets *"are not interchangeable"* ⇒ PQ4. The ban itself is a new sanction the rulebook does not carry
  (§8.9, tracked in `-099`) ⇒ TL2.
- (2) **CONSISTENT** with §8.4a (*"recoverable only by explicit Trustee reinstatement"*, as tracked in `-097` cl. 10) and §8.8 (`-121` cl. 10:
  an allowed appeal *directs* the undo, *"it does **not** itself undo it"*) — for a trustee's own restore. For an appeal-directed
  restore ⇒ PQ3.
- (3) **SILENT** (the door is 6.38's; this applies its existing `removed` refusal, `-423` Q3 B / `-430` Q2 A).
- (4) **SILENT.**
- PQ2's suggestion departs from §8.4a (*"follows a prior suspension, absent an express Niyamavali exception"*, `-097` cl. 10) for the
  HOME Pariwar —
  `-477` Q6 A accepted that cost only for *"Pariwars where they did nothing"* ⇒ PQ2.

Re-write these sentences with the build if any PQ is ruled differently from its suggestion (Task 0.2 / 0.3). *(2026-12-24: every PQ
ruled as suggested — `-623`; these sentences stand.)*

## ⭐ The invariants

- **N1 — A ban starts only from a recorded guilty finding.** The referral names a `claim_nominee_findings` row of kind
  `member_found_guilty`; one ban per finding (a declined ban is final for that finding); at most one REFERRED-or-STANDING ban per
  subject (the ban's own `subject_mobile_blind_index`, checked on `servicePool` under the subject lock — AC3).
- **N2 — Different people at each ruled step.** Flagger ≠ finder (built, 6.22); the referrer ∉ {flagger, finder}; the imposer ∉
  {flagger, finder, referrer}; the lifter ≠ the imposer (DL4). Whether the lifter may have taken part in any other way is PQ7.
- **N3 — The referrer holds `pariwar_admin`, the imposer `trustee_panel`, each AT the finding's Pariwar** (`holdsPariwarRole`; a derived
  / global `super_admin` holds the keys but is refused — `-598` DL2's shape).
- **N4 — Imposing ends EVERY membership in the same act** (`-477` Q6 A; "every membership" = DL2).
- **N5 — A ban never bars by mobile number** (`-240` cl. 3, `-477` Q3 C). The mobile key is a FLAG only.
- **N6 — The ban has no appeal; each termination keeps its §8.8 appeal** (`-238`, `-480` F4 A). ⛔ an appeal table for the ban.
- **N7 — While a ban stands, no trustee's restore gives back a membership it ended** (DL7); an appeal-directed restore per PQ3.
- **N8 — The guilty finding and its locks are untouched by refer, impose, decline or lift** — AS BUILT to PQ5 A and PQ3 A (the six-copy
  release rule in `claim/death-report.ts` "PQ1 SWAP POINT" and the sticky freeze are ⛔ edited). A PQ5 or PQ3 ruling other than A
  re-opens this invariant.

## Found facts (traced at `7253fb236`)

- **G1 — A guilty finding does nothing to membership today.** `recordMemberGuiltFinding` writes the finding and the annotation event
  `claim.member_found_guilty` on the CLAIM stream; ⛔ termination, ⛔ suspension, ⛔ member-stream event (6.22 DL13 left them here).
- **G2 — `moderateMember(client, input)` is the only domain path to a termination.** Its one production caller is the handler's
  `performAction`; it checks ⛔ permission itself. Inputs the handler computes: `rejoinPermittedAt` (`addTwelveMonths(now)`, EXPORTED from
  the API handler module — ⛔ in `packages/domain`), `r7aRestorationsUsedSnapshot` (`produceContributionFacts` in `@twt/validity-service`,
  which DEPENDS ON `@twt/domain` ⇒ the domain cannot call it; ⚠ null means unknown and must never become 0), `actorDisplay`
  (`getDisplayName`, fails closed `AdminDisplayNameMissingError`). Plaintext guards run BEFORE encryption: `assertReasonCodeAppliesTo`,
  `assertRationalePresent`, `assertEscalationJustification`, `assertEvidenceRefs`, `assertImmediateTerminationReason`. Encryption
  (`encryptModerationRationale(value, pariwarId, enc)`, `moderation-crypto.ts`) binds the envelope's AAD to `{pariwarId, fieldClass}` and
  happens before the scope tx opens (no KMS inside a tenant tx). Each `encryptTier1` fires `kms.auditHook('encryptDek')` — a
  fire-and-forget chain write on `servicePool` serialised on the global `AUDIT_CHAIN_LOCK_KEY` (outside the tenant tx: cost, ⛔ deadlock).
- **G3 — A terminate needs a suspension first, and the dwell, unless the immediate route is taken.** `none→terminated` is ⛔ a legal
  transition. A suspend and a terminate in ONE transaction: the terminate's dwell gate (`isDwellElapsed`, `dwell.ts`) fails unless
  `immediateTerminationReasonCiphertext` is supplied or `dwell_days = 0` ⇒ `ModerationDwellNotElapsedError`. Every terminate needs BOTH
  escalation ciphertexts (CHECK `member_moderation_actions_escalation_iff_terminate`, 0099); a SUSPEND carrying them throws
  `ModerationEscalationNotApplicableError`. `resolveModerationDwellPolicy` runs even on the immediate route (to pin the version).
- **G4 — Same-transaction ties.** `acted_at` is `input.now`; `created_at` is `DEFAULT now()` = the transaction's start ⇒ a suspend and
  a terminate written in one tx tie on BOTH, and readers fall to the random uuid PK. The "latest act" readers: `resolveMembersByMobile`'s
  LATERAL (`acted_at DESC, created_at DESC, moderation_action_id DESC`), `moderation/read.ts` history and list, `directory-read.ts`
  `NOT_UNDER_SANCTION`, `appeal-read.ts` appealable list (`acted_at DESC` only); `dwell.ts` `getProducingSuspensionActedAt` filters
  `suspend` (unaffected); `overlay.ts` / `removed.ts` order by `event_version` (never tie). ⇒ the terminate's `now` must be STRICTLY
  later than the suspend's (TR2); `+1 ms` suffices for every reader. Precedent for a DB-clock column that does not tie:
  `field_worker_notices.created_at DEFAULT clock_timestamp()` (0205).
- **G5 — The handler's side effects are private.** `writeContextOf`, `emitAudit`, `enqueueNotice` are closures in
  `createMemberModerationHandlers` (each reads ONE `ActorContext`); `auditPayloadHash` is module-private. `revokeAllMemberSessions` runs
  inside `performAction`'s OWN `openScopeTx` (its tables `member_refresh_tokens` / `member_trusted_devices` are global, `USING (true)`);
  `emitAudit` and `enqueueNotice` run AFTER `closeScopeTx`, best-effort. Pinned today: the audit action + `sha256("<action>:<memberId>")`
  (`member-moderation.spec.ts`), refresh-token revocation (`moderation-auth-effects.spec.ts`); ⛔ the notice enqueue (no test touches
  `moderationNotifyQueue`). `member-moderation-appeals/handlers.ts` also enqueues. ⇒ extract, ⛔ copy (DL6), pin the enqueue FIRST.
- **G6 — One Pariwar per scope transaction, and RLS hides the others.** `openScopeTx(deps, pariwarId)` runs `SET LOCAL ROLE twt_app`
  and `SET LOCAL app.pariwar_id`; no production path sets it twice in one tx. `member_identities` (0019) is `USING (pariwar_id =
  current_setting('app.pariwar_id'))` ⇒ inside scope A, a read by blind index sees ONLY A's row; `resolveMembersByMobile` reads
  cross-tenant only because it runs on `servicePool` (BYPASSRLS). The codebase avoids `SECURITY DEFINER` (0240). No trigger or function
  reads `app.pariwar_id` outside policies; the other GUCs are `SET LOCAL` writer flags (`member_state_writer`,
  `member_search_projection_writer`). Tables the termination touches under the tenant policy: `events_log`, `members`,
  `member_search_projection`, `member_moderation_actions`, `member_moderation_grounds`, `member_identities` (+ the 0036 validity-cache
  trigger). Re-scoping mid-tx is unproven ⇒ DL5's spike.
- **G7 — Roles.** `trustee_panel` is pariwar-ceiling and holds `member.moderate`, `member.restore_terminated`,
  `member.decide_moderation_appeal`. `member.moderate` holders are pinned as exactly `pariwar_admin`, `super_admin`, `trustee_panel`,
  `verifier` (`roles.test.ts`; the verifier grant is inert — district ceiling). `super_admin`'s bundle is `PERMISSION_CATALOG.keys` and a
  global grant passes any pariwar check (`scope.ts`) ⇒ the derived `super_admin` CAN restore a terminated member today. No test pins
  the holder set (`super_admin` + `trustee_panel`) of `member.restore_terminated` / `member.decide_moderation_appeal`. Super-Admin-only keys
  already exist (no test requires a non-`super_admin` holder). `state_trustee` is state-ceiling and never passes a pariwar check
  (`-240` Consequence 5's wall STANDS; `-477` Q5 A names `trustee_panel`, so it no longer bites).
- **G8 — A banned member never reaches joining on THEIR number.** `otpVerify` (`member-auth.handlers.ts`) issues a sign-up continuation
  only when `resolveMembersByMobile` returns ZERO memberships, in any state (`-561` (1)); the field-worker branch runs first; erasure
  keeps the identity row and its `mobile_blind_index` (`anonymize.ts` scrubs only `mobileCiphertext`). A terminated member's number
  meets LOGIN; `auth.member_terminated` is returned only when `termination_access_block` is ON (default OFF; its flip is the Panel's own
  act — `-127` cl. 6) ⇒ a banned member signs in to their terminated account as usual today.
- **G9 — Therefore F3's "joins with a flagged number" cannot happen today.** The flagged number belongs to the banned member's identity
  rows, which are never removed; every holder of that number meets the old account's LOGIN, never joining. There is ⛔ mobile-change
  writer (one identity writer, `insertMemberIdentity`, called only from `signupCreate`). The first thing that would make F3 reachable is
  a path that lets a number leave an account (`deferred-work.md`, Story 5.12's WhatsApp item: *"the first mobile-change writer"*).
- **G10 — A banned person CAN join on a NEW number, and no planned row stops it.** A new number ⇒ zero memberships ⇒ sign-up;
  `signupCreate` checks only that number in `DEFAULT_SIGNUP_PARIWAR_ID`; nothing at sign-up or KYC checks PAN, Aadhaar, name or date of
  birth. `-240` cl. 2: members are asked nothing new; row `6-22e` is the bar at FILING (filers / payees). ⇒ no one is "a barred joiner"
  until some row collects a joining member's identifier — and none is planned (TL3). The bar at joining is THIS row's (`-438` item 1).
- **G11 — "Every membership" exists in the DB but no production path makes a second one.** `member_identities` is unique on
  `(pariwar_id, mobile_blind_index)`; sign-up targets only `DEFAULT_SIGNUP_PARIWAR_ID`. Multi-Pariwar rows exist in seeds. The only
  cross-Pariwar person key today is the mobile blind index (global `MEMBER_IDENTITY_NAMESPACE`).
- **G12 — No code carries the ground that fits.** `MODERATION_REASON_CODES` (`reason-codes.ts`, pgEnum `moderation_reason_code`) has seven
  moderation grounds (+ three restore codes, `ALL_REASON_CODES` = 10); the epic's `fraud` was mapped to `r14-forgery` (*"forged or
  falsified documents (Rule 14)"*), which a false death claim need not involve. §8.5 ground 3 (*"Financial fraud"*, `-099`) fits and has
  ⛔ code. The registry forbids narrowing `appliesTo` (*"it stays `['suspend','terminate']`"*, `MODERATION_APPLIES_TO`; pinned by
  `moderation-reason-codes.test.ts` "WS-F does NOT reopen…", the "seven grounds" list, and `ALL_REASON_CODES` length 10), and each code's
  `ordinarilyResultsIn` is Q6-ratified data (`-099`) ⛔ a dev may set. The member sees the ground: `moderation.notice.terminated.body` /
  `…body_access_retained`, `auth.terminated_body_with_reason` and `memberStatus.detail.moderationTerminated` interpolate `{reason}`.
- **G13 — Restore is a back door.** A `terminated→none` restore needs `member.restore_terminated` — checked by
  `rbac.requirePermission` over the in-memory `request.scopeGrants` (only the overlay read is in the tx); an allowed §8.8 appeal returns
  `directsRestore` and writes nothing itself. `performAction` is the ONLY production restore caller (no job, console or appeal path
  restores). Neither knows about a ban.
- **G14 — The intake door is skipped for a guilty member for ever (6.22 DL9 (c)).** Both mint paths (`tryConverge`,
  `overrideIntakeAttempt` in `claim/icp.ts`, the only `claim.intake_initiated` minter) consult `resolveClaimIntakeDoor(db, memberId)`
  only inside `if (!(await isDeathReportStanding(...)))`, under `pg_advisory_xact_lock(intakeAdvisoryLockKey(pariwarId,
  deceasedMemberId))`; a guilty claim stands for ever (`standingReportWhereFor` releases only on `member_found_innocent`) and is
  terminal, so a new report mints a fresh claim with no door. The door reads only lifecycle state and overlay, and refuses a terminated
  overlay as `removed`. `door-input-fence.test.ts` fences reducer edges, ⛔ what the door reads.
- **G15 — No staff approves a joining.** The wizard (`apps/mobile/lib/wizard-steps.ts`) is self-service; a joiner's district is first
  known at the `workplace` step (`POST /member/life-events/posting`, `getMemberCurrentDistrict`).
- **G16 — The admin step-up is an always-stub in production** (`deps.ts`: `adminStepUpDelivery: createLogStepUpDelivery({ revealForDev:
  !isProd })`; roster Row 47's note; deferral R4) ⇒ any step-up action built here is unusable in production until R4 is closed — a
  go-live leg, ⛔ a build blocker.
- **G17 — The 6.25 outbox is claim-shaped.** `claim_suspicion_staff_emails` (0152–0154): `claim_case_id NOT NULL` with a composite FK to
  `claims`, UNIQUE NULLS NOT DISTINCT `(pariwar_id, claim_case_id, recipient_user_id)`, an outcome vocabulary fixed to `-239`, ⛔ `kind`
  column, rows made by a 15-minute sweep; `staffEmailRecipientsSql(pariwarId, claimCaseId)` freezes recipients on the claim's `-239`
  chain. `staff-email-identity-read-fence.test.ts`: *"A new reader or caller is a NEW ADR, ⛔ an allowlist edit."* The admin session
  exposes only `nationalGrants` (`admin-session.handler.ts`) — a Pariwar key cannot gate a nav link client-side.

## Build decisions — ANSWERED: all A, as recommended (BigDev 2026-12-23, `-622`)

BigDev, 2026-12-23, verbatim: *"apply all and commit"* — confirmed, when asked, as **"DL0–DL15 as recommended"** ⇒ every DL below is
its option **A**. The B options stay as the record of what was rejected. DL5's fallback B is taken only with BigDev, if the Task 1.2 spike
is RED.

| DL | Question | Options (recommended first) | Cost of the recommendation |
|---|---|---|---|
| **DL0 — Scope** | One story or split? | **A** — ONE story: register, keys, refer / impose / decline / lift, termination of every membership, restore guard, intake door, member events, register page, F5 notice, member copy (built to the PQ suggestions). **B** — split the member-facing copy (PQ4) and the F5 email (PQ6) into `6-22g`. | The PQ-dependent behaviours are built to the SUGGESTED answers; a different ruling re-opens code. Each PQ has ONE test named for it so a ruling visibly flips it. Go-live waits on all seven rulings (new roster row). |
| **DL1 — The register** | Where the ban lives | **A** — a NEW register shared with `6-22e` (6.22b E9: *"One ban table … Design them together or the Trust holds two registers"*; the ban keys on an IDENTIFIER): `fraud_register_bans` (one row per ban: `ban_id`, origin `pariwar_id`, `subject_kind` CHECK `member` — `6-22e` widens it to its filer kind —, `subject_member_id` NULL-able with CHECK `subject_kind = 'member' ⇒ NOT NULL`, `subject_mobile_blind_index` (the person key, N1), `finding_id` NULL-able UNIQUE with the same CHECK and a FK to a `member_found_guilty` finding, `claim_case_id`), `fraud_register_ban_steps` (origin `pariwar_id`; append-only: `referred`, `imposed`, `imposition_declined`, `lifted`; Tier-1 `rationale_ciphertext` under a new `FRAUD_REGISTER_BAN_FIELD_CLASS`, AAD = the ORIGIN `pariwar_id`; `actor_id`, `actor_display`, `acted_at`, `created_at DEFAULT clock_timestamp()`), `fraud_register_ban_keys` (`ban_id`, `ban_pariwar_id NOT NULL` (origin), `key_kind` CHECK `member_id` \| `mobile_flag` — `6-22e` adds PAN / Aadhaar, `key_value`, `key_pariwar_id` NULL for `mobile_flag`). A `member_id` key LISTS A MEMBERSHIP THE BAN ENDED; ⛔ a bar key. **B** — widen 6.22's `claim_fraud_investigation_steps.step`. | Three tables + guards + a two-column RLS (AC1). B was rejected: a ban is a PERSON's sanction, not a claim step, and B fires 6.22's RD5. Under A, RD5 is ⛔ triggered (DL13). |
| **DL2 — "Every membership"** | Which memberships Q6 A ends | **A** — every `member_identities` row sharing the subject's `mobile_blind_index` at the moment of imposition (the only cross-Pariwar person key, G11), each written as a `member_id` key; plus one `mobile_flag` key. Per lifecycle state: `withdrawn` / `anonymized` (already ended) ⇒ key only; already `terminated` ⇒ key only; `suspended` ⇒ terminate; every other state (`pending-*`, lock-in, active, grace) ⇒ suspend then terminate. **B** — the origin Pariwar's membership only. | A membership joined LATER on a new number is not caught (Q3 C's accepted cost). A membership created in a NEW Pariwar between the pre-read and the commit is not caught (G11: no production path makes one) — recorded as residual `6.22d-D3`. B contradicts Q6 A. |
| **DL3 — Permission keys** (recorded in the Task 0.4 author-commit, the `-438` item 5 / `-598` item 12 precedent; catalog 72 → 76) | Which keys | **A** — `member.refer_fraud_ban` (pariwar; `pariwar_admin`; no step-up) · `member.impose_fraud_ban` (pariwar; `trustee_panel` ONLY; step-up `fraud_ban_impose`) · `member.lift_fraud_ban` (pariwar; no role bundle — `super_admin` derives it, as other Super-Admin-only keys do; step-up `fraud_ban_lift`) · `member.view_fraud_bans` (pariwar; `pariwar_admin`, `trustee_panel`). **B** — reuse `member.moderate` for refer + impose. | Four keys + pins (`permissions.test.ts` version 72 → 76 and key count 107 → 111, `SEED_PERMISSION_KEYS`, `roles.test.ts` holder sets, the version-history comment). B lets a Pariwar Admin impose — contradicts `-240` cl. 5. ⛔ `district_admin` on the view key (a district-ceiling grant never passes a pariwar check). |
| **DL4 — Actor separation** | Who may not act | **A** — REFER: actor holds `pariwar_admin` AT the origin Pariwar (`holdsPariwarRole`; derived / global `super_admin` refused) and ∉ {flagger, finder}. IMPOSE / DECLINE: actor holds `trustee_panel` AT the origin Pariwar (same check) and ∉ {flagger, finder, referrer}. LIFT: actor ≠ imposer (the offices `-240` cl. 5 names; any wider lift exclusion is PQ7, built to its suggestion). Every check runs in the origin scope BEFORE the first hop. Each a typed **409** (the 10.22 precedent maps an exclusion to 409, never 403): `fraud_ban.actor_excluded` with `details.role_in_case` (`flagger` \| `finder` \| `referrer` \| `imposer` \| `not_pariwar_admin` \| `not_trustee`). `holdsPariwarRole` moves to `packages/domain/src/rbac-grants/holds-pariwar-role.ts` (the second consumer; ⛔ into `rbac/`, which is DB-free and called PURE by `apps/api/src/modules/rbac/index.ts`), re-exported from the disaster-window barrel unchanged. **B** — role separation only. | With two trustees, if one is excluded the other must act; if both are, the ban waits. B lets one person holding two grants do two steps — what `-240` cl. 5 forbids (`role_grants` has no uniqueness on user + role). |
| **DL5 — Ending memberships in several Pariwars** | One act, several tenants (impose AND lift — the lift writes an event on every keyed stream) | **A** — ONE transaction, orchestrated by the API handler (DL15): the origin scope writes the ban step and keys; for each pre-read membership the tx re-scopes (`SET LOCAL app.pariwar_id = <that Pariwar>`) and writes that Pariwar's rows. The imposer needs ⛔ grant in the other Pariwar (`-240` cl. 5: trust-wide); those rows carry `actor_id` = the imposer. A Task-1 SPIKE proves it as `twt_app` (⛔ superuser): writes in B after a write in A (`member_moderation_actions`, `events_log`, `member_search_projection`, the 0036 validity-cache trigger); a read of A's rows after the hop is refused; B's scope reads A's ban chain through AC1's read policy; and B's `role_grants` read and the new outbox insert (AC10) work during B's hop. **B** (fallback if the spike fails) — the origin membership in the imposing tx; the others by an idempotent per-Pariwar job off an outbox row written in that tx (same for lift events). | A is atomic but unprecedented (G6). B leaves a window where the ban stands and another membership is still active. |
| **DL6 — Reuse, ⛔ copy** | How termination side effects and the form are shared | **A** — FIRST add a unit test pinning `enqueueNotice`'s payload (`toEqual`) and call count per action with a fake `moderationNotifyQueue`; then extract `writeContextOf`, `emitAudit`, `enqueueNotice` and `auditPayloadHash` into `apps/api/src/modules/member-moderation/side-effects.ts`, each taking `pariwarId` / `memberId` per call, called by BOTH `performAction` and the ban handler. Extract the escalation and evidence fieldsets of `ModerationStrip.tsx` (`moderation-escalation`, `moderation-evidence` test ids, client checks kept) into `TerminationGroundsFields.tsx`; the immediate-termination reason STAYS in the strip's confirm modal (`moderation-immediate-reason`); the impose form renders its own required immediate-reason field and the `-099` Q4.2 re-confirmation. | A refactor of a shipped handler — its existing tests (`member-moderation.spec.ts`, `moderation-auth-effects.spec.ts`, `moderation-strip.test.tsx` — 34 tests) stay green unchanged (the regression proof). |
| **DL7 — A trustee's restore while banned** | Back door (G13) — the trustee-alone half | **A** — refuse a `restore` of any `member_id` keyed by a STANDING ban (imposed, not lifted), in the domain (`moderateMember`, after the legality check, for `restore` from `terminated`), typed **409** `member_moderation.restore_refused_ban_stands`, mapped in `apps/api/src/middleware/error-mapping/index.ts`; the read is a LEAF (`fraud-register/standing-ban-leaf.ts`, importing schema / db / ids only — a `member/` import of `claim/` or `fraud-register/` modules makes the member→claim init cycle). An appeal-directed restore is the same act on the same path ⇒ PQ3 decides whether IT is refused (built: refused, PQ3 A). **B** — warn only. | A changes the restore predicate (Policy meaning 2). B leaves a membership restorable by one trustee while a ban stands; whether a restore is *"re-joining"* (`-238` cl. 2) is unruled — the same reading PQ3 puts to the Panel, so a PQ3 ruling that a restore is ⛔ re-joining re-opens DL7. |
| **DL8 — Intake door keyed on a ban** (6.22 DL9 (c)) | Where | **A** — at both mint paths, under the intake lock: run `resolveClaimIntakeDoor` when NO report stands **or** any IMPOSED ban (standing or lifted) keys the deceased `member_id` (a referred ban has no keys, and a referred member is not terminated). While banned or lifted-not-restored the member is terminated ⇒ the door's `removed` (`-423` Q3 B / `-430` Q2 A); once restored the overlay is `none` ⇒ the door admits. ⛔ the six-copy release rule touched. **B** — key on a STANDING ban only. | A family filing for a banned member's REAL later death is refused (as for any removed member) — evidence in the note, ⛔ a TL choice: it applies the ruled door. Residual: a guilty member with NO ban (declined, or never referred) still skips the door ⇒ 6.22 DL9 (c) "Closed by 6.22d for a banned member; ⛔ addressed for a guilty member with no ban". B re-opens the gap after a lift. |
| **DL9 — Member-stream events** | What the member's own stream records | **A** — `member.fraud_ban.imposed` and `member.fraud_ban.lifted` on EACH keyed `member_id` stream (lifecycle no-ops), schemas in `member/events.ts` (`MEMBER_EVENT_PAYLOAD_SCHEMAS satisfies Record<MemberEventType,…>` — the compile error) + `packages/events/src/registry.ts` (caught by `member-registry-coverage.test.ts`); the terminations add their own `member.moderation.*` events as today. ⛔ an event for `referred` / `imposition_declined`. | Two event types; count pins 26 → 28 (`personal-event-assertion.test.ts` ×2, `life-events-markers.test.ts`). |
| **DL10 — Telling the other Pariwar (F5 B)** | Channel and words (WHO and WHAT they see are PQ6) | **A** — a NEW outbox in 0187's `memorial_takedown_approver_emails` shape (same columns, states, grants and finished-row trigger as 0152–0154), keyed `(ban_id, pariwar_id, recipient_user_id)`, rows written in the imposing tx; a NEW recipients read (active `pariwar_admin` at `scope_dimension = 'pariwar'`, `scope_value = pariwar_id::text`, `EXISTS admin_credentials`, ⛔ claim freeze) narrowed per PQ6; a NEW `apps/jobs` child; a NEW ADR (next free, READ LIVE) amending ADR-0040, the fence widened ENTRY BY ENTRY (reader, `decryptAdminEmail`, caller allowlists; the RB10 plants in `claim-suspicion-staff-email-no-decision.test.ts` / `claim-suspicion-notice-no-decision.test.ts` gain the ban writers by NAME and the new table by write form). Words, ⛔ the member's name: *"A Trust ban has ended a membership in your Pariwar. Open the fraud register in the admin console to see who."* **B** — the register page only (no active telling). | A is a new table, reader, job and ADR; the words are BigDev's (`-480` left them unruled) — or a one-line Panel confirm. Go-live: the sweep HOLDS every email while the provider config / SES pre-flight is missing (RE7). B does not "tell" (contradicts F5 B). |
| **DL11 — The flagged-number notice (F3 A)** | Build an unreachable notice? (G9) | **A** — store the `mobile_flag` key (DL1/DL2) and DEFER the notice, with a named trigger in `deferred-work.md` (*"the first path that lets a number with a membership reach sign-up, or the first mobile-change writer"*) and a roster leg; TL1 tells the Panel. **B** — build the notice now in `signupCreate`'s tx — reachable only by a test that inserts an identity row directly. | A leaves a ratified build owed (named, triggered — a scheduling call, the `-479` precedent). B is dead code with its own outbox and copy. |
| **DL12 — The bar at joining and Q4 B's words** | Who owes them (G10) | **A** — they STAY this row's (`-438` item 1): a `deferred-work.md` item `6.22d-D1` with the trigger *"the first collection of a member's PAN or Aadhaar token at joining"*, carrying Q4 B's words verbatim; ⛔ shipped here (no bar exists). **B** — move them to row `6-22e` by name in the Task 0.4 author-commit, with a dated line on `6-22e`'s block (its scope is the bar at FILING, `-240` cl. 2). | A leaves a ratified obligation owed with a trigger that no plan fires (TL3). B widens a counsel-gated row's scope. |
| **DL13 — 6.22's RD5** | Is it triggered? | **A** — NO: `claim_fraud_investigation_steps.step` is ⛔ widened (DL1 A); record "not triggered by 6.22d" on the item; correct the stale doc-block in `schema/claim_fraud_investigation_steps.ts` (*"`6-22d` widens it"*). | — |
| **DL14 — The register page** | Where staff see it | **A** — `/p/$pariwarId/fraud-register` (admin): bans whose origin OR any key is in this Pariwar; each row's chain (awaiting referral → referred → imposed / declined → lifted; *"appeal allowed — awaiting the Super Admin"*), the action allowed to the viewer. In the ORIGIN Pariwar the reasons are decrypted (under the row's origin `pariwar_id`) on an audited, `Cache-Control: no-store` read (6.22 RB7). In ANOTHER Pariwar: per PQ6 (built: the member, the chain and its dates, ⛔ reasons — and the moderation history there carries only AC4's fixed lines). A guilty finding with no ban shows "awaiting referral" with a Refer button. Nav link shown UNGATED inside a `/p/$pariwarId` context (the 6.22 / 14.1a precedent — G17); the server's 403 is the gate. Copy in `apps/admin/src/modules/fraud-register/i18n-en.ts`. | Admin English-only; microcopy gate scans admin code, test ids AND comments ([[project_microcopy_gate_scans_admin_code]]). |
| **DL15 — Where the multi-Pariwar loop lives** | The domain cannot compute G2's inputs | **A** — the API handler orchestrates: pre-read and encrypt outside the tx; inside it, per membership: hop → re-confirm → `produceContributionFacts` / `resolveModerationDwellPolicy` / `getMemberStateAt` under THAT scope → `moderateMember` ×2. The domain owns the register writers (`referFraudBan`, `recordFraudBanImposed`, `declineFraudBan`, `liftFraudBan`) and the leaf read. **B** — the domain writer takes an injected `snapshotFor({pariwarId, memberId}, tx)` and a `rejoinPermittedAt` per membership. | A puts a transaction loop in an API handler (as `performAction` already owns its scope tx). B spreads one act's inputs across an injection seam. |

**DL10, code review round 2 (2026-12-24, CR2-P6 / P18): `-624` clause 1 (*"the `twt_app` INSERT grant admits nothing else"*) is now TRUE as built — the insert POLICY admits only `due` / `no_target`, a send outcome needs a claim (CHECK), and a `due` row moves only to `attempting` / `skipped` (trigger). The decision entry is ⛔ edited.**

## Panel questions — ONE note at Task 0.3 (WRITTEN; BigDev sends)

> ✅ **RULED (relayed 2026-12-24):** PQ1 **B**, PQ2–PQ7 **A** — every one the suggestion and what each "*Built:*" line below specifies (⛔ code yet); `-623` (Trustee-ratified, DR + KB; `fe2300023`, alone).
> The options below are kept as they were put.

Write from `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` **by path, never copied**, as
`trustee-panel-routing-note-2026-12-23-6-22d-member-ban.md` (date = the day written): plain question first, THE ONE FACT, options with an
honest cost on every option, evidence LAST. Show BigDev the Hindi drafts of any member line before it goes out
([[user_bigdev_reads_hindi_member_copy]]).

- **PQ1 — May a ban be declined, and by whom?** Two ratified texts to reconcile: `-238` (relay: *"if proven guilty membership will be
  terminated and the person will be blacklisted/banned"*) and `-099` cl. 2 (*"Reason codes establish the ground; the Trustee Panel shall
  determines the sanction."*). ⭐ THE ONE FACT: as ruled (`-240` cl. 5) the chain is refer → impose → lift; no ruling says whether the
  referrer or the imposer may decline. Evidence: if neither may say no, their acts are signatures, and the separation the Panel asked
  for checks nothing. Options: **A** — no one may decline: every guilty finding is referred and imposed. Cost: a trustee who
  doubts the finding can only leave the case waiting, unrecorded. **B** — the trustee may decline, with written reasons; the Pariwar
  Admin must refer. The finding and its locks stay (PQ5); the person keeps their memberships; a declined ban is final for that
  finding. Cost: a member found guilty may not be banned — it narrows `-238`'s "will be … banned"; and the declined member stays a
  member who can never leave, erase or appear in the Directory (unless PQ5 is ruled B), and — whatever PQ5's answer — receives none of
  the Trust's news, surveys and renewal pushes (`-590` A: *"a guilty finding, never restarts"* them) and sees no fee cards (`-620` A). **C** — either may decline. Cost: the member's own Pariwar can shield them. *Built: B.
  Suggest: B.*
- **PQ2 — Who ends the memberships, and how?** (Q6 A's cost covers *"Pariwars where they did nothing"*; the member's OWN Pariwar's path
  is unruled; §8.4a: a termination *"follows a prior suspension, absent an express Niyamavali exception"*; `-099` cl. 4 Q4.1: the
  immediate path where *"the authorised actor records the reason"*.) ⭐ THE ONE FACT: the system ends a membership only after a
  suspension and a waiting period, unless the person acting writes specific reasons for ending it at once. Options: **A** — the
  imposing trustee's one act ends every membership at once, their written reasons serving as the reasons for ending it without the
  suspension and wait, in every Pariwar including the member's own. Cost: the member gets no warning anywhere; the imposing trustee
  cannot hear the appeal, leaving the other trustee — the cost the Panel already accepted at `-477` Q5 A (and named under F4 B).
  **B** — the member's own Pariwar Admin ends it the ordinary way (suspension, then the wait); the others end at once. Cost: the member
  keeps every member right in their own Pariwar for the waiting period while banned; and the appeal of that termination is then heard
  without excluding the imposer, unlike what Q5 A's cost assumed. *Built: A. Suggest: A.*
- **PQ3 — What does a wrongly found member get back?** ⭐ THE ONE FACT: an allowed appeal orders the membership back (`-121` cl. 10);
  the ban means *"never joining or re-joining"* (`-238` cl. 2). No ruling says whether giving back a membership counts as re-joining.
  Evidence: F4 A as put — *"A wrongly found member appeals the termination, as the rulebook allows"*; the `-238` entry's reading:
  *"a member may appeal the termination and ⛔ not the exclusion … The Super Admin lift is the only remedy."* Options: **A** — an allowed appeal is recorded and the case is
  put before the Super Admin; if the Super Admin lifts the ban, a trustee then restores each membership. Cost: the appeal the Panel was
  promised works only through a second person; even after all three the member cannot leave or erase and stays off the Directory
  (unless PQ5 is ruled otherwise); whatever PQ5's answer, they hear no news, surveys or renewal pushes (`-590` A) and see no fee cards
  (`-620` A); and if their year lapsed while removed, once restored they are not covered until they pay (`-618` Q1 A). **B** — as A, and lifting the ban also lifts those locks. Cost: it reverses Q1 B's
  accepted cost for lifted cases. **C** — an allowed appeal lifts the ban by itself. Cost: the Super Admin is no longer the only one who
  lifts, and the ban becomes appealable, which `-238` cl. 2 rules out (*"Not appealable"*). **D** — an allowed appeal restores the membership (the other trustee restores it); the ban stays on the record (⛔ a bar at
  joining exists — TL3). Cost: a member found guilty can keep a membership if the appeal is allowed; the restore must name the allowed appeal
  it carries out (a new input). *Built: A. Suggest: A.*
- **PQ4 — On what ground is the member's membership ended, and what are they told?** (G12: the termination message names a ground;
  `-099` cl. 1 forbids inventing grounds in code; §8.5 ground 3 is *"Financial fraud — obtaining, or attempting to obtain, Trust funds or
  benefits by deception"*; `-477` Q4 B chose not to tell a barred JOINER the reason.) ⭐ THE ONE FACT: the existing message tells the
  member *"your membership has been ended on the grounds of …"* and that they may ask for a review — and the review (§8.8) is the only
  route a wrongly found member has. Options: **A** — the existing ratified ground *"financial fraud"* (§8.5 ground 3), as a new code that
  ordinarily results in **suspension** like the other seven (Q6 data — the Panel sets it), used ONLY by the ban as built (the ordinary
  moderation screen does not offer it), plus one line: *"The Trust has decided you cannot join the Trust again. Only the Trust can lift
  this. Please call the helpline."* Cost: the line states a decision the system does not yet enforce — the person can still join on a
  new number (TL3); the suspension written a moment before each termination names a ground the rulebook does not list for suspension
  (§8.2 / §8.5: *"not interchangeable"*); no other financial-fraud case can use this ground through ordinary moderation; and the code
  is said to ordinarily result in suspension yet is only ever used to end memberships. **B** — a new ground, *"taking part in a false death claim"*, plus the same line. Cost: a new ground needs a Part 11
  amendment (`-099` §8.5 / §8.9). **C** — the existing *"forged or falsified documents (Rule 14)"*, no ban line. Cost: it may be untrue,
  and the member is not told of the ban. **D** — *"a recorded decision"* and *"please call the helpline"* (Q4 B's style). Cost: the
  member must appeal without knowing the ground. Evidence: the same act sends ONE notice per membership — the termination (the
  suspension written in the same act sends none, AC4); the status screen's *"you can ask a trustee to look at this again"* stays true
  (the appeal is heard) but its outcome waits on PQ3. *Built: A. Suggest: A.* (Hindi drafted by the session, approved word for word by
  BigDev before the note is sent.)
- **PQ5 — Does the guilty member's lock outlast the ban's decision?** ⭐ THE ONE FACT: the Panel chose *"A guilty member stays locked
  **until the ban is decided**"* (Q1 B, and `-477`'s Policy meaning) and in the same sitting REJECTED *"Lift on guilt only once the ban is
  imposed or declined"* (Q1 C); 6.22 built the lock for ever. The two readings differ once a ban is imposed, declined or lifted. Options:
  **A** — the lock stays for ever whatever happens to the ban (as built; reads the rejection of C as governing). Cost: a declined or
  lifted member can never leave or erase and stays off the Directory (the Trust's messages and fee cards stay stopped under every
  option — `-590` A, `-620` A). **B** — the lock lifts when a ban is
  declined or lifted; it stays while a ban stands. Cost: a member found guilty but not banned can leave and erase their data. **C** —
  the lock lifts once the ban is imposed or declined (the rejected C). Cost: as B, and a banned member may erase. *Built: A. Suggest: A.*
- **PQ6 — In the other Pariwar, who is told, and what may they see?** (F5 B as put: *"One admin per Pariwar"*, cost *"One more person
  learns"*; a Pariwar may have several Pariwar Admins.) ⭐ THE ONE FACT: the Panel was told one admin per Pariwar learns; the system
  has no "first" Pariwar Admin. Options: **A** — every Pariwar Admin of that Pariwar gets the email; on the register they see the
  member, that a ban ended the membership, and the dates — ⛔ the reasons. Cost: more than one person learns where a Pariwar has
  several admins. **B** — one Pariwar Admin (the longest-serving active grant). Cost: arbitrary; if that admin is away, no one acts on
  it. **C** — as A, and they may also read the reasons. Cost: the investigation's reasons leave the member's own Pariwar. Evidence: as
  shipped, a Pariwar's ordinary moderation history shows the written reasons of the act that ended a membership there; the build writes
  a fixed line in other Pariwars so that A holds (AC4). *Built: A. Suggest: A.*
- **PQ7 — May the Super Admin lift a ban in a case they took part in?** (`-238` cl. 2: *"The Super Admin may lift it"*; `-240` cl. 5
  names refer, impose and lift as different offices.) ⭐ THE ONE FACT: a Super Admin account derives every key, so the same person
  could have referred or found in the case; the rulings separate only the offices. Options: **A** — only the imposer may not lift.
  Cost: a Super Admin who referred or found the case may also lift it. **B** — the lifter may have taken no part (flagger, finder,
  referrer or imposer). Cost: if the only Super Admin took part, no one can lift the ban. *Built: A. Suggest: A.*

**TL1 (told) — the flagged-number notice cannot fire yet.** A number stays with the banned member's account; anyone holding it — the
member or a stranger given the old SIM — is taken to that account's sign-in, never to joining. So F3's notice has no moment to fire
until a number can leave an account; it is recorded as owed, with that trigger (DL11 A, `-622`). ⛔ a choice:
what is told and to whom is unchanged.

**TL2 (told) — the rulebook has no ban.** Niyamavali §8.9 (tracked in `-099`) requires an amendment for a new sanction; `-238` cl. 2
created one. The ban is built as ruled; the rulebook text is the Trust's to amend.

**TL3 (told) — no planned build collects a member's PAN.** `-240` cl. 2 asks members nothing new, and row `6-22e` collects identifiers
only from filers. So the cost the Panel accepted at Q3 C (*"until legal advice clears the identifiers"*) has no end date yet: a banned
person can join again on a new number. The bar at joining stays owed by this row, with that trigger (DL12 A,
`-622`).

## Acceptance Criteria

1. **AC1 — The register (DL1, DL13).** Hand-authored migrations (next free from `0241`, READ LIVE; ⛔ `db:generate`):
   - The three tables with ENABLE + FORCE RLS. Bans and steps: write policies `pariwar_id = current` (origin only); SELECT `USING
     (pariwar_id = current OR ban_id IN (SELECT k.ban_id FROM fraud_register_ban_keys k WHERE k.key_pariwar_id = current))` (0192's
     `questionnaire_version_steps_read` shape). Keys: INSERT `WITH CHECK (ban_pariwar_id = current)`; SELECT `USING (ban_pariwar_id =
     current OR key_pariwar_id = current)` — its own columns only, ⛔ a reference to bans (policy recursion). `mobile_flag` keys
     (`key_pariwar_id` NULL) are written in the origin scope and read cross-tenant only on `servicePool` (GRANT SELECT to `twt_service`,
     as 0091).
   - `GRANT SELECT, INSERT` on all three; column `UPDATE` only on `fraud_register_ban_steps.rationale_ciphertext`; append-only guards in 0197's shape naming every frozen
     column (DELETE only at `pg_trigger_depth() > 1`, TRUNCATE refused). FK actions: claims → bans, findings → bans, bans → steps / keys
     all `ON DELETE CASCADE` (the depth exception's purpose — test teardown deleting claims); a direct DELETE stays refused.
   - Constraints: `finding_id` UNIQUE and FK to a `member_found_guilty` finding (a constant `finding_kind` — `GENERATED ALWAYS AS
     ('member_found_guilty') STORED` — against `claim_nominee_findings_finding_claim_kind_uq`, 0198's shape); `subject_kind` CHECKs (DL1);
     `UNIQUE (ban_id, step)`; a partial unique INDEX on `(ban_id) WHERE step IN ('imposed','imposition_declined')`; step order (`imposed`
     / `imposition_declined` need `referred`; `lifted` needs `imposed`) enforced by a BEFORE INSERT trigger (⭐ AS BUILT, 2026-12-24: an AFTER INSERT trigger — the Completion Notes' Task 1 and the 0241 header say why). One referred-or-standing ban
     per subject is ⛔ expressible on steps — enforced in the writer under the subject advisory lock (TR4).
   - `anonymize.ts`: the register's `rationale_ciphertext` is scrubbed when the ORIGIN subject is erased — unreachable while PQ5 A's lock
     stands (`anonymize.ts`'s 6.22 scrub: *"Reachable only for an INNOCENT member"*); a keyed membership's erasure in another Pariwar
     leaves the ban untouched (the ban is the person's) — recorded as `6.22d-D2` for the retention review
     ([[project_append_only_guard_names_erasure_columns]]); `rtbf-anonymize.test.ts` table / statement counts updated.
   - Live-DB: a second step of the same kind ⇒ 23505; `imposed` after `imposition_declined` ⇒ 23505; `lifted` before `imposed` ⇒ the
     order trigger; UPDATE of a frozen column ⇒ guard error; TRUNCATE ⇒ refused; as `twt_app` in Pariwar B, A's ban + steps visible only
     through a B key.
2. **AC2 — Keys (DL3).** Catalog 72 → 76 (READ LIVE) with the version-history comment; `SEED_PERMISSION_KEYS`, `roles.ts` bundles,
   `permissions.test.ts` (version, key count 107 → 111), `roles.test.ts` holder sets updated (⛔ contracts key mirror exists —
   `packages/contracts/src/rbac/permissions.ts` checks the format only); `super_admin` derives all four. A NEW holder-set test pins the
   holders of `member.restore_terminated` and `member.decide_moderation_appeal` as exactly `['super_admin','trustee_panel']`. Recorded first in the
   Task 0.4 author-commit.
3. **AC3 — Refer (N1–N3, DL4).** `POST /api/v1/p/:pariwarId/admin/fraud-register/findings/:findingId/refer` (`member.refer_fraud_ban`,
   pariwar). Refuses: not a `member_found_guilty` finding ⇒ 404; already referred ⇒ 409 `fraud_ban.already_referred`; the subject
   already has a referred-or-standing ban (a second guilty finding) ⇒ 409 `fraud_ban.subject_has_open_ban`, checked on `servicePool`
   by `subject_mobile_blind_index` AFTER the subject advisory lock is taken in the tx; DL4's refer checks ⇒ 409
   `fraud_ban.actor_excluded`; rationale fails `hasVisibleText` (reused, ⛔ copied) ⇒ 422 — raised in the HANDLER (a Zod body rule yields
   400 `request.validation` before the preHandlers; every 401 / 403 / 404 leg sends a VALID body). Writes the ban row + `referred` step +
   audit `admin_fraud_ban.referred` in one tx. Idempotent per the shipped COMMIT-then-record shape
   ([[project_idempotent_write_handler_shape]]).
4. **AC4 — Impose (N2–N5, DL2, DL4, DL5, DL6, DL15, PQ2).** `POST /api/v1/p/:pariwarId/admin/fraud-register/bans/:banId/impose`
   (`member.impose_fraud_ban`, step-up `FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT`). DL4's impose checks in the tx ⇒ 409. The form carries the
   rationale, both escalation parts, the immediate-termination reason and the `-099` Q4.2 re-confirmation, worded per Pariwar from its
   dwell policy (⛔ a hard-coded 7 — Q4.4): *"Each membership is suspended and ended in the same act. The {dwellDays}-day waiting period
   after a suspension is still open and will not be waited for: you are using the immediate-termination route."*, a membership already
   past its waiting period named separately; the plaintext guards (G2) run BEFORE encryption. In a Pariwar OTHER than the origin the
   moderation acts carry ⛔ the impose form's text: the rationale is the fixed line *"Ended by a Trust ban recorded in the fraud register
   of another Pariwar."*, and the escalation parts and immediate reason are fixed lines that pass `assertEscalationJustification` (a unit
   leg proves it) — so the ordinary moderation history there (`…/moderation/:moderationActionId/rationale`, any `member.moderate`
   holder) never shows the origin's reasons (PQ6). Shape (DL15 A):
   - **Before the tx:** read the membership set by `mobile_blind_index` on `servicePool`; for each membership to end, encrypt under ITS
     Pariwar (G2) — the impose form's text in the origin, the fixed lines elsewhere: suspend — the note only (⛔ escalation, ⛔ immediate
     reason); terminate — note, both escalation parts, immediate reason; plus the ban step's rationale under the origin Pariwar.
   - **Inside ONE tx (DL5 A):** take the subject advisory lock (TR4), then the ban row `FOR UPDATE` (⭐ AS BUILT: the subject lock ALONE — the append-only table grants `twt_app` no UPDATE, so `FOR UPDATE` is refused; the Completion Notes' Task 3); the `imposed` step and the keys (DL2)
     in the origin scope; for each pre-read membership, hop to its Pariwar and re-confirm its identity row — any pre-read membership missing
     or changed in state ⇒ abort 409 `fraud_ban.memberships_changed` (retry); a membership created meanwhile in a Pariwar outside the
     pre-read set is ⛔ detected (`6.22d-D3`); per DL2's state table: `suspend` at `now` then `terminate` at
     `new Date(now.getTime() + 1)` (TR2), each through `moderateMember` with the PQ4 reason code, `actorId` = the imposer on BOTH rows,
     `rejoinPermittedAt = addTwelveMonths(now)` (the CHECK requires it; the member never sees it — TR3), `r7aRestorationsUsedSnapshot`
     from `produceContributionFacts` under THAT scope (null stays null); `member.fraud_ban.imposed` on that stream;
     `revokeAllMemberSessions` per `member_id`; AC10's recipient read and outbox rows DURING that Pariwar's hop.
   - **After commit (best-effort, as today):** audit `admin_fraud_ban.imposed` plus `member_moderation.suspended` / `.terminated` per
     membership with ITS `pariwarId`; enqueue ONLY the termination notice per membership (the ban variant, AC12) — ⛔ the suspension's
     *"placed under review"* notice.
   - Tests: **`PQ2 — the imposing act ends the member's own membership at once`**. Live-DB legs as `twt_app`: a member in TWO Pariwars
     (seed) ⇒ both terminated, both streams carry the event, both sessions gone; `terminate.acted_at > suspend.acted_at` asserted
     DIRECTLY on each membership (⛔ a same-`now` mutation — the uuid tie-break makes it RED only half the time); the re-confirm
     (no production path removes an identity row, so it guards the HOP itself): mutate the hop to skip `SET LOCAL` ⇒ the other
     Pariwar's row is invisible ⇒ 409 and nothing written; the derived `super_admin` ⇒ 409 `role_in_case: 'not_trustee'`.
5. **AC5 — Decline (PQ1).** `POST …/fraud-register/bans/:banId/decline` (same key, step-up and separation as impose). Writes
   `imposition_declined` + reasons + audit; ⛔ termination, ⛔ keys; the finding and its locks unchanged (N8). A test named **`PQ1 — a
   trustee may decline; the Pariwar Admin may not`** (there is ⛔ decline route for the referrer — assert the route table).
6. **AC6 — Lift (N2, N7, PQ3, DL5).** `POST …/fraud-register/bans/:banId/lift` (`member.lift_fraud_ban`, step-up
   `FRAUD_BAN_LIFT_STEP_UP_CONTEXT`); DL4's lift checks ⇒ 409. Writes `lifted` + reasons + `member.fraud_ban.lifted` on each keyed stream
   (hopping, as AC4) + audit. ⛔ restores anything; ⛔ touches the finding, the release rule or the sticky freeze (N8). The ban stops
   "standing". A test named **`PQ3 — a lift ends the ban only`**.
7. **AC7 — A restore refused while banned (DL7, N7, PQ3).** In the DOMAIN (`moderateMember`, after the legality check, for `restore`
   from `terminated`): a standing ban keying this `member_id` ⇒ 409 `member_moderation.restore_refused_ban_stands`; the handler is
   unchanged except the error mapping. After a lift the same restore succeeds. An allowed §8.8 appeal on a ban-termination (or on its
   suspension act — `fileMemberModerationAppeal` allows either) is still recordable (`decideMemberModerationAppeal` unchanged) and the
   register page marks the ban *"appeal allowed — awaiting the Super Admin"*. The imposer is excluded from deciding it only because AC4
   writes them as `actor_id` on both acts (`getAppealExclusionActorIds` excludes the act's actor + grounds' `added_by`, ⛔ the referrer,
   finder or flagger) — one live leg per act proves it.
8. **AC8 — The intake door (DL8).** At `tryConverge` and `overrideIntakeAttempt`, under the intake lock: the door runs when no report
   stands OR any ban keys the deceased `member_id` ⇒ 409 `claim.intake_refused` `reason: 'removed'` while terminated (helpline route
   only, as today). Legs: banned ⇒ refused; lifted, not restored ⇒ refused; lifted and restored ⇒ admitted. Mutation: drop the ban
   conjunct ⇒ the guilty-then-banned member's new report mints a claim ⇒ RED. ⛔ edit to `standingReportWhereFor` or its five copies
   (`release-rule-agreement.spec.ts` stays green unchanged).
9. **AC9 — Events, audit, error codes and gates (DL9).** Two member event types (DL9). Audit types `admin_fraud_ban.{referred,imposed,
   imposition_declined,lifted,register_read}` and the refusals `admin_fraud_ban.{refer,impose,decline,lift}_rejected` (6.22's
   `admin_claim.fraud_*_rejected` shape) in the `apps/api/src/audit/audit-sink.ts` union and the pinned list in
   `apps/api/tests/unit/audit-log-sink.test.ts`. `FRAUD_BAN_ERROR_CODES` (contracts) + an exported `translateFraudBanRefusal` + a unit test
   that they match exactly (the 6.22 RB6 shape). The human-actor gate (`scripts/claim-adjudication-human-actor-invariant/check.ts`) scans
   only `claims/*.routes.ts` ⇒ add an explicit `COVERAGE_SET` entry — `{ file: 'apps/api/src/modules/fraud-register/routes.ts',
   pathSubstrings: ['fraud-register'], owner: 'Story 6.22d', expectedMethods: ['get','post','post','post','post'] }` (an exact sorted
   multiset, one method per route — add one per extra route) — `COVERAGE_FLOOR` 21 → 22, in the same commit.
10. **AC10 — The other Pariwar is told (DL10, F5 B, PQ6).** For each keyed `member_id` whose Pariwar ≠ origin: outbox rows in the
    imposing tx, one per recipient chosen by PQ6 (built: every active Pariwar Admin there), words per DL10 (⛔ name); the new ADR, table,
    reader and jobs child per DL10. Live leg: two-Pariwar seed ⇒ rows only for the other Pariwar, none for the origin; a second impose
    attempt writes none.
11. **AC11 — The register page (DL14, DL6).** Admin route `/p/$pariwarId/fraud-register` in `router.tsx` + an UNGATED nav link in
    `RootLayout.tsx` inside the Pariwar context; the page renders "no access" on the server's 403. Rows and actions per DL14; Refer /
    Impose / Decline / Lift each behind its key, the last three behind `StepUpPanel`; the impose form uses the extracted
    `TerminationGroundsFields` plus its own immediate-reason field and the Q4.2 re-confirmation (`ModerationStrip.tsx` uses the
    component too — `moderation-strip.test.tsx` green unchanged); a 409 `fraud_ban.actor_excluded` shows *"You took part in this case,
    so another person must take this step."*; alerts found by role (6.22 R2-11). `pnpm microcopy:check` + `pnpm microcopy:test` green.
12. **AC12 — The ground and the member's words (PQ4).** Built to PQ4 A:
    - A new reason code `financial-fraud` with `appliesTo: MODERATION_APPLIES_TO` (`['suspend','terminate']` — ⛔ narrowed) and
      `ordinarilyResultsIn` AS RULED by PQ4 (built: `'suspend'`); the pgEnum value in its OWN migration file (`ALTER TYPE
      moderation_reason_code ADD VALUE IF NOT EXISTS 'financial-fraud'`) — the migrator runs every pending file in ONE transaction, so
      ⛔ SQL later in the same run (the register migrations included) names the literal as an enum value (CHECK, default, index
      predicate, INSERT) — 55P04 (0150 / 0214 headers); the Drizzle enum follows `MODERATION_REASON_CODES`; the contracts `enums.ts`
      mirror + its in-order lockstep test (`contracts/tests/member-moderation.test.ts`); `moderation-reason-codes.test.ts` pins 7 → 8
      grounds and 10 → 11 codes, the WS-F leg widened by the one code; `memberStatus.moderationReason.financial-fraud` en + hi.
    - The ORDINARY route refuses it: `performAction` ⇒ 422 `member_moderation.reason_reserved_for_fraud_ban`. `reasonCodes()` KEEPS it,
      with a new `reserved_to: 'fraud_ban'` field (contract widened), so the history label (`reasonCodeLabel`) still resolves; only the
      strip's action dropdown (`reasonCodesFor`) omits it.
    - NEW keys, ⛔ an edit to the shared ones: `moderation.notice.terminated.body_banned` / `…body_banned_access_retained`, chosen in
      `buildModerationAlert` (`apps/jobs/src/scheduler/moderation-notify.ts`) by `reasonCode === 'financial-fraud'` (the code is reserved
      to the ban path, so ⛔ payload change is needed — `queue.ts` copies payload fields one by one); `memberStatus.detail.
      moderationTerminatedBanned`, chosen in `packages/ui/src/member-status/presenter.ts` (+ `i18n-keys.ts`) from a NEW `special_flags`
      entry `fraud_ban_standing` produced by `packages/validity-service/src/payload.ts` (beside `moderationSpecialFlag`) through the
      standing-ban leaf — the validity-cache key changes on impose and lift (a leg proves a warm cache stops serving the flag after a
      lift); contracts and fixtures widened (TR8 / TR11); `auth.terminated_body_banned` for `apps/mobile/app/(auth)/terminated.tsx`
      (shown only when `termination_access_block` is ON), chosen from a NEW `banned: boolean` on `TerminationNotice`
      (`termination-block-seam.ts`), plumbed through the contracts error details, `otp.tsx` and the `terminated.tsx` route params. All en + hi — **Hindi approved word for word by BigDev before landing** (the `-474` precedent).
      The notice channel is push / in-app (`alert_published`, no SMS) ⇒ no DLT template.
    - `pnpm i18n:check` (parity) green. A test named **`PQ4 — the termination names the financial-fraud ground and the ban`**; a leg
      that an ordinary termination's notice is byte-identical to today's.
13. **AC13 — Gates.** `pnpm typecheck`, unit + live-DB suites, `pnpm microcopy:test` (root, outside turbo —
    [[project_ci_root_gates_and_ubuntu_runner]]), `ci:local` on a FRESH container with `DATABASE_URL` set explicitly
    ([[project_prepush_hook_inherits_5432]]). A reachability leg named **`TL1 — a banned member's number reaches login, never sign-up`**
    pins G8 through `otpVerify`; a leg named **`TL3 — a banned member's NEW number reaches sign-up`** pins G10.
14. **AC14 — Records (Task 0.5).** The OWED items (the roster row, `6.22d-D1`, F3's notice, every "BUILDING" line) exist before the
    dev-story's first code commit; RD5's "not triggered", `6.22d-D2` / `D3` and every "Closed by" line are written in the commit that
    lands their evidence — ⛔ ahead of it ([[feedback_record_unattested_no_backfill]]).

## Tasks / Subtasks

- [x] **Task 0 — Governance FIRST, no code** ([[feedback_governance_commits_precede_implementation]])
  - [x] 0.1 Preflight: `git fetch origin`; `7253fb236` is an ancestor of HEAD; `git diff --name-only 7253fb236 origin/main -- apps packages
        scripts` and `git log 7253fb236..origin/main -- .decision-log.md _bmad-output docs/launch-gate-inventory` read; re-read every
        NUMBER live across branches and worktrees (`git worktree list`, `git branch -a`, `git show <branch>:<file>`); `ListAgents` +
        `git branch --show-current` before EVERY commit ([[feedback_concurrent_review_agents_mutate_tree]]). Re-trace G3, G6, G8, G10,
        G14, G17 by function.
  - [x] 0.2 BigDev answers DL0–DL15 (record verbatim); AMEND this story to the recorded answers (every DL, AC, Task and Policy-meaning
        sentence that states a proposed option). ✅ 2026-12-23: all A (*"apply all and commit"* ⇒ "DL0–DL15 as recommended"); the
        ACs, Tasks and Policy meaning were already written to the A options — only the DL heading, the letters line and TL1 / TL3 changed.
  - [x] 0.3 The Panel note (PQ1–PQ7 + TL1–TL3) WRITTEN from the template by path; Hindi drafts shown to BigDev first; status WRITTEN,
        ⛔ sent. Committed ALONE (`governance: Story 6.22d Panel note … - WRITTEN, not sent - ALONE`). When ruled: amend the story to
        the rulings (AC1, AC4–AC7, AC10–AC12, DL4, DL7, DL14, N2, N8, Policy meaning) before the code that depends on them lands. ✅ 2026-12-23 WRITTEN, ⛔ sent:
        `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-23-6-22d-member-ban.md`, `27d63aab3` (ALONE); its Q1–Q7 are this
        story's PQ1–PQ7 in order; Q4's Hindi approved word for word by BigDev (*"Approve as drafted"*). The SENT line is BigDev's act
        ([[feedback_shown_to_panel_means_sent]]). ✅ SENT 2026-12-23 (BigDev: *"note sent"*; SENT line `dd41d8b00`, ALONE); ⛔ ruled
        yet — when ruled: transcribe into the note's ruling block and a new Trustee-ratified decision, then amend this story (above).
        ✅ RULED (relayed 2026-12-24, BigDev: *"by DR and KB"* / *"Q1 B, Q2 A, Q3 A, Q4 A, Q5 A, Q6 A, Q7 A"*): Decision
        `2026-12-24-623` (Trustee-ratified, `fe2300023`, ALONE); the note's ruling block filled (body unedited). Every answer is the
        suggestion ⇒ ⛔ AC, DL, N or Task body changes; Task 0.4's reason code *"AS BUILT pending PQ4"* is now as ruled.
  - [x] 0.4 Decision (author-commit, the next free id READ LIVE — `-622` at validation): DL answers, the four keys and catalog bump (the
        `-438` item 5 / `-598` item 12 precedent; `-210` cl. 2 excludes keys from its delegation), the reason code and its
        `ordinarilyResultsIn` AS BUILT pending PQ4. Stage in the scratchpad first; anchor the insert on `^### Decision` (the preamble
        quotes the heading — [[project_decision_log_writes_user_inserted]]); verify additive-only; committed ALONE. ✅ 2026-12-23:
        Decision `2026-12-23-622`, `1460b9aff` (39 lines added, 0 removed; `-621` is 3.19b's, on its worktree branch).
  - [x] 0.5 Records (`deferred-work.md` and roster), each dated:
        - a new roster row (next free) gating 6.22d's go-live on: PQ1–PQ7 ruled; the admin step-up R4 closed (G16); the Hindi approved;
          the F5 email provider pre-flight (RE7); predecessors Row 47 (a) (no GUILTY finding in production until then) and Row 68 (e)
          (DR's and KB's `trustee_panel` accounts at each Pariwar);
        - new items: `6.22d-D1` (the bar at joining + Q4 B's words, DL12 A), `6.22d-D2` (a keyed membership's erasure leaves the ban,
          AC1), `6.22d-D3` (a membership created mid-impose in a new Pariwar, DL2), F3's notice owed with DL11's trigger;
        - dated lines: RD5 "not triggered by 6.22d" (DL13); 6.22 DL9 (c) "trigger met — owner 6.22d, BUILDING (DL8)" now, and at
          landing "Closed by 6.22d for a banned member; ⛔ addressed for a guilty member with no ban"; the 6.22 Q1 item's `-480` F4 A
          line and the Q3–Q6 item ("row `6-22d`'s build" — BUILDING); 3.13 DL10 (its trigger, "a story touching the fraud register's
          outcomes", has fired — "⛔ addressed by 6.22d");
        - an `epics.md` Story 6.22d entry after 6.22b's, in its shape ("Minted by an author-commit splitting a Trustee-ruled row";
          ⛔ "correct" the placement).
        ✅ 2026-12-23 — written now (the OWED half, AC14): roster **Row 75** `fraud-register-member-ban-live` (legs (a)–(g): PQ1–PQ7
        ruled and built; R4 closed; the built keys' Hindi; the email's provider pre-flight; Row 47 closed; Row 68 (e); the landing with its
        evidence); `deferred-work.md` new section with `6.22d-D1` (the bar at joining + Q4 B's words) and `6.22d-F3` (F3's notice); dated
        "BUILDING" / "FIRED" lines on 6.22 DL9 (c), the 6.22 Q1 item, the Q3–Q6 item and 3.13 DL10; the `epics.md` Story 6.22d entry after
        6.22b's. ⏳ Written WITH their evidence at landing, ⛔ now: RD5 "not triggered by 6.22d", `6.22d-D2`, `6.22d-D3`, and 6.22 DL9 (c)'s
        "Closed by 6.22d for a banned member; ⛔ addressed for a guilty member with no ban".
  - [x] 0.6 Ledger line + row stays `ready-for-dev` until the dev-story starts. ✅ 2026-12-23 (a ledger line per records commit).
- [x] **Task 1 — The register and the spike (AC1; DL5)**
  - [x] 1.1 Migrations + Drizzle schema (`packages/domain/src/schema/fraud_register_*.ts`), branded ids (`FraudRegisterBanId`, lower-case
        `uuidBrand` — [[project_branded_ids_lowercase]]), field class `FRAUD_REGISTER_BAN_FIELD_CLASS`.
  - [x] 1.2 DL5 SPIKE first, per DL5 A's list (writes in B after A incl. `member_search_projection` and the validity-cache trigger; A's
        rows refused after the hop; B reads A's chain through the AC1 read policy). RED ⇒ stop and take DL5 B with BigDev.
  - [x] 1.3 `anonymize.ts` + its table / statement counts.
  - [x] 1.4 Correct the stale doc-block in `schema/claim_fraud_investigation_steps.ts` (DL13).
- [x] **Task 2 — Keys (AC2)** — after Task 0.4's decision is committed; `holdsPariwarRole` moved to `rbac/` (DL4).
- [x] **Task 3 — Domain (AC3, AC5–AC7; AC4's register writes)** in `packages/domain/src/fraud-register/`: `referFraudBan`,
      `recordFraudBanImposed`, `declineFraudBan`, `liftFraudBan`, `listFraudRegister`, and the LEAF `standing-ban-leaf.ts`
      (`readStandingBanForMember`, `readImposedBanForMember`); the subject advisory lock (TR4); the restore conjunct in `moderateMember` (AC7)
      and the reason-code entry (AC12).
- [x] **Task 4 — Intake door (AC8).**
- [x] **Task 5 — Events, audit and gates (AC9)** — incl. the `COVERAGE_SET` entry and floor.
- [x] **Task 6 — API (AC3–AC7, AC9, AC10, AC12's 422)** — `apps/api/src/modules/fraud-register/{routes,handlers}.ts`, registered in
      `server.ts`; FIRST the enqueue-pinning test, then extract `member-moderation/side-effects.ts` (DL6) in its own commit with zero
      behaviour change; the impose / lift orchestration (DL15 A); error mapping.
- [x] **Task 7 — Jobs (AC10, AC12's notice)** — the new outbox child and ADR (DL10); `buildModerationAlert`'s ban variant.
- [x] **Task 8 — Contracts + admin page (AC11)** — `packages/contracts/src/fraud-register/` (DTOs, `FRAUD_BAN_ERROR_CODES`, the step-up
      context constants); `apps/admin/src/modules/fraud-register/`; extract `TerminationGroundsFields.tsx` in its own commit.
- [x] **Task 9 — Member copy (AC12)** — incl. the `fraud_ban_standing` flag (`validity-service/src/payload.ts`), the `banned` field
      on `TerminationNotice` and its plumbing (contracts error details, `otp.tsx`, `terminated.tsx`).
- [x] **Task 10 — Gates (AC13)** and the story's records (File List, Completion Notes, Change Log).

### Review Findings

**Code review round 1 — 2026-12-24, `bmad-code-review`; BigDev selected the full review.**
Reviewed `2962f5d28..fbe86e69b` in this story's worktree: 115 files, +10,414 / -298 lines. The story's
frontmatter baseline predates its rebase; the current main ancestor excludes inherited Story 3.19b changes.
Blind Hunter, Edge Case Hunter and Acceptance Auditor completed independently; the parent re-read the findings'
call sites and guards and merged duplicates. **0 decision-needed, 8 patch, 0 defer, 3 dismissed.**
All findings below are engineering corrections to the existing requirements; none changes a Panel ruling or needs
a new Panel question (routing-template §0 applied). **Disposition: BigDev selected option 2, "Leave as action items"
(2026-12-24). All eight findings remain unchecked; no implementation patches applied. Story and sprint row:
`review → in-progress`; ledger `2026-12-24g`.**

- [x] [Review][Patch] **6.22d-CR1-P1 — HIGH: serialize restoration with imposition, including `key_only` memberships.**
  [`packages/domain/src/member/moderation/write.ts:209`;
  `apps/api/src/modules/fraud-register/handlers.ts:295`]
  **AC7 / N7; invariant families 1 and 2.** A restore of an already-terminated membership can read no standing ban,
  then pause before its projector reads the stream head. Imposition chooses `key_only`, records the key and member
  marker and commits. Restoration resumes, reads the NEW head and appends the next version successfully: a standing
  ban coexists with a restored membership. The ban subject lock does not cover the restore path; stream optimistic
  concurrency does not reject this ordering. The reverse ordering also works if imposition pauses after its
  re-confirmation and restoration commits before the imposed marker. Share serialization and re-check state under
  it, preserving TR6's lock order; prove the competing operations with two real connections. **Source-verified
  interleavings, independently identified by all three reviewers; not reproduced against a live DB in this review.**
- [x] [Review][Patch] **6.22d-CR1-P2 — MEDIUM: identify the affected member on register cards and referral rows.**
  [`apps/admin/src/modules/fraud-register/FraudRegisterPage.tsx:368` and `:402`]
  **AC11 / DL14; `-623` Q6 A.** Neither card type renders the supplied subject/member identity. In another Pariwar,
  the ban card shows only a generic sentence, a count and the staff chain: the admin cannot tell whose membership
  ended, even though the email directs them to the register "to see who." Render the permitted local membership
  identity or a resolvable local member link; retain the origin-only restriction on reasons.
- [x] [Review][Patch] **6.22d-CR1-P3 — MEDIUM: associate the allowed-appeal mark with this ban's moderation acts.**
  [`packages/domain/src/fraud-register/read.ts:120`]
  **AC7 / AC11.** The EXISTS predicate matches any allowed `financial-fraud` appeal for the member, without tying
  its action to the ban. Ban A imposed → appeal allowed → A lifted → member restored → new finding and ban B:
  B immediately shows "appeal allowed — awaiting the Super Admin" using A's appeal. Sequential bans are allowed
  once the previous one is lifted. Correlate the appeal to the current imposition, with a regression for two bans.
- [x] [Review][Patch] **6.22d-CR1-P4 — MEDIUM: keep older standing bans reachable beyond the first 500 records.**
  [`packages/domain/src/fraud-register/read.ts:86`]
  **AC6 / AC11.** The register silently selects only the newest 500 bans, including lifted and declined history;
  its contract and page offer no cursor, filter or direct lookup. With 500 newer visible records, an older standing
  ban disappears together with its only console Lift control. Provide a way to reach every actionable record and
  test the 501-record boundary. This is a source-verified capacity boundary, not a claim about today's row count.
- [x] [Review][Patch] **6.22d-CR1-P5 — MEDIUM: use each affected Pariwar's dwell in the imposition re-confirmation.**
  [`packages/domain/src/fraud-register/memberships.ts:123`;
  `apps/admin/src/modules/fraud-register/i18n-en.ts:70`]
  **AC4 / `-099` Q4.4.** The late fix supplies only the origin's dwell, then describes "Each membership" with that
  number. Origin A at 7 days and affected B at 14 days are both described as 7 days. Carry and render the relevant
  per-Pariwar policy facts, preserving the separate past-dwell list and the unprovisioned-policy case. The old
  completion note saying the past-dwell list is absent is superseded by `f1479aced`; that fixed issue is not reopened.
- [x] [Review][Patch] **6.22d-CR1-P6 — MEDIUM: make the referral audit atomic with the referral as AC3 requires.**
  [`apps/api/src/modules/fraud-register/handlers.ts:198` and `:211`]
  **AC3; invariant family 8.** The referral commits before the best-effort audit is emitted. A failed audit leaves
  the referral committed, and a replay skips emission permanently. AC3 explicitly requires the ban row, referred
  step and audit in one transaction; AC4's stated post-commit audit exception concerns imposition. Persist the
  referral audit durably with the mutation and test an audit failure and replay.
- [x] [Review][Patch] **6.22d-CR1-P7 — MEDIUM: complete the required documentation of the core tenant bypasses.**
  [`packages/domain/src/fraud-register/persist.ts:60`;
  `packages/domain/src/fraud-register/memberships.ts:2`;
  `apps/api/src/modules/fraud-register/handlers.ts:13`]
  **Invariant family 9 — REAL GAP.** These comments explain the service-pool reads and cross-Pariwar hopping,
  and `-622` authorizes the behavior, but they omit the checklist's explicit DELIBERATE block and re-examination
  trigger. Document the authorized bypass, its bounds and when to revisit it, as the new jobs/outbox code already
  does. This is a documentation correction, not an allegation that the cross-Pariwar operation lacks authority.
- [x] [Review][Patch] **6.22d-CR1-P8 — LOW: preserve unique evidence-row keys across action changes.**
  [`apps/admin/src/modules/member-status/TerminationGroundsFields.tsx:98` and `:222`]
  **DL6's regression constraint.** Add evidence under Terminate, switch to Restore, switch back to Terminate,
  then add evidence. Parent state preserves the first row, but the remounted extracted component resets its
  counter to zero, creating duplicate React keys. Allocate keys with the evidence state or derive a non-colliding
  key from the retained rows. The duplicate-key condition is source-verified; downstream DOM corruption was not
  demonstrated, so this finding is LOW.

**Verification in this review:** 112 existing tests passed across 10 files: admin 56 (fraud register, client,
reserved reason and unchanged moderation strip); API 28 (error codes, standing-flag lockstep and audit sink);
jobs 28 (moderation notices, email no-decision fence and identity-read fence). These were run with DATABASE_URL
explicitly empty. No live-DB reproduction, full CI run or device pass is claimed. The Edge Case Hunter's scratch
reproduction writes were aborted before dispatch; it created no database fixtures. Existing development-time
live-DB results above remain their original attestations, not re-attested results from this review.

**Touched invariant families:** 1/2 REAL GAP (P1; also add competing ban-writer execution coverage, rather than only
the existing lock-possession probe); 3 covered by route prehandlers, scoped domain checks and the existing denial
legs in `writers.spec.ts` / `fraud-register-routes.spec.ts`; 4 covered by construction (ban id on member-stream
markers, same transaction); 5 covered by `fraud-register-bans-policy-regression.spec.ts`; 6 covered by explicit
field selection, origin-only reasons, server-snapshotted displays and the warm-cache lift leg in
`moderation-validity.spec.ts`; 8 REAL GAP (P6); 9 REAL GAP (P7); 10 covered by the disclosed landing/go-live
obligations and unreachable paths; 11 covered by the story's policy-meaning statements and `-623`, subject to
P1's enforcement gap; 12 covered by scoped resource ids, server-read membership sets and terminal-decision guards;
13 covered by actual handlers, native labels, persistent status text and alert errors. Family 7 untouched.

**Dismissed (3):** misclassification of a pre-existing ordinary `financial-fraud` termination (the code is new);
a stale-person-key scenario requiring a nonexistent production mobile-change writer; a role-scope finding requiring
an unsubstantiated malformed grant. Duplicate reports of the retained findings were merged, not counted as dismissals.

**Code review round 2 — 2026-12-24, `bmad-code-review 6.22d`; BigDev chose the CHUNKED full review, all chunks in parallel.**
Reviewed `main...HEAD` (merge-base `2962f5d28` = `origin/main`; tip `f5de23f9f`), records excluded from the code chunks:
C1 data + domain (50 files, +4596 / -39), C2 api / jobs / mobile / contracts / i18n / ui / validity / openapi (45 files, +3318 / -88),
C3 admin (16 files, +1847 / -173). Nine reviewers (Blind Hunter, Edge Case Hunter, Acceptance Auditor per chunk) completed; none
failed. The parent re-read the code at each finding's site before rating (a reviewer's severity was disregarded). Reviewers ran
nothing; no live-DB, mutant or device result is claimed by this round. **1 decision-needed (resolved by BigDev: option 1 → patch P19), 19 patch, 7 defer, 20 dismissed.**
The round-1 fixes (CR1-P1..P8) held up: no reviewer found one wrong. No AC / ratified-decision violation was found in the member
copy (the five composed keys are byte-for-byte what BigDev approved, unchanged since `a23238994`).

- [x] [Review][Decision] **6.22d-CR2-D1 — does a Pariwar Admin in ANOTHER Pariwar see the NAMES of the staff who referred / imposed / declined / lifted?**
  [`packages/domain/src/fraud-register/read.ts` `actorDisplay` for every viewer; `apps/api/src/modules/fraud-register/handlers.ts` register read `actor_display`]
  `-623` Q6 A, as put: other-Pariwar admins *"see the member, that a ban ended the membership, and the dates — not the reasons"*.
  The read nulls the reasons outside the origin but returns every step's `actor_display` (the referrer, the trustee, the Super
  Admin). Q6's words do not name staff identities; the story's DL14 (an author-commit) says *"the chain"*. The imposer's name
  already reaches the other Pariwar's ordinary moderation history (the imposer is the actor on both acts), so only the
  referrer, decliner and lifter names are new there. §0: what the Trust DISCLOSES about a person ⇒ not the reviewer's to
  widen, and "show less" is not the author's to choose either ([[feedback_story_validate_footguns]] #89). Options: (A) null
  `actor_display` for a non-origin viewer on every step (Q6 read literally); (B) null it except the imposing trustee, whose
  name is already visible there; (C) leave it and have the Panel confirm *"who"* includes staff. Needs BigDev's call on whether
  to send it to the Panel (a one-line question, no other part of the story waits on it).

  **RESOLVED 2026-12-24 — BigDev chose option 1 (hide every staff name outside the origin; `-623` Q6 read literally). Becomes patch `6.22d-CR2-P19`. Whether the Panel is also asked to confirm "who" is BigDev's call and is NOT done here; no routing note was written.**

- [x] [Review][Patch] **6.22d-CR2-P1 — HIGH: the reserved ground `financial-fraud` can still be attached through the append-ground route.**
  [`apps/api/src/modules/member-moderation/handlers.ts` `appendGround`; `packages/domain/src/member/moderation/grounds.ts` `appendModerationGround` (only `assertReasonCodeAppliesTo`)]
  **`-623` Q4 A's accepted cost: "No other financial-fraud case can use this ground through the ordinary screens"; AC12.** Only
  `performAction` refuses `reservedTo === 'fraud_ban'`. `financial-fraud` applies to suspend and terminate, so a `member.moderate`
  holder with step-up appends it as a supporting ground to any ordinary action; the member's history then carries a fraud ground
  with no ban. Found independently by 4 reviewers; confirmed by reading both call paths (the ban's imposing act never uses
  `appendModerationGround`, so refusing the reserved code there cannot break the ban). Refuse in the domain function (typed
  `ModerationReasonReservedForFraudBanError` → the existing 422) and add a live leg on the route, RED on the unfixed code.
- [x] [Review][Patch] **6.22d-CR2-P2 — MEDIUM: Refer / Impose / Decline / Lift mint ids with raw `crypto.randomUUID()`, dead over plain http.**
  [`apps/admin/src/modules/fraud-register/FraudRegisterPage.tsx` `openForm` (three calls)]
  The repo's `apps/admin/src/api/new-uuid.ts` exists for exactly this (6.22 RC6: `crypto.randomUUID` is undefined outside a secure
  context; the sibling `HelplineFraudFlag` uses `newUuid()`). On a LAN / staging `http://` host the click handler throws and no
  form opens. Found by 3 reviewers. Use `newUuid()`; add a leg that stubs `crypto.randomUUID` away.
- [x] [Review][Patch] **6.22d-CR2-P3 — MEDIUM: a missing display name reads "please try again" and a retry can never work.**
  [`apps/admin/src/modules/fraud-register/FraudRegisterPage.tsx` error map (`t.errors`); `i18n-en.ts` `fraud_ban.missing_display`]
  The handlers rethrow `AdminDisplayNameMissingError` (409, wire code `admin.display_name_missing`); the page maps
  `fraud_ban.missing_display`, which nothing puts on the wire (the domain's own `missing_display` is shadowed by the handler's
  fail-closed check). Map `admin.display_name_missing` to the existing sentence (as the sibling pages do) and add the leg.
- [x] [Review][Patch] **6.22d-CR2-P4 — MEDIUM: the staff status panel prints a raw key for every banned member.**
  [`apps/admin/src/modules/member-status/i18n-en.ts` (no `memberStatus.detail.moderationTerminatedBanned`); `packages/ui/src/member-status/i18n-keys.ts:63`]
  The presenter picks `moderationTerminatedBanned` when `fraud_ban_standing` is set; the admin catalog is "kept in sync BY VALUE"
  by hand and nothing enforces it, so `resolveEn` returns the key itself. Add the catalog entry (the ratified sentence for the
  ground + the ban line, staff-facing — no new member copy) and a lockstep test that every `DETAIL_KEYS` value resolves.
- [x] [Review][Patch] **6.22d-CR2-P5 — MEDIUM: decline and lift audit lines are best-effort after commit, and a replay never re-emits them.**
  [`apps/api/src/modules/fraud-register/handlers.ts` `postDecline`, `postLift` (`emitAuditBestEffort`)]
  **AC5 / AC6 ("+ audit"); invariant family 8.** CR1-P6 made refer's audit atomic with the write (`withCompensatingAudit`) because a
  failed emit leaves a committed act with no chain line and a replay skips it for good. AC4 carves a post-commit exception for
  IMPOSITION only (*"After commit (best-effort, as today)"*); AC5 and AC6 carry none, and lift is the only remedy for a ban. Move
  both onto the refer pattern with the same three legs (failed chain write ⇒ nothing written; replay ⇒ no second line; refusal ⇒
  intent + rolled-back line). Imposition's post-commit audit and notice enqueue stay as AC4 specifies (see dismissed).
- [x] [Review][Patch] **6.22d-CR2-P6 — MEDIUM: the email outbox insert admits any `outcome`, contradicting `-624` clause 1.**
  [`packages/domain/migrations/0243_fraud-ban-pariwar-admin-emails.sql` (`GRANT INSERT (…, outcome, detail)`, insert policy `WITH CHECK` on `pariwar_id` only; finished-row guard)]
  `-624`: *"A row is inserted `due` or `no_target`; the `twt_app` INSERT grant admits nothing else."* As built, a row inserted
  `accepted` / `rejected` / `error` with a NULL detail passes every CHECK, and the table keeps one row per `(pariwar, ban, recipient)`
  for ever, so it would silently suppress that admin's email. The same grant also lets an UPDATE take `due → accepted` with no claim
  and push `aging_since` forward (defeating the 3-day give-up). Edit 0243 in place (branch-only, not on `main`): insert policy
  `WITH CHECK (… AND outcome IN ('due','no_target'))`; a CHECK that a terminal send outcome carries `claimed_by_job`; plus the
  policy-regression legs (below, T3). Found by 3 reviewers.
- [x] [Review][Patch] **6.22d-CR2-P7 — MEDIUM: the `?member=` deep link selects the member before — and whatever — the search returns.**
  [`apps/admin/src/modules/member-status/MemberSearchPage.tsx` (`useState(initialMemberId ?? null)`)] **CR1-P2's fix, this story.**
  The validity read and the moderation strip mount at once for a hand-edited id; if the exact-id search is empty or refused the
  page shows an empty Results list beside a loaded Status, and the docstring's "the search endpoint's own permission and audit
  apply" is not what gates the reads. Select only the id the search returned. Also react to a changed `?member=` on a mounted page.
  Found by 3 reviewers.
- [x] [Review][Patch] **6.22d-CR2-P8 — MEDIUM-LOW: Impose / Decline / Lift are offered to a person the server will refuse (DL4), after a step-up.**
  [`apps/api/src/modules/fraud-register/handlers.ts` register read `allowed` / `can_refer`; contract `allowed_action`]
  The referrer, flagger or finder who also holds `trustee_panel`, and the imposer who is also a Super Admin, are shown the action,
  request an OTP, step up, and only then meet 409 `actor_excluded`. The read already has the steps and `role_in_case`; compute the
  exclusion there (and skip the `impose_context` query for them). Found by 4 reviewers.
- [x] [Review][Patch] **6.22d-CR2-P9 — MEDIUM-LOW: the Impose success notice says every membership ended without reading the response.**
  [`apps/admin/src/modules/fraud-register/FraudRegisterPage.tsx` `onSuccess`; `i18n-en.ts` `notice.impose`]
  `memberships[].ended` is "ended or listed" and a replay returns `memberships: []`; the notice is fixed text. Say what the response
  says (how many ended, and that a replay recorded nothing new). Closure language on an irreversible act.
- [x] [Review][Patch] **6.22d-CR2-P10 — MEDIUM-LOW: the impose confirmation tick survives a change in what it confirms.**
  [`FraudRegisterPage.tsx` (`confirmImmediate`, derived sentence from `register.data.impose_context`)]
  After `memberships_changed` / `concurrent` the page refetches and the dwell numbers or the past-dwell list can change under a box
  ticked against the old sentence; the admin then re-submits a `-099` Q4.2 confirmation of text they never saw. Clear the tick when
  the context signature changes.
- [x] [Review][Patch] **6.22d-CR2-P11 — LOW: the two reason textareas have no `maxLength`; an over-long entry fails with a generic, unfixable "try again".**
  [`FraudRegisterPage.tsx` reasons and immediate-reason fields (contract `ReasonsIn` is 4000)]
  Add `maxLength` and a client check, and name the limit on a 400 `request.validation` (the same ids stay minted, so every retry
  fails identically and each one is an audited decrypting refetch). Found by 3 reviewers.
- [x] [Review][Patch] **6.22d-CR2-P12 — LOW: a failed refetch after an act is silent, and the stale card keeps live buttons.**
  [`apps/admin/src/api/hooks.ts` `useFraudBanAct.onSettled`; `FraudRegisterPage.tsx` (an error is shown only on first load)]
  Show a "may be out of date" line with a retry when the refetch fails and data exists; disable the actions while it runs. Also
  narrow the invalidation to the refusals that prove staleness (`already_*`, `memberships_changed`, `concurrent`, success): today a
  403 / network / validation failure also triggers an audited, decrypting re-read. Found by 3 reviewers.
- [x] [Review][Patch] **6.22d-CR2-P13 — LOW: keyboard focus is dropped when a form opens or is cancelled.**
  [`FraudRegisterPage.tsx` (the trigger button unmounts under `!openHere`; `closeForm`)]
  Family 13 (web): move focus to the form's first field on open and back to its trigger on Cancel; render the action error beside
  the form. Found by 3 reviewers.
- [x] [Review][Patch] **6.22d-CR2-P14 — NOT APPLIED, DISMISSED ON RE-READ (see the resolution note) — — LOW-MEDIUM: the standing-ban read sits on the validity critical path with no fail-open.**
  [`packages/validity-service/src/service.ts` (`fraudRegister.readStandingBanForMemberAt` inside the `Promise.all`)]
  The comment says the flag "moves only `specialFlags`, never coverage", and the sibling read in `termination-block-seam.ts` fails
  open; here any error on this one display flag (a missing GRANT for a non-`twt_app` / non-`twt_service` login, a statement timeout)
  fails `getValidityAt` for coverage and roster callers too. Fail open to `false` with an observer log, and a leg that a throwing
  read leaves the payload intact.
- [x] [Review][Patch] **6.22d-CR2-P15 — LOW: nothing in the DB forces a `member_id` ban key to be a lower-case uuid.**
  [`packages/domain/migrations/0241_fraud-register-bans.sql` `fraud_register_ban_keys` (only `length(btrim(key_value)) > 0`)]
  The leaf and the register match `key_value` as exact text; a key written with the wrong shape (a later row's writer, direct SQL)
  silently stops the restore guard, the intake door and the standing flag from binding. Add `key_kind <> 'member_id' OR key_value
  ~ '^[0-9a-f]{8}-…$'` (branch-only migration) and a policy-regression leg.
- [x] [Review][Patch] **6.22d-CR2-P16 — MEDIUM (tests, checklist families 2 / 3 / 5): coverage gaps the checklist counts as REAL GAPs.** Each is a missing leg, not wrong code:
  - **T1 route denials** (family 3; the story's own Testing section names them): the TAMPERED / non-human session on every route (6.22's
    `fraud-investigation-routes.spec.ts:472-482` is the template), anonymous 401 on impose / decline / lift / GET, missing step-up on
    decline and lift, the wrong role on the GET, and a CROSS-PARIWAR impose / decline / lift (a keyed Pariwar B now READS A's ban —
    only `readBanInScope`'s origin predicate stops it; `ban_not_found` appears in no behavioural test).
  - **T2 ban-writer races + N1's real reader** (family 2): two-connection legs for refer × refer, impose × impose, impose × decline,
    impose × lift, and the concurrent-twin refer; `readOpenFraudBansForSubject` (the real SQL) is stubbed in every test — add the
    legs "a second guilty finding for the same person is refused `subject_has_open_ban`" and "a declined / lifted ban does not block".
    (CR1 asked for the race coverage; P1's resolution added only restore × impose.)
  - **T3 `fraud_ban_pariwar_admin_emails` policy-regression spec** (family 5; 0187's and the memorial-takedown table each have one): FORCE RLS,
    fail-closed with no scope, the INSERT / UPDATE column-grant matrix, TRUNCATE, the FK to the ban, `UNIQUE NULLS NOT DISTINCT`,
    every CHECK by name, and the new `due` trigger branches.
  - **T4 AC8's second mint path:** `intake-door.spec.ts` drives `tryConverge` only; add the `overrideIntakeAttempt` ban leg (revert that call site ⇒ RED).
  - **T5 legs that cannot fail or are named but absent:** `ban-rtbf.spec.ts` "another Pariwar's ban untouched" (B's scope cannot update A's rows,
    so it passes whatever the scrub is keyed on — assert through the owner connection); the DL5 spike's leg 4 (`Array.isArray(rows)` only, and the
    outbox insert DL5 A lists is not in it); a decline step-up leg asserting the IMPOSE context; a missing-display-name leg on each write; the
    PQ5 / PQ7 named tests (PQ7's "imposer may not lift" is currently reached as a 403 by KEY, not by the exclusion); the mobile refresh-path
    `banned` plumbing (grep-only today).
- [x] [Review][Patch] **6.22d-CR2-P17 — LOW (records, family 10): stale text that now contradicts the code.**
  (a) The Task 8 Completion Note says the Q4.2 re-confirmation is "worded without the dwell number" and the past-dwell clause is "NOT BUILT"; the page builds both
  (CR1-P5 superseded it in the Review Findings, the original bullet was never amended). (b) AC1 says a BEFORE INSERT step-order trigger and AC4 / TR4 say the ban row
  `FOR UPDATE`; the build is AFTER INSERT + the subject lock (disclosed only in Completion Notes). (c) `ModerationStrip.tsx` still says "The key counter lives in
  `TerminationGroundsFields`" (CR1-P8 removed the counter). Annotate / correct each; no behaviour change.
- [x] [Review][Patch] **6.22d-CR2-P18 — LOW: `-624`'s *"admits nothing else"* and the AC text should be reconciled in the story once P6 lands** (a dated line in the story's
  Policy-meaning / DL10 text — the decision entry itself is not edited).
- [x] [Review][Patch] **6.22d-CR2-P19 — MEDIUM: a non-origin viewer must not see staff names on the register (resolves CR2-D1, option 1).**
  [`packages/domain/src/fraud-register/read.ts` (`actorId` / `actorDisplay` in `steps`); `apps/api/src/modules/fraud-register/handlers.ts` register read (`actor_display`); contract `FraudRegisterBan` step]
  `-623` Q6 A: other-Pariwar admins see the member, that a ban ended the membership and the dates. Null `actor_display` (and make it optional / absent in the
  contract) for every step when `is_origin` is false; the admin page must render a step without a name. Legs: B's view carries no actor name on any step
  (planted-leak style, as the existing reasons leg), the origin's view is unchanged, and the contract stays `.strict()`.

- [x] [Review][Defer] **6.22d-CR2-W1 — the other-Pariwar email for a `due` row older than the held-backlog cutoff is stranded `due` for ever (no terminal state, no alarm)** [`packages/domain/src/fraud-register/pariwar-admin-email.ts` `selectDue…`, `beginFraudBanPariwarAdminEmail` `past_cutoff`] — deferred: `-624` clause 2 (BigDev, 2026-12-24) chose Story 13.1g's rule with this cost named; revisit only if the register page proves not to be read in an outage.
- [x] [Review][Defer] **6.22d-CR2-W2 — the register GET decrypts every origin step serially (open bans unbounded, closed capped at 500) inside the request's scope transaction, plus one `readFraudBanImposeContext` per referred ban** [`apps/api/src/modules/fraud-register/handlers.ts` register read] — deferred: scale-dependent (a handful of bans today); batch / bound the decrypt and move it out of the tx when the register passes ~50 open rows.
- [x] [Review][Defer] **6.22d-CR2-W3 — `holdsPariwarRole` does not compare `scope_value` to the Pariwar, unlike the ban-email eligibility predicate** [`packages/domain/src/rbac-grants/holds-pariwar-role.ts`] — deferred: the predicate moved here VERBATIM from 14.1a (identical on `main`), and the route's RBAC already binds on `scope_value` first, so a mis-scoped grant is refused before this runs; unify with the RBAC predicate when a third consumer appears.
- [x] [Review][Defer] **6.22d-CR2-W4 — the email sweep alarms (`rls_bound_role`) every 15 minutes until roster Rows 26 / 24(b) land** [`apps/jobs/src/boot.ts`, `scheduler/fraud-ban-pariwar-admin-emails.ts`] — deferred: written in the file as the known inert posture; a prod-only registration guard or one-alarm-per-process before go-live (roster Row 75).
- [x] [Review][Defer] **6.22d-CR2-W5 — the mobile terminated screen shows no ban line when the server sends `banned: true` with no ground label** [`apps/mobile/app/(auth)/terminated.tsx`] — deferred: the fix is a NEW composed member sentence (the ratified ban line without a ground), which needs BigDev's word-for-word approval (Row 75 (c)); reachable only for a membership terminated earlier for a reason with no label, and the access block is off by default (TL1).
- [x] [Review][Defer] **6.22d-CR2-W6 — `ON DELETE CASCADE` from `claims` removes a standing ban's keys (the delete guards admit any `pg_trigger_depth() > 1`)** [`0241_fraud-register-bans.sql`] — deferred: documented design ("claims cascade only"); no production claim-delete path found; revisit if one is added.
- [x] [Review][Defer] **6.22d-CR2-W7 — a `moderation-notify` ban notice delayed past a lift still says "Only the Trust can lift this"** [`apps/jobs/src/scheduler/moderation-notify.ts`] — deferred: a queue delay spanning an appeal, a Super-Admin lift and the send; no live ban check is cheap there. Re-read when notices gain a freshness check.

**Code review round 2 — RESOLUTION (2026-12-24, `bmad-code-review` → apply every patch; BigDev: "Apply every patch").** `6.22d-CR2-D1` → option 1 (BigDev) → `P19`.
All 19 patches handled; **18 applied, 1 (P14) dismissed on re-read.** Verification (own throwaway DB `twt-6-22d-r2-pg` :5443, a FRESH `postgres:16.16-alpine`,
243 migrations with 0241 / 0243 edited IN PLACE — branch-only, not on `main`; the older :5441 DB was ⛔ touched): every NEW leg was run against the code WITHOUT its fix (a
one-line mutant, or the SQL object altered in the live DB then restored) and was RED — P1, P5 (two mutants), P6 (policy, CHECK, trigger), P8, P15, P19 (domain + admin),
P2, P3, P4, P7, P9, P10, P11, P12 (three mutants), P13, T2 (the subject lock), T4 (the override call site), decline's step-up context; the source and the DB objects were restored
after each (`git diff --stat` checked; the constraint text re-read). Suites green on the final tree: domain fraud-register + both policy-regression specs; api
`tests/integration/fraud-register` 20/20 and `member-moderation/moderation-grounds` 15/15; admin 2973 + the new legs; contracts 2037; api unit 1605 + 1 skipped;
microcopy gate green; typecheck clean (domain, contracts, api, admin, validity-service).
- **P14 — not applied.** A `.catch(() => false)` cannot make the flag read fail open: the validity service reads on the CALLER'S database handle, and a failed
  statement (a missing GRANT, a statement timeout) ABORTS the surrounding transaction, so the next statement fails anyway — the guard would hide the cause and not save the
  payload. The real guard is the GRANT surface (`twt_app` by the read policy, `twt_service` SELECT in 0241), which the validity suites (298) already run against.
  The sibling seam in `termination-block-seam.ts` fails open only because it reads on its OWN `serviceDb`. Re-examine if a login without those grants ever calls the service.
- **P16 — what was added, and what was NOT:** T1 (route denials, tampered session, cross-Pariwar impose / decline / lift), T2 (`ban-writer-races.spec.ts`: impose × impose,
  impose × decline, refer × refer, lift × lift on two real connections; N1 through the real reader), T3 (`fraud-ban-pariwar-admin-emails-policy-regression.spec.ts`, 14 legs), T4
  (the override door, reachable only via a claim minted before the ban — see the test's comment), T5 (RTBF owner-run leg, the spike's leg 4 now reads a seeded admin back and
  inserts the outbox row, decline's step-up context, missing display name on all four writes, PQ7 named). ⛔ NOT added: impose × lift and the concurrent-twin REFER branch
  (the second `refer` race above covers only the finding-level refusal), a named PQ5 test, and a behavioural test of the mobile refresh-path `banned` plumbing (still grep-only).
  The RTBF leg's mutant was ⛔ run (it needs a mis-keyed scrub, which has no one-line form).
- **P17** — the Task 8 Completion Note is annotated, AC1 / AC4 / TR4 carry a dated "as built" line, the `ModerationStrip.tsx` comment is corrected. **P18** — a dated line under DL10;
  the decision entry `-624` is ⛔ edited (its clause 1 is now TRUE as built; the migration header says so).
- **P19 / D1** — the Panel was ⛔ asked; BigDev's option 1 reads `-623` Q6 A literally. Whether to also put the question to the Panel stays BigDev's.
- **Records still owed at landing:** the roster Row 75 line, the ledger entry, `deferred-work.md` already carries W1–W7.

**Adversarial review of the round-2 PATCHES — 2026-12-24 (`f5de23f9f..1326b3cc1`, code + tests; Blind Hunter, Edge Case Hunter, Acceptance Auditor, read-only, none failed).**
The parent re-read the code at each site. **0 decision-needed, 9 patch, 3 defer, ~12 dismissed.** The acceptance auditor found 14 of the 19 round-2 items FIXED and the P14 dismissal CORRECT
(every caller passes a scoped transaction handle; a failed statement aborts it). What follows is what the PATCHES themselves got wrong or left.

- [x] [Review][Patch] **6.22d-CR3-P1 — MEDIUM: an act's refusal is shown NOWHERE when the refusal makes the form unmount.** (3 reviewers) [`FraudRegisterPage.tsx`: the page-level error is gated on `open === null`, the in-form copy on `openHere`]
  CR2-P13 moved the error into the form and CR2-P12 refetches on a stale refusal; after `already_decided` / `already_referred` / `already_lifted` the card loses its action, the form unmounts, `open` stays set — the error renders in neither place and focus falls to `body`. Close the form (keeping the error) when its target is no longer actionable; leg: Trustee 2 declines after Trustee 1 imposed.
- [x] [Review][Patch] **6.22d-CR3-P2 — MEDIUM: P8 is incomplete — the offer ignores the OFFICE and the refer exclusion.** (3 reviewers) [`handlers.ts` `getRegister`: `mayDecide`, `mayLift`, `can_refer`]
  A derived `super_admin` holds the impose / refer keys but is refused by `holdsPariwarRole` (`not_trustee` / `not_pariwar_admin`) — shown Impose after a step-up for nothing; the flagger and finder are refused on REFER too (`persist.ts` 265-271) while `can_refer` is the key alone. Compute the viewer's origin roles in the read (`holdsPariwarRole`), carry flagger / finder per awaiting row, and offer only what the writer will accept. Legs through authenticated flagger / finder users (today they are bare uuids, so mutants on those branches stay green).
- [x] [Review][Patch] **6.22d-CR3-P3 — MEDIUM-LOW: the staff sentence for a banned member claims a bar that is not built.** [`apps/admin/src/modules/member-status/i18n-en.ts` `moderationTerminatedBanned`]
  "…the member cannot rejoin until the Super Admin lifts it" — `-623` Q4's accepted cost says the person CAN still join on a new number (TL3 / `6.22d-D1`). Say what stands: the ban, and that only the Super Admin lifts it.
- [x] [Review][Patch] **6.22d-CR3-P4 — LOW-MEDIUM: `maxLength` silently truncates a paste, and makes the client check unreachable.** (3 reviewers) [`FraudRegisterPage.tsx`]
  An admin pasting 5,000 characters loses 1,000 with no sign, and the encrypted step records the cut text. Drop `maxLength`, state the limit in the hint, keep the submit-time check (CR2-P11's intent: name the limit).
- [x] [Review][Patch] **6.22d-CR3-P5 — LOW-MEDIUM: the stale-refusal set is narrower than its comment.** (2 reviewers) [`apps/admin/src/api/hooks.ts` `onSettled`]
  `member_moderation.invalid_state` and the like (a 409 from inside the impose transaction), a 5xx and a network failure (unknown outcome) never refresh; `'fraud_ban.missing_display'` in the input set is dead (the wire code is `admin.display_name_missing`). Refresh on a 409 / 404 / 5xx / network failure except the input refusals (add `admin.display_name_missing`); a 400 and a 403 still do not.
- [x] [Review][Patch] **6.22d-CR3-P6 — LOW: a doomed decline / lift writes two audit lines.** (2 reviewers) [`handlers.ts` `runAuditedStep`]
  An unknown ban, another Pariwar's ban: the intent line, then `_rolled_back`, then `*_rejected` — probing with random ids grows the chain by two durable lines per request. Run the cheap in-scope ban read BEFORE the intent (no ban here ⇒ no intent; the writer still answers `ban_not_found`).
- [x] [Review][Patch] **6.22d-CR3-P7 — LOW: the deep link is case-sensitive and one-shot.** (2 reviewers) [`MemberSearchPage.tsx`]
  An upper-case `?member=` selects nothing; the guard is never re-armed when the id goes away, so back-navigation to the same id does nothing. Compare lower-cased; re-arm on `undefined`.
- [x] [Review][Patch] **6.22d-CR3-P8 — MEDIUM-LOW (tests / honesty): legs that prove less than their names, and gaps the "NOT added" list omitted.** (2 reviewers)
  N1's "a lifted ban does not block" arm has no leg (deleting `'lifted'` from the predicate stays green); the 0243 spec's `(n)` is titled "cascades" but asserts the FK rule only and `(h)`'s title names `attempting`, which it does not insert; the flagger / finder branches of the offer rule (P2 above); a failed COMMIT, a concurrent twin and a mid-hop failure in `runAuditedStep` at handler level are unproven.
- [x] [Review][Patch] **6.22d-CR3-P9 — LOW (records): the RESOLUTION note over-claims and omits.** TR4 (`THEN the ban row FOR UPDATE`) carries no "as built" line though the note says it does; the migrations were edited IN PLACE, so a database that already ran 0241 / 0243 from this branch lacks the new constraints and must be recreated (fresh CI databases are fine); the imposer's name still reaches ANOTHER Pariwar through the ORDINARY moderation history (D1's own text said so) — recorded here as open for BigDev, not decided.

- [x] [Review][Defer] **6.22d-CR3-W1 — `involved` takes the first `flagged` / `found_guilty` row with no ORDER BY, as the writer does** [`read.ts`, `persist.ts`] — deferred: `claim_fraud_investigation_steps` has a unique index on `(claim_case_id, step)`, so there is one row; revisit if that index goes.
- [x] [Review][Defer] **6.22d-CR3-W2 — an already-open form's Send stays enabled while the register is stale; Cancel does not restore focus when its opener is disabled during a refetch** [`FraudRegisterPage.tsx`] — deferred: the server is the gate and a re-send replays safely; focus falls to the heading's neighbour only during the refetch.
- [x] [Review][Defer] **6.22d-CR3-W3 — `admin_fraud_ban.imposition_declined` / `.lifted` stay in the sink's emit-union although the chain now carries them** [`apps/api/src/audit/audit-sink.ts`] — deferred: dead entries, as `.referred` already is; remove with the next sink tidy.

**Dismissed (not written as items):** the focus return keyed on `data-testid` (works; test ids are the page's stable hooks); the impose's post-commit effects (AC4, again); `ban-writer-races` committing fixtures (fresh random Pariwar per leg — the global-count flake was recorded in round 1 and predates it); StrictMode dropping the per-call `onSuccess` (unverified, dev only, the ref guard stops the double search); `restore` / bulk paths needing the reserved code (none call `appendModerationGround`).

**Round-2 patches reviewed adversarially and CR3-P1…P9 APPLIED (2026-12-24, BigDev: "Apply every patch").** Same throwaway DB (:5443); every new leg RED against the unfixed code
(P1, P2 ×4 mutants — office, flagger / finder, the finder branch of the offer —, P3, P5 ×2, P6, P7 ×2, N1's `lifted` arm), sources restored after each. Admin 2979, the api fraud-register
live specs 22/22, the domain fraud-register + both policy-regression specs, microcopy and typecheck green. **P2 widened the register read:** `readViewerFraudBanOffices` (the viewer's
office at the origin) and the flagger / finder per awaiting row, so `can_refer` and `allowed_action` follow what the writer accepts. **P4 changed an earlier choice:** `maxLength` is
GONE (it cut a paste silently); the limit is stated in the hint and enforced at submit. **Still NOT added:** a handler-level test of a failed COMMIT, a concurrent twin and a mid-hop
failure inside `runAuditedStep`; impose × lift; the concurrent-twin REFER branch; a named PQ5 test; the mobile refresh-path `banned` plumbing; a mutant for the RTBF owner leg.
**Open for BigDev — DECIDED later the same day by `-629` (option 1, accept; the Panel not asked):** the imposing trustee's name still reaches the OTHER Pariwar through its ordinary moderation history (the imposer is the actor on both acts there)
— `-623` Q6 A's *"not the reasons"* does not name staff, and D1's option 1 hid the referrer, decliner and lifter names only. **Migrations 0241 / 0243 were edited in place:** a database that
already ran them from this branch must be recreated (a fresh CI database is fine).

**Dismissed (20, not written as items):** impose's post-commit audit, notice enqueue and replay-loses-effects (AC4: *"After commit (best-effort, as today)"* — specified, and the member's `banned` session denial still reaches them); the domain `liftFraudBan` has no role check (PQ7 A excludes only the imposer; the route key `member.lift_fraud_ban` is held only by the derived `super_admin`); `recordFraudBanImposed` not asserting the subject membership is keyed (unreachable: no production path removes an identity row, and Q5 A's lock refuses the erasure that would blank it; the realistic window is the disclosed `6.22d-D3`); the `fraud_ban_standing` flag's audience (the reserved ground code it mirrors already travels to the same readers); the lift step's `acted_at` earlier than `imposed` (needs a lift in flight against a ban not yet imposed); the other-Pariwar email for `key_only` memberships (AC10: *"for each keyed member_id whose Pariwar ≠ origin"*); the cross-tenant read policy wider than the reader (PQ6 A, documented in the 0241 header); a shared or recycled mobile (G11, documented); `actor: 'trustee'` on the lift event (the §1.14 staff-actor word, commented); the client-supplied `confirm_immediate_termination: true` (the server cannot verify what was read); a second pool connection per write handler (the existing moderation handler's shape); the 401-mid-session redirect, the nested `<main>`, the full-page `<a href>` register link and "Pariwar <uuid>" labels (as every other admin page; the wire carries ids); weak `toContain` pins on three composed keys; and style-level notes.

**Touched invariant families (round 2):** 1 covered (restore × impose serialisation, step-order trigger, reducer identity arm); 2 REAL GAP (T2; P5's replay hole);
3 REAL GAP (T1; P8); 4 covered by construction; 5 REAL GAP (P6, P15, T3); 6 covered by explicit field selection and the origin-only reasons leg, subject to D1; 7 not touched;
8 REAL GAP (P5); 9 covered (DELIBERATE blocks present on every cross-tenant read / write) except P1 (the reservation lives in one handler); 10 REAL GAP, minor (P17);
11 covered by the story's policy sentences and `-623` except P1 / P4; 12 covered by server-read ids and scoped reads; 13 (web) P13.

## Dev Notes

### Traps

- **TR1 — A ban is not "erasable".** Q1 B locks stay (PQ5 A); ⛔ ever add a ban path that releases the finding's locks (N8) unless PQ5 or
  PQ3 is ruled otherwise.
- **TR2 — Strictly later `now`.** Suspend at `now`, terminate at `new Date(now.getTime() + 1)`; the dwell gate is passed by the
  immediate route, ⛔ by the clock. Assert the ordering directly (G4).
- **TR3 — `rejoinPermittedAt` is required by a CHECK but false for a ban.** Write it (`addTwelveMonths`); never let a ban-terminated
  member see it. The only screen that shows a termination rejoin date is the sign-up race path in `otp.tsx` (maps only `withdrawn_at`)
  — unreachable (G8); leave it.
- **TR4 — Concurrency.** Two referrals of two findings for the same person, or impose racing lift: take a transaction advisory lock on
  the subject (the mobile blind index) THEN the ban row `FOR UPDATE` (⭐ AS BUILT: the subject lock ALONE — the append-only table grants no UPDATE; Completion Notes, Task 3); a 23505 inside the tx needs a SAVEPOINT
  ([[project_domain_limit_clamp_and_savepoint_retry]]).
- **TR5 — RLS is not proof under BYPASSRLS.** Cross-Pariwar legs run as `twt_app` (and once as superuser with `enterAppScope` off to
  prove the writer's own predicates) — footgun #83; `RESET ROLE` before a leg that follows a scope set-up (#87).
- **TR6 — Lock order.** The intake door change takes the intake lock first (as today); the ban writer must not take the intake lock.
  Pin it with a NOWAIT probe (6.22's lesson).
- **TR7 — Microcopy.** `\breport\b`, receipt, invoice, passbook fail in admin code, test ids AND comments ("death report" fails;
  "reported" does not); `**/` in JSDoc closes it ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR8 — Contracts tests are outside tsc** ([[project_contracts_tests_outside_tsc]]); a new required field breaks fixtures.
- **TR9 — `vitest -t` is a regex** — the PQ-named tests contain `—`; filter by file, ⛔ by `-t` ([[project_vitest_t_filter_regex_false_green]]).
- **TR10 — Hand-format** (Prettier is ⛔ enforced — [[project_prettier_not_enforced]]).
- **TR11 — A guard on a `.strict()` DTO** (footgun #42): the new reason code touches every strict schema that mirrors the enum — grep
  the contracts mirror and its lockstep test.
- **TR12 — KMS cost.** Each membership costs up to 5 `encryptTier1` calls (G2), each a global-lock audit chain write on `servicePool` —
  outside the tenant tx, so no deadlock; ⛔ move encryption inside the tx.
- **TR13 — The type-only import cycle.** The standing-ban leaf imports schema / db / ids only; typecheck is blind to a runtime init
  cycle ([[project_type_only_import_cycle_trap]]).

### Testing

- Domain live-DB: `packages/domain/tests/fraud-register/*.test.ts` — seed with `seedLifecycleMember`; claims via `claimAt` / `emitClaim`,
  ⛔ `forceClaimState`; reach a guilty finding through `recordFraudFinding` (⛔ a direct insert). Every PQ-named test above; mutation legs
  for AC7 (drop the ban conjunct) and AC8 (drop the ban conjunct); AC4's ordering asserted directly.
- API: denial legs per 6.22 RB1 (401, tampered actor, cross-Pariwar, missing step-up ⇒ 403 with "Reload the page", derived `super_admin`
  at refer / impose ⇒ 409); `Cache-Control: no-store` on the register read.
- Regression: `member-moderation` handler tests, `moderation-strip.test.tsx`, `release-rule-agreement.spec.ts`, the intake-door suite and
  `door-input-fence.test.ts` stay green with NO assertion changed except pinned counts (catalog, roles, reason codes, event types,
  audit types, `COVERAGE_FLOOR`, `rtbf-anonymize`).
- Say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### What this story does not do

The bar at filing and filer / nominee bans (`6-22e`); the bar at joining (owed here, `6.22d-D1`, no trigger fired); the F3 notice
(DL11 A — owed with a trigger); flipping `termination_access_block` (the Panel's own act, `-127` cl. 6); a mobile-change writer; the
flagged-claim wait, the found-alive text, the refile hold (`6-22f`); the disqualified nominee (`6-22c`); any change to the guilty finding
or its locks (PQ5 A).

### Project Structure Notes

- Domain: `packages/domain/src/fraud-register/` (new, incl. the leaf), `schema/fraud_register_*.ts`, `member/moderation/write.ts`
  (restore conjunct), `member/moderation/reason-codes.ts`, `claim/icp.ts` (door), `member/events.ts`, `member/anonymize.ts`,
  `rbac/{permissions,roles}.ts`, `rbac-grants/holds-pariwar-role.ts`, `schema/claim_fraud_investigation_steps.ts` (doc-block).
- Validity service: `packages/validity-service/src/payload.ts` (`fraud_ban_standing`).
- Migrations: `packages/domain/migrations/0241+` (READ LIVE); the enum value in its own file.
- Events: `packages/events/src/registry.ts`.
- API: `apps/api/src/modules/fraud-register/`, `member-moderation/side-effects.ts` (extracted), `middleware/error-mapping/index.ts`,
  `audit/audit-sink.ts`, `server.ts`.
- Jobs: the new outbox child; `scheduler/moderation-notify.ts` (ban variant); the fences named in DL10.
- Scripts: `claim-adjudication-human-actor-invariant/check.ts` (`COVERAGE_SET`).
- Docs: the new ADR (next free, READ LIVE) amending ADR-0040.
- Contracts: `packages/contracts/src/fraud-register/`, the reason-code mirror (`enums.ts`).
- Admin: `apps/admin/src/modules/fraud-register/` (+ `i18n-en.ts`), `TerminationGroundsFields.tsx`, `router.tsx` + `RootLayout.tsx`.
- Member UI / i18n: `packages/i18n/locales/{en,hi}/common.json`; `packages/ui/src/member-status/{presenter,i18n-keys}.ts`;
  `apps/mobile/app/(auth)/{otp,terminated}.tsx`; `termination-block-seam.ts` (`TerminationNotice.banned`).
- Epic placement: Epic 6 (the row's home since `-438`; `epic-6-retrospective` is done — ⛔ move it).

### Parallel work (checked 2026-12-23)

One peer session active (`twt-e7`, interactive). Worktree `.claude/worktrees/3-19b-home-fee-cards-death-report` (branch
`story/3-19b-…`, unpushed) holds decision `-621` and ledger letters `2026-12-23i` / `j` / `l` — expect a ledger merge on rebase
([[project_rebase_ledger_conflict_separator]]). No other branch or worktree touches `6-22*`; `6-22e` (counsel-gated) and `6-22f`
(backlog) share the register (`6-22e`) and the investigation tables (`6-22f`) — re-check before every commit.

### References

- `.decision-log.md` — `-097`, `-099`, `-121`, `-127`, `-210`, `-238`, `-240`, `-423`, `-430`, `-438`, `-477`, `-479`, `-480`, `-561`, `-571`, `-590`,
  `-597`, `-598`, `-618`, `-620`.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-01-6-22-fraud-register-first-half.md` (Q1–Q6 as put, incl. Q1 B's
  "What changes" and the rejected C) and `trustee-panel-routing-note-2026-11-21-fraud-register-follow-ups.md` (F3–F5 as put).
- `_bmad-output/implementation-artifacts/6-22-fraud-register-blacklist-instrument-and-identifier-set.md` (DL0, DL6, DL9, DL13, G11,
  RD5; Traps) and `6-22b-fraud-register-identifier-set-and-filer-bans.md` (E9).
- `sprint-status.yaml` — row blocks `6-22d-…`, `6-22e-…`, `6-22f-…`.
- `docs/launch-gate-inventory/inventory-roster.md` — Row 47 (and its R4 step-up note), Row 68 (e).
- `docs/adr/` — ADR-0040, ADR-0043, ADR-0045.
- Niyamavali (private, by absolute path) §2.5, §8.2, §8.4, §8.4a, §8.5, §8.6, §8.8, §8.9 — quote only what `-097` / `-099` / `-121` track.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 6.22d`, 2026-12-24, worktree `.claude/worktrees/6-22d-fraud-register-member-ban`. Two parts were
built by delegated agents in the same tree (each re-run here before its commit): Task 7's outbox (migration 0243, its domain module, the jobs
sweep, ADR-0052, the fence widening) and Task 8's admin page (+ the `TerminationGroundsFields` extraction and the strip's AC12 filter).

### Debug Log References

- Preflight (Task 0.1): `git fetch origin`; branch rebased onto `origin/main` `2962f5d28` (11 commits; ledger-only conflicts, branch entries on
  top; `-622` / `-623` byte-identical to the pre-rebase backup `backup/6-22d-pre-rebase-2026-12-24`; changed-line sets identical per file);
  ledger `2026-12-23r` RELABELLED `2026-12-23s` (3.19b landed `r` first) — `9ff15bba0`. Numbers READ LIVE: migration next `0241`, catalog `72`,
  ADR next `0052`, roster/decision untouched by code.
- Own throwaway DBs only: `postgres:16.16-alpine` on :5441 (dev) and :5442 (ci:local, recreated per run). ⚠ ONE validity-service run went to the
  shell's default :5432 by mistake (the inherited `DATABASE_URL` — [[project_prepush_hook_inherits_5432]]); it failed at its first queries
  (0241 absent there) — re-run on :5441, 297/297. 0241 was edited in place ONCE (BEFORE → AFTER INSERT order trigger) while applied only to
  :5441, which was then recreated.
- Two ci:local reds on the first fresh run (42/44): `contracts-determinism` (openapi/v1.yaml carries the widened reason-code schemas — re-emitted,
  5 lines) and `friction-budget` (the member-app files needed a disposition block) — both fixed in `records(6.22d)` after `ba52b9646`; a
  SECOND full run on a FRESH container (:5442, `DATABASE_URL` explicit) at `8a2f6053e`: **ci:local PASSED — 44 job(s) green** (api integration
  4457 passed / 2 skipped). A red run then a green re-run is recorded as both. TalkBack / device pass not run (`-568`: non-blocking).
- **Code review round 1 fixes (2026-12-24, `bmad-dev-story 6.22d` resumed — review continuation):** story DB `twt-6-22d-pg` :5441. Every
  new leg was run against the code WITHOUT its fix (the file restored from `HEAD` or a one-line mutant) and was RED there; source restored
  after each (`git diff --stat` checked). ⚠ One parallel domain run (93 files) had ONE red — `joining-next-step.spec.ts` "read-only — no
  events, audit lines or consents are written" — which passes alone: it counts EVERY row of `events_log` / `audit_log_entries`, and files
  that COMMIT rows (this story's two new specs among them, and many older ones) can land inside its window. Not changed; not seen in the
  `ci:local` run below. **`ci:local` PASSED — 44 job(s) green** at `f4adc461b` on a FRESH `postgres:16.16-alpine` (:5442, 243 migrations,
  `DATABASE_URL` explicit; domain 10210 + 1 skipped, api 4461 + 2 skipped, jobs 2584, validity 298); container removed after. The
  follow-up `fae625ed2` (copy + a test's pid order) came after that run: admin fraud-register 19/19, domain fraud-register live 30/30,
  admin typecheck, eslint and microcopy re-run green — ⛔ a second full `ci:local`.

### Completion Notes List

- **Task 1 (AC1, DL1 A, DL13 A):** `0241` — three tables, origin-only writes, read in the origin OR a Pariwar a key names (0192 shape), keys by
  their own columns; one ban per GUILTY finding (composite FK on a constant generated kind); each step once; imposed XOR declined; the step
  ORDER in an **AFTER** INSERT trigger (a BEFORE trigger pre-empted RLS / UNIQUE errors — 0240's note); append-only for every role. ⭐ **DL5
  spike GREEN** as `twt_app` (real `moderateMember` in B after a write in A; A refused after the hop; B reads A's chain through its key;
  `role_grants` read in the hop) — mutant "no hop" RED ⇒ DL5 A stands. The ban steps' reasons scrubbed by ORIGIN subject (rtbf pins 38→39
  / 35→36 / 34→35). The stale 6.22 doc-block corrected (RD5 ⛔ triggered).
- **Task 2 (AC2):** four keys; catalog **72 → 76 as RECORDED in `-622`** (⚠ recent stories bumped once per story — `-622` reads "CATALOG 72 → 76",
  followed verbatim); holder sets + the new restore / appeal-decide holder test; `holdsPariwarRole` moved to `rbac-grants/` (re-exported).
- **Task 3 (AC3, AC5–AC7):** the writers; ⚠ **DEVIATION** — AC4's "the ban row `FOR UPDATE`" is ⛔ possible (the append-only table grants no
  UPDATE, which Postgres requires for a row lock): the SUBJECT advisory lock is the ban's lock (every write on a ban takes its subject's).
  N1's cross-Pariwar open-ban read is a servicePool PORT. The restore guard in `moderateMember` (leaf; mutant RED). `financial-fraud` +
  `0242`. Named: `PQ1 — a trustee may decline; the Pariwar Admin may not`, `PQ3 — a lift ends the ban only`.
- **Task 4 (AC8):** `mustPassClaimDoor` at both mint paths; banned / lifted refused `removed`, restored admitted; mutant "drop the ban conjunct"
  RED; TR6 pinned by a `pg_locks` diff (refer / impose / lift add the subject lock alone) — a NOWAIT probe from another session was not
  usable because 6.22's finding writer itself holds the intake key in the same transaction.
- **Tasks 5–6 (AC3–AC7, AC9, AC10's call):** the enqueue PIN first (`347feef3f`), then the side-effects extraction (`fc887cb0c` — on its own tree
  81/82: the one red was the registry count made stale by Task 3, fixed in `ec6175fef`); the API; ⚠ cross-Pariwar is **404** (the scope hook —
  6.22 RB1), ⛔ 403. Named: `PQ2 — the imposing act ends the member's own membership at once`. Mutant "skip the hop" ⇒ 409
  `memberships_changed`, nothing written. ⛔ OpenAPI entries for the five routes (the 6.22 fraud-investigation precedent).
- **Task 7 (AC10):** ✅ **CONFIRMED AS BUILT 2026-12-24** (BigDev: *"confirm both outbox choices as built"* — Decision `-624`, author-commit, `a732d7030`): (1) a `due` state the 0187 shape lacks (rows exist before any sweep); (2) a `due` row
  older than the 13.1g cutoff is never emailed (mirrored, not ruled); ADR-0052 is `drafted`; `docs/knowledge-transfer/adr-index.md` lacks its
  row (README §7).
- **Task 8 (AC11):** ⚠ the Q4.2 re-confirmation is worded **without the dwell number** (the client has no dwell read; ⛔ a hard-coded 7); the
  "membership already past its waiting period named separately" clause is **NOT BUILT** (only the server knows the memberships); the Impose
  form renders the escalation parts only (the request has no evidence field). Strip's dropdown omits a `reserved_to` code (AC12).
  ⭐ **SUPERSEDED (code review rounds 1–2):** both clauses ARE built — CR1-P5 added `impose_context` (each affected Pariwar's OWN dwell; the memberships already
  past it named separately), so the Q4.2 sentence names a number only where a Pariwar's policy provides one; this bullet's two "without the dwell number" / "NOT BUILT"
  statements describe the FIRST build and are kept as history.
- **Task 9 (AC12):** five copy keys (en + hi) = the existing sentence + the ban line; the Hindi of the ground and the line are as BigDev
  approved for the note (2026-12-23); the **composed sentences APPROVED word for word** — BigDev, 2026-12-24, after reading all five keys in full (en + hi) in this session: *"approve as composed"* (roster Row 75 (c) ✅ MET). The status
  flag `fraud_ban_standing` is read AS OF the payload instant (replay-stable); the cache key already moves (the ban's member events).
  Named: `PQ4 — the termination names the financial-fraud ground and the ban` (jobs).
- **AC13:** `TL1 — a banned member's number reaches login, never sign-up`, `TL3 — a banned member's NEW number reaches sign-up` (live).
- **"Proven RED"** is claimed only for the mutants actually run (listed above and in the commit messages).
- **Owed at LANDING, ⛔ written here (AC14):** RD5 "not triggered by 6.22d"; `6.22d-D2` (a keyed membership's erasure leaves the ban — evidence
  `ban-rtbf.spec.ts` leg 2); `6.22d-D3` (a membership created mid-impose in a new Pariwar — ⛔ detected); 6.22 DL9 (c)'s "Closed by 6.22d for a
  banned member; ⛔ addressed for a guilty member with no ban"; roster Row 75 (g). Also owed before go-live (Row 75): R4 step-up, the
  email provider pre-flight, Row 47 / Row 68 (e); a device pass of the terminated screen (TalkBack non-blocking — `-568`).

- **Code review round 1 — all eight findings resolved (2026-12-24; `f4adc461b`, follow-ups `fae625ed2`):**
  - ✅ Resolved review finding [HIGH]: 6.22d-CR1-P1 — a RESTORE now takes the ban SUBJECT lock first (`lockFraudBanSubjectOfMember`, in the
    leaf; the key and `lockFraudBanSubject` moved there so `moderateMember` stays leaf-only, TR13). Live, two real connections
    (`restore-impose-serialisation.spec.ts`): impose holds ⇒ the restore WAITS, then is refused; restore holds ⇒ the impose WAITS, then its
    re-confirmation fails. Mutant "drop the restore's lock" ⇒ both legs RED.
  - ✅ Resolved review finding [MEDIUM]: 6.22d-CR1-P2 — every card and awaiting row names its member: a membership of THIS Pariwar links to
    `/p/$pariwarId/members?member=<id>` (a validated search param; the member page runs the exact-id search once on mount — the moderation
    appeals page's existing link now works too); another Pariwar's is named, unlinked. Ids only on the wire. Old page / old member page RED.
  - ✅ Resolved review finding [MEDIUM]: 6.22d-CR1-P3 — the appeal mark counts only acts written in the ban's own imposing transaction
    (`created_at` = the `imposed` step's `acted_at`, both `now()`; same actor; `financial-fraud`). Committed per act: A's allowed appeal
    marks A, ⛔ a later B; B's own marks B. Old query RED.
  - ✅ Resolved review finding [MEDIUM]: 6.22d-CR1-P4 — every OPEN ban and every finding awaiting referral is listed whatever its age; only
    closed history is capped (`FRAUD_REGISTER_CLOSED_BAN_LIMIT` 500). An old standing ban behind 501 declined ones listed; 501 awaiting
    listed. Old query RED. ⚠ The register GET's cost now grows with OPEN bans (one impose-context read per referred ban).
  - ✅ Resolved review finding [MEDIUM]: 6.22d-CR1-P5 — `impose_context.waiting_periods`: each affected Pariwar's OWN dwell (origin first,
    `null` unprovisioned), replacing `dwell_days` (contract unlanded). One number ⇒ the AC4 sentence; different ⇒ one line per Pariwar;
    none open ⇒ a sentence saying so (fix-diff review). Live API leg A = 7 / B = 14; mutant "the origin's dwell for all" RED.
  - ✅ Resolved review finding [MEDIUM]: 6.22d-CR1-P6 — the referral's `admin_fraud_ban.referred` line is written on the audit chain FIRST
    (`audit.withCompensatingAudit`, ADR-0030 — the chain cannot share the tenant transaction), the COMMIT inside the audited mutation; a
    replay is pre-checked outside (no line); the post-commit emit removed. Live: a failing chain write refers NOTHING (500), the retry 201
    with ONE line, a replay none; a refusal leaves intent + `_rolled_back`. Old handler RED. ⚠ Deviation from AC3's literal "in one tx":
    the ratified pattern for audit + mutation (the chain lives on `servicePool`).
  - ✅ Resolved review finding [MEDIUM]: 6.22d-CR1-P7 — DELIBERATE blocks (authority, bounds, RE-EXAMINE triggers) on
    `readOpenFraudBansForSubject`, the membership pre-reads and the handlers' cross-Pariwar re-scoping. Documentation only.
  - ✅ Resolved review finding [LOW]: 6.22d-CR1-P8 — a new evidence row's key derives from the retained rows (`nextEvidenceRowKeyOf`).
    Strip-level leg Terminate → add → Restore → Terminate → add: no duplicate key; old component RED.
  - Fix-diff review (an independent read-only agent over `f4adc461b`): no real bug; two low items applied (`fae625ed2`); recorded, not
    changed: the member page acts on `?member=` before its search returns (server scope applies); a URL change without a remount keeps the
    old selection (every link is a full load today); a concurrent-twin replay + a failed COMMIT writes two `_rolled_back` lines.

### File List

- `_bmad-output/implementation-artifacts/6-22d-fraud-register-refer-impose-lift-and-member-ban.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/fraud-register/FraudRegisterPage.tsx`
- `apps/admin/src/modules/fraud-register/i18n-en.ts`
- `apps/admin/src/modules/fraud-register/index.ts`
- `apps/admin/src/modules/member-status/MemberSearchPage.tsx`
- `apps/admin/src/modules/member-status/ModerationStrip.tsx`
- `apps/admin/src/modules/member-status/TerminationGroundsFields.tsx`
- `apps/admin/src/router.tsx`
- `apps/admin/src/routes/MemberSearchRoute.tsx`
- `apps/admin/src/routes/RootLayout.tsx`
- `apps/admin/tests/fraud-register-client.test.ts`
- `apps/admin/tests/fraud-register.test.tsx`
- `apps/admin/tests/member-search-deep-link.test.tsx`
- `apps/admin/tests/moderation-reserved-reason.test.tsx`
- `apps/admin/tests/termination-grounds-evidence-keys.test.tsx`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/middleware/error-mapping/index.ts`
- `apps/api/src/modules/auth/member/termination-block-seam.ts`
- `apps/api/src/modules/fraud-register/handlers.ts`
- `apps/api/src/modules/fraud-register/routes.ts`
- `apps/api/src/modules/member-moderation/handlers.ts`
- `apps/api/src/modules/member-moderation/side-effects.ts`
- `apps/api/src/server.ts`
- `apps/api/tests/integration/_admin-moderation-harness.ts`
- `apps/api/tests/integration/fraud-register/fraud-register-routes.spec.ts`
- `apps/api/tests/integration/member-moderation/member-moderation.spec.ts`
- `apps/api/tests/integration/member-moderation/moderation-notice-enqueue.spec.ts`
- `apps/api/tests/integration/member-moderation/termination-access-block.spec.ts`
- `apps/api/tests/unit/audit-log-sink.test.ts`
- `apps/api/tests/unit/fraud-ban-error-codes.test.ts`
- `apps/api/tests/unit/fraud-ban-standing-flag-lockstep.test.ts`
- `apps/jobs/src/boot.ts`
- `apps/jobs/src/scheduler/fraud-ban-pariwar-admin-emails.ts`
- `apps/jobs/src/scheduler/moderation-notify.ts`
- `apps/jobs/tests/claim-suspicion-notice-no-decision.test.ts`
- `apps/jobs/tests/claim-suspicion-staff-email-no-decision.test.ts`
- `apps/jobs/tests/fraud-ban-pariwar-admin-email-no-decision.test.ts`
- `apps/jobs/tests/fraud-ban-pariwar-admin-emails-live.test.ts`
- `apps/jobs/tests/moderation-notify.test.ts`
- `apps/jobs/tests/staff-email-identity-read-fence.test.ts`
- `apps/mobile/app/(auth)/otp.tsx`
- `apps/mobile/app/(auth)/terminated.tsx`
- `apps/mobile/app/_layout.tsx`
- `apps/mobile/lib/session.ts`
- `apps/mobile/tests/unit/terminated-surface.test.ts`
- `docs/adr/ADR-0052-fraud-ban-pariwar-admin-email.md`
- `friction-budget.md`
- `openapi/v1.yaml`
- `packages/contracts/src/fraud-register/index.ts`
- `packages/contracts/src/index.ts`
- `packages/contracts/src/member-moderation/dto.ts`
- `packages/contracts/src/member-moderation/enums.ts`
- `packages/domain/migrations/0241_fraud-register-bans.sql`
- `packages/domain/migrations/0242_moderation-reason-financial-fraud.sql`
- `packages/domain/migrations/0243_fraud-ban-pariwar-admin-emails.sql`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/claim/icp.ts`
- `packages/domain/src/disaster-window/lock.ts`
- `packages/domain/src/encryption/field-classes.ts`
- `packages/domain/src/encryption/index.ts`
- `packages/domain/src/fraud-register/errors.ts`
- `packages/domain/src/fraud-register/index.ts`
- `packages/domain/src/fraud-register/member-events.ts`
- `packages/domain/src/fraud-register/memberships.ts`
- `packages/domain/src/fraud-register/pariwar-admin-email-read.ts`
- `packages/domain/src/fraud-register/pariwar-admin-email.ts`
- `packages/domain/src/fraud-register/persist.ts`
- `packages/domain/src/fraud-register/read.ts`
- `packages/domain/src/fraud-register/standing-ban-leaf.ts`
- `packages/domain/src/ids/index.ts`
- `packages/domain/src/index.ts`
- `packages/domain/src/member/anonymize.ts`
- `packages/domain/src/member/events.ts`
- `packages/domain/src/member/moderation/errors.ts`
- `packages/domain/src/member/moderation/index.ts`
- `packages/domain/src/member/moderation/reason-codes.ts`
- `packages/domain/src/member/moderation/write.ts`
- `packages/domain/src/rbac-grants/holds-pariwar-role.ts`
- `packages/domain/src/rbac/permissions.ts`
- `packages/domain/src/rbac/roles.ts`
- `packages/domain/src/schema/claim_fraud_investigation_steps.ts`
- `packages/domain/src/schema/fraud_ban_pariwar_admin_emails.ts`
- `packages/domain/src/schema/fraud_register_bans.ts`
- `packages/domain/src/schema/index.ts`
- `packages/domain/tests/integration/fraud-register/_fixtures.ts`
- `packages/domain/tests/integration/fraud-register/ban-rtbf.spec.ts`
- `packages/domain/tests/integration/fraud-register/intake-door.spec.ts`
- `packages/domain/tests/integration/fraud-register/multi-pariwar-hop-spike.spec.ts`
- `packages/domain/tests/integration/fraud-register/pariwar-admin-email.spec.ts`
- `packages/domain/tests/integration/fraud-register/register-read.spec.ts`
- `packages/domain/tests/integration/fraud-register/restore-impose-serialisation.spec.ts`
- `packages/domain/tests/integration/fraud-register/writers.spec.ts`
- `packages/domain/tests/integration/rls/fraud-register-bans-policy-regression.spec.ts`
- `packages/domain/tests/member/life-events-markers.test.ts`
- `packages/domain/tests/member/moderation-reason-codes.test.ts`
- `packages/domain/tests/member/personal-event-assertion.test.ts`
- `packages/domain/tests/member/rtbf-anonymize.test.ts`
- `packages/domain/tests/rbac/permissions.test.ts`
- `packages/domain/tests/rbac/roles.test.ts`
- `packages/events/src/registry.ts`
- `packages/i18n/locales/en/common.json`
- `packages/i18n/locales/hi/common.json`
- `packages/queue/src/index.ts`
- `packages/ui/src/member-status/i18n-keys.ts`
- `packages/ui/src/member-status/index.ts`
- `packages/ui/src/member-status/presenter.ts`
- `packages/ui/tests/member-status/moderation.test.ts`
- `packages/validity-service/src/index.ts`
- `packages/validity-service/src/payload.ts`
- `packages/validity-service/src/service.ts`
- `packages/validity-service/tests/integration/moderation-validity.spec.ts`
- `scripts/claim-adjudication-human-actor-invariant/check.ts`

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-24 | 1.10 | Code review round 1 (`bmad-code-review`, full, `2962f5d28..fbe86e69b`): all three layers completed; 0 decision-needed, 8 patch (1 high, 6 medium, 1 low), 0 defer, 3 dismissed. BigDev selected option 2, "Leave as action items"; `6.22d-CR1-P1`–`P8` remain unchecked in Review Findings. No implementation patches; 112 targeted existing tests passed, no live reproduction / full CI / device pass claimed. Story and sprint row `review → in-progress`; ledger `2026-12-24g`. Records uncommitted and not pushed. |
| 2026-12-23 | 1.0 | Created by `bmad-create-story 6.22d` in its own worktree, traced at `7253fb236`: G1–G16; N1–N8; DL0–DL14 PROPOSED; PQ1–PQ4 + TL1–TL2 for ONE note; AC1–AC13. Row `backlog → ready-for-dev`; ledger `2026-12-23k` (`i` and `j` are 3.19b's, on its branch). |
| 2026-12-23 | 1.1 | Validated (`bmad-create-story validate 6.22d`, BigDev: "all"; three read-only verifiers + author, re-traced at `7253fb236`). 10 critical, 21 should-fix, 8 low applied. Critical: the decision id `-621` and ledger `i` were 3.19b's (creation commit amended before any push); the reason code — a terminate-only new ground broke the suspend step and `-099` cl. 1 ⇒ PQ4 A now the ratified §8.5 ground 3 *"financial fraud"* (`appliesTo` both, `ordinarilyResultsIn` the Panel's, reserved to the ban path); the PQ4 line *"barred you from joining again"* was untrue (G10) and the bar at joining is THIS row's (`-438` item 1; `6-22e` is filers only, `-240` cl. 2) ⇒ DL12 rewritten, TL3 added; the ban line moved to NEW notice / status keys; the membership set read on `servicePool` before the tx with per-Pariwar encryption and in-tx re-confirmation (G6); the register's RLS rebuilt (two Pariwar columns, 0192 read shape); the F5 email on a new outbox + ADR (G17); the multi-Pariwar loop in the API handler (DL15, G2); DL7's appeal half moved to PQ3 (`-121` cl. 10, F4 A's "What changes"; option D added); `-477` Q1 B's *"until the ban is decided"* vs the rejected C ⇒ PQ5; F5 B's *"One admin per Pariwar"* ⇒ PQ6. Should-fix and low: route prefix `/api/v1/p/:pariwarId/admin/…`; DL4 refer / lift separation with `holdsPariwarRole`; the suspend step's ciphertexts, notices and audit; the door keyed on ANY ban; the restore guard in the domain as a leaf; DL5 covers lift and the spike's tables; human-actor `COVERAGE_SET`, audit-sink union, error-code pin; ungated nav link; G4's full reader list and a direct ordering assertion; the 55P04 enum rule; FK cascade actions and a step-order trigger; the erasure scrub's reachability; per-state handling of keyed memberships; DL1's `subject_kind` for `6-22e`; PQ1 / PQ2 evidence (`-099` cl. 2 and cl. 4); Task 0.5's owed records and roster predecessors; the enqueue-pinning test before DL6's extraction; a second finding's 409; the stale `claim_fraud_investigation_steps.ts` doc-block; a holder-set test; citation corrections (`-121`, `-127`, `-438` item 5, `-240` cl. 2, the transcriber's note); a new jobs Task; G17 added; AC14 added. Then a fix-diff review of this rewrite (3 HIGH / 14 MEDIUM / 13 LOW, all the pass's own) applied: the origin's reasons would have reached Pariwar B through its ordinary moderation history (AC4 now writes fixed lines there); the ban's member copy is chosen from a NEW `fraud_ban_standing` special flag and a `banned` field on `TerminationNotice` (no input carried it); the suspension step's ground is at odds with §8.2 / §8.5 (PQ4 cost); lift exclusions beyond the imposer moved to a new PQ7 (the actor chain is the Panel's); PQ3's ONE FACT no longer asserts that a restore is re-joining; `-590` / `-620` taken out of the "unless PQ5" clauses; the Q4.2 re-confirmation reworded per Pariwar's dwell; the bans table gains `subject_mobile_blind_index`; outbox and recipient reads run during the hop; the `COVERAGE_SET` entry shape; AC14 split into owed-before vs written-with-evidence; `reasonCodes()` keeps the code with `reserved_to`; the notice variant derived in the worker from the reserved code; citations to `-097` cl. 10 and `-561` (1); `-238`'s §8.8 narrowing labelled the transcriber's reading; `-099` cl. 2 quoted exactly; refusal audit types; the holder-set test shape; `holdsPariwarRole` to `rbac-grants/`; double negatives removed. |
| 2026-12-23 | 1.2 | DL0–DL15 ANSWERED, all A as recommended (BigDev: *"apply all and commit"*, confirmed as "DL0–DL15 as recommended"); author-commit `-622` (`1460b9aff`, ALONE). Task 0.2 and 0.4 done. The DL heading, the letters line and TL1 / TL3's conditional wording updated; nothing else changed (the ACs, Tasks and Policy meaning were already written to the A options). Still owed before code: the Panel note (Task 0.3, PQ1–PQ7 + TL1–TL3, Hindi to BigDev first) and the records of Task 0.5. Row stays `ready-for-dev`. |
| 2026-12-23 | 1.3 | Task 0.3 done: the Panel note `trustee-panel-routing-note-2026-12-23-6-22d-member-ban.md` WRITTEN from the template (`27d63aab3`, committed ALONE), ⛔ sent; Q1–Q7 = PQ1–PQ7, three told lines = TL1–TL3; Q4's Hindi (ground A, the ban line, ground B) approved word for word by BigDev; every E4 command re-run non-empty. Still owed before code: Task 0.5's records; the SENT line when BigDev sends it. |
| 2026-12-23 | 1.4 | Task 0.5 done (the OWED half, per AC14): roster Row 75 `fraud-register-member-ban-live`, `deferred-work.md` `6.22d-D1` and `6.22d-F3` with dated lines on 6.22 DL9 (c), the 6.22 Q1 and Q3–Q6 items and 3.13 DL10, and the `epics.md` Story 6.22d entry; Task 0.6 ticked. Left for the landing commit: RD5's line, `6.22d-D2` / `D3`, 6.22 DL9 (c)'s closure line. Task 0 complete except the note's SENT line (BigDev's act). |
| 2026-12-23 | 1.5 | The Panel note SENT (BigDev: *"note sent"*); its SENT line `dd41d8b00` committed ALONE (channel, time and the text as sent not recorded; E4 re-run after the send, 20 commands, all returned text). Roster Row 75 (a) dated: SENT, ⛔ ruled. Task 0 complete. |
| 2026-12-24 | 1.6 | The Panel RULED PQ1 B, PQ2–PQ7 A — `-623` (Trustee-ratified, DR + KB; `fe2300023`, alone); every answer is the suggestion, so no AC, DL, N or Task body changed — dated RULED lines only (the NOT-guarantee paragraph, the rulings table, Policy meaning, the Panel-questions header, Task 0.3). The note's ruling block filled; roster Row 75 (a) ✅ MET ((b)–(g) open); dated lines on the 6.22 Q1 and Q3–Q6 items and the 6.22d deferred-work header; ledger `2026-12-24c`. The branch is NOT rebased (15 behind `origin/main` `2962f5d28`) — Task 0.1's preflight does that. Row stays `ready-for-dev`. |
| 2026-12-24 | 1.7 | `bmad-dev-story 6.22d`: branch rebased onto `origin/main` `2962f5d28` (ledger `23r` → `23s`); Tasks 0.1–10 built — the register (0241), the DL5 spike (GREEN), keys (72 → 76), the domain writers + leaf + restore guard + `financial-fraud` (0242), the claim door, events / audit / codes / gates, the API (impose across Pariwars in one transaction), the Pariwar Admins' email outbox (0243, ADR-0052, delegated), the admin page (delegated), the member copy (five keys) and the TL1 / TL3 legs. Deviations recorded in the Completion Notes (the subject lock replaces a ban-row `FOR UPDATE`; cross-Pariwar 404; no dwell number on the impose form; the 'past its waiting period' clause not built; the outbox's `due` state and cutoff to confirm). Owed: the landing records (AC14). Row `in-progress → review`. |
| 2026-12-24 | 1.8 | The five composed member keys (en + hi) APPROVED word for word — BigDev, 2026-12-24, after reading all five keys in full (en + hi) in this session: *"approve as composed"*; roster Row 75 (c) ✅ MET; the friction disposition's owed line dated. No code change. Row stays `review`. |
| 2026-12-24 | 1.9 | The outbox's two choices (the `due` state; a row still `due` by the cutoff never emailed) CONFIRMED AS BUILT — BigDev: *"confirm both outbox choices as built"*; Decision `2026-12-24-624` (author-commit, `a732d7030`, ALONE). ADR-0052 dated line (stays `drafted` — its ratification is the Panel's, Row 75 (d)); Row 75 (d) dated, ⛔ met. No code change. Row stays `review`. |
| 2026-12-24 | 1.11 | Code review round 1 RESOLVED (`bmad-dev-story 6.22d`, review continuation): `6.22d-CR1-P1`–`P8` fixed in `f4adc461b` — the restore takes the ban subject lock (P1, two-connection live legs); member ids + local member links on the register (P2, `?member=` on the member page); the appeal mark tied to the ban's own imposing transaction (P3); open bans / awaiting referrals uncapped, history capped (P4); per-Pariwar waiting periods in `impose_context` (P5, `dwell_days` → `waiting_periods`); the referral audit on the chain first via `withCompensatingAudit` (P6); DELIBERATE blocks (P7); evidence keys from the retained rows (P8). Each new leg RED on the unfixed code. Fix-diff review: no real bug, two low follow-ups `fae625ed2`. `ci:local` 44/44 on a fresh 16.16 at `f4adc461b`. Row `in-progress → review`; ledger `2026-12-24h`. Not pushed. |
| 2026-12-24 | 1.12 | LANDED on `main` by fast-forward - PR #412, `2962f5d28..3c00f3619` (43 commits, SHAs unchanged, `scripts/land.sh 412`); PR run `51549846826` 44/44 on exactly `3c00f361`; the run before it (`51544534988`) was RED on `lint` + `test` (the logger's censor-derivation: `subject_mobile_blind_index` uncensored; an unused binding and two stale eslint-disable directives) and was fixed in `3c00f3619`; `main` run `51554320195` 44/44 on exactly `3c00f361`; `code-escrow-mirror` red for its recorded cause. Status review -> done; sprint-status row done (ledger `2026-12-24r`). Not run: `ci:local` on the final tree, a device pass. Open: Roster Row 75 (b), (d)-(g); the imposer's name in the other Pariwar's ordinary moderation history (BigDev's, decided nowhere). Merge != live. |
| 2026-12-24 | 1.13 | The one point left open at landing - the imposing trustee's name in the OTHER Pariwar's ordinary moderation history - DECIDED: Decision `2026-12-24-629` (author-commit, BigDev: option 1, accept; committed alone): it stays as built, the register page stays stricter (CR2-P19), the Panel is NOT asked, no code; cost accepted and re-examine triggers in the entry (ledger `2026-12-24x`). Status stays done. |
