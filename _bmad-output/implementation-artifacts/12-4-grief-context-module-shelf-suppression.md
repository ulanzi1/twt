---
baseline_commit: 343b63d0
---

<!--
PINNED: `343b63d0` = `origin/main` (2026-12-02, after `git fetch origin`; Story 12.3 landed at `b3c85cc2`, its landing record
is `343b63d0`). The story lives on branch `story/12-4-grief-context-module-shelf-suppression` in its OWN worktree
(`.claude/worktrees/12-4-grief-context-suppression`). Every `apps/` / `packages/` claim below was derived at the pin on
2026-12-02 by reading the code — treat each as perishable: re-locate by FUNCTION, never by line, at Task 0.1.

STATUS: the `Status:` line below is the live one (its history is the `### Change Log`; code review 2026-12-02 — see `### Review Findings`). This header is v1.6's, kept as written — ready-for-dev (2026-12-02 — v1.6 — the Panel RULED Q1 B, Q2 B, Decision `-544`: created and validated by `bmad-create-story 12.4`; Task 0.2 ANSWERED by BigDev,
2026-12-02, verbatim: *"QE1 Yes, QE8 No, KD-3 send it to panel"*; Task 0.3 DONE — `-542` committed ALONE as `04d7a198`, the
routing note committed as `24c7a713`; `-543` (Row 63) as `6b675831`; Task 0.4 records committed as `48ab206e`; the note SENT
2026-12-02 — BigDev: *"sent"*). ⭐ **NEXT IS TASK 1 (code).** ⭐ **Two questions go to the Panel — neither blocks this story's build:** Q1 the directory after a death claim
is closed (KD-3), Q2 the data download's offer records after a death report (QE8 answered "No" ⇒ it narrows `-537` Q2 A, so it
is the Panel's — §0). One note: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-02-12-4-after-a-death-report.md`
— WRITTEN 2026-12-02, SENT 2026-12-02 (E4 run at authoring and again on `48ab206e` after the sending, all non-empty); awaiting
the ruling. The rulings this story builds (`-486` R4 A, with
`-484` Q7 A for the sending side) are already Trustee-ratified.

GLYPH REGISTER: `⛔` NEGATES the word or phrase it precedes (used ONLY in this header comment and in quotations of rulings that
use it) · ⭐ = action / emphasis · ⚠ = hazard. Everywhere else negations are written in PLAIN WORDS ("No …", "Do NOT …",
"is NOT …"), so a skim cannot invert them.

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first
files. Cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints.
Legal files (`docs/legal/*`, git-ignored, main checkout) are cited by NAME and described in our own words — never pasted.
Grep them by ABSOLUTE path ([[feedback_worktree_session_never_cd_to_main_checkout]]).

LETTERS: G = found facts · QE = build decisions · I = invariants · TR = traps · KD = carried to other owners. ⚠ `C4`, `C9` with
NO hyphen are Story 12.1's carried items; `K-7` is 12.5's; `KB-4` is 12.5b's; `KC-1` is 12.3's.

NUMBERS — read 2026-12-02 across every ref (all heads and remotes) and the worktree list. Each is a FLOOR; a number belongs to
the first COMMIT on any branch (`-366` decision 6).
- Decisions: newest on every ref is `2026-12-01-541` ⇒ this story's author-commit is **≥ `2026-12-02-542`**.
- Migrations: newest is `0227_marketplace-member-offers` (12.3). ⭐ This story needs NO migration (no table, no grant, no column).
- Roster: highest row is Row 62 (`module-shelf-live`). ⭐ This story adds NO row: it is Row 62 leg (b) and Row 54 leg (i).
- RBAC: no key, no role (`PERMISSION_CATALOG_VERSION` stays).
- Ledger: `main` holds `2026-12-02a` and `b`; this story's creation entry holds `2026-12-02c` ⇒ its next entries are
  **≥ `2026-12-02d`**.
⭐ Re-grep ALL of these at Task 0.1 and again at the commit that takes each.
-->

# Story 12.4: Grief-Context Module Shelf Suppression — State-Machine-Enforced + Structural-Not-Cosmetic Invariant `[GOVERNANCE]`

Status: done

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

Story 12.3 built the partner-offer shelf and made the SERVER refuse a frozen or death-reported member: both lists come back
empty and every act answers one uniform 404. That keeps offer data off the phone, but it is NOT this story's commitment: the
phone of a deceased member still **asks** for offers on every home-screen focus, still mounts the shelf component, still holds
offer queries in its cache, and still serves the three offer screens to a deep link (`twtp05://offer-interests`). **Nothing on
the client knows "frozen"** (12.3 G21, KC-1). This story gives the client ONE signal — a small member read OUTSIDE the offer
routes that answers "is there an offers section for this member right now?" — and makes everything offer-related on the phone
exist only behind a fresh `true` from it: the shelf component, its queries, its counts, its interests link, and the
`(offers)` route group. For a member whose account is frozen or whose death report stands, the answer is `false`, so the
offer section is **structurally absent**: not mounted, never asked for, never cached, no placeholder, no partner name. It stays
absent after the claim is settled — the Panel ruled exactly that (`-486` R4 A; `-484` Q7 A for sending) — and comes back only
when the report is found mistaken (the innocent finding) AND the claim's freeze has lifted. The philosophy is written into the architecture: **the Trust does not market
to grieving families; absence is the architectural commitment, not cosmetic concealment.**

## ⭐ Names at a glance

| Thing | Name (proposed — QE) |
|---|---|
| Domain (one NEW export in an EXISTING file) | `packages/domain/src/marketplace/shelf.ts` → `readOfferSectionPresence(db, client, { pariwarId, memberId }): Promise<boolean>` — built ONLY from 12.3's existing pieces (`loadMemberAudienceContext`'s standing stop, `listShelfModulesForMember`, the interests read); no second standing rule (I2) |
| API route (NEW, in the EXISTING `member-home` module) | `GET /api/v1/member/home-sections` → `200 { offers: boolean }` · `Cache-Control: private, no-store` · session-guarded (the login-wall spec picks it up automatically) · per-member rate limit + `logLevel: 'warn'` (both NEW to `member-home` — QE10) · **NOT** under `/api/v1/member/offers` and **NOT** in `apps/api/src/modules/modules-shelf/` (that module's file list is pinned — G9) |
| Contracts (NEW) | `MemberHomeSectionsResponse` (`.strict()`, snake_case) beside `MemberLockInStatusResponse` (`packages/contracts/src/members/lock-in.ts`) · ⚠ its key set is FROZEN: a new home section is a NEW endpoint, never a new key (QE10) |
| api-client | `memberHomeSections(signal?)` in `createMemberAuthClient`, beside `memberLockInStatus()` (`packages/api-client/src/index.ts`); the phone calls it through the EXISTING `lib/member-api.ts` `memberAuth` — ⚠ NOT on `offersApi` (AC5 counts `offersApi` calls) |
| Mobile gate (NEW) | `apps/mobile/components/offer-shelf/useOfferSection.ts` (the hook: `'present' \| 'absent' \| 'no_answer'`, fail-closed — QE4; template `components/identity-check/useIdentityCheckNoticeQuery.ts`) + `OfferSection.tsx` (renders `<OfferShelf />` ONLY on `'present'`) + the gate inside `app/(offers)/_layout.tsx` |
| Query key | `['home-sections','v1',pariwarId,memberId]` — deliberately OUTSIDE the `['offers']` prefix, so `clearOffersCache` never removes the gate it is reacting to |
| Home mount | `<OfferSection />` replaces `<OfferShelf />` in `app/(tabs)/index.tsx`, same slot (after `<RenewalStatusWidget />`, before `<LifeEventsEntry />`) |
| Architecture | a dated annotation under §4.15 "Actor adaptation" beside its "Surface composition" sub-bullet (the philosophy, QE9) |
| Decisions built on | `-146` / `-147` (Trustee), `-233` (Trustee), `-292` RF4, `-427`, `-429` (C4, C9), `-438`, `-483` (QE7, QE26), `-484` (Trustee — Q7 A), `-485` item 7, `-486` (Trustee — R4 A), `-489` QE11, `-538` (policy meaning, Consequence 3, QE6, QE21, QE22, QE23, QE24) · this story's author-commit `≥ -542` |
| Roster | Row 62 leg (b) · Row 54 leg (i) · Row 55 note (1) — dated lines at `done` only |

## Story

As **a relative or nominee opening the deceased member's phone after a death claim**,
I want **the partner-offers section to be structurally absent — never rendered, never asked for, never cached, never replaced
with a placeholder — for as long as the member's death report stands**,
so that **grief-context dignity is kept by the system's own state, not by a reviewer's discretion: the Trust does not market
to a grieving family.**

## 📜 Policy meaning (AI-10-1)

**This story introduces no new predicate on a benefit.** A partner offer is not a benefit the Trust owes (`-485`'s own
policy-meaning line). It CHANGES WHERE an existing predicate is enforced: 12.3's standing stop (frozen OR a standing death
report — `readMemberStandingP2toP5`'s P4 / P5) now also decides whether the offers section EXISTS on the phone at all. The note
is written anyway because it decides what a member's family is shown.

**In a member's terms:** *"Once a claim is opened saying you have died, your phone shows no partner-offers section at all and
does not ask the Trust for one — and it stays that way after the claim is settled, until the report is found to be mistaken and your account is no longer frozen."* [2026-12-02, code review P4: the sentence used to end at "mistaken"; the freeze half is the paragraph below's ⚠ line — now the sentence carries it too; varied by name in Decision `-545` item 2]

Each part is ratified, not new: frozen from the claim's opening = Story 3.1's overlay (`ACCOUNT_FREEZE_EVENT_TYPE =
'claim.intake_initiated'`); hidden on the phone, both kinds of offer, also after settlement = `-486` R4 A (Trustee-ratified; its
"What changes": *"The phone of a member whose death is reported shows no partner offers of either kind, ever."*) and `-538`'s
policy meaning for `trust_sends` offers (*"You never see one… once your death has been reported to the Trust (even after the
claim is settled)"*); `-484` Q7 A rules the SENDING side (nothing passed to a partner), not the phone. `-486`'s policy meaning
ends, verbatim: *"Once your death has been reported to the Trust, these offers are not shown on your phone."*; "until the
report is found to be mistaken" = `-486` R4 A's accepted cost, verbatim: *"A living member wrongly reported dead stops seeing
these offers until the report is corrected."* — the code's correction is the innocent finding (`member_found_innocent`, `-438`
item 6 — the declared narrowing, pending the Panel's Q1). ⚠ In code the section returns only when BOTH hold: the death report is
released (innocent finding) AND the claim's freeze has lifted (`claim.settled` / `denied_no_appeal` / `closed`). The staff path
does both at once: `recordFraudFinding` writes the innocent finding AND closes a CLOSABLE claim (`claim.closed`) in one
transaction (G2). Only an `approved` claim, which a finding does not close (row `6-22c`), keeps the member frozen until a lifting
event. The member-terms sentence (as completed at the 2026-12-02 code review, P4) holds. The
UX spec says the same independently (*"the Module Shelf is suppressed in all account-frozen states — claim-filed-frozen,
disbursed-frozen-readable, …"*). ⭐ The sentence changes nothing a member SEES compared with 12.3 (an empty section already
rendered nothing); it changes what the phone ASKS and HOLDS.

**Checked against the Niyamavali:** 2026-12-02, grep of `niyamavali.md` and `niyamavali.hi.md` (main checkout, absolute path) for
partner / offer / marketing / grief / module and their Hindi forms (साझेदार / पार्टनर / ऑफ़र / ऑफर / विपणन / मार्केटिंग / शोक /
मॉड्यूल; NFC and NFD): English **0 matches**; Hindi **1 match** — the rule that, on a member's death, the nominee or bereaved family starts the claim (our words; it
speaks of the claim, not of offers or marketing). **Result: SILENT on offers and on marketing to a bereaved family.** The
Niyamavali is a rulebook, not a spec, and is never a blocker ([[feedback_niyamavali_rulebook_not_spec]]).

## The rulings this story builds on (quoted, never paraphrased)

- **`-484` Q7 — A** (Trustee-ratified), as put: *"Stop from the moment the death is reported, and stay stopped after the claim
  is settled."* Its policy meaning: *"Once your death has been reported to the Trust, nothing of yours is passed to a partner."*
  ⚠ Q7 rules SENDING (the lead route), not what the phone shows.
- **`-486` R4 — A** (Trustee-ratified) — ⭐ the ruling that governs the PHONE — as put: *"Yes — the same as Q7 A. Hidden from
  the moment the death is reported, and still hidden after the claim is settled."* Its "What changes": *"The phone of a member
  whose death is reported shows no partner offers of either kind, ever."* Cost as put, accepted: *"A living member wrongly
  reported dead stops seeing these offers until the report is corrected."* `-486` also records: *"Item 7 (death report, narrow
  side) is CONFIRMED by R4 A."* — i.e. `-485` item 7: *"12.4's suppression covers both kinds of offer, the link included; a
  standing death report hides `partner_form` offers also after the freeze lifts"*.
- **`-538` policy meaning** (author-commit, 12.3), for `trust_sends` offers: *"You never see one… once your death has been
  reported to the Trust (even after the claim is settled)"*.
- **`-489` QE11** (author-commit, 12.5b): the visit command refuses an account frozen or death reported (R4 A's narrow side) —
  the source of 12.5b KB-4; its QE18 lists the suppression as NOT built there (12.4).
- **`-147` cl. 3** (Trustee-ratified), the Panel's words: *"Any future change that introduces a new **source/reason** for
  account-frozen must re-examine the directory exclusion predicate and the ratified member-facing sentence, and route the
  resulting policy question if necessary."* — and `-147`'s own gloss: *"the re-examination is **mandatory**, the routing is
  **conditional on what it finds**."*
- **`-429` C4** (author-commit): *"keying shelf suppression on "a claim was ever filed" (`claim/nominee-lock.ts`) would
  suppress a LIVING member after an erroneous claim … That IS a new reason in `-147` cl.3's widened sense, so the
  re-examination is MANDATORY at 12.4."*
- **`-429` C9** (author-commit): *"the shelf filter is ⛔ an authorization. The lead route re-evaluates, server-side … -
  grief-context suppression."* — BUILT by 12.3 (QE4, QE6, QE7).
- **`-538`** (author-commit, 12.3) Consequence 3: *"Story 12.4 (KC-1): the client's structural absence for a frozen /
  death-reported member — unchanged by this entry."* And QE21 A, verbatim: *"⛔ feature flag. Go-live is held by the new row
  (item 5); after go-live, withdrawing an offer removes it from every shelf."*
- **Story 3.1's AC** (epics.md, the `account-frozen` overlay): consumers *"(Epic 12 Module Shelf suppression Story 12.4, …)
  query the same overlay via `getMemberAccountOverlay(member_id, at_timestamp)` — no consumer re-implements claim-case-existence
  logic"*. ⚠ This story's gate also keys on the standing death report (P5, `isDeathReportStanding`), which goes BEYOND the
  overlay — a variance recorded BY NAME in the author-commit (QE2). It re-implements nothing: P5 is `death-report.ts`'s one
  reader, called.

### ⚠ The epic AC's reversal clause is VARIED by the Trustee rulings — read this before Task 3

The epic AC says *"reversal of suppression happens via overlay-removal policy (e.g., `claim.settled` → overlay removed)"*. The
overlay DOES lift on `claim.settled` / `claim.denied_no_appeal` / `claim.closed` (`-233`; `-292` RF4) — but `-486` R4 A (the
phone; `-484` Q7 A for sending) rules that offers stay hidden **after** settlement, and the UX spec's enforced rule already lists
`disbursed-frozen-readable` among the suppressed states. So the section must NOT come back when the overlay lifts; it comes back
only when the overlay has lifted AND the death report stops standing (`isDeathReportStanding` false — today only an innocent
finding releases it). 12.3's server already enforces exactly this (P4 = `account_frozen`, P5 = `death_reported`). The epic text
is kept as written ([[feedback_supersede_never_reinterpret]]); the author-commit records the variance BY NAME, citing R4 A /
Q7 A and the UX spec's rule as what governs.
The epic's other words — *"state-machine-derived … no manual toggle bypasses the state-machine evaluation"* — hold unchanged.

### ⭐ The `-147` cl. 3 re-examination — DONE here (owed by `-429` C4; `deferred-work.md` 12.1 C4, "Trigger: Story 12.4's create-story")

Shape follows `-438`'s recorded re-examination.

- **Does this story touch the freeze?** No. `member/overlay.ts`'s `ACCOUNT_FREEZE_EVENT_TYPE`, `ACCOUNT_UNFREEZE_EVENT_TYPES` and
  `ACCOUNT_STICKY_FREEZE_EVENT_TYPE` are unchanged; no freeze event is added. ⚠ But per `-429` C4 a suppression keyed on the
  durable death-report fact IS a new reason in the widened sense — and this story's gate is keyed on it (P5) — so the fence fires.
- **The predicate** (`member/directory-read.ts` `NOT_DECEASED`, read at `343b63d0`): excludes a member while any claim stream
  naming them has `claim.intake_initiated` as its latest freeze / unfreeze event, OR the stream carries the sticky guilty
  finding. **This story does not change it** and adds no reader of it.
- **The sentence** (`-146`, adopted): *"You appear on the public directory while your membership is active or in waiting-period.
  You stop appearing if your membership is suspended — and you stop appearing once your death has been reported to the trust,
  from the moment a claim naming you is opened."* **This story does not change what it promises**: it is about the public
  directory; the offers section is a different surface with its own ratified sentence (`-486` R4 A's policy meaning).
- **Result:** no change to the predicate; no change to the sentence; **routing NOT necessary for offers** — the only policy
  question this reason raises for offers (do they stay hidden after settlement?) is already ruled (R4 A; Q7 A for sending). The
  DIRECTORY question it surfaces (below) is routed as Q1 of the 2026-12-02 note.
- ⚠ **An OBSERVATION, not this story's to plan** ([[feedback_gap_analysis_observational]]) — **traced 2026-12-02: REACHABLE,
  and pinned as intended. ROUTED (BigDev, 2026-12-02: "KD-3 send it to panel") — Q1 of the 2026-12-02 note (WRITTEN, NOT
  SENT); our reading B (off while the death report stands).** So the `-147` cl.3 result is: predicate and sentence unchanged BY
  THIS STORY; the directory question it surfaced is routed. The directory roster filter (`member/directory-read.ts`) is: Pariwar = X; `members.state` ∈ {active,
  active-in-grace, lock-in}; not suspended / terminated; `NOT_DECEASED`; an inner join on `member_kyc_profiles` (no consent
  conjunct; the public-pages handler adds no death filter). Settlement changes no member state (death is an overlay, not a
  state). Path: an `active` or `lock-in` member with a KYC profile → `claim.intake_initiated` (hidden) → `claim.settled` (the
  stream's latest freeze / unfreeze event is an unfreeze) → **listed again**. `packages/domain/tests/integration/member/
  directory-read.spec.ts` pins exactly this (*"a SETTLED claim releases the freeze — the member reappears"*); a `lock-in` member
  stays listed indefinitely (lock-in has no exit); an `active` one drops out only at lapse. `-438` itself calls reappearance
  *"already the shipped behaviour after any close"* and notes the `-146` sentence *"promises when a member STOPS appearing and
  says nothing of reappearing"*. Directory go-live is held (roster Row 17). ⭐ So the shelf (P5) and the directory disagree after
  settlement. It is NOT built here either way. Task 0.1 re-confirms the trace by function.

### §0 — whose decision is each edge (`trustee-panel-routing-note-TEMPLATE.md` §0)

| Edge | Whose | Why |
|---|---|---|
| Offers hidden on the phone from the death report, also after settlement — both kinds | ⭐ Panel — RULED (`-486` R4 A; sending: `-484` Q7 A) | what the Trust may do once a death is reported; built as ruled |
| The phone learns "no offers section" from a dedicated read (QE1) | author | how the client gets a signal; no change to what a person sees or is owed |
| The signal is uniform with "nothing to show" (QE1 B) | author | an engineering choice that withholds MORE, never less ([[feedback_withholding_must_be_uniform]]) |
| What "structurally absent" covers on the phone (QE3) | author | the epic AC's (a)–(e) list, built |
| Whether the data download keeps the offer records after a death report (QE8) | ⭐ Panel — ROUTED (Q2 of the 2026-12-02 note) | BigDev answered "No" (leave them out); that NARROWS `-537` Q2 A (*"ONE rule for the app and the data download"*) and touches the right of access (counsel, Row 54 (b)) — §0's "ratified clause narrowed" and "what the Trust discloses" |
| The `-147` cl.3 re-examination's result (routing not necessary) | author — recorded | `-147` makes the re-examination mandatory and the routing conditional on what it finds |
| The directory-after-settlement observation (traced: REACHABLE) | ⭐ Panel — ROUTED (Q1 of the 2026-12-02 note; BigDev: "send it to panel") | what the Trust shows the public about a person; it would extend `-146` (`-147` cl.3's "route … if necessary") |

⭐ **Two questions go to the Panel from this story, in ONE note — `trustee-panel-routing-note-2026-12-02-12-4-after-a-death-report.md`
(WRITTEN 2026-12-02, NOT SENT): Q1 (the directory, our reading B) and Q2 (the download, our reading B). Neither blocks this
story's build or merge:** the phone side is the same under every option; the download stays as `-537` ratified it until Q2 is
ruled; the directory is not this story's surface.

## FOUND FACTS (G) — derived at `343b63d0`, 2026-12-02 (re-verify each by function at Task 0.1)

**The overlay and the death report (domain)**

- **G1 — `getMemberAccountOverlay(db, memberId, atTimestamp): Promise<{ accountFrozen; frozenSince }>`** in
  `packages/domain/src/member/overlay.ts`. Reads `events_log` (`lower(payload->>'deceased_member_id')`, `occurred_at <= at`),
  per-stream fold; frozen if any stream is frozen. Freeze: `ACCOUNT_FREEZE_EVENT_TYPE = 'claim.intake_initiated'` (underscore —
  NOT the epic's `claim.intake.initiated`). Lift: `ACCOUNT_UNFREEZE_EVENT_TYPES = ['claim.settled', 'claim.denied_no_appeal',
  'claim.closed']`. Sticky: `claim.member_found_guilty`. ⚠ **It has NO production caller** (its header says the Module Shelf,
  12.4, would be the first). The production readers use its set twin **`listAccountFrozenMemberIds(db, memberIds, at)`** (fails
  loudly without `app.pariwar_id`). The three readers (evaluator, `NOT_DECEASED`, the set twin) are held equivalent by
  `packages/domain/tests/integration/member/overlay-three-readers.spec.ts`.
- **G2 — `isDeathReportStanding(db, pariwarId, memberId): Promise<boolean>`** in `packages/domain/src/claim/death-report.ts`
  (NOT `nominee-lock.ts`, which only delegates). True if any `claims` row names the member as `deceased_member_id`, in ANY state,
  unless a `claim_nominee_findings` row of kind `member_found_innocent` released it. This IS the durable "a claim was ever filed"
  fact. A guilty finding does not release. `apps/api/tests/unit/erasure-and-death-report-fence.test.ts` confines the death-report
  SQL to `death-report.ts` (N1) — do NOT write a second copy. ⚠ **The innocent finding by ITSELF lifts no freeze:**
  `recordMemberInnocenceFinding` (`claim/nominee-lock.ts`) emits `claim.nominee_lock_released` — not an overlay event — and
  changes no claim state. ⭐ BUT the staff path never calls it alone: `recordFraudFinding`
  (`claim/fraud-investigation-persist.ts`) writes the innocent finding AND, when the claim is CLOSABLE, `claim.closed` through
  the closure core, in ONE transaction — so in practice the member is released and unfrozen together, and the section returns
  at the finding. An `approved` / `settled` claim is NOT closed by a finding (row `6-22c`): on an `approved` claim the member
  stays frozen (P4) until a lifting event; on a `settled` one the freeze has already lifted.
- **G3 — Because every freeze is a `claim.intake_initiated` with a `claims` row behind it, a frozen member's death report
  stands** (until an innocent finding). So 12.3's stop set "frozen OR death reported" is, in effect, "death report standing (or
  sticky-guilty)". Read at the pin: THREE producers — `tryConverge` (`claim/icp.ts`, used by BOTH the member-app and the helpline
  intake through `claims.service.ts`) and `overrideIntakeAttempt` (`icp.ts`, the admin "separate case" override,
  `claims.convergence.handlers.ts`). All three go through `projectClaimState` (`claim/project.ts`), which inserts the
  `events_log` row and upserts the `claims` row on the same client and transaction. ⭐ Re-verify at Task 0.1. If any path ever
  freezes without a row, the gate still stops it via P4; nothing in this story depends on G3 being total.

**12.3's server side (built, landed `b3c85cc2`)**

- **G4 — the standing reader** `readMemberStandingP2toP5(db, client, pariwarId, memberId, { fieldsGone })`
  (`packages/domain/src/marketplace/lead-handoff.ts`): in order `anonymized` → `member_erased`; `withdrawn`; moderation
  `terminated` (suspended is allowed); `listAccountFrozenMemberIds` at the DB's `clock_timestamp()` → `account_frozen`;
  `isDeathReportStanding` → `death_reported`.
- **G5 — `shelf.ts`**: `loadMemberAudienceContext` (exported; `memberExists` → `member_not_in_pariwar`, then G4; NO
  `marketplace_` read before the stop; after a non-stop it reads the geo tree and `member_kyc_profiles`);
  `listShelfModulesForMember(db, client, { pariwarId, memberId, limit?, after?, logger? })` returns `EMPTY_SHELF_PAGE = { items:
  [], nextCursor: null, hasInterests: false }` on any stop; otherwise a fill loop reads candidates in batches of 50 until it has
  `limit + 1` kept (2 at `limit: 1`), candidates run out, or `SHELF_MAX_BATCHES` (10) pass; `hasInterests` is computed in the
  SAME call after the loop, even when `items` is empty (EXISTS over any `marketplace_lead_handoffs` row — ended or withdrawn
  offers count). No writes, no audit line, no count. ⚠ `defaultShelfLogger` writes a `console.warn` for an unparseable audience
  filter on EVERY call. `clampLimit`'s minimum is 1 (`pagination.ts`). `checkMemberMayUseOffer` (the C9 re-check).
  `interests.ts`: `readMemberOfferStop` (exported), `listMemberLeadInterests` (`EMPTY_INTERESTS_PAGE` on a stop).
- **G6 — the seven member routes** (`apps/api/src/modules/modules-shelf/`, all `requireMemberSession`, `logLevel 'warn'`,
  `Cache-Control: private, no-store`): `GET /offers` → for a stopped member 200 `{ items: [], next_cursor: null,
  has_interests: false }`; `GET /offers/interests` → 200 empty; `POST /offers/counts` → 204, dropped; the form, submit, partner
  page and withdraw → 404 `module.offer_not_found` (uniform, `MEMBER_OFFERS_ERROR_CODES`). ⭐ This story changes NONE of them —
  they stay the authority and the backstop (I5). Their per-member rate limits: `read` / `write = { max:
  deps.config.readRateMax | writeRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' }` (`routes.ts`).
  Their scope: `inScope(pariwarId, fn)` = `openScopeTx(deps, pariwarId)` → `fn(scopeTx)` → `closeScopeTx(scopeTx, ok)`
  (`multi-tenant/scope-tx.ts`: BEGIN, `SET LOCAL ROLE twt_app`, `setPariwarScope`, `assertPariwarScopeSet`; returns `{ client,
  tx: bindScopedDb(client) }`), then `marketplace.listShelfModulesForMember(s.tx, s.client, {…})`.
- **G7 — no member endpoint tells the phone "frozen" or "death reported"** (grepped `accountFrozen`, `account_frozen`,
  `deathReported`, `death_reported`, `isDeathReportStanding`, `listAccountFrozenMemberIds` across `apps/api/src`,
  `packages/contracts/src`, `packages/api-client`, `apps/mobile`). `GET /member/validity` and `GET /member/lock-in-status` carry
  no such field. ⚠ BUT write-time 409 codes already name a death report to the phone (`withdrawal.death_reported`,
  `life_events.death_reported`, `medical.death_reported`, `rtbf.death_reported`; copy in `apps/mobile/lib/death-report-copy.ts`).
- **G8 — a frozen / deceased member's session lives on.** Session denial and refresh re-check only `withdrawn`, `anonymized`,
  `terminated` (`auth/member/termination-block-seam.ts`, `member-auth.service.ts`); nothing revokes a session on a freeze or a
  death report. This is INTENDED: the family files the claim FROM the deceased member's session (`claims.handlers.ts` passes the
  session member as `deceasedMemberId`, under the `claim_handover` step-up whose OTP goes to the nominee). ⇒ **The phone this
  story protects is signed in, and its home screen keeps mounting.**
- **G9 — the `modules-shelf` fence** (`apps/api/tests/unit/modules-shelf.test.ts`, the I2 fence) requires that module's files to
  be EXACTLY `errors.ts`, `handlers.ts`, `index.ts`, `lead-id.ts`, `routes.ts`, and forbids `scope_filter`, `valid_from`,
  `FROM marketplace_` etc. in them. ⇒ the new route goes in `member-home` (G10), which also keeps it off the "module endpoints"
  the AC forbids the client to call. ⚠ That token scan covers ONLY `modules-shelf/` — AC8 extends it to the new handler.
- **G10 — `apps/api/src/modules/member-home/`** (`routes.ts`, `handlers.ts`, `index.ts`): today `GET /api/v1/member/lock-in-status`
  and `GET /api/v1/member/identity-check-notice`, both `requireMemberSession`, response schemas from contracts, NO OpenAPI entry
  (`-509`, the `lock-in-status` precedent; `contracts/src/index.ts` has a stale comment saying the lock-in read is registered —
  ignore it). `identity-check-notice` already returns `{ notice: null }` while a death report stands
  (`readMemberIdentityCheckNotice`, `member/identity-validation.ts`) — a server-side suppression precedent in this very module.
  Both handlers open the scope inline (`openScopeTx` / `closeScopeTx`). ⚠ **Neither route has a rate limit or a `logLevel`**;
  `lock-in-status` sends NO `Cache-Control` and `identity-check-notice` sends `'no-store'` — the new route must add all three
  itself (QE10). Registered in `apps/api/src/server.ts`. The login wall (`apps/api/tests/integration/login-wall.spec.ts`) walks
  `getCollectedRoutes(app)`: every route not in `PUBLIC_ALLOWLIST` must carry a session guard — a new guarded route enters
  automatically, no list edit.

**The phone (mobile, Story 12.3's code)**

- **G11 — home** (`apps/mobile/app/(tabs)/index.tsx`): a `ScrollView` > `YStack` of 26 widgets; `<OfferShelf />` mounted bare,
  no props, no condition, after `<RenewalStatusWidget />` and before `<LifeEventsEntry />`. Every widget hides on its own server
  answer; none knows member standing.
- **G12 — `components/offer-shelf/`**: `useOfferQueries.ts` — `useOfferShelfQuery` (`useInfiniteQuery`, `enabled: ready`, PLUS a
  `useFocusEffect(reread)` and an `AppState 'active'` listener that refetch it — 12.3 review P5); `useShelfOffer` (passive cache
  reader, `enabled: false`); `useInterestFormQuery`; `useOfferInterestsQuery`; mutations `useShowInterest`,
  `useWithdrawInterest`, `usePartnerPage`; `reportOfferCounts` (fire-and-forget). The re-read today, inside
  `useOfferShelfQuery`: `const reread = useCallback(() => { if (ready) void refetch({ cancelRefetch: false }) }, [ready,
  refetch]); useFocusEffect(reread);` plus an `AppState 'change'` → `'active'` → `reread()` effect. `retryOffers` (same file):
  `false` on a timeout and on a 4xx, else `failureCount < 2`. `offers-cache.ts` — keys `['offers','v1',pariwarId,memberId,…]`,
  `OFFERS_CACHE_OPTIONS = { gcTime: 0, staleTime: 0, meta: { persist: false } }`, `clearOffersCache(client)` =
  `removeQueries({ queryKey: ['offers'] })` (prefix) + removal of every mutation whose `mutationKey?.[0] === 'offers'` (all three
  carry `['offers']`). `OfferShelf.tsx` — `null` while `q.data === undefined` and when empty with no interests (it ignores
  `hasNextPage`); otherwise the heading, cards, "Show more", and (on `has_interests`) a link `router.push('/offer-interests')`; a
  `useEffect` reports `card_shown` counts once per card, tracked in a `shown` ref that RESETS on every remount. `OfferCard.tsx`
  shows the partner NAME (the only branding) and pushes `/offer/[moduleId]/interest` or `/offer/[moduleId]/partner-page`.
  `useShelfOffer`'s header says the partner-page step relies on the HOME shelf's observer to keep the shelf data alive — no
  longer true once the shelf can unmount (Task 3.3 updates it; the step's own disabled observer still holds the data).
  Importers: `offersApi` only from `useOfferQueries.ts`; `components/offer-shelf/` only from home, the three `(offers)` screens
  and `session-context.tsx`. No other member surface shows an offer or a partner name (no notification tap listener in
  `lib/push-notifications.ts`, no search, no feed; the admin's `moduleNewRoute` is staff-only).
- **G13 — the route group** `app/(offers)/` — `_layout.tsx` is a plain `Stack` with three `Stack.Screen` titles (set HERE, never
  inside a screen — the Fabric pop crash, [[project_use_prevent_remove_fabric_pop_crash]]); screens
  `offer/[moduleId]/interest.tsx`, `offer/[moduleId]/partner-page.tsx`, `offer-interests.tsx` (each shows a partner name).
  Titles come from `useMarketplaceT()`. Registered in `app/_layout.tsx` as `name="(offers)"`; the root Stack's
  `initialRouteName` is `(tabs)`. The root auth guard navigates with `router.replace` in a `useEffect` — ⚠ there is NO
  `<Redirect` anywhere in `apps/mobile` (expo-router 55's `Redirect` is `useFocusEffect(() => router.replace(href))`, which on
  the root Stack would REPLACE the focused `(offers)` route with a NEW `(tabs)` — likely two Homes, every widget mounted twice).
  ⚠ **Reachable WITHOUT the shelf**: the app's scheme (`twtp05` is the prototype identity; production reads
  `APP_IDENTITY_SCHEME` — `app.config.ts`), and Expo Router serves `/offer/...` and `/offer-interests` to a scheme link. There is no https app link to
  an offer (`packages/contracts/src/app-links/paths.ts` lists only `/peer-request`), and the push grammar's `module_new`
  (`packages/contracts/src/deep-links/deep-link.ts`) has NO emitter and NO consumer in `apps/` (KD-2).
- **G14 — no prefetch anywhere** (`prefetchQuery`, `prefetchInfiniteQuery`, `ensureQueryData`, `ensureInfiniteQueryData`: 0 hits in
  `apps/mobile`).
- **G15 — persistence**: `components/Provider.tsx` — `PersistQueryClientProvider`, MMKV persister key `'twt-p0-5-cache'`
  (`lib/query-client.ts`; client defaults `staleTime` 1 h, `gcTime` 7 d, no refetch on focus / reconnect), `maxAge` 7 d,
  `dehydrateOptions: PEER_REQUEST_DEHYDRATE_OPTIONS` (`components/peer-request/peer-request-cache.ts`):
  `shouldDehydrateQuery: q => q.state.status === 'success' && q.options.gcTime !== 0` — ⚠ for QUERIES it is `gcTime: 0` that
  keeps a query out of MMKV; `meta.persist` is read only for MUTATIONS.
- **G16 — the session** (`lib/session.ts` `StoredSession = { accessToken, accessTokenExpiresAt, refreshToken, memberId,
  pariwarId }`) carries no standing. `clearOffersCache(queryClient)` is called at the FOUR account-change sites in
  `lib/session-context.tsx`: the terminated-refresh handler, the rejected refresh, `signIn`, `signOut`.
- **G17 — no web member surface.** `apps/` = admin (staff, Vite), api, jobs, mobile, public (Astro SSR, public pages only;
  "zero live fragments"). No service worker anywhere. No CDN config. Member routes send `private, no-store`; the only cacheable
  route is the public pages'. ⇒ the epic's "(d) edge-cache or service-worker entry" is met by `no-store` on the new route plus
  the phone's in-memory / MMKV rules (QE5).
- **G18 — test patterns.** `apps/mobile/vitest.config.ts` runs `tests/unit/**/*.test.ts` only, `environment: 'node'`; render tests
  opt in with `// @vitest-environment jsdom` and use `@testing-library/react` with mocked `react-native` / `tamagui` and a real
  `QueryClient` (`tests/unit/offer-shelf-render.test.ts` is the template: `vi.mock('../../lib/offers-api')`, `mock.session`,
  `toBeEmptyDOMElement()`, `expect(mock.shelf).not.toHaveBeenCalled()`). ⚠ Its mocks need widening for this story: its
  `withReadTimeout` mock is a PASSTHROUGH (a timeout leg must throw `KnownPeopleReadTimeout`, or use the real helper with fake
  timers), and its `expo-router` mock has `Stack` as `{ Screen }` only (renders nothing) and NO `Redirect` / `dismissTo` — AC7
  needs a mock whose `Stack` renders its children and whose navigation calls are spies. Source fences:
  `tests/unit/offer-shelf-sources.test.ts` (`OFFER_FILES` = `readdirSync('components/offer-shelf')`, so new files THERE are
  covered automatically; the four-site pin — `block(...)` contains `clearOffersCache(queryClient)`; the home-mount pin — each
  tag splits the source into exactly 2 parts and the stripped text between the renewal widget and Life Events must equal
  `<OfferShelf/>`, so it FAILS when this story swaps the tag; the forbidden-word list, colour literals, never-persisted via
  `dehydrate`); `tests/unit/joining-fee-home-card.test.ts` (counts `<RenewalStatusWidget />` UNSTRIPPED — TR38 of 12.3).
  ⚠ **Two existing tests pin the shelf's OWN re-read and go RED when Task 3.3 removes it:** the P5 source pin in
  `offer-shelf-sources.test.ts` (*"P5 — the shelf read again on foreground and on focus…"*, asserts `useFocusEffect(reread)` and
  the AppState listener inside `useOfferShelfQuery`) and `describe('the shelf is read again (P5)')` in
  `offer-shelf-render.test.ts`. Both are INVERTED or MOVED to the gate (Task 3.7) — never deleted without a replacement.
- **G19 — the catalog and the copy gate.** `packages/i18n/locales/{en,hi}/marketplace.json` — flat dotted keys (39 entries,
  incl. `$comment.*` keys), registered in `packages/i18n/src/catalog.ts`; `tests/unit/offer-copy.test.ts` already loads it with
  `readFileSync` and calls `t(key, params, { namespace: 'marketplace', locale })` (`t` throws on a missing interpolation param —
  pass `{partner}` AND `{date}`). The microcopy gate globs `components/offer-shelf/*.ts(x)` and `app/(offers)/*.tsx`
  (`microcopy.yaml`), so new files there are covered (a file in `lib/` would not be). ⚠ The vocabulary term `report` is matched
  as `\breport\b`, case-insensitive, on EVERY line including comments (`scripts/microcopy/lib.ts`) — "death report" in a comment
  in those files FAILS the gate; write "death-reported" (TR14).
- **G20 — the template for the gate hook:** `components/identity-check/useIdentityCheckNoticeQuery.ts` — a member-home
  show / hide read that shows only on a successful answer, hides on a failed re-read, and does NOT retry while a positive answer
  is held (v5 keeps `status: 'success'` and the old data through retries, so a retry would keep the card up past the failure);
  one retry when nothing is showing. `withReadTimeout<T>(querySignal, read, ms = 15_000)` lives in
  `components/known-people/useKnownPeopleQueries.ts` (rejects `KnownPeopleReadTimeout` even if the read ignores the abort). The
  focus / AppState block is copied inline in announcement-channels, identity-check-notice and offer-shelf — there is no shared
  hook. TanStack query-core is 5.101.0: on a failed fetch `data` is KEPT with `status: 'error'`; `dataUpdatedAt` changes on
  every success, even an identical one.

## ⚖️ Build decisions QE1–QE12 — ANSWERED 2026-12-02 (BigDev: *"QE1 Yes, QE8 No, KD-3 send it to panel"*; the rest accepted as proposed — recorded in `-542`)

**QE1 — the signal: a dedicated member read, outside the offer routes. ANSWERED: B (uniform) — BigDev, 2026-12-02 ("QE1 Yes").**
The phone must decide "no offers section" WITHOUT calling an offer route (the AC: *"no API call to module endpoints is made"*).
- **(B — CHOSEN) Uniform: `offers` is `true` only when the section would show something.** `readOfferSectionPresence`
  returns `false` on ANY standing stop (G4 — checked FIRST, before any module table is read), and also when the member's first
  shelf page is empty AND they have no interest. So `false` means "no section", and a frozen member's answer is byte-identical
  to that of a living member with nothing to show ([[feedback_withholding_must_be_uniform]] — the same reason 12.3's QE7 has one
  404). Cost: for a member who does have offers, every home focus costs two reads (the gate, then the shelf list) and the
  audience fill loop runs twice; for a member with none, ONE read and no shelf call at all (fewer than today).
- **(A — not chosen) Standing-only: `offers` is `false` exactly for a standing stop.** Cheapest (no module read in the gate).
  Cost: the response tells the phone "this member is stopped" — something 12.3 deliberately never says on the offer routes. The
  phone is the family's (G8) and write-time 409s already name a death report (G7), so this is not a disclosure to a stranger —
  but it is a second, standing-shaped signal for no gain on screen.
- (C — rejected) Put the flag in the sign-in / refresh payload. A helpline intake can freeze a member while the phone holds a
  session; the flag would be stale until the next refresh, and the phone would keep asking for offers meanwhile.
- (D — rejected; it is today) Call the shelf and hide on an empty page. Not structural (G6, KC-1).

**QE2 — where the predicate lives: ONE domain export, ONE call into 12.3.** `readOfferSectionPresence(db, client, { pariwarId,
memberId, logger? })` in `marketplace/shelf.ts` is, under QE1 B, exactly: `const page = await listShelfModulesForMember(db,
client, { pariwarId, memberId, limit: 1, logger }); return page.items.length > 0 || page.hasInterests;` — a stop returns
`EMPTY_SHELF_PAGE` from inside that call BEFORE any `marketplace_` read (G5), so AC3 holds; `hasInterests` is computed in the
same call (G5); `clampLimit` allows 1. Pass a logger that drops the unparseable-filter warning to `debug` (or a no-op) — the gate
runs on every home focus and must not repeat 12.3's `console.warn` each time (G5). Do NOT write a second standing rule, do NOT
call `getMemberAccountOverlay` directly (G1 — the production path is the set twin inside G4; one rule for the server and the
gate, 12.3's I2 spirit), do NOT copy the death-report SQL (G2's N1 fence).
- ⚠ **The batch cap (12.3-W1) is inherited, and accepted.** When 500 candidates pass with none in the member's audience, the page
  is empty and carries a `nextCursor`; the gate then answers `false` for a member whose first match lies further on. Nothing
  changes on screen: 12.3's `OfferShelf` already renders nothing for an empty first page and ignores `hasNextPage`. `nextCursor`
  is NOT counted as "something to show". W1's fix (follow the cursor while the page is empty) fixes both at once; Task 0.4 adds a
  dated line to W1.
- ⭐ **Variances to record BY NAME** (author-commit): (1) the epic says the consumer *"queries Story 3.1's
  `getMemberAccountOverlay(member_id)`"*; the gate reaches the overlay through `listAccountFrozenMemberIds` (its equivalent set
  twin, G1) inside 12.3's standing reader — the same overlay, one rule; (2) Story 3.1's AC (*"query the same overlay via
  `getMemberAccountOverlay` … no consumer re-implements claim-case-existence logic"*) — the gate ALSO stops on the standing death
  report (P5), beyond the overlay, as R4 A requires; it calls `death-report.ts`'s one reader and re-implements nothing.

**QE3 — what is structurally absent on the phone, and how.**
1. **The home slot.** `<OfferSection />` replaces `<OfferShelf />`. It calls `useOfferSection()` and renders `<OfferShelf />`
   ONLY on `'present'`; on `'absent'` it returns `null`. So for an absent member `OfferShelf` never MOUNTS: none of its hooks
   exist, no offer query is created, no `card_shown` count is sent, no heading, no "Show more", no interests link.
2. **The re-read moves to the gate.** `useOfferShelfQuery`'s own `useFocusEffect` and `AppState 'active'` listener are REMOVED;
   the gate re-reads on mount, on home focus and on foreground (the inline block of G20's template, `cancelRefetch: false`); the
   shelf refetches only when a re-read of the gate has just returned `'present'` — an effect in `OfferShelf` on the gate's
   `dataUpdatedAt` that SKIPS the value current when the shelf mounted (the mount fetch, `staleTime: 0`, already reads once) and
   calls the shelf's `refetch({ cancelRefetch: false })` — so AC6's "reads once" holds. So a freeze that happens while the app
   sleeps is learned by the gate BEFORE any offer call. (12.3 review P5's reason — a shelf read at launch must not outlive a
   freeze — is kept; only who re-reads changes.) ⚠ 12.3-W11 (the re-read joins a running "Show more") is UNCHANGED by the move:
   the gate-driven refetch keeps `cancelRefetch: false`; W11's trigger ("the next change to the shelf's refetch") fires here and
   Task 0.4 re-defers it with a dated line (still LOW; behaviour as before).
3. **On EVERY definite `'absent'`** (QE4 — never on `'no_answer'`): `OfferShelf` is not mounted, and `clearOffersCache(queryClient)`
   runs (an effect in `OfferSection` keyed on the gate's state being `'absent'` with a new `dataUpdatedAt` — NOT on a
   `'present'` → `'absent'` transition, which would miss `'present'` → `'no_answer'` → `'absent'`; the clear is idempotent). It
   removes any offer query or mutation still in memory, including the interests and form queries the `(offers)` screens hold.
4. **The `(offers)` route group.** `app/(offers)/_layout.tsx` calls the same hook: `'present'` → the existing `Stack` (titles
   unchanged, still set in the layout — G13); while the gate has never answered → `null` (no child screen mounts, so no offer
   query fires); `'absent'` → render `null` (the nested Stack and every `(offers)` screen unmount AT ONCE, so no offer query
   survives the render) and leave the group from an effect with `router.dismissTo('/')` [2026-12-02, code review P3 — SHIPS `'/(tabs)'`: `'/'` resolved to `(claim)/index` on the device (Dev Agent Record, device pass; varied by name in Decision `-545`); read this call as `dismissTo('/(tabs)')`] — it pops `(offers)` back to the EXISTING
   Home. Do NOT use `<Redirect href="/" />`: expo-router's `Redirect` is a `router.replace`, which on the root Stack swaps
   `(offers)` for a SECOND `(tabs)` (G13). If `dismissTo` misbehaves on a cold deep link (no Home underneath), fall back to the
   root guard's own `router.replace` pattern — and prove either on the device (AC9: no second Home; system Back leaves the app).
   This closes the scheme deep link (G13). The interest form's `beforeRemove` hold does NOT fire on this path (TR12). [2026-12-02, code review P2 / P10: the leave runs only while the group is the FOCUSED route (`useIsFocused`) and is re-armed when the gate stops saying leave — `dismissTo` is a POP_TO and would remove a screen stacked above a still-mounted group. Unfocused AND leaving, the group renders `null` and waits (the cache clear waits with it); unfocused with a `true` it keeps its Stack.]
5. **Counts.** They are sent only from mounted cards. The `shown` set moves UP into `OfferSection` (which stays mounted across
   `'present'` ↔ `'no_answer'`) and is passed to `OfferShelf`; it is reset only on a definite `'absent'` and at an account change.
   So a network blip that unmounts and remounts the shelf does NOT re-send `card_shown` for cards already counted (12.3 TR27's
   "once per card per load" holds across the gate).

**QE4 — fail-closed on the phone, with TWO kinds of "no".** The hook returns `'present' | 'absent' | 'no_answer'`:
- **`'absent'` — a DEFINITE no:** the server answered `200 { offers: false }`. Everywhere: the home slot renders `null`,
  `clearOffersCache` runs, the `(offers)` layout renders `null` and leaves to Home (`dismissTo`) — even past the interest form's
  held Back, which an unmounted screen cannot hold (TR12).
- **`'no_answer'` — loading, error, timeout (`withReadTimeout`), a 4xx, a body that fails the schema.** The home slot renders
  `null` (fail-closed: no shelf mount, no shelf call) but does NOT clear the offers cache; the `(offers)` layout renders `null`
  while it has never had an answer in this process, leaves to Home on an error with no earlier answer, and KEEPS an open screen when
  an earlier answer this process was `'present'`. ⚠ Why: `clearOffersCache` removes the offers MUTATIONS too — a gate re-read
  that merely failed must never wipe an interest submit whose outcome is unknown (12.3's Back-locked state,
  [[feedback_timeout_is_unknown_outcome_not_failure]]). The server still refuses every act of a stopped member (I5), so keeping
  the open screen through a network blip sends nothing for a frozen member.
- **`'present'`** — `status === 'success' && data.offers === true` from THIS process (never a persisted value — QE5; never
  `data?.offers` alone — v5 keeps `data` after a failed re-read, TR13).
**Retry** — G20's rule, written in the hook: NO retry while `'present'` is held (retries keep `status: 'success'`, so a failing
re-read would keep the section up ~3 s on a 5xx under `retryOffers`); while nothing is shown, one retry, never on a 4xx or a
timeout. A hung re-read while `'present'` keeps the section up until `withReadTimeout` fires (15 s) — accepted (the server still
refuses every act, I5). Cost: on a bad network the home offers section is missing — it is partner marketing, never the Trust's
business, so missing is the safe side.

**QE5 — the gate itself is never stored.** Key `['home-sections','v1',pariwarId,memberId]`; `{ gcTime: 0, staleTime: 0,
meta: { persist: false } }` (so G15's dehydrate filter excludes it); `enabled` only once the session's ids are strings; a
`clearHomeSectionsCache(client)` at the SAME FOUR sites as `clearOffersCache` (G16). ⚠ Without this, a cold start could read a
persisted `true` from before the freeze and mount the shelf before the first gate answer. The route sends
`Cache-Control: private, no-store` (G17 — the epic's "(d) edge-cache / service-worker").

**QE6 — the residual window, accepted and named.** A freeze landing between the gate's `true` and the shelf's call (milliseconds)
lets ONE shelf call through; 12.3's server answers it with the empty page (I5). The phone shows nothing for it (an empty page
renders nothing) and the next gate read removes everything. The CI test proves the steady state, not the race.

**QE7 — reversal and no toggle.** The section returns ONLY when the gate returns `true` again — i.e. the claim's freeze has
lifted (settled / denied_no_appeal / closed) AND the death report stops standing (an innocent finding — which by itself lifts no
freeze, G2) AND the member has something to show. No feature flag (`-538` QE21 A — `FLAG_DEFAULTS` and
`governance_boundary.yaml` unchanged), no env var, no admin override, no client setting: a source fence (AC8).

**QE8 — the data download. ANSWERED "No" (BigDev, 2026-12-02: the download should NOT keep listing the offer records after a
death report) ⇒ §0 re-run: it is the PANEL's ⇒ ROUTED as Q2 of the 2026-12-02 note (our reading B: leave out BOTH
`partnerOfferInterests` and `partnerOfferVisits` while the death report stands — one rule, [[feedback_withholding_must_be_uniform]]).**
Why §0 moves it: `-537` Q2 A (Trustee-ratified) set *"ONE rule for the app and the data download"* — *"your data download show[s]
only the dates you showed or withdrew it"*; leaving them out NARROWS that ruling, and the right of access is counsel's (Row 54
(b)). The export is staff-requested (admin session, data-rights permission, step-up) and has NO death check today (only erasure
refuses on a death report). ⭐ **This story does NOT change the download** — building the narrowing before the ruling would write
a rule AHEAD of its authority ([[feedback_record_unattested_no_backfill]], [[feedback_supersede_never_reinterpret]]). If Q2 is
ruled B, the build is a follow-up with its own row (KD-1). Also unchanged here: the staff list of interests withdrawn after
sending (staff surface), the 12.5 transport's own cancels (K-7 — 12.5's, already built on P4 / P5).

**QE9 — the philosophy is documented** in two places only: (1) a dated, additive annotation under architecture §4.15 "Actor
adaptation (authority section)", beside its "Surface composition" sub-bullet (*"Module Shelf suppression in frozen-account
states for member-class"*) — the epic's sentence *"the Trust does not market to grieving families; absence is the architectural
commitment, not cosmetic concealment"* plus the mechanism in one line: one member read decides whether the offers section
exists; the server refusal stays the authority; (2) the header comment of `useOfferSection.ts` — ⚠ written WITHOUT the word
"report" (say "death-reported"; the microcopy gate scans comments — G19, TR14). No ADR (the boundary is an architecture
property, not a cloud control — [[feedback_architecture_vs_adr_boundary]]).

**QE10 — the API route's shape.** `GET /api/v1/member/home-sections` in `member-home/routes.ts`, the `lock-in-status` shape:
`requireMemberSession`, `schema: { response: { 200: MemberHomeSectionsResponse } }`, tag `member-home`, NO OpenAPI entry (`-509`
precedent). Three things `member-home` does NOT have today (G10) and this route adds: `logLevel: 'warn'` (a member id beside
"offers" at `info` is a member↔marketing pairing in logs — 12.3 QE13's rule); `Cache-Control: private, no-store` set in the
handler; the per-member `read` rate limit copied from `modules-shelf/routes.ts` (`{ max: deps.config.readRateMax, timeWindow:
'1 minute', keyGenerator: perMemberKey, hook: 'preHandler' }`, imports from `../../plugins/rate-limit/index.js`). Runs in a
member scope transaction (RLS — TR9) via `openScopeTx` / `closeScopeTx`, as the module's two handlers already do inline,
calling `marketplace.readOfferSectionPresence(s.tx, s.client, …)`. ⚠ **The key set is FROZEN.** The client parses with the
`.strict()` schema, so a key added later makes every installed app's parse THROW → `'no_answer'` → the offers section hidden for
good on old installs (the warning `contracts/src/members/identity-check-notice.ts` already carries). The contract file's header
says: *a new home section is a NEW endpoint, never a new key on this one.*

**QE11 — the domain export is NOT added to the partner-boundary allow-list.** Read at the pin: partner-boundary rule (c)
judges only the four `TRANSPORT_FILES` (`scripts/partner-boundary-invariant/lib.ts`) and rule (b) only the `partner_reference`
names; `scripts/access-wrapper-invariants/` judges only exported async functions returning `…MemberValidityPayload`;
`marketplace-module-state-invariant` is write-only; no ESLint rule or reach fence restricts who imports `marketplace`;
`partner-boundary.spec.ts`'s URL regex does not match `home-sections`. ⇒ nothing trips; re-confirm at Task 5.1 by running them.

**QE12 — no Panel question about THIS story's build, no migration, no RBAC key; ONE new roster row, for the directory.** Recorded
so their absence is a decision, not an omission. The 2026-12-02 note's Q1 / Q2 are questions this story SURFACED (the directory;
the download), not questions its build waits on. Roster: **Row 63** `directory-after-death-report-ruled` (minted by `-543`,
varying `-542` items 11 and 12 by name) holds the directory's go-live on Q1; Row 17 (closed) carries a pointer to it; Row 54 (b)
a dated line for Q2; Q2 has no row (it holds no go-live).

## Invariants (I)

- **I1 — For a member with a standing stop, the phone makes NO call to any `/api/v1/member/offers…` route**, holds no
  `['offers', …]` query or mutation, and mounts no `OfferShelf`, `OfferCard`, `WithdrawInterest` or `(offers)` screen.
- **I2 — One standing rule.** The gate's stop is 12.3's `loadMemberAudienceContext` / `readMemberStandingP2toP5`, called, never
  copied; no overlay or death-report SQL outside `overlay.ts` / `death-report.ts`.
- **I3 — Absent means absent.** No heading, no empty state, no "unavailable" / "coming soon" text, no partner name, no layout
  spacer that exists only for the shelf — `null`.
- **I4 — The gate is never persisted and never outlives the session** (QE5).
- **I5 — The server stays the authority.** The seven `modules-shelf` routes and their refusals are unchanged (G6); the gate is an
  addition in front of them, never a replacement.
- **I6 — Settlement does NOT bring the section back** (`-486` R4 A); only the freeze lifted AND the death report ceasing to
  stand does (QE7).
- **I7 — No toggle bypasses it** (QE7).
- **I8 — The gate route never pairs a member with an offer in a log line at `info`** and returns no module data (one boolean).

## Acceptance Criteria

1. **AC1 — the domain predicate (QE1, QE2).** Live-DB spec in `packages/domain/tests/integration/marketplace/` (beside 12.3's
   shelf specs; reuse their seeding helpers): with one active, in-audience offer in the Pariwar —
   - a member with no claim → `true`; the same member with no offer and no interest → `false` (QE1 B); with no offerable offer but
     one interest on an ended offer → `true`;
   - a member with `claim.intake_initiated` naming them (account frozen) → `false`;
   - the same after `claim.settled` (overlay LIFTED, death report still standing) → `false` — and after `claim.denied_no_appeal`,
     and after `claim.closed` → `false` (I6; each asserted with `getMemberAccountOverlay(...).accountFrozen === false` in the same
     test, so the leg proves the overlay lifted and the gate still held);
   - an innocent finding through `recordFraudFinding` on a CLOSABLE claim → `true` (one transaction writes the finding and
     `claim.closed` — G2; assert `accountFrozen === false` beside it); an innocent finding on an `approved` claim (not closed by
     the finding) → `false` (frozen, P4 — assert `accountFrozen === true` beside it); `claim.settled` then an innocent finding →
     `true`; a guilty finding → `false` (also after settlement — sticky);
   - `withdrawn`, `anonymized`, `terminated` members → `false`; a `suspended` member → `true` (12.3 allows suspended);
   - a member of another Pariwar → `false` (RLS + `member_not_in_pariwar`).
   Fixtures seed events and rows the way 12.3's AC3 legs do — never an `ALTER` on a shared table
   ([[project_test_only_ddl_use_pg_temp_clone]]); timestamps from the DB ([[project_db_clock_ordering_tests_tie]]).
2. **AC2 — the route (QE10).** API integration spec: `GET /api/v1/member/home-sections` → `200 { offers: true }` for the control
   member and `200 { offers: false }` for the frozen, the settled-but-reported, and the nothing-to-show member — the three `false`
   bodies BYTE-EQUAL (QE1 B). `Cache-Control: private, no-store` on every 200 answer [2026-12-02, code review P5: the header is set in the handler (QE10), so the 401 from the session guard and the 429 from the rate limit — neither carries member data — do not carry it; the spec asserts the four 200 bodies]. Over the
   rate limit → 429 (the `read` limit, QE10). No session → 401, AND a new assertion in `login-wall.spec.ts` that
   `GET /api/v1/member/home-sections` is in `getCollectedRoutes(app)`, carries `MEMBER_SESSION_GUARD` and is NOT in
   `PUBLIC_ALLOWLIST` (the walk picks it up automatically — assert it is there, not merely that the walk passes). Contract
   test pins the response key set to exactly `{ offers }` (`.strict()`); the contract header carries QE10's frozen-key rule.
3. **AC3 — the stopped path reads no offer data.** In the DOMAIN spec (AC1's file): for a frozen member,
   `readOfferSectionPresence` issues NO query naming a `marketplace_` table — `vi.spyOn(client, 'query')` on the scoped test
   client with `bindScopedDb(client)` (drizzle calls `client.query`, so the spy sees drizzle and raw SQL; precedent: the
   `sqlTexts(spy)` helper in `packages/domain/tests/integration/member/identity-check-notice.spec.ts`) — and assert none matches
   `/marketplace_/`, with a positive control that the SAME spy sees `marketplace_` queries for the control member. (Not at API
   level: each request's client comes from `deps.pool.connect()`.)
4. **AC4 — logs (I8).** At `info`, a request for the gate logs neither the member id beside an offers word nor any module id;
   mirror 12.3 AC8's capture (`apps/api/tests/integration/member-offers.spec.ts`: `createTestApp({ logStream })`) with its
   POSITIVE control first (a route with no `logLevel` logs its URL at `info`), then a forced 500 logs neither id.
5. **AC5 — mobile: structural absence (the epic's CI test; QE3, I1, I3).** A jsdom render test (`offer-section-render.test.ts`,
   the `offer-shelf-render.test.ts` template), with `lib/offers-api` fully mocked (EVERY method a `vi.fn`) and the gate mocked
   through `lib/member-api` (`memberAuth.memberHomeSections`):
   - gate `{ offers: false }` → the rendered `<OfferSection />` container is EMPTY (`toBeEmptyDOMElement()`), `offer-shelf` testID
     absent, and **every** `offersApi` method has zero calls — asserted after flushing timers and after a simulated focus and an
     `AppState 'active'` event;
   - the same with the gate loading (a NEVER-resolving promise — TR6), erroring (500), timing out (the mock throws
     `KnownPeopleReadTimeout`, or the real `withReadTimeout` under fake timers — the template's mock is a passthrough, G18), and
     answering a body that fails the schema;
   - over the WHOLE home render (`app/(tabs)/index.tsx` with its other widgets mocked — the epic: *"no partner branding appears
     anywhere on the surface"*): no text of ANY `marketplace` catalog key (en and hi — iterate the catalog, SKIPPING `$comment.*`
     keys, interpolating `{partner}` with a sentinel name and `{date}` with a sentinel date — G19) and no seeded partner name;
   - `queryClient.getQueryCache().findAll({ queryKey: ['offers'] })` is empty and `getMutationCache().getAll()` holds no offers
     mutation;
   - gate `{ offers: true }` → `OfferShelf` mounts and the shelf call happens AFTER the gate resolved (call order asserted).
6. **AC6 — mobile: the flip (QE3 items 2, 3, 5; QE6).** Start `'present'` with cards rendered → foreground (`AppState 'active'`)
   → the gate now answers `false` → in that tick the cards are gone (assert in the same tick —
   [[project_query_gctime_blinds_removal_tests]]), the `['offers']` cache is empty, and the shelf method receives NO further call
   (count before == count after). `'present'` → a FAILED re-read (`'no_answer'`) → `false`: the cache is cleared on the `false`
   (the clear is keyed on every definite `'absent'`, not on a transition). And the reverse: `'absent'` → gate `true` → the shelf
   mounts and reads EXACTLY once (the mount fetch; the `dataUpdatedAt` effect skips its first value). A shelf refetch on
   foreground happens only after the gate's refetch (order asserted). `'present'` → `'no_answer'` → `'present'`: `card_shown` is
   NOT sent again for cards already counted (the `shown` set lives in `OfferSection` — QE3 item 5). While `'present'`, a 5xx
   re-read is NOT retried (call count) and the section goes on the first failure.
7. **AC7 — mobile: the route group (QE3 item 4, QE4).** Rendering `app/(offers)/_layout.tsx` (an `expo-router` mock whose `Stack`
   renders its children and whose `router.dismissTo` / `router.replace` are spies — G18) with the gate `false` → `null`, no
   `Stack`, and `router.dismissTo('/')` called once [2026-12-02, code review P3 — SHIPS `'/(tabs)'`: `'/'` resolved to `(claim)/index` on the device (Dev Agent Record, device pass; varied by name in Decision `-545`); read every `dismissTo('/')` in this AC as `dismissTo('/(tabs)')`]; never answered + loading → `null` and no navigation; never answered + error
   → `null` and `dismissTo('/')`; `true` → the `Stack` with the three titles unchanged; `true` then a FAILED re-read → the `Stack`
   stays (no navigation) and the offers mutation cache is intact (a pending interest mutation survives); `true` then `false` →
   `dismissTo('/')` and the offers cache cleared. For each of the three screens, a deep-link render under the gated layout with
   the gate `false` makes zero `offersApi` calls. AC5's home legs also cover: a failed re-read after `true` renders `null` at home
   WITHOUT calling `clearOffersCache` (spy). [2026-12-02, code review P2 / P9 / P10: the layout legs also cover — NOT focused + a definite no: `null`, no `dismissTo`, no clear, and the leave and the clear fire once the group is focused; NOT focused + `true`: the Stack stays, nothing fires; a deferred leave that recovers to `true` before refocus fires nothing; leave → `true` → leave leaves a second time (the latch is per leave, not per mount).]
8. **AC8 — fences (I2, I4, I7).** Extend `tests/unit/offer-shelf-sources.test.ts`:
   - `OFFER_FILES` (a `readdirSync` of `components/offer-shelf/`) picks up `useOfferSection.ts` and `OfferSection.tsx`
     automatically — assert both names are IN it (so the forbidden-word and colour-literal checks provably cover them; a file
     placed in `lib/` would escape — keep every gate file in `components/offer-shelf/`);
   - the P5 pin INVERTED: `useOfferShelfQuery` contains NO `useFocusEffect` and NO `AppState`; `useOfferSection.ts` contains
     both (and `cancelRefetch: false`);
   - the home pin: `<OfferSection />` exactly once between `<RenewalStatusWidget />` and `<LifeEventsEntry />`, nothing else
     between; `<OfferShelf` appears NOWHERE in `app/` (it is mounted only inside `OfferSection.tsx`) — a first-occurrence pin
     plus an exactly-once pin ([[project_source_pin_first_occurrence_comment_trap]]); the renewal tag stays exactly once
     UNSTRIPPED (TR38 of 12.3);
   - the four-site pin gains `clearHomeSectionsCache` at all four sites, `signOut` included;
   - never persisted: `dehydrate` with the app's real filter drops the gate query (G15);
   - no `prefetchQuery` / `prefetchInfiniteQuery` / `ensureQueryData` / `ensureInfiniteQueryData` / `setQueryData` in any offer
     file or the gate;
   - no flag / env read in the gate files (`useFlag`, `FLAG_`, `process.env`, `EXPO_PUBLIC_`) (QE7);
   - the `(offers)` layout imports the gate hook, and NO file under `apps/mobile/app` contains `<Redirect` (QE3 item 4);
   - the gate's client method is NOT on `offersApi` (`lib/offers-api.ts` does not contain `home-sections`).
   And `joining-fee-home-card.test.ts` passes unchanged. API side: `apps/api/tests/unit/modules-shelf.test.ts`'s forbidden-token
   scan (`scope_filter`, `valid_from`, `FROM marketplace_`, …) is extended to `apps/api/src/modules/member-home/` (G9) — the gate
   handler holds no offer rule of its own.
9. **AC9 — device pass (Pixel_9 AVD, Hindi; [[feedback_run_emulator_pass_without_asking]]).** Two members on the seeded API: a
   control with one offer (the section shows) and a member with a seeded `claim.intake_initiated` (frozen). Through a logging
   proxy: the frozen member's home shows no offers section and the proxy log holds the gate call and NO `/member/offers` request
   across launch, home focus, background → foreground; `adb shell am start -d '<scheme>://offer-interests'` (the BUILD's scheme —
   `twtp05` only on the prototype identity, G13), both with the app running AND from a cold start, and an
   `offer/<id>/interest` link, each lands on Home with no offer request, ONE Home only (system Back from it leaves the app — no
   second Home underneath); then settle the claim (seed `claim.settled`) → still absent (R4 A); then record an innocent finding
   (the staff path, `recordFraudFinding`) → the section returns on the next foreground. (A second frozen member: an innocent
   finding on the OPEN claim — the same path closes it — → the section returns.) TalkBack on: the home reading order has no offers heading or card for the frozen member. Record per screen
   ([[project_installed_debug_apk_cannot_reach_metro]] for rebuild traps). ⚠ The leave-while-open path (TR12): open the interest
   form as the control — once idle and once with a submit held on an unknown outcome (a fault proxy holding the request) —
   freeze the member server-side, foreground → the screen leaves without a crash (Fabric native-stack unmount), to ONE Home.
10. **AC10 — the philosophy is documented (QE9).** The §4.15 annotation exists, dated, additive (the original text unchanged);
    the gate's header comment states it.
11. **AC11 — records (Task 0.4 / Task 6).** The author-commit decision exists and was committed ALONE before code; the dated lines
    in Task 0.4 exist; at `done` only: Row 62 (b), Row 54 (i), Row 55 note (1) dated lines; `deferred-work.md` "Closed by" lines
    for 12.1 C4, 12.1 C9 (its client half — *"12.4 keeps the client's structural absence"*), 12.3 KC-1, 12.5b KB-4 and 12.5 K-7
    written only at `done` ([[feedback_closure_language_precision]]; merge ≠ go-live —
    [[project_not_in_production_merge_is_not_golive]]).

## Tasks / Subtasks

- [x] **Task 0 — governance FIRST (no code before 0.3)**
  - [x] 0.1 `git fetch origin`; `git diff --name-only 343b63d0..origin/main -- packages apps scripts`; re-locate G1–G20 by
        function; re-grep the NUMBERS on every ref and worktree ([[feedback_check_story_branches_before_analysis]]). Re-confirm
        G3 (the three producers) and the directory trace (REACHABLE, above) by function — if either moved, record what changed.
  - [x] 0.2 ANSWERED 2026-12-02 (BigDev, verbatim: *"QE1 Yes, QE8 No, KD-3 send it to panel"*): QE1 B; QE8 "No" ⇒ §0 ⇒
        routed (Q2); KD-3 routed (Q1); the rest accepted as proposed. The routing note is WRITTEN
        (`trustee-panel-routing-note-2026-12-02-12-4-after-a-death-report.md`), NOT SENT — BigDev sends it; record the sending
        in words when it happens ([[feedback_shown_to_panel_means_sent]]). Do NOT build anything for Q1 or Q2.
  - [x] 0.3 DONE 2026-12-02 — `-542` committed ALONE as `04d7a198`; the note as `24c7a713`. Write the author-commit `2026-12-02-542` (or the next free number) in `.decision-log.md` (newest first; anchor the
        insert on `^### Decision` — [[project_decision_log_writes_user_inserted]]): QE1–QE12 as answered; the `-147` cl.3
        re-examination (quote it as written above, with the trace result and BigDev's KD-3 answer); the epic AC reversal clause
        VARIED by `-486` R4 A (and `-484` Q7 A for sending) and the UX spec's enforced rule, by name; the reversal needs the freeze
        lifted AND the report released (G2, QE7); the two QE2 variances (`getMemberAccountOverlay` → set twin; Story 3.1's AC —
        the gate also stops on P5); the two ROUTED questions (Q1 directory, Q2 download — the note's path, WRITTEN, NOT SENT;
        nothing built for either); **Supersessions: NONE**; Not covered: KD-1..KD-4. Commit it ALONE; then commit the routing
        note (its own commit, after `-542`).
  - [x] 0.3b DONE — v1.3 records `04d7a198` (`-542`) and `24c7a713` (the note). (The QE conditionals were removed at v1.2.)
  - [x] 0.4 DONE 2026-12-02 (WRITTEN, not committed) — every line additive (`git diff --numstat`: 0 deletions in `epics.md`,
        `deferred-work.md`, the roster). ⚠ FOUND while writing the Row 17 line: **no OPEN roster row gates the directory's
        go-live.** Row 17 (the only directory row) is `closed` (`-155`), so its dated line is a POINTER that holds nothing — less
        than `-542` item 12 and the note's "What is at stake" say (*"it does not go live with Q1 unruled"*; *"we will add your
        answer as a condition on its go-live row"*). RESOLVED 2026-12-02 (BigDev: *"1, mint the row, then commit the records"*):
        Decision `-543` (author-commit, committed ALONE as `6b675831`) mints **Row 63** `directory-after-death-report-ruled` and
        varies `-542` items 11 / 12 by name; the note needs no correction (its promise is now true). Records, as specified:
        - `epics.md` under Story 12.4: a dated line after the K-12 blockquote — *"Whether Q7 A reaches the second route"* is
          RULED: `-486` R4 A (Trustee-ratified, 2026-11-22); the note above is kept as written.
        - `deferred-work.md` 12.1 C4: a dated line — the P5 question (routing note `2026-11-21-12-5-partner-lead-data` Q7) was
          RULED `-484` Q7 A; the `-147` cl.3 re-examination is recorded in `-542` (routing not necessary).
        - `deferred-work.md` 12.1 C9, 12.3 KC-1, 12.5b KB-4, 12.5 K-7: "owner 12.4, BUILDING (`-542`)".
        - `deferred-work.md` 12.3-W11: a dated line — its trigger ("the next change to the shelf's refetch") FIRED at 12.4;
          the move to the gate keeps `cancelRefetch: false`, so the behaviour is unchanged; re-deferred, still LOW (QE3 item 2).
        - `deferred-work.md` 12.3-W1: a dated line — the 12.4 gate inherits the batch cap (an empty capped first page answers
          `false`; nothing changes on screen); W1's fix fixes both (QE2).
        - `epics.md` under Story 3.1's `account-frozen` overlay AC: a dated line — 12.4's gate also stops on the standing death
          report (P5) beyond the overlay, per `-486` R4 A; recorded in `-542` (the AC kept as written).
        - `deferred-work.md`, a section "Deferred from: story 12-4-…": KD-1 (→ Q2), KD-2, KD-3 (→ Q1), KD-4, each with its
          trigger; and a dated line on 12.3's export item for `partnerOfferInterests` (if one exists) pointing at Q2.
        - Roster Row 17 (`directory-kill-switch-admin-ui`): a dated POINTER — the 2026-12-02 note's Q1 (does a member whose
          death is reported come back onto the directory once the claim is closed?) is OPEN; it does NOT reopen the row (see the
          finding above). Roster Row 54 (b): a dated line — counsel's right-of-access question now also covers Q2 (leaving the offer
          records out of a death-reported member's download); the counsel file is amended only when it is next opened, not
          here.
- [x] **Task 1 — domain (AC1, AC3)**
  - [x] 1.1 `readOfferSectionPresence` in `marketplace/shelf.ts` — one `listShelfModulesForMember(…, { limit: 1, logger })`
        call (`items.length > 0 || hasInterests`; `nextCursor` NOT counted — QE2); a stop returns before any module read. A
        quiet logger (QE2). Exported via `marketplace/index.ts` (it re-exports `shelf.js`).
  - [x] 1.2 Live-DB spec (AC1) and the query-capture leg (AC3). Every leg RED against a mutant (drop the stop check; swap P5
        for the overlay only — the settled leg must go red; drop P4 — the approved-claim innocent leg must go red; drop the
        interests half).
- [x] **Task 2 — contracts + API + client (AC2, AC4)**
  - [x] 2.1 `MemberHomeSectionsResponse` (`.strict()`, `{ offers: z.boolean() }`) in `packages/contracts/src/members/`, exported
        through `members/index.ts`; the file header carries QE10's frozen-key rule; contract key-set test. ⚠ contracts tests run
        outside tsc ([[project_contracts_tests_outside_tsc]]).
  - [x] 2.2 `member-home/routes.ts` + `handlers.ts`: the route per QE10 — `logLevel: 'warn'`, the per-member `read` rate limit
        (new imports), `Cache-Control: private, no-store`, `openScopeTx` / `closeScopeTx` as the module's handlers do. Do NOT
        touch `modules-shelf/` (G9).
  - [x] 2.3 `memberHomeSections(signal?)` in `createMemberAuthClient` beside `memberLockInStatus()` (`call(...)` takes the signal
        as its 8th argument); the phone reaches it through the existing `lib/member-api.ts` `memberAuth` — NOT through
        `offersApi`.
  - [x] 2.4 API integration spec (AC2, incl. the 429 and the login-wall membership assertion) + log capture (AC4); extend
        `modules-shelf.test.ts`'s token scan to `member-home/` (AC8).
- [x] **Task 3 — mobile gate (AC5, AC6, AC7)**
  - [x] 3.1 `components/offer-shelf/useOfferSection.ts` on the G20 template (`useIdentityCheckNoticeQuery`): the query (QE5
        options, `withReadTimeout`, G20's retry rule — QE4), mount / focus / foreground re-read (`cancelRefetch: false`),
        fail-closed mapping (`'present'` = `status === 'success' && data.offers` — QE4, TR13), the header comment (QE9 — no
        word "report", TR14). `clearHomeSectionsCache(client)` beside it (or in `components/offer-shelf/home-sections-cache.ts`
        — NOT in `lib/`, G19).
  - [x] 3.2 `OfferSection.tsx`: `null` unless `'present'`; on EVERY definite `'absent'` run `clearOffersCache` and reset the
        `shown` set (QE3 items 3, 5); hold the `shown` set and pass it to `OfferShelf`; expose the gate's `dataUpdatedAt` so the
        shelf refetches only after a fresh `'present'`, skipping the value current at the shelf's mount (QE3 item 2).
  - [x] 3.3 `useOfferQueries.ts`: remove `useOfferShelfQuery`'s `useFocusEffect` and `AppState` listener; refetch driven by the
        gate (QE3 item 2). Update its header comment (P5's reason kept, the mechanism moved) and `useShelfOffer`'s header (the
        home observer may now unmount — G12). `OfferShelf.tsx`: take the `shown` set as a prop.
  - [x] 3.4 `app/(tabs)/index.tsx`: `<OfferSection />` replaces `<OfferShelf />` (no comment quoting `<RenewalStatusWidget />` —
        TR38).
  - [x] 3.5 `app/(offers)/_layout.tsx`: the gate (QE3 item 4) — `null` + `router.dismissTo('/')` [2026-12-02, code review P3 — SHIPS `'/(tabs)'`: `'/'` resolved to `(claim)/index` on the device (Dev Agent Record, device pass; varied by name in Decision `-545`); read this call as `dismissTo('/(tabs)')`] from an effect, never
        `<Redirect>`; titles stay in the layout.
  - [x] 3.6 `lib/session-context.tsx`: `clearHomeSectionsCache(queryClient)` at the four sites.
  - [x] 3.7 Tests AC5–AC8. ⚠ INVERT or MOVE the two existing P5 tests that go red (G18: the source pin in
        `offer-shelf-sources.test.ts`, `describe('the shelf is read again (P5)')` in `offer-shelf-render.test.ts`) — their
        property now lives in the gate; update the existing home-mount pin; widen the `expo-router` and `withReadTimeout`
        mocks (G18). Every new leg RED against a mutant (render `<OfferShelf />` unconditionally; leave the shelf's focus
        listener in; drop the layout gate; drop one clear site; clear only on a transition; derive `'present'` from
        `data?.offers`; keep `shown` inside `OfferShelf`).
- [x] **Task 4 — the philosophy (AC10)** — architecture §4.15 dated annotation (QE9).
- [x] **Task 5 — verification**
  - [x] 5.1 Typecheck, eslint (per-package cwd — [[project_eslint_config_per_package_cwd]]), the microcopy gate (the
        `components/offer-shelf/*` glob covers the new files — G19; no copy is added by this story), mobile, API unit (the
        source fences live in the API unit suite — [[project_source_fence_lives_in_api_unit_suite]]), the partner-boundary and
        access-wrapper invariant scripts (QE11), API + domain live specs, and 12.3's server suppression legs.
  - [x] 5.2 `ci:local` on a FRESH container ([[project_live_db_test_gotchas]]).
  - [x] 5.3 The device pass (AC9), recorded per screen.
- [x] **Task 6 — landing records (at `done` only)** — AC11's dated lines and "Closed by" lines; sprint-status ledger entry. DONE 2026-12-02 at the landing (PR #366, `651f10e2` on `main`): roster Row 62 (b) MET, Row 54 (i) MET and a Row 55 note (1) dated line; `deferred-work.md` "Closed by" lines for 12.1 C4 (the module shelf only — the directory half is Story 12.4b's) and C9 (the CLIENT half only), 12.3 KC-1, 12.5b KB-4 and 12.5 K-7; the sprint-status ledger entry `2026-12-02o`.

## Dev Notes

### Current state (what this story changes, what must be preserved)

- **Changes:** one domain export; one member-home route + its contract and client method; the home slot's tag; the shelf hook's
  re-read trigger; the `(offers)` layout; four cache-clear sites; tests and fences; one architecture annotation.
- **Must be preserved:** all seven `modules-shelf` routes and their uniform refusals (I5); 12.3's server suppression legs (AC3 of
  12.3) — run them; the shelf's rendering for a living member, including "Show more", the interests link, `card_shown` once per
  card per load (12.3 TR27 — held across a gate blip by moving `shown` up, QE3 item 5), the withdraw flow, the R5 partner-page step, and the TalkBack fixes (12.3's `accessibilityState`,
  `useAnnounceOnChange`, the `beforeRemove` listener); `gcTime: 0` on every offer query; the four `clearOffersCache` sites.
- **12.3 review P5 is load-bearing:** a shelf read at launch once outlived a freeze because the home tab mounts once per process
  and the client never refetches on focus. Moving the re-read to the gate must keep that property — AC6's flip test is the proof.

### Traps (TR)

- **TR1 — `gcTime: 0` does not mean "never in memory".** A mounted observer keeps the data; only unmounting + gc removes it, so
  the flip test must assert removal in the same tick and the explicit `clearOffersCache` must run
  ([[project_query_gctime_blinds_removal_tests]]).
- **TR2 — v5 `refetch` ignores `enabled`** ([[project_tanstack_refetch_resets_pending_without_data]]; 12.3's header). A disabled
  shelf observer that calls `refetch` WILL hit the network — never call the shelf's `refetch` from the gate when the gate says
  `'absent'`. A refetch joins a hung fetch ([[project_tanstack_refetch_rejoins_hung_fetch]]).
- **TR3 — Expo Router navigation from a layout** ([[project_expo_router_guard_race]]; the Fabric pop crash,
  [[project_use_prevent_remove_fabric_pop_crash]]): do NOT use `<Redirect href="/" />` — in expo-router 55 it is a
  `router.replace` from a focus effect, which on the root Stack (`initialRouteName: '(tabs)'`) swaps `(offers)` for a SECOND
  `(tabs)` (G13). Render `null` (so the nested Stack unmounts in that render) and call `router.dismissTo('/')` [2026-12-02, code review P3 — SHIPS `'/(tabs)'`: `'/'` resolved to `(claim)/index` on the device (Dev Agent Record, device pass; varied by name in Decision `-545`); read this call as `dismissTo('/(tabs)')`] from an effect,
  falling back to the root guard's `router.replace` pattern only if a cold deep link leaves no Home to pop to. Keep the three
  titles in the layout. Prove on the device (AC9): no crash, ONE Home, Back leaves the app.
- **TR4 — the home-mount pin and TR38.** Swapping the tag breaks `offer-shelf-sources.test.ts`'s pin (update it); a comment
  quoting `<RenewalStatusWidget />` breaks `joining-fee-home-card.test.ts`. A comment quoting `<OfferSection />` retargets a
  first-occurrence pin ([[project_source_pin_first_occurrence_comment_trap]]).
- **TR5 — the persister.** For queries only `gcTime !== 0` decides dehydration (G15); `meta.persist` alone does nothing for a query.
- **TR6 — the instant mock hides the not-ready flip** ([[project_tanstack_instant_mock_hides_notready_flip]]): the loading leg must
  use a never-resolving promise, not a resolved mock.
- **TR7 — `vitest -t` with parentheses matches nothing and exits 0** ([[project_vitest_t_filter_regex_false_green]]).
- **TR8 — the clock.** Seed `claim.intake_initiated` / `claim.settled` with DB timestamps; the overlay reads `occurred_at <= at`
  and 12.3's reader uses `clock_timestamp()` — a JS `Date` can tie or lead ([[project_db_clock_ordering_tests_tie]]).
- **TR9 — RLS.** `listAccountFrozenMemberIds` fails without `app.pariwar_id`; run the gate inside the member scope transaction.
- **TR10 — the fresh-closure trap** for any `t` used in a memo dependency ([[project_uset_fresh_closure_memo_trap]]) — this
  story adds no copy, but the layout already uses `useMarketplaceT()`.
- **TR11 — a killed `ci:local` leaves a dirty container** — rebuild ([[project_live_db_test_gotchas]]).
- **TR12 — the interest form's `beforeRemove` hold is BYPASSED by a definite `'absent'`, by construction.** 12.3's form
  (`interest.tsx`) calls `preventDefault` only while `lockedRef.current` is true (`submit.isPending || (outcome === 'unknown' &&
  held)`; `held` set only on a `CallTimeoutError`). `beforeRemove` is emitted only while a MOUNTED navigator dispatches an action;
  when the layout renders `null` instead of the `Stack`, the nested Stack and the form unmount by React render and their listener
  registration is cleaned up BEFORE `dismissTo` runs — so the hold never fires and NO "yield" ref is needed. On `'no_answer'` the
  layout keeps the `Stack` (QE4), so the hold still works there. What remains to prove on the device (AC9; jsdom cannot show a
  native-stack unmount — [[project_jsdom_disabled_button_keeps_focus]]'s lesson): no Fabric crash when the native stack unmounts
  mid-screen, ONE Home after leaving, and a held submit's mutation unmounted then cleared without a crash.
- **TR14 — the microcopy gate reads comments.** `\breport\b` (case-insensitive) fails on any line of a file under
  `components/offer-shelf/` or `app/(offers)/` — including a header comment saying "death report". Write "death-reported"; also
  "receipt" / "invoice" ([[project_microcopy_gate_scans_admin_code]] is the admin twin of the same rule) (G19).
- **TR15 — a double shelf read at mount.** `OfferShelf`'s mount fetch (`staleTime: 0`) plus a `dataUpdatedAt` effect that fires on
  its first value would read twice; the effect skips the value current at mount (QE3 item 2; AC6 "exactly once").
- **TR13 — v5 keeps `data` after a failed refetch** (status `error`, data retained). Derive `'present'` from "the LATEST fetch
  succeeded with `true`", not from `data?.offers === true`, or a failed re-read keeps the shelf mounting and refetching.

### Carried to other owners (KD) — record at Task 0.4

- **KD-1 → the Panel's Q2 (2026-12-02 note) — the data download's offer records after a death report** (QE8): unchanged here.
  Trigger: Q2 ruled (B ⇒ a follow-up leaves `partnerOfferInterests` AND `partnerOfferVisits` out while the death report stands —
  it needs a ROW and an owner story at that ruling; A ⇒ discharged), or counsel's answer (Row 54 (b)).
  - 2026-12-02 — RULED Q2 — B (`-544`): the download leaves out both offer sections while the death report stands. NOT built by this story; owner: Story 12.4b (row `12-4b-after-a-death-report-directory-and-download`).
- **KD-2 → no owner — the `module_new` push** (G13): no emitter exists; the FIRST emitter must check `readOfferSectionPresence`
  (and the dispatcher's frozen-account suppression, architecture §3.4). Trigger: any story that emits `module_new`.
- **KD-3 → the Panel's Q1 (2026-12-02 note) — the directory after a death claim is closed** (traced REACHABLE). Not built
  here. Trigger: Q1 ruled (B or C ⇒ a change to `NOT_DECEASED` and the `directory-read.spec.ts` "reappears" leg — a ROW and an
  owner story; A ⇒ discharged). The directory's go-live waits on it: roster **Row 63** (`-543`); Row 17 stays closed and points
  to it.
  - 2026-12-02 — RULED Q1 — B (`-544`): off the directory while the death report stands. NOT built by this story; owner: Story 12.4b (row `12-4b-after-a-death-report-directory-and-download`) (roster Row 63 (b)).
- **KD-4 → no owner — cached push surfaces on a frozen account.** Architecture §4.5: *"locally queued or cached push surfaces are
  cleared on next open for accounts in frozen states"*. Nothing builds it and no item carries it (KD-2 covers only `module_new`).
  Observed, not this story's (no offer push exists to clear). Trigger: the first story that queues or caches a push surface on
  the phone.

### Testing standards

Live-DB specs on a fresh `postgres:16.16` container, never the shell's `:5432` ([[project_prepush_hook_inherits_5432]]); every new
leg RED-first against a mutant of its fix; assertions about time in SQL; refusal legs assert the reason AND a control
([[feedback_assertion_after_savepoint_rollback_is_vacuous]]). Mobile: vitest + jsdom per file, `@testing-library/react`, a real
`QueryClient`. A jsdom pass is not a device pass — AC9 is owed.

### Project Structure Notes

- New: `apps/mobile/components/offer-shelf/{useOfferSection.ts,OfferSection.tsx}` (+ optional `home-sections-cache.ts`, same
  directory), `apps/mobile/tests/unit/offer-section-render.test.ts`, `packages/contracts/src/members/home-sections.ts` (or beside
  `lock-in.ts`), the domain + API specs.
- Updated: `packages/domain/src/marketplace/shelf.ts`, `packages/contracts/src/members/index.ts`,
  `packages/api-client/src/index.ts` (`createMemberAuthClient`), `apps/api/src/modules/member-home/{routes,handlers}.ts`,
  `apps/api/tests/integration/login-wall.spec.ts`, `apps/api/tests/unit/modules-shelf.test.ts` (token scan widened),
  `apps/mobile/components/offer-shelf/{useOfferQueries.ts,OfferShelf.tsx}`, `apps/mobile/app/(tabs)/index.tsx`,
  `apps/mobile/app/(offers)/_layout.tsx`, `apps/mobile/lib/session-context.tsx`,
  `apps/mobile/tests/unit/{offer-shelf-sources,offer-shelf-render}.test.ts` (the P5 tests inverted / moved),
  `_bmad-output/planning-artifacts/architecture.md` (§4.15 annotation).
- Variances (recorded in the author-commit): the epic's reversal clause (R4 A / Q7 A and the UX spec's rule govern; the freeze
  lifted AND the report released); `getMemberAccountOverlay` reached through its set twin (QE2); Story 3.1's AC — the gate also
  stops on P5 (QE2); the epic's event name `claim.intake.initiated` is `claim.intake_initiated` in code.

### References

- `_bmad-output/planning-artifacts/epics.md` — Epic 12 header; Story 12.4 (AC + the 12.1 / 12.5 / K-12 notes); Story 3.1's
  `account-frozen` overlay AC; FR-65; UX-DR1.
- `_bmad-output/planning-artifacts/ux-design-specification.md` — "Module Shelf grief-context exclusion (enforced rule)".
- `_bmad-output/planning-artifacts/architecture.md` — §4.15 "Actor adaptation (authority section)" (its "Surface composition"
  sub-bullet); §3.4 "Lifecycle-driven dispatch suppression"; §4.5 (cached push surfaces — KD-4).
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-21-12-5-partner-lead-data.md` (Q7) and
  `…-2026-11-21-12-5b-partner-form-route.md` (R4) — RULED.
- `.decision-log.md` — `-146`, `-147`, `-233`, `-292`, `-427`, `-429`, `-438`, `-483`, `-484`, `-485`, `-486`, `-489`, `-538`.
- `_bmad-output/implementation-artifacts/12-3-member-module-shelf-eligibility-filter-scope-filter.md` — G20, G21, QE6, QE7,
  QE22, QE24, KC-1, TR15–TR38, the Dev Agent Record (device-pass defects).
- `_bmad-output/implementation-artifacts/deferred-work.md` — 12.1 C4 / C9; 12.3 KC-1, W1, W11; 12.5 K-7; 12.5b KB-4.
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 54, 55, 62.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`) — `bmad-dev-story 12.4`, 2026-12-02, in the story's own worktree.

### Debug Log References

- **2026-12-02 — Task 0.1 re-run.** `git fetch origin`: `origin/main` is still `343b63d0` (the pin); `git diff 343b63d0..HEAD -- packages
  apps scripts` is EMPTY, so every G fact derived at the pin holds unchanged. Re-located by function: `isDeathReportStanding`
  (`claim/death-report.ts`), `ACCOUNT_FREEZE_EVENT_TYPE` / `ACCOUNT_UNFREEZE_EVENT_TYPES` / `getMemberAccountOverlay` /
  `listAccountFrozenMemberIds` (`member/overlay.ts`), the `claim.intake_initiated` producers (two emits in `claim/icp.ts` —
  `tryConverge` and `overrideIntakeAttempt` — both through `projectClaimState`), `NOT_DECEASED` (`member/directory-read.ts`) and the
  "a SETTLED claim releases the freeze — the member reappears" leg (`directory-read.spec.ts`). Numbers: decisions newest `-544` (this
  branch; `-541` on main), migrations newest `0227` (none added), ledger next `2026-12-02j`.
- **Live DB.** A fresh `postgres:16.16-alpine` (`twt-pg-124`, :5461, DB `twt_dev`), migrated (227); the worktree needed `pnpm install
  --frozen-lockfile` first (no `node_modules`).
- **Mutants (every one RED, sources restored and byte-compared after):**
  - domain (AC1 / AC3 spec, 6 legs): drop the stop check in `loadMemberAudienceContext` → 5 red; drop P5 (`isDeathReportStanding`) → the
    settled / denied_no_appeal / closed leg red; drop P4 (`listAccountFrozenMemberIds`) → the approved-claim innocent leg red; drop the
    interests half → the ended-offer-interest leg red.
  - contract: drop `.strict()` → the key-set leg red.
  - API (route spec + login wall): no `logLevel` → AC4 red; no rate limit → the 429 leg red; no session guard → 5 red (incl. the
    login-wall walk and the new membership leg); no `Cache-Control` → AC2 red; no error mapping → AC4's forced-500 leg red. The
    widened I2 token fence: forbidden tokens appended to `member-home/handlers.ts` → 3 red.
  - mobile (`offer-section-render` + `offer-shelf-render` + `offer-shelf-sources`, 138 legs): `<OfferShelf />` unconditional → 17 red;
    the shelf's focus / AppState listener left in → 4; the layout gate dropped → 8; the sign-out `clearHomeSectionsCache` dropped → 1;
    clear only on a present → absent transition → 2; `'present'` from `data` alone → 3; `shown` kept inside `OfferShelf` → 1; retry
    while `'present'` → 3; the shelf's `ready` guard dropped → 2; the skip-at-mount dropped → 1; the layout leaving on ANY error → 1;
    `router.replace` for `dismissTo` → 8; clear on `'no_answer'` too → 2.
- **Test-harness facts found (recorded, not story defects):** TanStack notifies observers on a `setTimeout(0)`, so a microtask-only
  `act` never lands an answer — the new render test's `flush()` advances macrotasks; an IDLE `gcTime: 0` mutation is gc-removed on its
  own, so "a pending interest survives" uses a really PENDING mutation (`execute` on a never-settling `mutationFn`) — which also makes
  its removal proof of the explicit `clearOffersCache`, not of gc (TR1). The home tab imports widgets by the bare `components/…` path,
  which vitest could not resolve (no test rendered the home tab before): `apps/mobile/vitest.config.ts` gains ONE alias (`^components/`
  only) so AC5 can render the whole home screen.
- **Microcopy gate:** first run flagged a COMMENT in `OfferSection.tsx` ("not counted" — the tone rule); reworded ("never counted
  twice"); re-run clean. `access-wrapper`, `marketplace-module-state` and `partner-boundary` checks pass (QE11 — nothing tripped).
  `turbo typecheck lint` for domain, contracts, api-client, api, mobile: 36/36.
- **Task 5.2 — `ci:local` on a FRESH container** (`postgres:16.16-alpine`, :5461, recreated and migrated just before): **40/41** —
  every job green incl. `integration-tests`, EXCEPT `test (unit)`: (1) `offer-section-render.test.ts` threw an UNCAUGHT `[i18n] missing
  interpolation param 'partner'` — my own defect: the deep-link control leg answered the interest-form read with a generic body, so under
  load the form rendered with no partner name (locally the read landed after the test ended); FIXED — the control holds every offer
  read open (the screens mount and ask, render no answer); 3/3 clean runs after. (2) `wa-signup-step-render.test.ts` (an untouched file)
  — one iOS announce leg red under load; 80/80 alone. Turbo stopped the other packages' unit tasks when mobile failed, so the WHOLE
  job command was re-run (`env -u DATABASE_URL pnpm turbo run test --concurrency=4 --force`) after the fix: **37/37 tasks green**
  (mobile 148 files / 3,059 tests). Recorded as a red run followed by a green re-run of that one job, not as one green run.
- **Task 5.3 — device pass, 2026-12-02 (AC9).** Pixel_9 AVD; a dev client BUILT from this worktree (`expo prebuild` + `run:android
  --no-bundler`, installed 13:11); Metro from this worktree, the served bundle grepped for `memberHomeSections`, `home-sections-cache`,
  `gateAtMount` and the layout's exit call before the legs that depended on them; the dev API on its OWN fresh container (:5462, not the
  CI one) behind a throwaway logging / fault proxy on :3000; app language हिन्दी. Seeded by an untracked `apps/api/device-seed-12-4.local.ts`
  through the real `authorModule` / `activateModule`, `projectClaimState` and the staff `recordFraudFinding` (deleted after, with the
  copied `.env` files): one `partner_form` offer (LIC), one `trust_sends` offer, members A and B with OPEN claims (verifier_review), a
  control. Real OTP sign-in. curl first: control `{"offers":true}`, A `{"offers":false}`, both `private, no-store`.
  - **Home, frozen A** — the fee card, then "जीवन की घटनाएँ": NO offers section. Proxy: the gate (`home-sections`) and NO
    `/member/offers` request across launch, background → foreground, and a tab switch back (home focus) — each re-read the gate only.
  - ⚠ **DEFECT FOUND AND FIXED — the layout's exit route.** The deep links `twtp05://offer-interests` and `…/offer/<id>/interest` made no
    offer request, but the app landed on the `(claim)` proxy screen ("क्या आप सदस्य A के परिजन हैं?…"), not Home: `router.dismissTo('/')`
    — the story's QE3 item 4 / TR3 spelling — is AMBIGUOUS in expo-router (eleven route groups have an `index`) and resolved to
    `(claim)/index`. The app's other "go home" calls name `'/(tabs)'`. FIXED: `router.dismissTo('/(tabs)')` (header comment says why);
    the render legs and the sources fence now require `'/(tabs)'` and forbid `'/'` (mutant `'/'` → 8 legs RED). Metro's watcher missed
    the edit (the bundle still held the old line) — restarted with `-c`, re-grepped (new line 2, old 0), and every later leg ran on it.
    (After that relaunch the dev client first showed the `(claim)` screen left on the stack by the old bundle; Back → Home.)
  - **Deep links on the fixed bundle, frozen A** — `offer-interests` and `offer/<id>/interest` with the app RUNNING: each lands on Home,
    zero `/member/offers` requests; system Back from Home leaves the app (launcher on top) ⇒ ONE Home. COLD start (`am force-stop`, then
    the link): each lands on Home, the gate read twice (home + the group layout), zero offer requests, Back leaves the app ⇒ ONE Home.
  - **Settled (R4 A)** — `claim.settled` seeded on A's claim (DB `settled`), foreground: still NO section, gate only.
  - **Innocent finding after settlement** — the staff path on A's settled claim, next foreground: the section RETURNS ("सदस्यों के लिए
    ऑफ़र", both LIC cards); proxy order: `home-sections`, then `offers?limit=10`, then one `counts` (card_shown).
  - **Leave-while-open, idle (TR12)** — A opens the interest form (title from the group layout), A is frozen server-side (a new open
    claim), foreground: the form LEAVES to Home, the section gone, no crash (logcat: no FATAL / ScreenStackFragment / SIGSEGV), Back
    leaves the app ⇒ ONE Home.
  - **Innocent finding on an OPEN claim** — the staff path on A's new verifier_review claim: DB `closed` in the same transaction; next
    foreground the section RETURNS. (Repeated for member B below.)
  - **Leave-while-open, submit HELD on an unknown outcome** — Hindi picked, the proxy HOLDS `POST …/interest`, Agree and send; after
    15 s the form shows "अभी तक जवाब नहीं आया…" + "फिर से जाँचें" and system Back is HELD (stays on the form — 12.3's lock). A frozen
    server-side, foreground: the form LEAVES to Home anyway, no crash, Back leaves the app ⇒ ONE Home. Hold released: the held POST was
    answered 404 by the server (12.3's refusal — I5), nothing recorded.
  - **Member B (frozen, open claim), TalkBack ON** (TTS off; focus walked with 40 × TAB; speech from logcat): the home reading order is
    "सदस्यता शुल्क. Heading" → "शुल्क का भुगतान करें. Button…" → "जीवन की घटनाएँ. Button…" → … → the four tabs, twice round — NO offers
    heading, no "एलआईसी", no offer words. Then the innocent finding on B's OPEN claim (DB `closed`), foreground: the section returns
    (gate, then shelf); with TalkBack on, the walk reaches it.
  - **OBSERVATION (pre-existing, NOT changed here): a fresh OTP sign-in leaves TWO Home screens stacked** — after B signed in (no
    relaunch), Back from Home showed a second Home and only the second Back left the app. Each Home mounts its own offers section, so
    that load sent `card_shown` TWICE (DB `card_shown` 4 = A 1 + A 1 + B 2). Cold launches and deep links gave ONE Home. This story
    did not touch the sign-in navigation (`app/_layout.tsx`, `(auth)`; `session-context.tsx` only gains the four clear calls); the 12.3
    shelf (a counted set per mount) would count twice the same way. Raised to BigDev — not built, not deferred in a record yet. [2026-12-02, code review P6: now recorded — `deferred-work.md` 12.4-W5, no owner assigned — raised to BigDev.]
  - Every one of the 15 `/member/offers` requests in the proxy log falls in a window where the section was PRESENT (after an innocent
    finding, before the next freeze); in every frozen window: none (the one 404 is the HELD submit sent while present).
  - Teardown: TalkBack off / Google TTS re-enabled (arrival state), the API, proxy, Metro and AVD stopped, the device container removed.
  - ⚠ NOT seen: a HAND-driven TalkBack pass (adb TAB walk only); an iOS device.
- **Owed checks run, 2026-12-02 (after the code review and its re-run; code `87d831ca`, records `f8f619c4`).**
  - **Hand-driven TalkBack pass — RUN BY BigDev, STAGED by the session.** The session staged it: the Pixel_9 AVD (Hindi, TalkBack ON, Google TTS ON, speech on the Mac's speakers), the app signed in by real OTP as member M on THIS branch's bundle (Metro served it; the layout's `focused, gate.state, client, router` deps array was found in the served bundle), a throwaway `postgres:16.16-alpine` (:5463, 193 tables), the dev API, two `partner_form` offers (HDFC "गृह ऋण", LIC "टर्म बीमा") in the default Pariwar, a freeze control (one open death claim naming M), and a runbook of three passes: (1) the positive control — TalkBack reads the offers section of a living member; (2) the W6 stack check — an offer screen open, the Language screen (`(settings)`) pushed above it, M frozen server-side, the app sent to the background and back, then Back once; (3) the frozen member's Home walked end to end, then the scheme link to the interests screen. What the SESSION itself saw (not the pass): Home with the offers heading and both cards and the server's `{ "offers": true }` for M and the spare; `push-settings` opening the Language screen above Home and Back returning; the freeze control turning a throwaway member's answer to `{ "offers": false }`; TalkBack's focus ring on the title after it was switched on.
  - **BigDev's report, verbatim:** *"done, reset the device, run ci:local, all good"*. **No per-step observation was given** — what TalkBack spoke, what was on screen after the pop, whether any frame was blank — so none is recorded here; "all good" is recorded as BigDev's report that the runbook's expected results held, not as anything the session saw. On that report `12.4-W6`'s owed device check is DISCHARGED (`deferred-work.md` carries a dated line). ⚠ NOT covered: no `trust_sends` offer and no member with a name on record was staged, so 12.3's owed hand-driven TalkBack SUBMIT of the interest form (roster Row 62 (d)) is still open; iOS was never looked at.
  - **`ci:local`, a FRESH `postgres:16.16-alpine` (:5461), the full 41-job mirror.** At `f8f619c4` (16:18–16:34): **40 / 41 — `friction-budget` RED**: its AC-4 check reads COMMITTED history and saw this branch's mobile files with no Story 12.4 disposition in `friction-budget.md` (it fails alone, deterministically). Every other job was green, `test (unit)` and `integration-tests` included. ⚠ The v1.8 record says "ci:local 40/41" without naming its red job; the story file never mentions friction, so whether that run was this same job is NOT recoverable from the records. FIXED: a **Story 12.4 disposition** in `friction-budget.md` (declaration affirmed — no new row; same form as 12.5b's and 12.3's), commit `eeea7dfc`; `pnpm friction:check` then green ("a new story disposition was recorded (12.4)"). **At `eeea7dfc` on a RECREATED container (16:36–16:49): 41 / 41 PASSED, exit 0.**
  - **Device reset:** TalkBack off (`accessibility_enabled` 0), the dev client uninstalled, the emulator, Metro, the API and the :5463 container stopped, the throwaway seed script and the two copied `.env` files deleted; `git status` clean.
  - **LANDED 2026-12-02 (BigDev: "land 366"):** `scripts/land.sh` fast-forwarded PR #366 to `main`, `343b63d0..651f10e2`, 15 commits, SHAs unchanged, after a dry-run that passed every condition. `ci.yml` on the PR tip, run `46870447382`: **41 / 41 on attempt 2; attempt 1 was 40 / 41** — `integration-tests` red on ONE test of 9,366, an unordered read in `packages/domain/tests/integration/claim/shepherd-assign.spec.ts` (Story 6.12's spec, nothing on this branch touches it; ordering the read DESC reproduces CI's exact assertion), fixed by its own PR **#367**. `ci.yml` on `main` for the landed commit, run `46898118800`: **41 / 41 on attempt 2; attempt 1 was 40 / 41** — `integration-tests` red on ONE test of 3,765, `apps/api/tests/integration/announcement-channels.spec.ts` (FS15): `seedCycle` named each pool `P-2026-10-` + three random hex characters and `(pariwar_id, pool_canonical_identifier)` is unique, so four pools in one Pariwar collide about 6 times in 4,096 — unrelated, fixed by its own PR **#368** (it also fixes the same pattern in `apps/jobs`). In both cases only the failed job was re-run; **a red run followed by a green re-run is not one green run**, so both attempts are recorded and the causes are shown by forcing the collision / the other order, not proven for those runs. The newest earlier `ci.yml` run on `main` (`46807203957`, the 12.3 landing record) had been red: the `test` job's `@twt/admin#test` ended about a second after it started with no failing test named — unexplained, not this story's.

### Completion Notes List

- 2026-12-02 — Ultimate context engine analysis completed - comprehensive developer guide created (`bmad-create-story 12.4`).
- 2026-12-02 — **Task 1 (domain).** `readOfferSectionPresence(db, client, { pariwarId, memberId, logger? })` in `marketplace/shelf.ts`: ONE
  `listShelfModulesForMember(…, { limit: 1 })` call, `items.length > 0 || hasInterests` (`nextCursor` not counted — W1 inherited), a
  quiet default logger (the gate runs on every home focus). No second standing rule, no overlay or death-report SQL (I2). Live spec
  `packages/domain/tests/integration/marketplace/offer-section-presence.spec.ts` (6 legs): QE1 B (offer / nothing / an interest on an
  ENDED offer), frozen, settled / denied_no_appeal / closed each with `accountFrozen === false` beside a `false` gate, the innocent
  finding through `recordFraudFinding` on a closable claim (true, unfrozen), on an approved claim (false, frozen), settled then innocent
  (true), guilty open and guilty after settlement (false), withdrawn / anonymized / terminated (false), suspended (true), another
  Pariwar (false); AC3 — a `client.query` spy sees NO `marketplace_` statement for a frozen member and sees them for the control.
- 2026-12-02 — **Task 2 (contracts + API + client).** `MemberHomeSectionsResponse` (`{ offers: boolean }`, `.strict()`, the frozen-key
  rule in its header) + contract test; `GET /api/v1/member/home-sections` in `member-home` — `requireMemberSession`, the per-member
  `read` rate limit (`hook: 'preHandler'`), `logLevel: 'warn'`, `Cache-Control: private, no-store`, the member scope transaction, ONE
  domain call, and any non-`ApiError` failure → ONE 500 `member_home.sections_internal` logged by error NAME only (the global handler
  would log the message, which can carry ids) [2026-12-02, code review P7 / P8: by NAME and a shape-checked CODE — the error's own, else its `cause`'s (drizzle wraps the driver error); never the message]. `memberHomeSections(signal?)` on `createMemberAuthClient` (+ client test, incl. "the
  offers client has no such method"). API spec `member-home-sections.spec.ts` (401; true for the control; `false` BYTE-EQUAL for frozen,
  settled-but-reported and nothing-to-show; `private, no-store` on every answer [2026-12-02, code review P5: every 200 answer — the 401 and the 429 come from hooks before the handler]; 429 at `READ_RATE_MAX=2` with another member
  unaffected; AC4 log capture with its positive control and a forced 500 carrying both ids); `login-wall.spec.ts` asserts the route is
  in the walk, carries `MEMBER_SESSION_GUARD` and is not allowlisted; `modules-shelf.test.ts`'s I2 token scan widened to
  `member-home/` (plus the standing-rule names, and "the gate makes exactly one marketplace call").
- 2026-12-02 — **Task 3 (mobile).** `components/offer-shelf/useOfferSection.ts` (the gate: `'present' | 'absent' | 'no_answer'` from the
  LATEST outcome — TR13; `withReadTimeout`; no retry while `true` is held, else one, never on a 4xx / timeout; mount / focus /
  foreground re-read with `cancelRefetch: false`; the philosophy in its header, with no "report" word) + `home-sections-cache.ts` (key
  `['home-sections','v1',p,m]`, `gcTime: 0`, `clearHomeSectionsCache` — a file of its own so `session-context` imports no hook);
  `OfferSection.tsx` (`null` unless `'present'`; clears the offers cache and the counted set on EVERY definite `'absent'`, never on
  `'no_answer'`; owns the counted set; resets it on an account change); `OfferShelf.tsx` takes `shown` + `gateUpdatedAt` and re-reads
  only on a NEW gate value (skipping the mount value; guarded by `useOffersReady` — TR2); `useOfferShelfQuery` lost its focus / AppState
  listener (headers updated, incl. `useShelfOffer`'s); home mounts `<OfferSection />` in the same slot; `(offers)/_layout.tsx` renders
  `null` while unanswered, leaves with `router.dismissTo('/')` [2026-12-02, code review P3: shipped as `'/(tabs)'` — see the variance in the Debug Log above, and Decision `-545` item 1] (+ clears) on a definite no or on an error with no earlier `true`, and
  KEEPS the Stack after an earlier `true` on a failed re-read; `clearHomeSectionsCache` at the four session sites. Tests: new
  `offer-section-render.test.ts` (30 legs — AC5 incl. the whole home screen in hi and en with a positive control, AC6, AC7 incl. the
  three deep-linked screens with a control, and the gate's own re-read moved from 12.3 P5); `offer-shelf-render.test.ts` — the P5
  describe INVERTED (no listener of its own; re-read on a fresh gate value, joining a running read, never when disabled);
  `offer-shelf-sources.test.ts` — the AC8 fences. Mobile suite: 148 files / 3,059 tests.
- 2026-12-02 — **Task 4.** Architecture §4.15 "Surface composition": a dated, additive annotation (the philosophy + the mechanism).
- 2026-12-02 — **Task 5.** `ci:local` 40/41 on a fresh container, `test (unit)` green on a full re-run after fixing my own test's
  uncaught error (Debug Log). Device pass in Hindi (Debug Log, per screen): absent for frozen / settled-but-reported members across
  launch, focus, foreground and deep links (running and cold), returns after the innocent finding (settled and open claims), the open
  form — idle and with a held submit — leaves to ONE Home without a crash, TalkBack reads no offer on a frozen member's home. ONE defect
  found and fixed: the layout's exit `dismissTo('/')` resolved to `(claim)/index` → now `dismissTo('/(tabs)')` (a VARIANCE from the
  story's QE3 item 4 / TR3 spelling, same intent: the existing Home). One pre-existing observation raised (two Homes after a fresh
  sign-in ⇒ a double `card_shown` for that load).
- **Task 6 is NOT done by design** — its records are written only at `done` (merge ≠ go-live): Row 62 (b), Row 54 (i), Row 55 note (1),
  and the "Closed by" lines for 12.1 C4 / C9, 12.3 KC-1, 12.5b KB-4, 12.5 K-7. [2026-12-02: DONE at the landing — see v1.12 and Task 6.]

### File List

New:
- `packages/domain/tests/integration/marketplace/offer-section-presence.spec.ts`
- `packages/contracts/src/members/home-sections.ts`
- `packages/contracts/tests/members-home-sections.test.ts`
- `packages/api-client/tests/member-home-sections-client.test.ts`
- `apps/api/tests/integration/member-home-sections.spec.ts`
- `apps/api/tests/unit/member-home-sections-log.test.ts` (code review P7 / P8 — DB-free)
- `apps/mobile/components/offer-shelf/useOfferSection.ts`
- `apps/mobile/components/offer-shelf/OfferSection.tsx`
- `apps/mobile/components/offer-shelf/home-sections-cache.ts`
- `apps/mobile/tests/unit/offer-section-render.test.ts`

Modified:
- `packages/domain/src/marketplace/shelf.ts`
- `packages/contracts/src/members/index.ts`
- `packages/api-client/src/index.ts`
- `apps/api/src/modules/member-home/handlers.ts`
- `apps/api/src/modules/member-home/routes.ts`
- `apps/api/tests/integration/login-wall.spec.ts`
- `apps/api/tests/unit/modules-shelf.test.ts`
- `apps/mobile/components/offer-shelf/OfferShelf.tsx`
- `apps/mobile/components/offer-shelf/useOfferQueries.ts`
- `apps/mobile/app/(tabs)/index.tsx`
- `apps/mobile/app/(offers)/_layout.tsx`
- `apps/mobile/lib/session-context.tsx`
- `apps/mobile/tests/unit/offer-shelf-render.test.ts`
- `apps/mobile/tests/unit/offer-shelf-sources.test.ts`
- `apps/mobile/vitest.config.ts`
- `_bmad-output/planning-artifacts/architecture.md`
- `.decision-log.md` (Decisions `-542`..`-545`; `-545` is the code review's P14 — `-542` itself is NOT edited)
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/implementation-artifacts/12-4-grief-context-module-shelf-suppression.md`

### Change Log

- 2026-12-02 — v1.0 created by `bmad-create-story 12.4` on `story/12-4-grief-context-module-shelf-suppression` (own worktree, cut
  from `origin/main` `343b63d0`). QE1–QE12 proposed (asks: QE1, QE8); no Panel question; the `-147` cl.3 re-examination recorded
  (routing not necessary; the directory observation to be traced at Task 0.1).
- 2026-12-02 — v1.1 validated (`bmad-create-story validate 12.4`; BigDev: "all"): the facts re-read at `343b63d0` (G3's third
  producer; G10 — `member-home` has no rate limit / `logLevel` / `private, no-store`; G18's two P5 tests that go red; new G19
  catalog + copy gate, G20 the identity-check gate template); the innocent finding lifts no freeze (G2 → QE7, I6, AC1, AC9);
  the `(offers)` exit is `null` + `router.dismissTo('/')`, never `<Redirect>` (TR3, TR12 rewritten); the gate's client method on
  `memberAuth`, not `offersApi`; the frozen key set (QE10); QE2 one call, W1 inherited; the clear on every definite `'absent'`;
  `shown` moved up; one shelf read at mount; G20's retry rule; R4 A credited for the phone, `-538`'s policy meaning and
  Consequence 3, Story 3.1's AC variance, the UX spec's rule, §4.15's title; the directory observation TRACED (REACHABLE) → a
  third ask (KD-3); KD-4; W11 / W1 / C9 records; AC5 over the whole home render; TR14, TR15.
- 2026-12-02 — v1.2: Task 0.2 answered (BigDev, verbatim: *"QE1 Yes, QE8 No, KD-3 send it to panel"*): QE1 B; QE8 "No" ⇒ §0
  re-run ⇒ the Panel's (it narrows `-537` Q2 A) ⇒ routed as Q2, the download unchanged here; KD-3 routed as Q1. The routing note
  `trustee-panel-routing-note-2026-12-02-12-4-after-a-death-report.md` WRITTEN (E4 run, all non-empty), NOT SENT. QE1
  conditionals removed. CORRECTED a v1.1 error: the staff finding path (`recordFraudFinding`) closes a closable claim in the same
  transaction as the innocent finding, so the section returns AT the finding; only an `approved` claim stays frozen (G2, the
  Policy meaning, AC1, AC9). Task 0.4 gains the Row 17 / Row 54 (b) lines and the KD section.
- 2026-12-02 — v1.3: Task 0.3 DONE — `-542` committed ALONE (`04d7a198`), then the routing note (`24c7a713`). Task 0.4 records
  WRITTEN, additive (epics.md: under Story 12.4 and under Story 3.1's overlay AC; deferred-work.md: the "Deferred from: story
  12-4-…" section with KD-1..KD-4, dated lines on 12.1 C4 / C9, 12.3 KC-1 / W1 / W11, 12.5b KB-4, 12.5 K-7; the roster: Row 17
  pointer, Row 54 (b) line). FOUND: no open roster row gates the directory's go-live (Row 17 is closed) — BigDev's call.
- 2026-12-02 — v1.4: BigDev chose to mint a row for the directory ("1, mint the row, then commit the records"): Decision
  `2026-12-02-543` (author-commit, committed ALONE as `6b675831`) mints roster **Row 63** `directory-after-death-report-ruled`
  (the directory waits on Q1, ruled and built) and varies `-542` items 11 / 12 by name; Row 17 stays closed, its pointer names
  Row 63; QE12 and KD-3 updated. Records committed with this version.
- 2026-12-02 — v1.5: the routing note SENT (BigDev, verbatim: *"sent"*; channel, time and whether the text sent equals `24c7a713`
  not recorded). E4 re-run on `48ab206e` after the sending (not before it): every command non-empty. Row 63 (a) dated line; awaiting
  the Panel's ruling on Q1 and Q2 — nothing in this story waits on it.
- 2026-12-02 — v1.6: the Panel RULED (relayed: *"by DR and KB / Q1 B, Q2 B"*) — Decision `2026-12-02-544` (Trustee-ratified; both
  MATCH our suggestions): Q1 B — off the directory while the death report stands; Q2 B — the download leaves out both offer
  sections while it stands (supersedes `-537` Q2 A in part). This story's build is UNCHANGED. Row 63 (a) MET, (b) OPEN; KD-1 / KD-3
  RULED, their builds owed to Story 12.4b (row `12-4b-after-a-death-report-directory-and-download`, minted 2026-12-02 by BigDev's choice).
- 2026-12-02 — v1.7 (`bmad-dev-story 12.4`): Tasks 0.1–5.1 — the domain read, the contract, the member-home route, the client method,
  the mobile gate (home section + `(offers)` layout), the shelf's re-read moved to the gate, the four clear sites, the §4.15
  annotation; tests and fences, every new leg RED against a mutant. Code `62b1c6ae`, records `89dff274`.
- 2026-12-02 — v1.8: Task 5.2 (`ci:local` 40/41 on a fresh container; `test (unit)` green on re-run after a test fix) and Task 5.3
  (device pass in Hindi, recorded per screen). Defect found on the device and FIXED: the `(offers)` layout's exit now names
  `'/(tabs)'` (`'/'` resolved to `(claim)/index`). Pre-existing observation raised: two Homes after a fresh sign-in. Status
  in-progress → review. Task 6 (landing records) waits for `done`.
- 2026-12-02 — v1.9: CODE REVIEW (`bmad-code-review 12.4 on worktree`; the code chunk, 2,415 diff lines): 0 decision-needed, 7 patch (all applied: P1 timeout leg counts attempts, P2 the `(offers)` leave waits for focus and re-arms, P3–P6 records, P7 the 500 logs `code`), 5 deferred (`deferred-work.md` 12.4-W1..W5), 13 dismissed; Decision `-542` carried an additive dated-variances paragraph (SUPERSEDED in v1.10 — it is out of `-542`; Decision `-545` carries the variances); `### Review Findings` below. Status review → done (REVIEW complete, NOT landed — a fresh `ci:local`, a hand-driven TalkBack pass and Task 6 are owed). Committed with v1.10's — see its SHAs.
- 2026-12-02 — v1.10: CODE REVIEW RE-RUN over the patch round (the uncommitted round, 280 code + 207 records diff lines): 36 raw → 19 findings — D1 (resolved: a NEW decision entry), 7 patch P8–P14 all applied (P8 the gate's 500 log reads the code through `cause` with a shape check; P9 / P10 layout legs and comment; P11–P13 records; P14 Decision `-545` written, the paragraph taken out of `-542`), 1 deferred (`deferred-work.md` 12.4-W6), 11 dismissed; `### Review Findings` below. Status stays done (REVIEW complete, NOT landed). Committed (BigDev: "commit"), in this order: Decision `-545` ALONE and FIRST as `f517e751`, code + tests as `87d831ca`, then these records.
- 2026-12-02 — v1.11: OWED CHECKS RUN (see the Dev Agent Record): the hand-driven TalkBack pass staged by the session and RUN BY BigDev (his report: "all good", no per-step detail) → `12.4-W6` discharged on that report; `ci:local` 41 / 41 at `eeea7dfc` on a fresh container — the first run, 40 / 41 at `f8f619c4`, was `friction-budget` RED (AC-4), fixed by a Story 12.4 disposition in `friction-budget.md` (`eeea7dfc`); the device reset. Still owed at landing: Task 6's records, GitHub's `ci.yml` on the PR, the fast-forward; 12.3's hand-driven submit (Row 62 (d)) is NOT covered.
- 2026-12-02 — v1.12: LANDED (see the Dev Agent Record): PR #366 fast-forwarded to `main`, `343b63d0..651f10e2`; `ci.yml` 41 / 41 on the PR tip and on `main`, each on attempt 2 after attempt 1 hit an unrelated flake (PRs #367 and #368 fix them). Task 6 DONE: roster Row 62 (b) MET, Row 54 (i) MET, Row 55 note (1); `deferred-work.md` "Closed by" lines for C4 (module shelf only), C9 (client half only), KC-1, KB-4, K-7; ledger `2026-12-02o`. NOT go-live (merge ≠ go-live): Row 62 (c), (d), (e) stay OPEN; 12.3's hand-driven submit is still owed.

### Review Findings

Code review 2026-12-02 (`bmad-code-review 12.4 on worktree`; BigDev: "1" = review the code chunk) of
`story/12-4-grief-context-module-shelf-suppression` at `f81ca00a`, diffed from the merge-base `343b63d0` (= the frontmatter
`baseline_commit`). The CODE chunk only: `apps/` + `packages/`, 2,415 diff lines (+1,806 −101) of a 4,116-line branch diff; the records
files (decision log, roster, architecture annotation, epics, deferred-work, sprint-status, the routing note) were NOT diffed — the Auditor
read them in the worktree where an AC named one. Blind Hunter + Edge Case Hunter + Acceptance Auditor in parallel (three read-only runs),
the load-bearing-invariant lens (AI-6-5) on the Auditor. Raw 32 findings → 24 after merging duplicates (7 patch + 4 defer + 13 dismissed; W5 is a 25th, spun off by P6): 0 decision-needed, 7 patch (ALL APPLIED 2026-12-02 — see each bullet), 5 defer (W5 came from P6),
13 dismissed. No layer failed. Every severity below was re-rated after reading the code at the call site, not taken from the layers.

Panel-routing gate (§0) applied to the one finding that looked governance-shaped (P4, the member-terms sentence): NOT the Panel's — the code
withholds exactly the union of two already-ratified suppressions (frozen: Story 3.1 + the UX rule; death report standing: `-486` R4 A), so
nothing a person sees or is owed differs from them; the sentence in the story is imprecise, the code is not. No Panel note is owed.

Checklist (AI-6-5) verdicts, from the Auditor and spot-checked: families 1, 2, 3, 6, 10, 12 covered (by test or by construction); 4, 5, 7, 8
untouched; 9 no bypass; 11 holds in code (one wording gap — P4); 13 no labelled container, role or handler added, absence deliberately not
announced (I3) — covered by the device pass, which was an adb TAB walk with TTS off, not a hand-driven TalkBack run (disclosed in the story).
No REAL GAP.

- [x] [Review][Patch] P1 — The timeout leg cannot detect a retry: the `KnownPeopleReadTimeout` no-retry guard is unpinned. LOW. In `apps/mobile/tests/unit/offer-section-render.test.ts`, `'a timeout (KnownPeopleReadTimeout) — no answer, ⛔ retried'` sets `mock.timeout`, whose mocked `withReadTimeout` rejects WITHOUT calling the read, so `mock.gate` is never invoked and the test asserts no call count; the hook's own `retry` replaces the test client's `retry: false`, so a retry would only reject the same way again. Deleting `if (error instanceof KnownPeopleReadTimeout) return false` from `useOfferSection`'s `retry` leaves every test green (the 5xx leg two tests above does count: `toHaveBeenCalledTimes(2)`). The title claims a thing the test cannot falsify. Fix: spy on the mocked `withReadTimeout`, advance the fake timers past the retry delay, assert exactly ONE call; run the mutant RED. [apps/mobile/tests/unit/offer-section-render.test.ts — the timeout leg; apps/mobile/components/offer-shelf/useOfferSection.ts — `retry`] — **FIXED 2026-12-02: the mocked `withReadTimeout` now COUNTS the attempts it rejects (`mock.timeoutCalls`); the AC5 matrix leg is retitled (empty, no shelf, zero offer calls), and a new leg runs fake timers past the retry delay and asserts exactly ONE attempt. Mutant (the guard deleted) → that leg RED; the layout's own `a timeout with no earlier true → null and leave` leg also goes RED, so the layout side was already pinned — the gap was the section's.**
- [x] [Review][Patch] P2 — The `(offers)` layout's leave effect ignores focus, and `left` never re-arms. LOW — mechanism proven, trigger NOT proven. `OffersLayout`'s effect calls `router.dismissTo('/(tabs)')`, a POP_TO that removes every route above `(tabs)`; `useOfferSection` re-reads on AppState `active` even when the group is not on top. If another group is stacked above a still-mounted `(offers)` (a notification or link arriving while an offer screen is open), a definite `false` pops that screen too. Separately `left.current` stays `true` for the layout's life, so a second leave in the SAME instance is skipped (a blank layout with no navigation). The device pass covered offers-on-top only. Fix: gate the effect on `useIsFocused()` (it re-runs when focus returns) and reset `left` when `leave` goes false; one render leg each. Downgrade to defer if you judge the stacking unreachable. [apps/mobile/app/(offers)/_layout.tsx — `OffersLayout`] — **FIXED 2026-12-02: `useIsFocused()` gates the leave (unfocused → `null`, no `dismissTo`, no clear; the leave runs when focus returns) and `left` is re-armed when `leave` goes false. Two legs: unfocused-then-focused (one `dismissTo`), and leave → true → false → a second `dismissTo`. Mutants (focus guard removed; re-arm removed) → one leg RED each. `useIsFocused` from `@react-navigation/native`, as `PeerQuestionnaire` does.**
- [x] [Review][Patch] P3 — The exit call the code ships (`dismissTo('/(tabs)')`) contradicts the story's AC, QE, TR and Task text, and the decision entry was not varied. LOW (guarded: the sources fence now forbids `'/'`). AC7, AC9, QE3 item 4, QE4, TR3, Task 3.5, the Completion Notes' Task 3 bullet and Decision `-542` item 3 all still order `router.dismissTo('/')`; the device pass proved `'/'` resolves to `(claim)/index`. The variance is written only in the Dev Agent Record. A re-dev from the story would re-introduce the defect (the fence would catch it). Fix: dated variance lines in AC7 / QE3 / TR3 / Task 3.5 / Completion Notes, and a dated variance line on `-542` item 3 (the decision-log write: try first, ask once if refused). [_bmad-output/implementation-artifacts/12-4-grief-context-module-shelf-suppression.md; .decision-log.md `-542`] — **FIXED 2026-12-02 (records): a dated variance tag at QE3 item 4, AC7, Task 3.5, TR3 and the Completion Notes; an ADDITIVE dated paragraph at the end of Decision `-542` (variance 1) — SUPERSEDED by P14 (BigDev, D1: "2"): that paragraph is OUT of `-542`, whose text is byte-identical to its committed form, and Decision `-545` item 1 carries the variance; the dated tags stay.**
- [x] [Review][Patch] P4 — The member-terms sentence in "Policy meaning (AI-10-1)" and in `-542` is incomplete: it says the section returns "until the report is found mistaken", but the code (and AC1's own leg) also needs the claim's freeze to have lifted. LOW (records only; the code is right — see the §0 note above). After an innocent finding on an APPROVED claim the section stays absent: the leg asserts `frozen === true` and presence `false`. Fix: complete the sentence ("... and the claim's freeze has lifted") in the story, and as a dated line on `-542`. [_bmad-output/implementation-artifacts/12-4-grief-context-module-shelf-suppression.md — "Policy meaning"] — **FIXED 2026-12-02 (records): the member-terms sentence in this story's Policy meaning now ends "…and your account is no longer frozen"; the same as Decision `-545` item 2 (first written as a paragraph inside `-542`; SUPERSEDED by P14). The code is unchanged.**
- [x] [Review][Patch] P5 — AC2's "`private, no-store` on every answer" is delivered and proven only for the 200 answers. LOW. The header is set inside the `homeSections` handler (QE10 says "set in the handler"); the 401 comes from the `memberSession` preHandler and the 429 from the rate-limit hook, so neither carries it, and `member-home-sections.spec.ts` asserts it on the four 200 bodies only. Neither error body carries member data. Fix: narrow AC2's wording to "every 200 answer" (the alternative — an `onSend` / route-level header — is more machinery than a data-free error needs). [_bmad-output/implementation-artifacts/12-4-grief-context-module-shelf-suppression.md — AC2; apps/api/src/modules/member-home/handlers.ts — `homeSections`] — **FIXED 2026-12-02 (records): AC2 says "every 200 answer" with the reason; the live spec's test title says "every 200 answer" (it asserts the four 200 bodies). Not run — it needs the live DB.**
- [x] [Review][Patch] P6 — Two records left open at `review`. LOW. (a) The story file's top HTML comment still says `STATUS: ready-for-dev` while `Status: review`. (b) The "fresh sign-in leaves two Homes, so `card_shown` is sent twice" observation is raised to BigDev and held in memory, but the Dev Log itself says "not deferred in a record yet" and `deferred-work.md` has no entry for it (it holds only the related 3.17 W6). Fix: update the STATUS line; add a `deferred-work.md` entry with owner "unowned — raised to BigDev 2026-12-02" (the owner is BigDev's call to change). [_bmad-output/implementation-artifacts/12-4-grief-context-module-shelf-suppression.md; _bmad-output/implementation-artifacts/deferred-work.md] — **FIXED 2026-12-02 (records): the STATUS header now says the `Status:` line is the live one and the header is v1.6's, kept as written; `deferred-work.md` 12.4-W5 records the two-Homes observation (no owner assigned — raised to BigDev); the Debug Log's "not deferred in a record yet" carries a dated pointer.**
- [x] [Review][Patch] P7 — The gate's one 500 is logged by error NAME only, so a pool exhaustion, an RLS failure and a plain bug read the same. LOW. `homeSections` logs `{ route, error: err.name }`; for a pg error `name` is `'error'` and the SQLSTATE, message, stack and cause are all dropped, and `MemberHomeSectionsInternalError` carries no `cause`. The by-name rule exists so a member or module id never sits in the line (I8; AC4 asserts it). Fix: add the error's `code` (SQLSTATE / Node errno — carries no id) beside `error`; AC4's id-absence assertion stays as is. This widens the handler's documented "by NAME only" by one id-free field — dismiss if you want the stricter rule kept. [apps/api/src/modules/member-home/handlers.ts — `homeSections` catch] — **FIXED 2026-12-02: the 500 line carries `code` (a string only — SQLSTATE / errno) beside `error`; the id-free rule is unchanged. New DB-free unit leg `apps/api/tests/unit/member-home-sections-log.test.ts` (4 legs: a pg-shaped error with both ids in its message logs name + code and neither id; no code → none invented; a non-string code is dropped; a typed ApiError passes through, nothing logged). Mutant (`code` dropped) → RED.**

- [x] [Review][Defer] W1 — A definite `false` leaves the offer screens and clears the offers mutations, so a LIVING member whose last offer ends while their interest submit is in flight loses the outcome (no "check again"). LOW. By design: QE1 B makes a frozen member's answer byte-identical to "nothing to show", so the phone cannot tell them apart, and QE4 clears on every definite no "even past the held Back"; the "unknown outcome must survive" protection is on the `no_answer` branch only. The interest can still commit server-side (`showInterest` acts on any module state, QE4 in `shelf.ts`). Reached by all three layers; the device pass saw only the frozen case. — deferred, accepted trade-off of QE1 B / QE4, not a defect against the spec. [apps/mobile/app/(offers)/_layout.tsx; apps/mobile/components/offer-shelf/OfferSection.tsx]
- [x] [Review][Defer] W2 — The stale-`true` window: the `(offers)` layout (and the home section) treat the last `true` of this process as `present` until the re-read lands. LOW. The home tab's observer keeps the gate's data alive (`gcTime: 0` frees only an unobserved query), so after a long background a deep link finds an old `true`: the Stack mounts and the offer screens fire their own queries while the re-read is in flight; the server refuses them (I5). I1 reads "NO call" and QE6 frames the window as milliseconds; QE4 accepts it for a hung re-read (up to the 15 s timeout). Closing it for the layout means blanking on EVERY entry from Home until a fresh answer — a visible cost on the happy path. — deferred, accepted by QE4 / QE6; revisit if the Panel or 11b.8 wants the literal I1. [apps/mobile/app/(offers)/_layout.tsx — `keep`; apps/mobile/components/offer-shelf/useOfferSection.ts]
  *⭐ **2026-12-19 — Story 11b.8 (`-615`, DL8): UNOWNED — ESCALATED** — ⛔ an 11b surface — its dated line in `deferred-work.md` and the register in `_bmad-output/research/epic-11b-validation-gates.md` §7.*
- [x] [Review][Defer] W3 — The gate drops the shelf's unparseable-filter warning (`QUIET_SHELF_LOGGER`), so a corrupt filter on the only active module leaves no log anywhere. LOW (observability, not safety — it fails closed). Before 12.4 the shelf route logged the warning each call; now a module whose filter fails to parse makes the gate answer `false` and the shelf route is never called. QE2 permits a no-op ("to `debug` (or a no-op)"). — deferred, accepted by QE2; fits with 12.3-W1's follow-up (a once-per-module warning, or validate at the admin write path). [packages/domain/src/marketplace/shelf.ts — `readOfferSectionPresence`]
- [x] [Review][Defer] W4 — The `(offers)` layout is a blank screen while the first answer is outstanding: no indicator, nothing for a screen reader, up to the 15 s read timeout on a hung link; and a read that is PAUSED (TanStack's `networkMode: 'online'` on Expo web with no connectivity) stays `pending`, so `keep` and `leave` are both false and it never leaves. LOW. The blank is the spec (QE3 item 4: loading → `null`); the paused case is web-only (React Native's online manager defaults to online) and whether the member app ships on web is unknown. A signed-out member never reaches it — the root `_layout` redirects a null session to `/(auth)/login`. — deferred, spec'd (QE3 item 4); a loading/announced state belongs with the 11b.8 accessibility audit. [apps/mobile/app/(offers)/_layout.tsx]
  *⭐ **2026-12-19 — Story 11b.8 (`-615`, DL8): UNOWNED — ESCALATED** — ⛔ an 11b surface — its dated line in `deferred-work.md` and the register in `_bmad-output/research/epic-11b-validation-gates.md` §7.*
- [x] [Review][Defer] W5 — A fresh sign-in leaves TWO Homes on the stack, so a per-mount effect runs twice (`card_shown` is counted once per Home). LOW, pre-existing — observed at this story's device pass and raised to BigDev; same family as 3.17 W6. — deferred, pre-existing and unowned (no owner assigned — raised to BigDev 2026-12-02); recorded in `deferred-work.md` as 12.4-W5 (from P6). [apps/mobile/app/_layout.tsx — the signed-in redirect to `/(tabs)`]

Dismissed (13): the `limit: 1` gate "can disagree with the shelf's capped first page" — FALSE, `listShelfModulesForMember` scans at most `SHELF_MAX_BATCHES` × `SHELF_CANDIDATE_BATCH` (10 × 50) candidates whatever `limit` is, so limit 1 reads the same prefix and finds an item whenever the shelf's first page would (12.3-W1 inherited, QE2); "a flap on the first failed re-read" and "the shelf refetches every loaded page whenever the gate answers `true`" — QE4's stated cost (no retry while `present`; missing is the safe side) and QE3 item 2, the second observer's read being one joined request; `.strict()` on the client — the house pattern beside `MemberLockInStatusResponse`, QE10; the "whole home screen" test stubs the other widgets so the real `OfferSection` is the only thing that can render offer words — that is the AC; "in that tick" (blind + auditor) — the flip is by construction in the render the answer lands in, `flush()` only awaits the mocked network; the `card_shown` set-reset race — needs an account change in the commit that first renders the shelf with data, which a changed account (caches cleared) cannot produce, and the two-Homes double count is the pre-existing observation (P6); the `OfferSection` interface / component name collision and the per-render `new Set` — cosmetic; `logLevel: 'warn'` removing completion lines — QE10 / I8; the source-text pins' fragility — AC8's design; the vitest alias for a bare `components/` prefix; the api-client's positional `undefined`s (they mirror `memberLockInStatus`, and the signal pass-through is tested); the integration fixtures' `as never` and uncleaned rows (the fresh-container norm); the AC4 "vacuous log" worry — the spec's own positive control (`lock-in-status` logs its URL through the same capture) proves the sink sees the completion line before the assertion runs.

#### Re-run over the patch round (2026-12-02; `bmad-code-review 12.4 on worktree`, BigDev: "2" = re-run, then "go")

The patch round — UNCOMMITTED when it was reviewed, since committed (v1.10) — against `HEAD` `f81ca00a`: a code diff of 280 lines (5 files) and a records diff of 207 lines. Blind Hunter (code only) + Edge Case Hunter (code, worktree read access) + Acceptance Auditor (code + records, the AI-6-5 checklist), three read-only runs in parallel. 36 raw findings (17 + 8 + 11) → 19 after merging: 1 decision-needed, 6 patch, 1 defer, 11 dismissed — D1 was then RESOLVED by BigDev (B) and became patch P14, so 7 patch in all (P8–P14, ALL APPLIED 2026-12-02 — see each bullet). No layer failed. Every severity re-rated after reading the code. Settled by reading, not by the layers' say-so: drizzle-orm 0.45.2's `DrizzleQueryError` sets `cause` and NO `code`, and the gate's standing readers (`isDeathReportStanding`, `listAccountFrozenMemberIds`) use `db.execute` — so a wrapped failure reaches the handler with the SQLSTATE one level down (P8); the decision log's preamble says decisions are "never edited in place" and Decision `-543` item 2 varied `-542` by NAME through a NEW entry (D1).

AI-6-5 re-audit (Auditor): families 1, 2, 3, 6, 9, 10, 11, 13 as in the first run; family 1's layout cells each have a leg. No REAL GAP. No Panel question (§0: the one governance-shaped item, the member-terms sentence, is the story's own wording — the code is unchanged). P1–P6 verified by the Auditor; P7 PARTIAL (P8 below).

- [x] [Review][Decision] D1 — **RESOLVED 2026-12-02 (BigDev: "2" = option B, a NEW decision entry) → patch P14.** How is the variance on Decision `-542` recorded? The first review's P3 / P4 put an ADDITIVE "Dated variances" paragraph INSIDE the committed `-542` (4 lines added, none removed — every original clause is intact). The log's preamble says decisions are "never edited in place; corrections or reversals are recorded" as new entries, and `-543` item 2 ("`-542` VARIED BY NAME") is the house precedent: a new entry. This is the author's call (an author-commit, not the Panel's — §0). Options — **A** keep the paragraph where it is (cost: it breaks the log's own rule, and a reader who greps `-542` finds text that was not there when it was committed); **B** replace it with a NEW decision entry — next free number ≥ `-545`, after a live grep of every ref — that varies `-542` by name (the exit call's spelling; the member-terms sentence), committed ALONE and first ("governance commits first"; cost: it mints an id, and the commit is yours); **C** remove the paragraph, carry the two variances only in the story's dated lines, and mint the entry at landing under Task 6 (cost: the variances are not in the log until then). Recommendation: **B** — it is the log's own form, the precedent, and the facts are already written. Whichever you pick, the paragraph's pointer is wrong today and is fixed in the same step: it says the tags sit at "QE4, TR3, AC7 and Task 3.5" — they sit at QE3 item 4, AC7, Task 3.5, TR3 and the Completion Notes (QE4 has no `'/'` spelling). [.decision-log.md — `-542`]
- [x] [Review][Patch] P8 — The gate's 500 logs `code` only from the top-level error, with no shape check and no guard around the read. LOW. (a) `DrizzleQueryError` carries the driver error on `cause` and no `code`; the standing readers use `db.execute`, so a pool-exhaustion, RLS or dropped-connection failure there is logged `{ route, error: 'Error' }` — the pre-P7 line — while the repo already reads the code from BOTH levels (`memorial`, `rtbf`, `member-data-rights` handlers); P7's note ("tells a pool exhaustion, an RLS refusal and a plain bug apart") is only partly delivered. (b) Any string `code` is logged verbatim, and I8 rests on it being a SQLSTATE or errno. (c) `'code' in err` / `err.code` can throw inside the `catch` (a throwing getter or Proxy) and the raw error would reach the global handler, which logs the message — a SUSPECTED path; none found on this route. (d) The unit file never throws `null`, a wrapped error, a hostile `code` or a mid-transaction failure, and its `PARIWAR` id check cannot fail (the thrown message never quotes it). Fix: one small `errorCodeOf(err)` — the direct `code`, then `err.cause.code`; accept only `/^[A-Za-z0-9_]{1,32}$/` (a hyphenated UUID and free text are refused); the whole read in try/catch; never `cause.message` (the Drizzle message embeds the params, which carry the member id). Legs: a `DrizzleQueryError`-shaped error whose message quotes the member id; `null`; a hostile / hyphenated / over-long `code`; a throwing getter; a mid-transaction `SET LOCAL ROLE` failure (42501) with `release` called; the Pariwar id added to the thrown message. A mutant for each (cause read, shape check, try/catch, null guard). [apps/api/src/modules/member-home/handlers.ts — `homeSections`; apps/api/tests/unit/member-home-sections-log.test.ts] — **FIXED 2026-12-02: one `errorCodeOf(err)` in `handlers.ts` — the error's own `code`, else its `cause`'s; only `/^[A-Za-z0-9_]{1,32}$/` passes (a hyphenated UUID, free text, an empty or over-long string, a number are refused); the read is in a try/catch (a throwing getter or Proxy trap yields no code, still the ONE 500); never `cause.message`. `member-home-sections-log.test.ts` is now 12 DB-free legs: pg-shaped, drizzle-wrapped (the Drizzle message embeds the member id), own-over-cause, five hostile / non-codes on the error and on its cause, no-code values (plain, string, `null`, `undefined`), a throwing getter and a Proxy trap, a mid-transaction 42501 with the client rolled back and released once, the ApiError pass-through; the Pariwar id is in the thrown message. Mutants RED: cause read dropped (1 leg), shape check dropped (4), try/catch dropped (1), null guard + try/catch dropped (2). The null guard alone is an EQUIVALENT mutant (the try/catch yields the same "no code") — the `null` leg pins the outcome, and the test header says so.**
- [x] [Review][Patch] P9 — The layout's new branches are only partly pinned. LOW. Missing legs: unfocused + `true` keeps the Stack and never leaves; a deferred leave that recovers to `present` before refocus fires no `dismissTo`; the unfocused leave's DEFERRED cache clear (`mock.clear` not called until focus, then once). The Blind Hunter's claim that the purge "can be skipped entirely" is NOT a defect — Home's `OfferSection` clears on every definite `'absent'` and `(tabs)` always sits beneath (`initialRouteName`) — but the deferral is unpinned. The re-arm leg needs one comment: the router mock never unmounts the group, which is what lets the latch be seen; the real POP_TO to `(tabs)` removes it. Mutants: the clear moved before the focus guard; the guard dropped from the `present` branch. [apps/mobile/tests/unit/offer-section-render.test.ts — the AC7 describe] — **FIXED 2026-12-02: three layout legs — unfocused + `true` keeps the Stack and never leaves; a leave deferred while unfocused that recovers to `true` before refocus fires no `dismissTo` and no clear; and the unfocused leg now asserts the clear is DEFERRED (`mock.clear` not called until focus, then once). The re-arm leg carries a comment that the router mock never unmounts the group. Mutants RED: the clear moved before the focus guard (2 legs), `keep` reading focus (2), the leave no longer requiring `leave` (7).**
- [x] [Review][Patch] P10 — The layout header says "Unfocused, the group renders `null`" — true only while it is leaving. LOW (comment). `keep` does not read `focused`: an unfocused group with a `present` gate renders the Stack. Fix: "Unfocused AND leaving, the group renders `null` …". [apps/mobile/app/(offers)/_layout.tsx — the header comment] — **FIXED 2026-12-02: the layout header says "Unfocused AND leaving, the group renders `null` …; unfocused with a `present` gate it keeps rendering its Stack"; the new unfocused + `true` leg pins it.**
- [x] [Review][Patch] P11 — Two records still describe the code as it was before P2, P5 and P7. LOW. (a) The Completion Notes' Task 2 bullet says the 500 is "logged by error NAME only" and "`private, no-store` on every answer". (b) The focus-gated leave and its re-arm are written only in the P2 note, the layout header and the test header — QE3 item 4, TR3, Task 3.5 and AC7 describe an unconditional leave, the shape P3 fixed for the exit's spelling (a re-dev from the story would re-introduce the old behaviour). Fix: dated tags at the two Completion Notes phrases; a dated line at QE3 item 4 and at AC7, with AC7's leg list extended. [_bmad-output/implementation-artifacts/12-4-grief-context-module-shelf-suppression.md] — **FIXED 2026-12-02 (records): dated tags on the Completion Notes' two phrases (P7 / P8 and P5); a dated line at QE3 item 4 and at AC7 (the focus-gated leave, the re-arm, the deferred clear, and AC7's added legs).**
- [x] [Review][Patch] P12 — The counts and claims in the records disagree with each other. LOW. (a) "32 raw -> 24 findings: 0 decision-needed, 7 patch, 5 deferred, 13 dismissed" sums to 25: W5 is a spin-off of P6, not one of the 24. (b) Ledger `2026-12-02l` says every new or changed test was run against a mutant; the live spec's retitled leg was NOT run (P5) and the retitled AC5 timeout leg's body is unchanged — the claim holds for the P1, P2 and P7 legs. (c) The STATUS header says "v1.8, `review`" beside `Status: done`. (d) The File List puts the new `member-home-sections-log.test.ts` under `Modified:` and lacks `.decision-log.md` and `deferred-work.md`. (e) `done` was written before this re-run; the ledger should say the re-run has now happened. Fix: reword each; correct `l` in place (uncommitted) and add ledger `2026-12-02m` for the re-run. [_bmad-output/implementation-artifacts/sprint-status.yaml; the story file] — **FIXED 2026-12-02 (records): the first review's header says what 24 sums to (and that W5 is a 25th); ledger `l`'s mutant claim is scoped to the P1 / P2 / P7 legs; the STATUS header no longer says "v1.8, `review`"; the File List moves the new unit test to New and adds `.decision-log.md` and `deferred-work.md`; ledger `2026-12-02m` records this re-run.**
- [x] [Review][Patch] P13 — The 12.4-W5 owner is stated two ways. LOW. `deferred-work.md` says "Owner BigDev." and the story's W5 says "unowned (owner BigDev)"; the owner is BigDev's call and no decision is recorded. Fix: both say "no owner assigned — raised to BigDev 2026-12-02". [_bmad-output/implementation-artifacts/deferred-work.md — 12.4-W5; the story's W5] — **FIXED 2026-12-02 (records): `deferred-work.md` 12.4-W5, the story's W5, P6's note and the Debug Log tag all say "no owner assigned — raised to BigDev".**
- [x] [Review][Patch] P14 — (from D1) Record the `-542` variance as a NEW decision entry, `2026-12-02-545`, and take the additive paragraph back out of `-542`. LOW. BigDev chose B ("2"). Numbering verified live 2026-12-02 after `git fetch origin`: the highest decision on every local and `origin/` ref is `-544` (this branch; `main` and `origin/main` stop at `-541`), and no ref carries a `-545`. Order: the new entry FIRST, in `-543` item 2's form — an author-commit that varies `-542` item 3 (the exit call) and its Policy-meaning sentence BY NAME, supersedes nothing, with the §0 gate (the author's) and BigDev's answer quoted; then the paragraph added inside `-542` is removed, so that entry is byte-identical to its committed form (check: `git diff` on `.decision-log.md` then shows only the new entry), and its wrong QE4 pointer goes with it; then the story's dated tags (P3, P4) name `-545`. The commit is BigDev's: `-545` committed ALONE and first ("governance commits first"). [.decision-log.md; the story's dated tags] — **FIXED 2026-12-02: Decision `2026-12-02-545` is written FIRST at the top of `.decision-log.md` (author-commit; varies `-542` item 3 and its Policy-meaning sentence by name; supersedes nothing; §0 the author's; BigDev's "2" quoted), and the paragraph is out of `-542` — `git diff` on the log shows ONE hunk of 28 added lines and none removed, and `-542`'s body is byte-identical to `HEAD`'s (diffed). The E4-style checks: the `-545` heading, `-542`, `-543` and `-486` each grep to exactly one; no other ref carries a `-545`. The story's dated tags (P3, P4) name it. COMMITTED ALONE and FIRST as `f517e751` (BigDev: "commit").**

- [x] [Review][Defer] W6 — The `(offers)` leave's focus deferral (P2) was not seen on a device. LOW — caused by the patch round, NOT pre-existing. When another group is stacked above a still-mounted `(offers)` and the gate flips to `false`, the group now renders `null` and WAITS: it stays in the history as a blank route (`headerShown: false` — nothing for TalkBack to read), and `dismissTo('/(tabs)')` is dispatched when the screen above is popped, i.e. at the START of that pop's transition. The layout's own header records a Fabric crash class for screen-stack changes during a pop. Two back-to-back pops usually survive; it was not run — no device pass staged `[(tabs), (offers), <other group>]`. Nothing is at risk server-side (I5). — deferred, owed device check before landing (with the hand-driven TalkBack pass): stage it from a notification link while an offer screen is open, freeze the member, pop; if it crashes or shows a blank frame, revert P2's focus guard to the original unconditional leave and carry the cost. Recorded in `deferred-work.md` as 12.4-W6. [apps/mobile/app/(offers)/_layout.tsx] — **DISCHARGED 2026-12-02 on BigDev's report** (he ran the staged pass by hand: *"done, reset the device, run ci:local, all good"*; no per-step detail was given, so what was seen is not recorded — see the Dev Agent Record). The revert is not taken.

Dismissed (11): "the re-arm latch can fire repeatedly on a flap" — after the first `dismissTo` the group is no longer the focused route, so the focus guard defers any second fire until it unmounts; "a hidden Stack can mount while unfocused" and "present → absent → present remounts the Stack at its initial route" — a `true` is a legitimate answer, and the remount is the intended consequence of absence (the old behaviour popped the other screen instead); "the `useIsFocused` mock is a static snapshot, and replaces the module" — a focus event re-rendering the hook is react-navigation's contract, and the leg flips the global and re-renders; "the integration title was narrowed, and the unit test asserts `header` on the 500 path" — the AC now claims only the 200s, and the unit assertion pins that the header call comes before the failure; "the timeout leg has no paired control" — the 5xx leg beside it advances the same 5 s and counts 2 attempts, and the mutant went red; "fake timers may leak" — `afterEach` calls `vi.useRealTimers()`; "the renamed AC5 timeout leg drops its assertion" — `assertAbsent` does the focus, the foreground and the zero-call checks; "the `mockResolvedValueOnce` chain is brittle" — an extra read fails the leg loudly, it cannot pass vacuously; "the review-tag comments will rot" — every earlier review in this repo tags its fixes the same way; "on refocus the leave acts on gate state captured before the same focus's re-read" — fail-closed, and it needs a first read failing offline on a deep-linked group, another group pushed above it, then popped; the pre-patch leave acted on the same state, only earlier.
