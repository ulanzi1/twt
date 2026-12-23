---
baseline_commit: 7253fb236
---

# Story 6.22d: The fraud register's member ban — a Pariwar Admin refers, a trustee imposes, the Super Admin lifts; the ban ends every membership

Status: ready-for-dev

<!-- v1.0 — created 2026-12-23 by `bmad-create-story 6.22d` in worktree `.claude/worktrees/6-22d-fraud-register-member-ban`, branch
`story/6-22d-fraud-register-refer-impose-lift-and-member-ban`, cut from `origin/main` `36b872922` and fast-forwarded to `7253fb236`
(`git fetch origin` 2026-12-23; the only commit between is a 3.19a records landing). ⚠ The branch's upstream was UNSET at creation
([[project_story_branch_upstream_is_main]]) — the first push takes an explicit refspec.
Traced by three read-only research passes (governance, code, sibling stories) plus the author's own checks, all at `7253fb236`.
Re-locate every code claim by FUNCTION, not by line number — line numbers rot.

§0 GATE (the routing template's, applied FIRST): the SANCTION is the Panel's and is RULED (`-238` cl. 2–5, `-240` cl. 5, `-477` Q3–Q6,
`-480` F3–F5). WHAT this story builds, WHERE the record lives, WHICH keys exist and WHO holds them are the AUTHOR's (DL — BigDev at
Task 0.2). FOUR edges decide what a person meets and are NOT ruled — PQ1–PQ4, in ONE note. Two facts the Panel ruled without knowing
are TOLD, never asked (TL1–TL2) — and a TL line never carries a choice ([[feedback_told_line_must_not_carry_panel_choice]]).

GLYPH REGISTER: `⛔` negates the word it precedes · `⭐` emphasis / action · `⚠` a hazard. ⛔ `file:NNN` cites into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` — cite those by decision id / row key / phrase
([[feedback_story_validate_footguns]] #19). Bare `DLn` / `PQn` / `Gn` mean THIS story's; another story's is written `6.22 DL9`.

NUMBERS: this file claims none. Decision id, migration number, catalog version, roster row and ledger letter are each "the next free one" at
the commit that takes it, READ LIVE across every branch and worktree. Snapshot at creation: newest decision on any branch `-621` (Story 3.19b's, on its worktree branch ⇒ `-622`), newest
migration `0240` (⇒ `0241`), `PERMISSION_CATALOG_VERSION = 72`, newest roster row 74, newest ledger letter `2026-12-23j` (3.19b's branch; `main` is at `h`).

LETTERS: **G** = found facts (G1–G16) · **N** = invariants (N1–N8) · **DL** = build decisions (DL0–DL14, PROPOSED) · **PQ** = Panel
questions (PQ1–PQ4) · **TL** = told lines (TL1–TL2) · **TR** = traps · **AC1–AC13**. -->

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** Story 6.22 built the investigation: a helpline operator flags a death claim, a District
> Admin confirms the member alive and finds them innocent or guilty. A guilty finding today keeps the member's death locks and freezes
> their account for ever — and does NOTHING else: no termination, no ban, no member event. This story builds what the Trustees ruled
> comes next (`-238`, `-240` cl. 5, `-477` Q5 / Q6): the member's **Pariwar Admin refers** a ban, **a Trustee Panel member imposes** it
> (never the person who referred it), the imposition **ends every membership** the person holds, and **only the Super Admin can lift
> it**. The ban is a record in a new register that row `6-22e` will later extend to PAN / Aadhaar (one register, not two — 6.22b E9).
> It does ⛔ NOT bar anyone at joining: the Panel ruled no bar by mobile number until PAN or Aadhaar is collected (`-477` Q3 C).

**What already ships and this story REUSES — rebuild none of it:**

- The guilty finding: `claim_nominee_findings` kind `member_found_guilty` (migration `0196`), written by `recordFraudFinding`
  (`packages/domain/src/claim/fraud-investigation-persist.ts`) through `recordMemberGuiltFinding` (`claim/nominee-lock.ts`); the step log
  `claim_fraud_investigation_steps` (`0197` / `0198`); the sticky freeze `ACCOUNT_STICKY_FREEZE_EVENT_TYPE` (`member/overlay.ts`).
- Termination: the domain writer `moderateMember` (`packages/domain/src/member/moderation/write.ts`) and its legal transitions
  (`status.ts`: `none→suspended`, `suspended→terminated`, `suspended→none`, `terminated→none`); the API handler's `performAction`
  (`apps/api/src/modules/member-moderation/handlers.ts`) with its session revocation, notice enqueue and audit.
- The §8.8 appeal: `member_moderation_appeals`, `fileMemberModerationAppeal` / `decideMemberModerationAppeal`
  (`member/moderation/appeal-persist.ts`), the adjudicator exclusion `ModerationAppealAdjudicatorExcludedError` (`errors.ts`).
- The actor-separation precedents: `ModerationAppealAdjudicatorExcludedError` (10.22) and `fraud_investigation.finder_is_flagger` (6.22);
  the "grant AT the Pariwar, the derived `super_admin` refused" precedent (`-598` DL2).
- The intake door `resolveClaimIntakeDoor` (`claim/intake-door.ts`, Story 6.38) and its call sites in `claim/icp.ts`.
- The staff-email outbox (Story 6.25, `claim/suspicion-staff-email.ts`, `staff-email-identity-read.ts` `staffEmailRecipientsSql`).
- The admin step-up `StepUpPanel` and `requireStepUp(deps, '<context>')`.

## Story

As **the Trust** — a Pariwar Admin referring, a Trustee Panel member imposing, the Super Admin lifting —
I want **a member found guilty of taking part in a false death claim to be banned through three separate people's recorded acts, the
ban ending every membership they hold, and lifted only by the Super Admin**,
so that **the sanction the Trustees ruled (`-238` cl. 2: *"never joining or re-joining … Indefinite … ⛔ Not appealable … The Super
Admin may lift it"*) exists as a record, cannot be imposed or lifted by one person alone, and cannot be undone by a back door.**

⚠ **What this story does NOT yet guarantee (say so wherever it is described):** a banned person can still join again on a NEW mobile
number (`-477` Q3 C's accepted cost — until PAN / Aadhaar, row `6-22e`); and the in-app copy and the decline / termination / lift
behaviours are built to the SUGGESTED answers of PQ1–PQ4 and go live only when the Panel has ruled them (DL0, the new roster row).

## The rulings this story builds on (quote, never paraphrase)

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| `-238` cl. 2 | *"BLACKLISTING IS A NEW SANCTION, ABOVE TERMINATION. It means **never joining or re-joining**. **Indefinite.** **⛔ Not appealable.** The **Super Admin may lift it.**"* | Trustee-ratified (DR + KB) |
| `-238` cl. 3 (as replaced by `-240` cl. 5) | *"operator flags → District Admin verifies and confirms → escalate to Pariwar Admin → … the Pariwar Admin **refers**, and the **STATE TRUSTEE imposes**."* | Trustee-ratified; the imposer re-ruled by `-477` Q5 A |
| `-238` cl. 5 | the member is *"terminated and blacklisted"* | Trustee-ratified |
| `-238` (the §8.8 narrowing) | *"a member may appeal the termination and ⛔ **not** the exclusion … The **Super Admin lift** is the only remedy."* | Trustee-ratified |
| `-240` cl. 3 | *"Only an **exact** identifier (PAN, Aadhaar token) may bar automatically."* | Trustee-ratified |
| `-240` cl. 5 | *"THE BAN IS TRUST-WIDE, AND IMPOSED ONE LEVEL UP. The Pariwar Admin **refers**; the **State Trustee imposes**; the **Super Admin may lift**."* Why: *"a Super Admin who both imposes and lifts leaves the lift checking ⛔ nothing."* | Trustee-ratified |
| `-477` Q1 B | the guilty arm keeps the locks (*"they cannot leave or erase, and they stay off the public Member Directory"*); cost accepted: *"A member **wrongly** found guilty stays locked for ever."* | Trustee-ratified; BUILT by 6.22 |
| `-477` Q3 C (widened) | *"No bar until PAN or Aadhaar is collected … Nothing changes at joining for now"* + *"but flag the mobile number so that membership approver would know."* Cost accepted: *"A member found guilty can rejoin, on any number, until legal advice clears the identifiers."* | Trustee-ratified |
| `-477` Q4 B | a barred joiner is told: ***"We cannot register this mobile number. If you think this is a mistake, please call the helpline."*** (English only ruled) | Trustee-ratified |
| `-477` Q5 A | *"A Trustee Panel member imposes … The ban is imposed by a trustee, never by the person who referred it."* Cost: *"…leaves one trustee to hear the appeal."* | Trustee-ratified |
| `-477` Q6 A | *"End every membership."* Cost: *"It ends memberships in Pariwars where they did nothing, without the warning and suspension the rulebook sets before a termination."* | Trustee-ratified |
| `-480` F3 A | *"When someone joins with a flagged number, the District Admin of their district is told — information only; the joining goes ahead."* Words NOT ruled (*"BigDev's to approve with the build, or a one-line confirm"*). | Trustee-ratified |
| `-480` F4 A | *"No separate appeal of the finding; the termination's appeal is the route once the ban is built."* Cost: *"Until the ban and termination are built, a wrongly found member has no route at all."* | Trustee-ratified |
| `-480` F5 B | when a ban ends a membership in another Pariwar, *"That Pariwar's Pariwar Admin is told."* How / words NOT ruled. | Trustee-ratified |
| `-438` (6.22 DL0 / DL6 / DL9 (c)) | this row's scope; *"`6-22d` mints its own keys"*; a guilty member's later death reports skip the intake door — owed here | Author-commit |
| `-597` item 5 | the Trustee Panel is DR and KB *"as of now"* — two `trustee_panel` accounts | Trustee-ratified |
| `-210` cl. 2 | ⛔ delegated: *"anything touching `PERMISSION_CATALOG_VERSION`, a role, or a permission key"* ⇒ a recorded decision | Trustee-ratified |
| **NOT ruled** | whether a ban may be DECLINED (PQ1); who terminates and by which route (PQ2); what an allowed §8.8 appeal / a lift give back (PQ3); what the banned member is told (PQ4) | ⇒ PQ1–PQ4 |

No decision after `-480` names this row or changes its scope (governance pass, every line citing `6-22d` checked through `-620`).

## 📜 Policy meaning (AI-10-1)

**This story introduces THREE predicates that gate a member's access to a benefit, and changes ONE.**

1. **The ban (new).** *In the member's terms:* **"If the Trust's investigation found that you took part in a false death claim, and a
   trustee then bans you, every membership you hold with the Trust ends at once, you cannot be given it back, and only the Super Admin
   can lift the ban."** ⚠ *Also true:* you can still join again on a mobile number the Trust has never held for you, until the Trust
   collects PAN (row `6-22e`); and the ban itself cannot be appealed — only the ending of each membership can (§8.8, `-480` F4 A).
2. **Restoration refused while a ban stands (changes the existing restore predicate — adds a conjunct, DL7).** *In the member's terms:*
   **"While you are banned, no trustee can give you your membership back — not even after your appeal is allowed; the Super Admin must
   lift the ban first."** (The second half is PQ3's suggestion; PQ3 decides it.)
3. **The intake door for a banned member (new conjunct, DL8).** *In the family's terms:* **"A death claim for a member the Trust has
   banned is refused at the helpline, the same as for any member whose membership the Trust ended."**
4. **The mobile flag (new, gates NOTHING).** *In the joiner's terms:* **"If your mobile number once belonged to a banned member, the
   District Admin is told when you join; your joining is not stopped."** ⚠ Unreachable today (G9, TL1) — DL11.

**Checked against the Niyamavali** (private copy, read by absolute path; a rulebook, ⛔ ratified spec, never a blocker —
[[feedback_niyamavali_rulebook_not_spec]]):
- (1) **SILENT / AT ODDS.** The Niyamavali has no ban, blacklist or fraud-finding text; §8.9 says *"A new ground or a new sanction
  requires an amendment under **Part 11**"*. The ban is a Trustee-ratified new sanction (`-238` cl. 2) the rulebook does not yet carry
  ⇒ TL2. §8.5 lists *"Financial fraud"* as a termination ground; no moderation reason code carries it (G12, PQ4).
- (2) **CONSISTENT** with §8.4 (*"recoverable only by explicit Trustee reinstatement"*, as tracked in `-099`) and §8.8 (paraphrased — the private
  text is ⛔ quoted where it is not already tracked: an allowed appeal orders the act undone but does not itself undo it) — an ordered
  undo can wait on the lift.
- (3) **SILENT** (the door is Story 6.38's; this applies its existing `removed` refusal).
- (4) **SILENT.**
- PQ2's suggestion departs from §8.4a (*"follows a prior suspension, absent an express Niyamavali exception"*) for the HOME Pariwar —
  `-477` Q6 A accepted that cost only for *"Pariwars where they did nothing"* ⇒ PQ2.

Re-write these sentences with the build if any PQ is ruled differently from its suggestion.

## ⭐ The invariants

- **N1 — A ban starts only from a recorded guilty finding.** The referral names a `claim_nominee_findings` row of kind
  `member_found_guilty`; one ban per finding; at most one OPEN-or-STANDING ban per member.
- **N2 — Four different people.** Flagger ≠ finder (built, 6.22); the referrer, the imposer and the lifter are each a different person
  from one another, and the imposer is neither the flagger nor the finder (DL4).
- **N3 — The imposer is a Trustee Panel member AT the finding's Pariwar.** A `trustee_panel` grant at that Pariwar; the derived
  `super_admin` holds the key but is refused (`-598` DL2's shape).
- **N4 — Imposing ends EVERY membership in the same act** (`-477` Q6 A; "every membership" = DL2).
- **N5 — A ban never bars by mobile number** (`-240` cl. 3, `-477` Q3 C). The mobile key is a FLAG only.
- **N6 — The ban has no appeal; each termination keeps its §8.8 appeal** (`-238`, `-480` F4 A). ⛔ an appeal table for the ban.
- **N7 — While a ban stands, nothing restores a membership it ended** (DL7) — not a trustee's restore, not an allowed appeal's.
- **N8 — The guilty finding and its locks are untouched by refer, impose, decline or lift** (`-477` Q1 B; the six-copy release rule in
  `claim/death-report.ts` "PQ1 SWAP POINT" and the sticky freeze are ⛔ edited — unless PQ3 is ruled B).

## Found facts (traced at `7253fb236`)

- **G1 — A guilty finding does nothing to membership today.** `recordMemberGuiltFinding` writes the finding and the annotation event
  `claim.member_found_guilty` on the CLAIM stream; ⛔ termination, ⛔ suspension, ⛔ member-stream event (6.22 DL13 left them here).
- **G2 — `moderateMember(client, input)` is the only domain path to a termination.** Its one production caller is the handler's
  `performAction`. Inputs the handler computes: `rejoinPermittedAt` (`addTwelveMonths(now)`, EXPORTED from the handler module),
  `r7aRestorationsUsedSnapshot` (`produceContributionFacts`; ⚠ null means unknown and must never become 0), `actorDisplay`
  (`getDisplayName`, fails closed `AdminDisplayNameMissingError`). Plaintext guards run BEFORE encryption: `assertReasonCodeAppliesTo`,
  `assertRationalePresent`, `assertEscalationJustification` (anti-restatement + substance floor), `assertEvidenceRefs`,
  `assertImmediateTerminationReason`. Encryption (`encryptModerationRationale`, `moderation-crypto.ts`) happens before the tx opens.
- **G3 — A terminate needs a suspension first, and the dwell, unless the immediate route is taken.** `none→terminated` is a 409. A
  suspend and a terminate in ONE transaction: the terminate's dwell gate (`isDwellElapsed`, `dwell.ts`) fails unless
  `immediateTerminationReasonCiphertext` is supplied (the exception route) or `dwell_days = 0` ⇒ `ModerationDwellNotElapsedError`. Every
  terminate needs BOTH escalation ciphertexts (the write's presence backstop + CHECK `member_moderation_actions_escalation_iff_terminate`).
- **G4 — Same-transaction ties.** `acted_at` is `input.now`; `created_at` is `DEFAULT now()` = the transaction's start ⇒ a suspend and
  a terminate written in one tx tie on BOTH, and every "latest act" reader (`resolveMembersByMobile`'s LATERAL, `moderation/read.ts`
  history and list) falls to the random uuid PK. ⇒ the terminate's `now` must be STRICTLY later than the suspend's (TR2). Precedent for
  a DB-clock column that does not tie: `field_worker_notices.created_at` uses `clock_timestamp()`.
- **G5 — The handler's side effects are private.** `revokeAllMemberSessions(scopeTx.client, memberId)` runs INSIDE the scope tx;
  `emitAudit`, `enqueueNotice`, `writeContextOf`, `auditPayloadHash` are closures / module-private in `createMemberModerationHandlers`.
  ⇒ extract, ⛔ copy (DL6).
- **G6 — One Pariwar per scope transaction.** `openScopeTx(deps, pariwarId)` sets `SET LOCAL app.pariwar_id`; no production path
  writes two Pariwars in one transaction (unverified whether re-setting it mid-tx is safe under every policy — DL5's spike).
- **G7 — Roles.** `trustee_panel` is pariwar-ceiling and holds `member.moderate`, `member.restore_terminated` (only holder),
  `member.decide_moderation_appeal` (only holder). `pariwar_admin` holds `member.moderate`. `super_admin`'s bundle is
  `PERMISSION_CATALOG.keys` — it derives every key. `state_trustee` is state-ceiling and can never pass a pariwar check (`scope.ts`
  `scopeContains`: a broader-rank target is refused) — `-240` Consequence 5's wall STANDS in code, but `-477` Q5 A names the
  `trustee_panel`, so it no longer bites.
- **G8 — A banned member never reaches joining.** `otpVerify` (`member-auth.handlers.ts`) issues a sign-up continuation only when
  `resolveMembersByMobile` returns ZERO memberships, in any state (`-559` / `-561`: "a membership" = any `member_identities` row);
  erasure keeps the identity row and its `mobile_blind_index`. A terminated member's number meets LOGIN; `auth.member_terminated` is
  returned only when `termination_access_block` is ON for the Pariwar (default OFF; its flip is the Panel's own act — `-618`). ⇒ a
  banned member signs in to their terminated account as usual today.
- **G9 — Therefore F3's "joins with a flagged number" cannot happen today.** The flagged number belongs to the banned member's identity
  rows, which are never removed; every holder of that number — the banned person, or a stranger given the recycled SIM — meets the old
  account's LOGIN, never joining. There is ⛔ mobile-change writer (only the erasure scrub updates `member_identities`). The first
  thing that would make F3 reachable is a path that lets a number leave an account (no row owns one; the WhatsApp precedent in
  `deferred-work.md`, Story 5.12, names the same trigger: *"the first mobile-change writer"*).
- **G10 — Q4 B's words have no surface in this story.** Q3 C forbids a mobile bar; the only bar is by PAN / Aadhaar (row `6-22e`).
  ⇒ no one is "a barred joiner" until `6-22e`.
- **G11 — "Every membership" exists in the DB but no production path makes a second one.** `member_identities` is unique on
  `(pariwar_id, mobile_blind_index)`; sign-up targets only `DEFAULT_SIGNUP_PARIWAR_ID` and any membership routes to login. Multi-Pariwar
  rows exist in seeds. The only cross-Pariwar person key today is the mobile blind index (global `MEMBER_IDENTITY_NAMESPACE`).
- **G12 — No fraud ground exists.** `MODERATION_REASON_CODES` (`reason-codes.ts`, a pgEnum `moderation_reason_code`) has seven codes;
  the epic's `fraud` was mapped to `r14-forgery` (label *"forged or falsified documents (Rule 14)"*). A false death claim need not
  involve a forged document. The member sees the ground: `moderation.notice.terminated.body` / `…body_access_retained` and
  `auth.terminated_body_with_reason` interpolate `{reason}`.
- **G13 — Restore is a back door.** A `terminated→none` restore needs `member.restore_terminated` (checked in the tx); an allowed
  §8.8 appeal *"directs"* a restore (writes nothing itself). Neither knows about a ban.
- **G14 — The intake door is skipped for a guilty member for ever (6.22 DL9 (c)).** Both mint paths (`tryConverge`,
  `overrideIntakeAttempt` in `claim/icp.ts`) consult `resolveClaimIntakeDoor` only inside `if (!(await isDeathReportStanding(...)))`;
  a guilty claim stands for ever (`standingReportWhereFor` releases only on `member_found_innocent`) and is terminal, so a new report
  mints a fresh claim with no door. The door already refuses a terminated overlay as `removed`.
- **G15 — No staff approves a joining.** The wizard (`apps/mobile/lib/wizard-steps.ts`) is self-service; staff act only at Story
  3.13's later identity check. A joiner's district is first known at the `workplace` step (`POST /member/life-events/posting`,
  `getMemberCurrentDistrict`).
- **G16 — The admin step-up is an always-stub in production** (roster Row 47's note; deferral R4) ⇒ any step-up action built here is
  unusable in production until R4 is closed — a go-live leg, ⛔ a build blocker.

## Build decisions — PROPOSED (BigDev answers at Task 0.2)

Recommended option FIRST. Answer `DLn: A` (or `all as recommended`).

| DL | Question | Options (recommended first) | Cost of the recommendation |
|---|---|---|---|
| **DL0 — Scope** | One story or split? | **A** — ONE story: register, keys, refer / impose / decline / lift, termination of every membership, restore guard, intake door, member events, register page, F5 notice, member copy (built to PQ4's suggestion). **B** — split the member-facing copy (PQ4) into `6-22g`. | The PQ-dependent behaviours are built to the SUGGESTED answers; a different ruling re-opens code. Each PQ has ONE test named for it so a ruling visibly flips it. Go-live waits on all four rulings (new roster row). |
| **DL1 — The register** | Where the ban lives | **A** — a NEW register shared with `6-22e` (6.22b E9: *"One ban table … Design them together or the Trust holds two registers"*): `fraud_register_bans` (one row per ban: `ban_id`, origin `pariwar_id`, `finding_id` UNIQUE → the guilty finding, `claim_case_id`, `subject_member_id`), `fraud_register_ban_steps` (append-only: `referred`, `imposed`, `imposition_declined`, `lifted`; Tier-1 `rationale_ciphertext`; `actor_id`, `actor_display`, `acted_at`, `created_at DEFAULT clock_timestamp()`), `fraud_register_ban_keys` (`ban_id`, `key_kind` CHECK `member_id` \| `mobile_flag` — `6-22e` widens it to PAN / Aadhaar, `key_value`, the key's `pariwar_id` NULL for `mobile_flag`). **B** — widen 6.22's `claim_fraud_investigation_steps.step`. | Three tables + guards. B was rejected: a ban is a PERSON's sanction, not a claim step, and B fires 6.22's RD5 (the generated `finding_kind` CASE has no ELSE). Under A, RD5 is ⛔ triggered (DL13). |
| **DL2 — "Every membership"** | Which memberships Q6 A ends | **A** — every `member_identities` row sharing the subject's `mobile_blind_index` at the moment of imposition (the only cross-Pariwar person key, G11), each written as a `member_id` key; plus one `mobile_flag` key. **B** — the origin Pariwar's membership only. | A membership joined LATER on a new number is not caught (Q3 C's accepted cost). B contradicts Q6 A. |
| **DL3 — Permission keys** (recorded in the author-commit of Task 0.4; catalog 72 → 76) | Which keys | **A** — `member.refer_fraud_ban` (pariwar; `pariwar_admin`; no step-up) · `member.impose_fraud_ban` (pariwar; `trustee_panel` ONLY; step-up `fraud_ban_impose`) · `member.lift_fraud_ban` (pariwar; no role bundle — `super_admin` derives it; step-up `fraud_ban_lift`) · `member.view_fraud_bans` (pariwar; `pariwar_admin`, `trustee_panel`). **B** — reuse `member.moderate` for refer + impose. | Four keys + pins (`SEED_PERMISSION_KEYS`, `permissions.test.ts` counts, `roles.test.ts` holder sets, the contracts mirror; ⚠ check whether a catalog test requires every key to have a bundle holder — `member.lift_fraud_ban` has none but `super_admin`). B lets a Pariwar Admin impose (`pariwar_admin` holds `member.moderate`) — contradicts `-240` cl. 5. ⛔ `district_admin` on the view key: a district-ceiling grant never passes a pariwar check (G7); the finder already sees the finding in 6.22's console. |
| **DL4 — Actor separation** | Who may not act | **A** — at REFER: referrer ∉ {flagger, finder}; at IMPOSE / DECLINE: the actor holds a `trustee_panel` grant AT the origin Pariwar (derived `super_admin` refused, `-598` DL2) and ∉ {flagger, finder, referrer}; at LIFT: lifter ≠ imposer. Each a typed **409** (the 10.22 precedent maps an exclusion to 409, never 403): `fraud_ban.actor_excluded` with `details.role_in_case`. **B** — role separation only. | With two trustees, if one is excluded the other must act; if both are excluded (e.g. one flagged and one found — impossible today: different roles) the ban waits. B lets one person holding two grants do two steps — what `-240` cl. 5 forbids. |
| **DL5 — Terminating in several Pariwars** | One act, several tenants | **A** — ONE transaction: the origin scope tx writes the ban step; for each keyed `member_id` the tx re-scopes (`SET LOCAL app.pariwar_id = <that Pariwar>`) and runs the suspend + terminate; a Task-1 SPIKE proves RLS per hop with a live-DB leg as `twt_app` (⛔ superuser). **B** (fallback if the spike fails) — the origin membership in the imposing tx; the others by an idempotent per-Pariwar job off an outbox row written in that tx. | A is atomic but unprecedented (G6). B leaves a window where the ban stands and another membership is still active. |
| **DL6 — Reuse, ⛔ copy** | How termination side effects are shared | **A** — extract the handler's audit, notice-enqueue and session-revocation closures into an exported module (`apps/api/src/modules/member-moderation/side-effects.ts`) called by BOTH `performAction` and the ban handler; extract the escalation / immediate-reason fieldset from `ModerationStrip.tsx` into `TerminationGroundsFields.tsx` used by both. | A refactor of a shipped handler — its existing tests must stay green unchanged (the regression proof). |
| **DL7 — Restore while banned** | Back door (G13) | **A** — refuse a `restore` of any `member_id` holding a STANDING ban key, inside the tx, typed **409** `member_moderation.restore_refused_ban_stands`; an allowed appeal still records `allowed` (§8.8 — the appeal is decided, the undo waits). **B** — warn only. | A changes the restore predicate (Policy meaning 2). B lets a trustee undo a ban alone — what `-238` cl. 2 forbids. |
| **DL8 — Intake door keyed on a standing ban** (6.22 DL9 (c)) | Where | **A** — at both mint paths, under the intake lock, run `resolveClaimIntakeDoor` when NO report stands **or** a ban stands for the deceased `member_id`; a banned member is terminated ⇒ the door's existing `removed`. ⛔ the six-copy release rule touched. **B** — leave the residual. | A family filing for a banned member's REAL later death is refused (as for any removed member) — told to the Panel in the note's evidence, ⛔ a TL choice: it applies 6.38's ruled door. |
| **DL9 — Member-stream events** | What the member's own stream records | **A** — `member.fraud_ban.imposed` and `member.fraud_ban.lifted` on EACH keyed `member_id` stream (lifecycle no-ops), schemas in `member/events.ts` + `packages/events/src/registry.ts`; the terminations add their own `member.moderation.*` events as today. ⛔ an event for `referred` / `imposition_declined` (the register's steps record them). | Two event types (counts pinned in tests). |
| **DL10 — Telling the other Pariwar (F5 B)** | Channel and words | **A** — one email per affected Pariwar through the 6.25 staff-email outbox to that Pariwar's Pariwar Admins (the fence `staff-email-identity-read-fence.test.ts` widened by name), ⛔ the member's name: *"A Trust ban has ended a membership in your Pariwar. Open the fraud register in the admin console to see who."* **B** — the register page only (no active telling). | A widens a fenced recipient list; the words are BigDev's (`-480` left them unruled) — or a one-line Panel confirm. B does not "tell" (contradicts F5 B). |
| **DL11 — The flagged-number notice (F3 A)** | Build an unreachable notice? (G9) | **A** — store the `mobile_flag` key (DL1/DL2) and DEFER the notice, with a named trigger in `deferred-work.md` (*"the first path that lets a number with a membership reach sign-up, or the first mobile-change writer"*) and roster leg; TL1 tells the Panel. **B** — build the notice now: a check in `signupCreate`'s tx writing a pending notice, delivered at the first posting (the district is unknown at sign-up, G15) — reachable only by a test that inserts an identity row directly. | A leaves a ratified build owed (named, triggered). B is dead code with its own outbox and copy, and a "proof" that cannot reach production. |
| **DL12 — Q4 B's words** | Where they go (G10) | **A** — hand them to row `6-22e` (the bar by identifier) verbatim, in that row's comment block; ⛔ ship them here. **B** — add the key to `auth.json` now, unused. | None to a person (no bar exists). B ships unused copy the i18n gates cannot exercise. |
| **DL13 — 6.22's RD5** | Is it triggered? | **A** — NO: `claim_fraud_investigation_steps.step` is ⛔ widened (DL1 A); RD5 stays with whoever widens it — record "not triggered by 6.22d" on the item. | — |
| **DL14 — The register page** | Where staff see it | **A** — `/p/$pariwarId/fraud-register` (admin): bans whose origin OR any key is in this Pariwar; each row's chain (awaiting referral → referred → imposed / declined → lifted), the action allowed to the viewer, and the reasons (decrypted on an audited, `Cache-Control: no-store` read, the 6.22 RB7 shape). A guilty finding with no ban yet shows "awaiting referral" with a Refer button for `member.refer_fraud_ban`. | Admin English-only (`classification.json`); microcopy gate scans code AND comments ([[project_microcopy_gate_scans_admin_code]]). |

## Panel questions — ONE note at Task 0.3 (WRITTEN; BigDev sends)

Write from `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` **by path, never copied**, as
`trustee-panel-routing-note-2026-12-23-6-22d-member-ban.md` (date = the day written): plain question first, THE ONE FACT, options with an
honest cost on every option, evidence LAST. Show BigDev the Hindi drafts of any member line before it goes out
([[user_bigdev_reads_hindi_member_copy]]).

- **PQ1 — May a ban be declined, and by whom?** (`-238` relay: *"if proven guilty membership will be terminated and the person will be
  blacklisted/banned"*; `-240` cl. 5 rules only refer → impose → lift.) ⭐ THE ONE FACT: after the District Admin's finding, two more
  people must act before a ban exists — if neither may say no, their acts are signatures, and the separation the Panel asked for checks
  nothing. Options: **A** — no one may decline: every guilty finding is referred and imposed. Cost: a trustee who doubts the finding can
  only leave the case waiting, unrecorded. **B** — the trustee may decline, with written reasons; the Pariwar Admin must refer. The
  finding and its locks stay (Q1 B); the person keeps their memberships. Cost: a member found guilty may not be banned — it narrows
  `-238`'s "will be … banned". **C** — either may decline. Cost: the member's own Pariwar can shield them. *Built: B. Suggest: B.*
- **PQ2 — Who ends the memberships, and how?** (Q6 A's cost covers *"Pariwars where they did nothing"*; the member's OWN Pariwar's path
  is unruled; §8.4a: a termination *"follows a prior suspension"*.) ⭐ THE ONE FACT: the system ends a membership only after a
  suspension and a waiting period, unless the person acting writes specific reasons for ending it at once. Options: **A** — the
  imposing trustee's one act ends every membership at once, their written reasons serving as the reasons for ending it without the
  suspension and wait, in every Pariwar including the member's own. Cost: the member gets no warning anywhere; the imposing trustee
  cannot hear the appeal, leaving the other trustee. **B** — the member's own Pariwar Admin ends it the ordinary way (suspension, then
  the wait); the others end at once. Cost: the member keeps every member right in their own Pariwar for the waiting period while
  banned. *Built: A. Suggest: A.*
- **PQ3 — What does a wrongly found member get back?** (`-480` F4 A made the termination's appeal "the route"; `-238`: the ban is not
  appealable and only the Super Admin lifts it; `-477` Q1 B: the locks stay for ever.) ⭐ THE ONE FACT: an allowed appeal can order a
  membership back, but while the ban stands no membership can be given back — so the appeal's order waits on the Super Admin.
  Options: **A** — an allowed appeal puts the case before the Super Admin; if the Super Admin lifts the ban, a trustee then restores each
  membership; the guilty finding and its locks stay (as Q1 B accepted). Cost: even after all three, the member cannot leave or erase and
  stays off the Directory. **B** — as A, and lifting the ban also lifts those locks. Cost: it reverses Q1 B's accepted cost for lifted
  cases. **C** — an allowed appeal lifts the ban by itself. Cost: the Super Admin is no longer the only one who lifts. *Built: A.
  Suggest: A.*
- **PQ4 — What is the banned member told?** (G12: the termination message names a ground; none fits a false death claim; `-477` Q4 B
  chose not to tell a barred JOINER the reason.) ⭐ THE ONE FACT: the existing message tells the member *"your membership has been ended
  on the grounds of …"* and that they may ask for a review — and the review (§8.8) is the only route a wrongly found member has.
  Options: **A** — a new ground, *"taking part in a false death claim"*, plus one line: *"The Trust has also barred you from joining
  again. Only the Trust can lift this. Please call the helpline."* Cost: a new ground the rulebook does not list (§8.9). **B** — the
  existing ground *"forged or falsified documents (Rule 14)"*, no ban line. Cost: it may be untrue, and the member is not told of the
  ban. **C** — *"a recorded decision"* and *"please call the helpline"* (Q4 B's style). Cost: the member must appeal without knowing the
  ground. *Built: A. Suggest: A.* (Hindi drafted by the session, approved word for word by BigDev before the note is sent.)

**TL1 (told) — the flagged-number notice cannot fire yet.** A number stays with the banned member's account; anyone holding it — the
member or a stranger given the old SIM — is taken to that account's sign-in, never to joining. So F3's notice has no moment to fire
until a number can leave an account; it is recorded as owed, with that trigger (DL11 A). The Q4 words wait for PAN collection (DL12 A).
⛔ a choice: what is told and to whom is unchanged.

**TL2 (told) — the rulebook has no ban.** Niyamavali §8.9 requires an amendment for a new sanction; `-238` cl. 2 created one. The ban
is built as ruled; the rulebook text is the Trust's to amend.

## Acceptance Criteria

1. **AC1 — The register (DL1, DL13).** Hand-authored migrations (next free from `0241`, READ LIVE; ⛔ `db:generate`): the three tables
   with ENABLE + FORCE RLS (origin / key `pariwar_id`; `mobile_flag` keys read only on the BYPASSRLS `servicePool`, as
   `resolveMembersByMobile` does — GRANT SELECT to `twt_service` as 0091 did), `GRANT SELECT, INSERT` + column `UPDATE` only on
   `rationale_ciphertext`, and append-only guards copied from 0197's shape naming every frozen column (DELETE only at
   `pg_trigger_depth() > 1`, TRUNCATE refused). Constraints: `finding_id` UNIQUE and FK to a `member_found_guilty` finding (composite FK
   or CHECK-backed generated kind, 0198's shape); `UNIQUE (ban_id, step)` for every step (each happens at most once); a coherence CHECK
   (`imposed` and `imposition_declined` mutually exclusive — enforced in the writer under the ban's row lock and by a partial unique
   index on `(ban_id) WHERE step IN ('imposed','imposition_declined')`); a partial unique index making one STANDING ban per `member_id`
   key impossible to duplicate is NOT expressible on steps — enforce in the writer under an advisory lock keyed on the subject (TR4).
   `anonymize.ts` scrubs `rationale_ciphertext` (Tier-1; [[project_append_only_guard_names_erasure_columns]]); `rtbf-anonymize.test.ts`
   table count updated. Live-DB: a second step of the same kind ⇒ 23505; `imposed` after `imposition_declined` ⇒ 23505; UPDATE of a
   frozen column ⇒ guard error; TRUNCATE ⇒ refused.
2. **AC2 — Keys (DL3).** Catalog 72 → 76 (READ LIVE) with the version-history comment; `SEED_PERMISSION_KEYS`, `roles.ts` bundles, the
   contracts mirror and every pinned count / holder-set test updated; `super_admin` derives all four. Recorded first in author-commit
   (Task 0.4, the next free id READ LIVE). ⛔ any other role gains `member.restore_terminated` or `member.decide_moderation_appeal`.
3. **AC3 — Refer (N1, N2, DL4).** `POST /api/v1/admin/p/:pariwarId/fraud-register/findings/:findingId/refer` (`member.refer_fraud_ban`,
   pariwar). Refuses: not a `member_found_guilty` finding ⇒ 404; already referred ⇒ 409 `fraud_ban.already_referred`; referrer is the
   flagger or the finder ⇒ 409 `fraud_ban.actor_excluded`; rationale with no letter or digit (`/[\p{L}\p{N}]/u`, 6.22 RB11) ⇒ 422.
   Writes the ban row + `referred` step + audit `admin_fraud_ban.referred` in one tx. Idempotent per the shipped COMMIT-then-record shape
   ([[project_idempotent_write_handler_shape]]).
4. **AC4 — Impose (N2–N5, DL2, DL4, DL5, DL6, PQ2).** `POST …/fraud-register/bans/:banId/impose` (`member.impose_fraud_ban`, step-up
   `fraud_ban_impose`). The actor's `trustee_panel` grant AT the origin Pariwar is checked in the tx (the derived `super_admin` ⇒ 409
   `fraud_ban.actor_excluded`, `role_in_case: 'not_trustee'`); actor ∉ {flagger, finder, referrer} ⇒ 409. The form carries the
   rationale, both escalation parts and the immediate-termination reason (DL6's shared fieldset); the plaintext guards (G2) run BEFORE
   encryption. In ONE transaction (DL5 A): the `imposed` step; the keys (DL2: every `member_identities` row with the subject's
   `mobile_blind_index`, read under the subject lock, plus one `mobile_flag` key); for each keyed member — already `terminated` ⇒ only
   the key; `suspended` ⇒ terminate; `none` ⇒ suspend at `now` then terminate at a STRICTLY later instant (TR2) — each through
   `moderateMember` with the immediate route, the reason code of PQ4 A, `rejoinPermittedAt = addTwelveMonths(now)` (the CHECK requires
   it; the member never sees it — G12), `r7aRestorationsUsedSnapshot` from `produceContributionFacts` (null stays null); session
   revocation per `member_id`; `member.fraud_ban.imposed` per stream; audit; the termination notice per the shipped queue (DL6). A test
   named **`PQ2 — the imposing act ends the member's own membership at once`**. Live-DB legs as `twt_app`: a member in TWO Pariwars (seed)
   ⇒ both terminated, both streams carry the event, both sessions gone; the history read orders suspend BEFORE terminate on every
   reader (mutation: give both the same `now` ⇒ RED).
5. **AC5 — Decline (PQ1).** `POST …/bans/:banId/decline` (same key and step-up as impose; same separation). Writes
   `imposition_declined` + reasons + audit; ⛔ termination, ⛔ keys; the finding and its locks unchanged (N8). A test named **`PQ1 — a
   trustee may decline; the Pariwar Admin may not`** (there is ⛔ decline route for the referrer — assert the route table).
6. **AC6 — Lift (N2, N7, PQ3).** `POST …/bans/:banId/lift` (`member.lift_fraud_ban`, step-up `fraud_ban_lift`); lifter = imposer ⇒ 409.
   Writes `lifted` + reasons + `member.fraud_ban.lifted` per keyed stream + audit. ⛔ restores anything; ⛔ touches the finding, the
   release rule or the sticky freeze (N8). The ban stops "standing". A test named **`PQ3 — a lift ends the ban only`**.
7. **AC7 — Restore refused while banned (DL7, N7).** In `performAction`'s restore arm (inside the tx, after the existing
   `member.restore_terminated` check): a standing ban keying this `member_id` ⇒ 409 `member_moderation.restore_refused_ban_stands`.
   After a lift the same restore succeeds. An allowed §8.8 appeal on a ban-termination is still recordable (`decideMemberModerationAppeal`
   unchanged) and the register page marks the ban *"appeal allowed — awaiting the Super Admin"*. The imposer is the act's `actor_id`, so
   the shipped adjudicator exclusion already excludes them — one live leg proves it.
8. **AC8 — The intake door (DL8).** At `tryConverge` and `overrideIntakeAttempt`, under the intake lock: the door runs when no report
   stands OR a standing ban keys the deceased `member_id` ⇒ 409 `claim.intake_refused` `reason: 'removed'` (helpline route only, as
   today). Mutation: drop the ban conjunct ⇒ the guilty-then-banned member's new report mints a claim ⇒ RED. ⛔ edit to
   `standingReportWhereFor` or its five copies (`release-rule-agreement.spec.ts` stays green unchanged).
9. **AC9 — Events and audit (DL9).** Two member event types with schemas and registry entries (the `satisfies` makes a missing one a
   compile error); `MEMBER_EVENT_TYPES` count pins updated. Audit types `admin_fraud_ban.{referred,imposed,imposition_declined,lifted,
   rejected,register_read}`; the human-actor gate's `COVERAGE_SET` floor raised by the new routes; the error-code list matches
   `translate` exactly (6.22 RB6).
10. **AC10 — The other Pariwar is told (DL10, F5 B).** For each keyed `member_id` whose Pariwar ≠ origin: one staff-email outbox row in
    the imposing tx, kind `fraud_ban_membership_ended`, to that Pariwar's Pariwar Admins, words per DL10 (⛔ name); the recipients fence
    widened by name only. Live leg: two-Pariwar seed ⇒ exactly one row for the other Pariwar, none for the origin.
11. **AC11 — The register page (DL14, DL6).** Admin route `/p/$pariwarId/fraud-register` + nav entry gated on `member.view_fraud_bans`;
    rows and actions per DL14; Refer / Impose / Decline / Lift each behind its key, the last three behind `StepUpPanel`; the impose form
    uses the extracted `TerminationGroundsFields` (and `ModerationStrip.tsx` uses it too — its existing tests green unchanged); a 409
    `fraud_ban.actor_excluded` shows *"You took part in this case, so another person must take this step."*; alerts found by role (6.22
    R2-11). `pnpm microcopy:check` + `pnpm microcopy:test` green.
12. **AC12 — The member is told (PQ4).** Built to PQ4 A: a new reason code `false-death-claim` (pgEnum value via migration; registry
    `appliesTo: ['terminate']` only; contracts mirror; `memberStatus.moderationReason.false-death-claim` en + hi). The ban line is added
    to the member's moderation status where the termination is shown to a signed-in member and to `moderation.notice.terminated.*`, en +
    hi — **Hindi approved word for word by BigDev before landing** (the `-474` precedent). `pnpm i18n:check` (parity) green. A test named
    **`PQ4 — the termination names the false-death-claim ground and the ban`**.
13. **AC13 — Gates.** `pnpm typecheck`, unit + live-DB suites, `pnpm microcopy:test` (root, outside turbo —
    [[project_ci_root_gates_and_ubuntu_runner]]), `ci:local` on a FRESH container with `DATABASE_URL` set explicitly
    ([[project_prepush_hook_inherits_5432]]). A reachability leg named **`TL1 — a banned member's number reaches login, never sign-up`**
    pins G8 through `otpVerify`.

## Tasks / Subtasks

- [ ] **Task 0 — Governance FIRST, no code** ([[feedback_governance_commits_precede_implementation]])
  - [ ] 0.1 Preflight: `git fetch origin`; `7253fb236` is an ancestor of HEAD; `git diff --name-only 7253fb236 origin/main -- apps packages
        scripts` and `git log 7253fb236..origin/main -- .decision-log.md _bmad-output docs/launch-gate-inventory` read; re-read every
        NUMBER live across branches and worktrees (`git worktree list`, `git branch -a`); `ListAgents` + `git branch --show-current`
        before EVERY commit ([[feedback_concurrent_review_agents_mutate_tree]]). Re-trace G3, G8, G14 by function.
  - [ ] 0.2 BigDev answers DL0–DL14 (record verbatim).
  - [ ] 0.3 The Panel note (PQ1–PQ4 + TL1–TL2) WRITTEN from the template by path; Hindi drafts shown to BigDev first; status WRITTEN,
        ⛔ sent. Committed ALONE (`governance: Story 6.22d Panel note … - WRITTEN, not sent - ALONE`).
  - [ ] 0.4 Decision (author-commit, the next free id READ LIVE — `-622` at creation; `-621` is 3.19b's): DL answers, the four keys and catalog bump (`-210` cl. 2), the
        reason code AS BUILT pending PQ4. Stage in the scratchpad first; anchor the insert on `^### Decision` (the preamble quotes the
        heading — [[project_decision_log_writes_user_inserted]]); verify additive-only; committed ALONE.
  - [ ] 0.5 Records: a new roster row (next free) gating 6.22d's go-live on PQ1–PQ4 ruled, the admin step-up R4 closed (G16), the Hindi
        approved; `deferred-work.md` — F3's notice owed with DL11's trigger, RD5 "not triggered by 6.22d" (DL13), 6.22 DL9 (c) "Closed by
        6.22d" once AC8 lands; row `6-22e`'s comment block gains Q4 B's words verbatim (DL12); an `epics.md` Story 6.22d entry after
        6.22b's, in its shape ("Minted by an author-commit splitting a Trustee-ruled row"; ⛔ "correct" the placement).
  - [ ] 0.6 Ledger line + row stays `ready-for-dev` until the dev-story starts.
- [ ] **Task 1 — The register and the spike (AC1; DL5)**
  - [ ] 1.1 Migrations + Drizzle schema (`packages/domain/src/schema/fraud_register_*.ts`), branded ids (`FraudRegisterBanId`, lower-case
        `uuidBrand` — [[project_branded_ids_lowercase]]), field class `FRAUD_REGISTER_BAN_FIELD_CLASS`.
  - [ ] 1.2 DL5 SPIKE first: a live-DB test re-scoping `app.pariwar_id` within one tx as `twt_app` writes a moderation row in Pariwar B
        after a write in Pariwar A, and a read of A's row after the hop is refused by RLS. RED ⇒ stop and take DL5 B with BigDev.
  - [ ] 1.3 `anonymize.ts` + its table count.
- [ ] **Task 2 — Keys (AC2)** — after Task 0.4's decision is committed.
- [ ] **Task 3 — Domain writers (AC3–AC7)** in `packages/domain/src/fraud-register/`: `referFraudBan`, `imposeFraudBan`,
      `declineFraudBan`, `liftFraudBan`, `readStandingBanForMember`, `listFraudRegister`; the subject advisory lock (TR4); the restore
      conjunct in the moderation write path (domain, so every caller gets it — 6.22's "domain-only widening when the handler pre-checks"
      footgun #37: ALSO check the handler's pre-checks).
- [ ] **Task 4 — Intake door (AC8).**
- [ ] **Task 5 — Events and audit (AC9).**
- [ ] **Task 6 — API (AC3–AC7, AC9, AC10)** — `apps/api/src/modules/fraud-register/{routes,handlers}.ts`; extract
      `member-moderation/side-effects.ts` (DL6) FIRST in its own commit with zero behaviour change.
- [ ] **Task 7 — Contracts + admin page (AC11)** — `packages/contracts/src/fraud-register/`; `apps/admin/src/modules/fraud-register/`;
      extract `TerminationGroundsFields.tsx` in its own commit.
- [ ] **Task 8 — Member copy (AC12).**
- [ ] **Task 9 — Gates (AC13)** and the story's records (File List, Completion Notes, Change Log).

## Dev Notes

### Traps

- **TR1 — A ban is not "erasable".** Q1 B locks stay; ⛔ ever add a ban path that releases the finding's locks (N8) unless PQ3 B.
- **TR2 — Strictly later `now`.** Suspend at `now`, terminate at `new Date(now.getTime() + 1)`; the dwell gate is passed by the
  immediate route, ⛔ by the clock. Assert ordering on EVERY latest-act reader (G4), not only one.
- **TR3 — `rejoinPermittedAt` is required by a CHECK but false for a ban.** Write it (`addTwelveMonths`); never let a ban-terminated
  member see it. The only screen that shows a termination rejoin date is the sign-up race path in `otp.tsx` (maps only `withdrawn_at`)
  — unreachable (G8); leave it.
- **TR4 — Concurrency.** Two referrals of two findings for the same person, or impose racing lift: take a transaction advisory lock on the
  subject (the mobile blind index) THEN the ban row `FOR UPDATE`; a 23505 inside the tx needs a SAVEPOINT
  ([[project_domain_limit_clamp_and_savepoint_retry]]).
- **TR5 — RLS is not proof under BYPASSRLS.** Cross-Pariwar legs run as `twt_app` (and once as superuser with `enterAppScope` off to
  prove the writer's own predicates) — footgun #83.
- **TR6 — Lock order.** The intake door change takes the intake lock first (as today); the ban writer must not take the intake lock.
  Pin it with a NOWAIT probe (6.22's lesson).
- **TR7 — Microcopy.** "report", "receipt", "invoice" fail in admin code, test ids AND comments; `**/` in JSDoc closes it
  ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR8 — Contracts tests are outside tsc** ([[project_contracts_tests_outside_tsc]]); a new required field breaks fixtures.
- **TR9 — `vitest -t` is a regex** — the PQ-named tests contain `—`; filter by file, ⛔ by `-t` ([[project_vitest_t_filter_regex_false_green]]).
- **TR10 — Hand-format** (Prettier is ⛔ enforced — [[project_prettier_not_enforced]]).
- **TR11 — A guard on a `.strict()` DTO** (footgun #42): adding `false-death-claim` to the reason enum touches every strict schema that
  mirrors it — grep the contracts mirror and its lockstep test.

### Testing

- Domain live-DB: `packages/domain/tests/fraud-register/*.test.ts` — seed with `seedLifecycleMember`; claims via `claimAt` / `emitClaim`,
  ⛔ `forceClaimState`; reach a guilty finding through `recordFraudFinding` (⛔ a direct insert). Every PQ-named test above; mutation legs
  for AC4 (same `now`), AC7 (drop the ban conjunct), AC8 (drop the ban conjunct).
- API: denial legs per 6.22 RB1 (401, tampered actor, cross-Pariwar, missing step-up ⇒ 403 with "Reload the page", derived `super_admin`
  at impose ⇒ 409); `Cache-Control: no-store` on the register read.
- Regression: `member-moderation` handler tests, `ModerationStrip` tests, `release-rule-agreement.spec.ts`, the intake-door suite and
  `door-input-fence.test.ts` stay green with NO assertion changed except pinned counts.
- Say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### What this story does not do

The bar at joining by PAN / Aadhaar and Q4 B's words (`6-22e`); filer / nominee bans (`6-22e`); the F3 notice (DL11 A — owed with a
trigger); flipping `termination_access_block` (the Panel's own act, `-618`); a mobile-change writer; the flagged-claim wait, the
found-alive text, the refile hold (`6-22f`); the disqualified nominee (`6-22c`); any change to the guilty finding or its locks.

### Project Structure Notes

- Domain: `packages/domain/src/fraud-register/` (new), `schema/fraud_register_*.ts`, `member/moderation/write.ts` (restore conjunct),
  `claim/icp.ts` (door), `member/events.ts`, `member/anonymize.ts`, `rbac/{permissions,roles}.ts`, `member/moderation/reason-codes.ts`.
- Migrations: `packages/domain/migrations/0241+` (READ LIVE).
- Events: `packages/events/src/registry.ts`.
- API: `apps/api/src/modules/fraud-register/`, `member-moderation/side-effects.ts` (extracted), error mapping.
- Jobs: staff-email kind + fence (`apps/jobs`).
- Contracts: `packages/contracts/src/fraud-register/`, reason-code mirror, rbac mirror.
- Admin: `apps/admin/src/modules/fraud-register/`, `TerminationGroundsFields.tsx`, route + nav.
- Mobile / i18n: `packages/i18n/locales/{en,hi}/common.json`; the moderation status display in `apps/mobile` (locate by the
  `memberStatus.moderationReason` consumer).
- Epic placement: Epic 6 (the row's home since `-438`; `epic-6-retrospective` is done — ⛔ move it).

### Parallel work (checked 2026-12-23)

One peer session active (`twt-e7`, interactive). No other branch or worktree touches `6-22*`; `6-22e` (counsel-gated) and `6-22f`
(backlog) share the register (`6-22e`) and the investigation tables (`6-22f`) — re-check before every commit.

### References

- `.decision-log.md` — `-238`, `-240`, `-438`, `-439`, `-477`, `-479`, `-480`, `-559`, `-561`, `-597`, `-598`, `-618`, `-210`.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-01-*` (the 6.22 note — Q3–Q6 as put) and
  `trustee-panel-routing-note-2026-11-21-fraud-register-follow-ups.md` (F3–F5 as put).
- `_bmad-output/implementation-artifacts/6-22-fraud-register-blacklist-instrument-and-identifier-set.md` (DL0, DL6, DL9, DL13, G11,
  RD5; Traps) and `6-22b-fraud-register-identifier-set-and-filer-bans.md` (E9).
- `sprint-status.yaml` — row blocks `6-22d-…`, `6-22e-…`, `6-22f-…`.
- `docs/launch-gate-inventory/inventory-roster.md` — Row 47 (and its R4 step-up note).
- Niyamavali (private, by absolute path) §2.5, §8.4, §8.4a, §8.5, §8.6, §8.8, §8.9.

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-23 | 1.0 | Created by `bmad-create-story 6.22d` in its own worktree, traced at `7253fb236`: G1–G16; N1–N8; DL0–DL14 PROPOSED; PQ1–PQ4 + TL1–TL2 for ONE note; AC1–AC13. Row `backlog → ready-for-dev`; ledger `2026-12-23k` (`i` and `j` are 3.19b's, on its branch). |
