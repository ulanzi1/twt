---
baseline_commit: 25a534b4
---

# Story 3.14a: A Member Reported Dead Is Skipped by News, Surveys and Renewal Reminders `[GUARD]`

Status: done

<!-- Created by `bmad-create-story 3.14a` on 2026-12-13, on `story/3-14a-reported-dead-member-skipped-by-news-surveys-renewal` (own worktree
     `.claude/worktrees/3-14a-reported-dead-member-skipped`, from `origin/main` `25a534b4`, fetched; created with `--no-track` — the branch has
     NO upstream, so a bare `git push` fails instead of reaching `main`).
     ⚠ `epics.md` has NO Story 3.14a section — only the Story 3.14 block (~2139, "row `3-14a` stops news, surveys and the 3.8 steps …") names the
     row. The scope lives in decision `2026-12-12-582` item 4 (author-commit, DL4 A), `-584` item 4 (told line T2), `-587` item 9 (order: after
     3.19), the `sprint-status.yaml` comment block above row `3-14a-…` (cite by row block, never by line number), `deferred-work.md` `3.14-N4`
     and roster Row 66 leg (d). Task 0.6 adds the missing `epics.md` block (3.14's and 3.19's Task 0.6 precedent). -->

## Story

As the family of a member whose death has been reported to the Trust,
I want the Trust's news pushes, survey requests and renewal reminders to stop arriving on the dead member's phone,
so that we are not sent those routine messages about someone who has died — and so that the lock-in expiry step (Story 3.14), which makes
such a member `active` like anyone else, can go live (roster Row 66 leg (d)).

⚠ Scope, said plainly: this stops THREE senders. The contribution loop's pool-open and deadline pushes still reach a reported member who is on a
pool roster (see "Senders this story does NOT change") — the family is not freed of every routine message.

## Why this exists (the observed gap — read it before anything else)

Three features pick their audience by reading `members.state` and nothing else. None asks whether a death has been reported:

| Reader | Where (at `25a534b4`) | What it selects |
|---|---|---|
| News dispatch | `packages/domain/src/news-blog/audience.ts` `resolveAudienceMemberIds` — the `members-all` arm (~:97-102) and the `state` arm (~:155-172); state list `NEWS_DISPATCH_MEMBER_STATES = ['active','active-in-grace']` (:49). Called once per post by `apps/jobs/src/scheduler/news-publish.ts` (~:193), inside its `withPariwarScope`. | every `active` / `active-in-grace` member (or those whose newest posting district is in the target state) |
| Survey dispatch | `packages/domain/src/surveys/read.ts` `resolveSurveyAudienceMemberIds` — the `members-all` fast path (~:280-286) and the geo path (~:303-316); `SURVEY_DISPATCH_MEMBER_STATES` (:40, deliberately re-declared, not imported). Called by `apps/jobs/src/scheduler/survey-publish.ts` (~:173). | the same pair of states, then `isMemberInSurveyAudience` in memory |
| Renewal reminders (3.8, rewritten by 3.19) | `packages/domain/src/member/renewal-scheduler.ts` `runRenewalLifecycleTick` — per candidate, step (b) calls `lockAndReadDeathReport(client, pariwarId, memberId)` (~:391) and **throws the answer away** (header :15-17: *"the report it reads is ignored"*); step (3) (~:450-462) pushes `remindersDue`, which `apps/jobs/src/member-renewal-lifecycle.ts` (~:220) sends to `QUEUE_NAMES.RENEWAL_REMINDER`. | every due `active` / `active-in-grace` member on the IST day `P + 30 / 60 / 75 / 89` (`RENEWAL_REMINDER_OFFSETS`, :69), where the Pariwar's fee is required |

News and surveys each have exactly ONE dispatch path (these resolvers) — no re-send, sweep or "remind non-responders" job (verified at `25a534b4`).

Death never touches `members.state` (there is no `deceased` state — [[project_death_is_an_overlay_not_a_state]]). So a member reported dead stays
`active` and stays in all three audiences. Until Story 3.14 nobody was ever `active`, so the lists were empty in production; 3.14 (landed 2026-12-12,
PR #392) made `active` reachable — including for a member reported dead during lock-in (`-582` DL4 A: *"the lock-in ends on its day whatever overlay
stands"*). `-582` item 4 split off this row: *"adds a standing-death-report exclusion to news dispatch, survey dispatch and the 3.8 renewal steps
together, for ANY `active` member; roster Row 66 waits for it."*

What the Panel was told — T2, quoted from the note (`trustee-panel-routing-note-2026-12-12-3-14-when-the-lock-in-ends.md` ~:174-176; SENT — inferred
from the ruling, `-584`; silence on a told line is ⛔ approval):
> *"The lock-in of a member reported dead still ends on its day, as for anyone. Before this goes live, the Trust's news, surveys and renewal reminders
> will stop reaching ANY member who has been reported dead (a new piece of work), so the family is not sent them on the dead member's phone."*

⚠ The records that DEFINE the row (`-582` item 4, the row block, Row 66 (d), `epics.md` ~2139-2140) say *"the 3.8 renewal steps"*; T2 and `-584`
item 4's summary of it say *"renewal reminders"*. DL1 (A) builds the narrower wording, so `-589` must NARROW `-582` item 4, Row 66 (d) and the row
block BY NAME (DL1).

The three other `active` readers that send asks already exclude a reported member (3.14 story, Policy-meaning table): the peer-mesh send gate
(`claim/peer-mesh-read.ts` `peerMeshEligibleMemberSql`, standing report), "people who know me" (`member/known-people.ts`, `namedByClaimSql` — any claim,
stricter; `-333` D1 A) and nominee member-links (`nominee/member-links.ts`, `namedByClaimSql`). ⛔ None of them is touched here.

### Senders this story does NOT change (recorded, so no one reads the story as "every routine message stops")
- **The contribution loop** (`apps/jobs/src/scheduler/contribution-notify-triggers.ts`): the cycle-open push and the day 5 / 10 / 13 / 14 deadline
  reminders go to every member ASSIGNED to a pool — which includes a reported member (the deceased-on-the-roster gap; AI-7-2 keeps the roster
  death-blind). Only the bridge SMS is withheld, and only while the `account-frozen` overlay stands (~:898-899, Story 5.8b FS4 (d): *"⛔ bridge text
  for them (their push / WhatsApp is unchanged)"*; the overlay lifts on settle / deny / close — `directory-read.ts` ~:176-179 — so it is narrower than
  "a standing report"). Recorded in the decision entry's "Not decided here".
- **The in-app cards** on the reported member's Home — three of them: the never-paid "Membership fee" card (`JoiningFeeHomeCard`,
  `apps/mobile/app/(tabs)/index.tsx` ~:100-103, Story 3.17 DL6 (a); `-586` item 2: *"A member who joined WITHOUT paying keeps the existing
  "Membership fee" card"* — built, and reachable as soon as a reported member is `active`, i.e. at Row 66's go-live); the renewal card where the fee is
  required (`-586` item 2: *"Where the fee is REQUIRED nothing changes: they still see the renewal card with the ruled words"*); and, where it is
  optional, row `3-19a`'s `-586` card. T2 speaks of what is SENT, so the cards are outside it; hiding any of them narrows a Panel-ruled audience
  (`-586` item 2 / `-588` Q4 A), so it is ⛔ the author's → a NEW `deferred-work.md` item (Task 0.5).
- **The read surfaces** (`banners/audience.ts`, `listOpenSurveysForMember`, the news feed): the family can still READ news and open surveys in the app.
  That T2's *"reaching"* means pushes and not reads is OUR reading (`-582` item 4 says "dispatch"; Niyamavali R10(B) makes the in-app surface the
  channel of record) — recorded in the decision entry's "Not decided here".

### The dispatcher's "single suppression boundary" (why this is NOT a breach of it)
`packages/channels/src/dispatch.ts:14-17`: *"LIFECYCLE SUPPRESSION lives ONLY here — `dispatch` is the single suppression boundary … No caller,
renderer, provider, or downstream story … may reimplement suppression independently."* Production injects no hook (`apps/jobs/src/boot.ts` ~:885-887:
*"NO `suppression` hook is injected here … RE-TRIGGER: the member-state read model lands ⇒ add `suppression:` … (code review 2026-10-25, C2-D4; roster
Row 40)"*). This story
decides who is IN AN AUDIENCE (the resolvers already choose by state — a reported member is simply not selected), it does not suppress a delivery
already addressed; and a real hook would also reach the contribution loop, which shares `contributionNotifyDeps` and whose reach is not this row's.
DL4 records the choice; the decision entry carries the C2-D4 / Row 40 re-trigger unchanged.

**Nothing is in production** ([[project_not_in_production_merge_is_not_golive]]): the lock-in expiry cron is not deployed (Row 66), the renewal job is not
deployed (Row 67), no Pariwar requires the fee (`joining_fee_required` is `state: 'off'`, `feature-flags/registry.ts` ~:315-316; Row 59), and the
renewal-reminder queue's sink is a no-op until Epic 5 (`member-renewal-lifecycle.ts` ~:269-279). This row is a go-live guard.

## The rule, in one place (every AC below refers back here — ⛔ a second definition anywhere)

**"A death report stands"** for a member = the claim module's ONE predicate (`packages/domain/src/claim/death-report.ts`): a row in `claims` naming the
member as `deceased_member_id` **in the same Pariwar** (the predicate's own `c.pariwar_id = …` binding), **in ANY claim state**, that no
`member_found_innocent` finding (`claim_nominee_findings`) has released. Its two forms, both already exported — this story adds **no** SQL copy:

| Form | Use it for | Signature |
|---|---|---|
| Set form | a conjunct inside a query over `members` | `noStandingDeathReportSql(pariwarId: SQL, memberId: SQL)` (`death-report.ts` ~:67) → `NOT EXISTS (…)` — pass the caller's own column references, written with LITERAL qualifiers: `` sql`"members"."pariwar_id"` ``, `` sql`"members"."member_id"` `` (the `directory-read.ts` `NOT_DECEASED` precedent, ~:184-185). All four target arms select `FROM "members"` un-aliased, and the fragment's inner aliases are `claims c` / `claim_nominee_findings f`, so the literal binds to the outer row. |
| Single member, under the claim-intake key | the renewal tick, inside its candidate transaction | `lockAndReadDeathReport(client, pariwarId, memberId)` (`claim/death-report-lock.ts`, `Promise<boolean>`) — the tick already calls it FIRST; use its return value |
| Single member, test pre-check | asserting a fixture is live | `isDeathReportStanding(db, pariwarId, memberId)` (`death-report.ts` ~:79) |

⛔ NOT the account-frozen overlay (`member/overlay.ts`, `NOT_ACCOUNT_FROZEN` — the directory's other half, a ratified sentence of its own); ⛔ NOT
`namedByClaimSql` (any claim, no release — the known-people / nominee-link rule); ⛔ NOT a new function wrapping the fragment.

**What is ratified and what is OUR reading** (quote these exactly; ⛔ call any of them "ratified" beyond its words):
- **Ratified:** release on innocence ONLY — `-477` Q1 B (Trustee-ratified): *"Lift on innocence only"* — scoped to *"they cannot leave or erase, and
  they stay off the public Member Directory"*. A GUILTY finding releases ⛔ claim (`death-report.ts` header ~:9-10).
- **⛔ Ratified — `-423`'s own reading:** that a claim later withdrawn or refused still counts. `-423` lists it under *"⚠ Our readings — ⛔ NOT RATIFIED"*:
  *"A claim that is later withdrawn or refused for another reason still counts"*; `death-report.ts:4` repeats *"Its reading 1 (⛔ ratified)"*. The Panel
  confirmed the same rule for ONE surface — the 3.13a message (`-508` item 5 (1), below) — ⛔ for erasure or for messages generally.
- **OUR reading (this story):** applying either rule to news, survey and renewal-reminder pushes.
  - 2026-12-13 — **RULED for these three surfaces by `-590`** (Trustee-ratified, DR + KB, option A): the pushes stop from the claim's filing and
    restart only on a District Admin's innocence finding; a refused or closed claim, or a guilty finding, never restarts them. No change to the build.
- **Panel precedents — the same KIND of cost, each accepted by the Panel** (cite them, ⛔ extend them): `-508` item 5 (1) — the Panel confirmed
  *"Once a claim is filed for the member's death, the message stops showing"*, which the entry records as including a living member whose death was
  wrongly reported, until staff record that the member is alive, with a claim only withdrawn or refused not bringing it back; `-484` Q7 A (*"A living
  member wrongly reported dead loses their place on that offer for good"*); `-477` Q1 B, for a member wrongly found GUILTY (*"A member **wrongly** found
  guilty stays locked for ever"*). Author-side precedent (⛔ Panel): `-333` D1 A (author-commit — a reported member's use of "people who know me" stopped).

Why this table and not "a new shared helper": the row's *"ONE shared predicate"* (`sprint-status.yaml` row block) is already satisfied — every gate in the
codebase that asks "has this member's death been reported?" calls `death-report.ts` or one of the N1 fence's named read-only copies
(`approval-warnings.ts` ×3, `peer-mesh-read.ts` ×2), and the fence (`apps/api/tests/unit/erasure-and-death-report-fence.test.ts`) counts the SQL copies
and the `'member_found_innocent'` literal. Calling the exported fragment adds neither, so the fence's allow-list is NOT edited.

## ⚠ Policy meaning (AI-10-1 — REQUIRED in this file; the dev agent reads it here, not in the ledger)

This story **adds a predicate to who receives the Trust's messages** (news, surveys, renewal reminders). Under DL1 (A) it does not change who is
covered, who may contribute, or anything a claim reads: a traced fact (2026-12-13, read-only trace at `25a534b4`, spot-checked) — after a claim is filed
nothing re-reads the deceased's lifecycle state, validity or membership year to decide intake, the membership check, warnings, approval, amount or
payment (`claim/intake-door.ts` runs only before the first claim exists and is open for `active-in-grace` and `lapsed-unpaid` anyway, ~:51-55;
`validity-service/src/payload.ts:57` *"Claim eligibility runs the HUMAN R5/R8 ladder and never reads `is_valid`"*).

But a renewal reminder is the WARNING that protects a living member's eligibility (`-585` Policy meaning: *"the date a renewal falls due (where the fee
is required) — a family's eligibility can turn on it"*). For a member who really died that warning protects nothing; for a LIVING member wrongly
reported dead it does — which is why DL3 is the Panel's.

**The one sentence, in the member's terms (CONFIRMED by BigDev 2026-12-13, Task 0.2 — after BigDev asked *"false death reporting doesn't discharge
the person from his duties of contribution and of course the Pariwar's fee … what happened to contribution?"*; under DL1 (A); applying the claim
module's rule to messages is OUR reading):**
> *"Once a claim saying you have died has been filed with the Trust, the Trust stops sending your phone its news, its surveys and its renewal
> reminders — even if that claim is later withdrawn or refused. They start again only if the Trust's staff find that you are alive and took no part in
> the false report, and reminders missed meanwhile are not sent late. Your duties do not change: you are still asked for your contribution in each
> cycle, and a contribution you miss is still recorded against you; where your Pariwar's fee is required you must still renew on time — and without
> the reminders, your membership can lapse."*

**The contribution duty, as built (traced 2026-12-13 at `25a534b4`; this story changes none of it):** a reported member stays on the donor roster
(`apps/jobs/src/assignable-roster.ts` reads `is_assignable` only; `deriveIsAssignable` cannot see a death — AI-7-2); is still asked — the cycle-open
push, WhatsApp and the day 5 / 10 / 13 / 14 reminders (only the bridge SMS is withheld, while the `account-frozen` overlay stands); can still pay
(`resolveMemberLivePool`, `apps/api/src/modules/member-pool/handlers.ts` ~:1348-1350, checks only `state === 'active'`; the app's pay screen has no
death gate); and a miss is still counted (`contribution/facts.ts` ~:305, *"assigned at freeze, with no live confirmation"* — no exemption), feeding the
passbook and the R7 violator scan. The automatic restoration lock-in that would end coverage is built but OFF (`restoration_discipline_imposition`,
`state: 'off'`, Panel-owned) and not scheduled. Nothing in `.decision-log.md` rules on a reported member's contribution duty.

What that sentence costs, said plainly (each is in the DL table and Task 0.5):
- **A living member wrongly reported dead** (a mistaken or fraudulent claim) stops getting the three kinds of push until a District Admin records a
  `member_found_innocent` finding (Story 6.22); a withdrawn or refused claim, or a GUILTY finding, never brings them back. **News and surveys:** this
  bites from Row 66's go-live (the lock-in cron makes them `active`), whatever the fee switch says. **Renewal:** where the fee is required they can go
  into grace and lapse **without the reminder pushes** (the in-app renewal card still shows) — and while lapsed they are not covered (`lapsed-unpaid` is
  outside `VALID_STATES`) until they pay again; a payment after a lapse buys the rest of that year (`-588` Q3 A). That half is reachable only when a
  Pariwar requires the fee (none does — Row 59) AND the reminder sink delivers (Epic 5 — today a no-op). **Contribution:** unchanged — still owed,
  still asked, still payable, a miss still recorded (above). Whether the Trust accepts either half is the Panel's (DL3).
- **The family** stops receiving those three pushes. They can still open the app and read news and open surveys (OUR reading of T2 — above), and the
  contribution loop's pushes continue (above).

**Checked against the Niyamavali? YES, at creation (2026-12-13, `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md` — the private corpus,
[[project_legal_corpus_private_repo_split]]):** SILENT on news, surveys and reminders after a reported death; **R10(B) consistent** (~:164: *"Official
communications are delivered via the **in-app surface** (the channel of record) … Missed information is the member's responsibility; members must check
the in-app surface"* — supports DL1 (A)'s in-app card and the read-surfaces reading); §2.5 (~:63-64, a 12-month rejoin lock after a lapse) is
superseded in effect by `-588` Q3 A (a payment after a lapse buys the rest of that year) and is built only for withdrawal (`member/withdrawal.ts`) —
⛔ cited as a cost; §2.3 (~:54, *"Membership renews **annually** on payment of the renewal *Vyawastha Shulk*"*)
fixes the cycle only. The Niyamavali is a rulebook, not ratified — it never blocks ([[feedback_niyamavali_rulebook_not_spec]]); BigDev on 2026-12-12:
*"niyamawali sections are out dated"* (`-582`). Task 0.3 re-reads it and records the result in the decision entry.

⚠ If BigDev picks DL1 (B) or (C), the predicate keeps a reported member `active` (in `VALID_STATES` — covered) without paying: that IS a gate on a
benefit, and Task 0.2b re-runs this whole note (a new sentence, a new Niyamavali check, and the §0 gate on the benefit).

## Acceptance Criteria

1. **News dispatch skips a member with a standing death report — both arms.** Given a published post with `audience_scope = 'members-all'`, when
   `resolveAudienceMemberIds` runs, then it returns every `active` / `active-in-grace` member of the Pariwar EXCEPT those for whom a death report stands
   ("The rule"): the conjunct `noStandingDeathReportSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`)` is added as ITS OWN element of the
   `.where(and(…))` of the `members-all` arm AND of the `state` arm (beside its correlated district subquery — keep its literal qualifiers; row
   `3-14b` will add a sibling element). `public`, `role` and `cohort` are unchanged (empty). `NEWS_DISPATCH_MEMBER_STATES` is unchanged. Pinned, each on
   a live DB with THIS test's members, each with a control member (same Pariwar, no claim) asserted present, and each fixture's pre-check asserted
   BEFORE the resolver runs (an inert fixture cannot fail — 3.14 R2-P2):
   (a) a claim in `intake_pending` ⇒ absent (pre-check: `isDeathReportStanding(A, m)` true);
   (b) a claim in a terminal state — `denied` and `closed` (`CLAIM_LIFECYCLE_STATES`, `schema/claims.ts:76`; `seedClaim` inserts terminal states
   directly) ⇒ still absent (pre-check true);
   (c) a claim released by a `member_found_innocent` finding ⇒ present again (pre-check: true after the claim insert, FALSE after the finding insert);
   (d) a claim naming the member in ANOTHER Pariwar B ⇒ no effect — run **as superuser, BEFORE `enterAppScope`** (production's jobs pool is BYPASSRLS,
   so the predicate's `c.pariwar_id` binding is the ONLY tenant guard; under `twt_app` RLS hides B's claim and the leg could not fail). Pre-check:
   `isDeathReportStanding(B, m)` true AND `(A, m)` false, both as superuser. `claims.deceased_member_id` has no FK, so B's claim can name A's member;
   (e) a claim naming a different member ⇒ no effect (pre-check: true for the named member, false for the subject) — a CONTROL, ⛔ "proven RED";
   (f) the `state` arm excludes a reported member whose posting district IS in the target state (pre-check true).
2. **Survey dispatch skips the same members — both paths.** `resolveSurveyAudienceMemberIds` adds the SAME conjunct, as its own element, to the
   `members-all` fast path and to the geo path's `.where(…)` (so a reported member is never fetched, never lifted). `SURVEY_DISPATCH_MEMBER_STATES` and
   `isMemberInSurveyAudience` are unchanged. Legs (a), (c), (d) of AC1 for `members-all` (with AC1's pre-checks; (d) as superuser), and one
   `state`-scoped leg (the geo path's only scope that can resolve non-empty — `surveys/audience.ts` ~:94-148). ⚠ `surveys.spec.ts`'s existing fan-out
   legs call `enterAppScope` FIRST; the new legs seed members and claims BEFORE entering scope (a Pariwar-B claim cannot be inserted in A's scope — RLS
   WITH CHECK). The function's header *"ONE AUTHORITY, NOT TWO"* is corrected, ⛔ deleted: the notified set is now a SUBSET of what the read shows (a
   member named by a standing death report is not notified but can still read the survey — Story 3.14a); every member notified is still one the read
   shows it to.
3. **The renewal tick sends no reminder for a member with a standing death report — and its lifecycle carries on (DL1 (A)).** In
   `runRenewalLifecycleTick`, step (b) KEEPS calling `lockAndReadDeathReport` FIRST and unconditionally (the key is still the 3.19 DL7 (B) serialisation
   with every receipt writer and staff's confirm) and now KEEPS its value: `const deathReported = await lockAndReadDeathReport(…)`. When it is `true`:
   the Day-0 marker, the fee-switch read and the ONE transition per tick run exactly as today, and in step (3) — the offset loop, the ONLY place a
   reminder is decided — a matching offset pushes NO `RenewalReminder` and instead records the member id in a NEW `RenewalTickResult.deathReported:
   string[]` (the offsets are distinct, so at most one matches per tick; a reported member on a non-reminder day is not listed — the list counts
   withheld reminders, never "reported members scanned"). Pinned on a live DB, the fee REQUIRED by injecting `isFeeRequired` (never a flag row), ticking
   at the real `now` with the member's whole history shifted ([[feedback_story_validate_footguns]] #82 (b)):
   (a) a reported `active` member at **P + 30** ⇒ `member.grace_entered` IS appended (the lifecycle carries on), no reminder for them, `deathReported`
   holds them; a control member in the same Pariwar at P + 30 ⇒ `grace_entered` and exactly one reminder (`renewal-fee-switch.spec.ts` ~:58-70 pins that
   both happen in one tick);
   (b) a reported `active` member at **P + 2 d** (not a reminder day) ⇒ `grace_entered` appended and `deathReported` does NOT hold them — pins "only when
   a reminder day matched" (the "no reminder" half is a control here, ⛔ mutant-proven; 2 d, ⛔ 1 d — at 1 d the grace start equals the seed instant);
   (c) a released report (`member_found_innocent`) at P + 30 ⇒ the reminder is pushed, `deathReported` empty;
   (d) fee OPTIONAL, a reported `active` member at P + 30 ⇒ no reminder, `deathReported` EMPTY, ⛔ `grace_entered` (the switch arm returns at ~:427,
   before step (3) — catches a mutant that records `deathReported` right after the death read).
   Every leg also asserts `skippedLockTimeout`, `failed` and `skippedRaced` hold none of THIS run's members (a lock-timeout skip must not make "no
   reminder" pass), and ⛔ asserts on the Day-0 marker (unscoped ticks in other specs write it). The pre-classification and the scan are UNCHANGED (the
   scan reads no claim; the answer under the key is the authority — 3.14 DL8's shape).
   - If BigDev picks **DL1 (B)** instead: a standing report returns from the candidate transaction after the Day-0 marker and BEFORE the fee-switch read
     (no transition, no reminder), the outcome is counted `deathReported` on every tick it is due, legs (a) and (b) assert NO `grace_entered`, and (b)
     asserts `deathReported` DOES hold them. Amend this AC,
     Task 3, the Policy meaning (re-run — see above) and DL3 before any code (Task 0.2b).
4. **The jobs glue reports it, without an alarm.** `apps/jobs/src/member-renewal-lifecycle.ts` adds `deathReported: result.deathReported.length` to BOTH
   per-tick outputs: the `console.info` JSON beside `neverPaid` (~:234-251) AND the worker's return object (~:287-299). ⛔ An alarm line: a reported
   member is a normal population, like `neverPaid` (the file header, ~:32-34, gains it in the "⛔ an alarm for …" sentence).
   `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts`: its `emptyResult()` fixture (~:33-50) gains `deathReported: []` (else `tsc` fails —
   `apps/jobs/tsconfig.json` includes `tests/**` — and every leg reaching the info line throws); the R15 all-distinct leg gains a non-zero
   `deathReported` and its exact `toEqual` (~:134-146) gains the key; a NEW leg spies `console.info` and asserts the `deathReported` key (nothing pins
   the info JSON today).
5. **ONE predicate, no new copy, no new cycle.** No file outside `claim/death-report.ts` gains the release SQL or the `'member_found_innocent'` literal in
   non-comment source; the N1 fence stays green with its allow-list UNEDITED. `news-blog/audience.ts` and `surveys/read.ts` import
   `noStandingDeathReportSql` from `../claim/death-report.js` (a LEAF: its only runtime import is `drizzle-orm`; `../db.js` / `../ids/index.js` are
   type-only — the fence's TR1), so no runtime init cycle is added ([[project_type_only_import_cycle_trap]] — the domain UNIT suite loads the whole
   barrel at runtime via `tests/attribution-code/exports.test.ts:10`; run it, not only `tsc`). `death-report.ts`'s header list of callers ("⭐ Every gate
   that asks …") gains the two dispatch readers; `death-report-lock.ts`'s header clause on the renewal tick (~:10-12: *"the renewal tick … and BOTH
   receipt writers … none refuses on a standing report"*) gains *"from Story 3.14a the renewal tick withholds the reminders (DL1)"* — ⛔ the lock-in
   tick's clause (~:9-10, DL4 A), which stays.
6. **Comments that are now false are corrected.** `news-blog/audience.ts`'s header (*"`members-all` → every active/in-grace member"*) and the
   `NEWS_DISPATCH_MEMBER_STATES` doc; `renewal-scheduler.ts`'s header step (b) (*"the report it reads is ignored"*) and step (f); the
   `RenewalTickResult` doc. Each names Story 3.14a and the rule. ⛔ A moderation word is added anywhere — the removed-member filter is row `3-14b`'s
   (`-584` Q3 A); the news comment's *"a suspended member still receives Pariwar news, which is the intended reach"* stays as written.
7. **(DL2 (A)) The lock-in tick's already-aborted guard (`deferred-work.md` `3.19-CR2-W1`, whose re-trigger names this row).** In
   `packages/domain/src/member/lock-in-expiry.ts` (~:367) `if (!spent && lastStarted !== null && opts.signal?.aborted) spent = true;` loses
   `lastStarted !== null` (the first-candidate exemption belongs to the TIME budget only — the exact fix Story 3.19 round 1 R1 made in the renewal tick),
   and the ring keeps the position it was given when nothing started: today's `resumeAfter: result.unprocessed.length > 0 ? lastStarted : null` (~:431)
   becomes `result.unprocessed.length > 0 ? (lastStarted ?? opts.startAfter ?? null) : null` (the renewal tick's R6 form, `renewal-scheduler.ts`
   ~:479). The docs that describe the old behaviour are corrected with it: the header (~:43), the `signal` doc (~:120-122), the `unprocessed` doc
   (~:145, today *"Candidates not started because the budget ran out"*) and the `resumeAfter` doc (~:147-149) — TARGET wording taken from the renewal
   tick's docs (`renewal-scheduler.ts` ~:109, *"or the job was aborted"*; ~:112-113, *"when NONE started (the job was aborted before the first
   candidate) the `startAfter` this tick was GIVEN"*). Tests:
   - **REWRITE (expected edit)** the existing leg `lock-in-expiry.spec.ts` ~:441-455 *"R2-P6 — an aborted job starts no further candidate: the first
     still starts (the ring advances)…"* — it pins today's behaviour and goes RED. New form: already aborted ⇒ `expiredPendingValid` `[]`, every due
     member `unprocessed`, no `lock_in_expired` appended, `resumeAfter` `null` (no `startAfter` given); its second half (the next, un-aborted tick)
     now finishes ALL THREE — today's `[m2, m3]` (~:453) becomes `[m1, m2, m3]`.
   - **ADD** a leg: an already-aborted tick GIVEN `startAfter` ⇒ `resumeAfter === startAfter`.
   - Shape copied from `packages/domain/tests/integration/member/renewal-membership-year.spec.ts` ~:111-156 (*"an already-aborted tick starts no
     candidate…"*, *"⭐ R6: … resumeAfter = startAfter"*) — ⛔ `renewal-tick-controls.spec.ts`, which has no abort leg. Today's code fails both.
   ⛔ Any other change to the lock-in tick (DL4 A stands — a reported member's lock-in still ends; this story adds no death guard there).
   - If BigDev picks **DL2 (B)**: AC7 and Task 4 are dropped; Task 0.5 writes a dated line on `3.19-CR2-W1` correcting its re-trigger (rows `3-14a` /
     `3-14b` add no guard to the LOCK-IN tick — DL4 A) to *"the next change to `lock-in-expiry.ts`"*.
8. **Records (governance before code; nothing written ahead of its evidence; closure at landing only).**
   - **Task 0 (before code):** decision entry `-589` (author-commit; id re-derived live) committed ALONE — carrying DL1–DL4, the NARROWING of `-582`
     item 4 by name (DL1), the Policy-meaning sentence as OUR reading, the Niyamavali result, DL3's routing, and "Not decided here" (the contribution
     loop; the in-app cards; the read surfaces; the C2-D4 / Row 40 hook re-trigger). `epics.md` gains a Story 3.14a block after 3.14 (saying the 3.8
     half is NARROWED to reminders by `-589`). `deferred-work.md`: on `3.14-N4`, `3.19-CR2-W2` and (DL2 (A)) `3.19-CR2-W1` a dated line *"owner:
     Story 3.14a (`-589`), in progress — stays OPEN; Closed by only at landing"* (⛔ "built" — no code exists yet); a dated line on `3.19-CR2-W4` (the
     new `deathReported` counter joins its over-count pattern); NEW items per DL3 and for the in-app cards and the verifier-console display. Roster:
     DL3 (B) — a NEW leg on Row 66 for the news / survey half (by dated line; the next free letter — `(g)` at `25a534b4`, re-read live) and a NEW leg on
     Row 67 for the renewal half (`(f)` at `25a534b4`, re-read live) + a pointer line on Row 59. `-589` names `-582` item 4, Row 66 (d) and the `3-14a`
     row block BY NAME as narrowed (DL1). Row blocks:
     a dated line on `3-14b` (the shared edit points — "Coordination with row 3-14b" below) and on `3-19a` (the in-app card item).
   - **Landing only:** "**Closed by** Story 3.14a" on `3.14-N4`, `3.19-CR2-W2` (naming what stays OPEN: the in-app cards item and DL3's item) and (DL2
     (A)) `3.19-CR2-W1` ([[feedback_closure_language_precision]]); the "Story 3.14 LANDED … NOT closed" list; roster Row 66 — leg (d) read as **MET as
     narrowed by `-589`** (Row 57 (c)'s precedent, ⛔ "merged ≠ live"); Row 67 — a dated line (its "owned by other rows" names 3-14a's guard).

## Decisions this story PROPOSES (answered at Task 0 — the dev agent asks BigDev; never assumes)

Template §0 gate applied to each. **DL1 is a MIXED question — two questions** (template §0): what the tick does for a member who REALLY died is "what
the code should do" inside `-582` item 4, whose gate made it the author's *"because stopping the Trust's messages to a dead member's phone changes
nothing a living person is owed"* (`-582`, Decision type); what a LIVING member wrongly reported dead is sent is the Panel's (`-584` §0 gave the Panel
*"who receives the Trust's messages and asks"*; the note's Q3: *"it is who the Trust sends messages to"*) — that half is DL3. DL2 and DL4 are the
author's.

| # | Question | Options (recommended first) | Why |
|---|---|---|---|
| DL1 | What the renewal tick skips for a member with a standing report — the build default, decided for a member who really died, and **built as such until the Panel answers DL3** | **(A)** the reminders only — the Day-0 marker, grace and lapse run as for anyone (AC3). (B) the reminders AND the transitions: the member is held where they are (Day-0 marker still written — a fact) while the report stands; on release the tick resumes one step per tick. (C) everything, the marker included. | (A) matches T2's words (*"renewal reminders will stop reaching ANY member who has been reported dead"*). It is **narrower** than `-582` item 4's *"the 3.8 renewal steps"* (also the row block, Row 66 (d), `epics.md`), so `-589` must say it NARROWS item 4 BY NAME, citing T2 as the wording the Panel saw ([[feedback_supersede_never_reinterpret]]). Extending `-582` DL4 A's *"expiry is a lifecycle fact"* from the lock-in to grace and lapse is an analogy — OUR reading; `-582` item 4's own "Not chosen: (B) … leaves the lifecycle wrong while the overlay stands" may be cited as the same analogy. Traced: no claim path reads the deceased's state after filing, so a post-death lapse changes nothing owed under the claim. Side effects of (A), both only where the fee is required: (i) the claim verifier console's validity panel (`apps/api/src/modules/claims/claims.verifier-console.handlers.ts` `assembleValidity`, ~:816, computed at `now`; shown by `apps/admin/src/modules/claim-verification/SignalsPanel.tsx`) flips to "Not active" / "Not valid" for a member who was `active` at death — display only, could mislead a human → a NEW deferred item (Task 0.5), owner BigDev; (ii) a lapsed dead member drops off the donor roster in later cycles (`assignable-roster.ts` reads `is_assignable` at cycle freeze). (B)/(C) keep a reported member `active` — covered — for ever (a withdrawn claim stands): for a living member wrongly reported that is a benefit the Panel never gave, so (B)/(C) would themselves be a Panel question and re-open AI-10-1 (Task 0.2b). |
| DL2 | `3.19-CR2-W1` (the lock-in tick starts its first candidate on an already-aborted job) — its re-trigger names rows `3-14a` / `3-14b` "(both add a per-candidate guard to that tick)" | **(A)** fix it here (AC7): one condition, the ring line, the docs, the R2-P6 leg rewritten and one leg added (shape from `renewal-membership-year.spec.ts` ~:111-156). (B) don't; correct the trigger (this row adds no guard to the LOCK-IN tick — DL4 A) to "the next change to `lock-in-expiry.ts`". | The trigger's premise is half wrong (3-14a guards the RENEWAL tick, not the lock-in tick), but it names this row, and the fix is already designed and proven in the sibling tick. (A) costs ~10 lines + the docs + one rewritten and one new leg, and removes a known defect before Row 66 deploys that cron. (B) is honest too, and keeps this story to its three readers. |
| DL3 | **The Panel's question** (Policy meaning, first cost): a LIVING member wrongly reported dead gets no news, survey or renewal-reminder pushes while the report stands (a withdrawn or refused claim, or a guilty finding, never lifts it), and where the fee is required can lapse without reminder pushes (not covered while lapsed, until they pay again — `-588` Q3 A). How and when is it asked? | **(B) gated by two legs, one per half:** a NEW `deferred-work.md` item (owner BigDev) AND (i) a NEW leg on roster **Row 66** (the next free letter, by dated line), *"the Panel's answer on a living member wrongly reported dead receiving no news or survey pushes — before the lock-in expiry cron is deployed"*; (ii) a NEW leg on roster **Row 67** (the next free letter, by dated line — 3.19 round 2's R5 precedent: a trigger in prose *"a first fee-required flip could walk past"*), *"the Panel's answer on a living member wrongly reported dead receiving no renewal reminders — before the first Pariwar is made fee-required or before the renewal-reminder sink delivers, whichever is first"*; a pointer line on Row 59. Asked as a one-line non-blocking confirm in the next Panel note that goes out (`-508`'s shape) — Row 66 (a) and (c) already wait on Panel answers, so (i) adds no new kind of wait. (A) a short non-blocking Panel question from THIS story now (template; Hindi shown to BigDev first; the build does not wait). | ⛔ An author-acceptance option: `-582`'s author gate rested on "changes nothing a living person is owed", which fails here, and the Panel has accepted the same kind of cost three times (`-508` item 5 (1), `-484` Q7 A; `-477` Q1 B for a member wrongly found guilty — "The rule") — each time as the Panel's. The build may proceed on DL1 (A) because nothing reaches anyone today: the NEWS / SURVEY half bites only from Row 66's go-live (nobody is `active` until the lock-in cron deploys), and the RENEWAL half is unreachable on three counts (`joining_fee_required` off; the reminder sink a no-op; the renewal job not deployed — Row 67). (B) puts a LEG, not prose, on each gate that would make a half reachable — the news / survey half must NOT wait for a fee flip that may never come. The `-508` precedent (Panel) and `-333` D1 A (author-commit) suggest a lost push will be treated like a lost in-app message — OUR expectation, ⛔ a told line. ⛔ "Shown to the Panel" until a note is SENT ([[feedback_shown_to_panel_means_sent]]); ⛔ the question in a TOLD line ([[feedback_told_line_must_not_carry_panel_choice]]). |
| DL4 | Where the news / survey filter lives | **(A)** a conjunct inside each resolver's SQL (AC1, AC2) — set-based, both arms. (B) a post-filter in the two workers (`news-publish.ts`, `survey-publish.ts`) — one `isDeathReportStanding` per member. (C) a real `LifecycleSuppressionHook` injected at `dispatch` (`channels/dispatch.ts`, the "single suppression boundary"). | (A) chooses the AUDIENCE — the resolvers already select by state, and a reported member is simply not selected; it suppresses no delivery already addressed, so it does not reimplement the dispatcher's boundary (recorded with its reason — "Why this exists"). (B) is an N+1 over a fan-out that runs against a 4L-member Pariwar (both workers' comments forbid per-member reads), and leaves the domain resolvers — which every test and any future caller use — unfiltered. (C) is the boundary's own design, but production injects no hook (C2-D4; Row 40 waits on the member-state read model), and the hook would also reach the contribution loop (shared `contributionNotifyDeps`) — a reach this row has no mandate to change. (A) is the directory's proven shape; `claims_deceased_member_id_idx` exists (0051:73). The decision entry carries the C2-D4 / Row 40 re-trigger. |

## Everything this landing triggers (Task 0.5 re-reads the live text and disposes each — ⛔ none left pointing at "3-14a lands")

| Pointer (`deferred-work.md` unless named) | What it says (as found 2026-12-13) | Disposition (PROPOSED) |
|---|---|---|
| `3.14-N4` (~16497) | Readers of `active` with no death-report check: news, surveys, 3.8; owner row `3-14a` | Task 0.5: dated line *"owner: Story 3.14a (`-589`), in progress — stays OPEN"*. Landing: **Closed by** Story 3.14a (the 3.8 half as narrowed by `-589`) |
| `3.19-CR2-W2` (~16553) | Renewal reminders not held back for a standing death report; "what a deceased member's family is sent is the Epic 5 dispatcher's to settle — and may be a Panel question"; re-trigger the Epic 5 sink story | Task 0.5: the same in-progress line. Landing: **Closed by** Story 3.14a for the pushes (`-582`'s gate decided the dead-member half as the author's; T2) — naming what stays OPEN: the in-app cards item and DL3's item |
| `3.19-CR2-W1` (~16552) | The lock-in tick's already-aborted guard; re-trigger names rows `3-14a` / `3-14b` | DL2 (A): Task 0.5 in-progress line; landing **Closed by** Story 3.14a. DL2 (B): a dated line correcting the trigger |
| `3.19-CR2-W4` (~16555) | Counters inside the candidate transaction may over-count on a rolled-back candidate | Task 0.5: dated line — `deathReported` joins the pattern (pushed in step (3); over-counts only if COMMIT fails after the push); not fixed here |
| "Story 3.14 LANDED … NOT closed" list (~16537) | `3.14-N4` — row `3-14a` | Dated line AT landing |
| Living member wrongly reported dead (NEW, DL3) | No news / survey / reminder pushes while the report stands; can lapse where the fee is required | Per DL3 — (B): a NEW item + a NEW Row 66 leg (news / surveys) + a NEW Row 67 leg (reminders) + a Row 59 pointer |
| In-app cards on a reported member's Home (NEW) | The never-paid "Membership fee" card (built, 3.17 DL6 (a)), the renewal card (fee required, `-586` item 2) and row `3-19a`'s card (fee optional) still show on a dead member's phone; hiding any narrows a Panel-ruled audience | NEW item, owner BigDev, a Panel question when raised; trigger *"before the lock-in expiry cron is deployed (Row 66), before row `3-19a` lands, or before the first Pariwar is made fee-required — whichever is first"*; a dated line on row `3-19a`'s block |
| Verifier console validity panel after a post-death lapse (NEW, DL1 (A) cost (i)) | "Not active" / "Not valid" computed at `now` for a member who was `active` at death — display only | NEW item, owner BigDev; trigger *"the first Pariwar makes the fee required"* (no lapse can happen before) |
| A reported member assigned to the pool for their OWN death claim (NEW — BigDev 2026-12-13: "New deferred item") | Pool assignment hashes the whole roster (`pool/assign.ts` ~:28-34, *"verdict-blind"*); the roster cannot see a death (AI-7-2), so nothing stops the member a claim names being assigned to that claim's pool | Task 0.5: NEW item under the "deceased on the roster" gap, owner BigDev; changing the roster is likely a Panel question (who is asked to contribute; AI-7-2 is an engineering invariant, ⛔ ratified text, which `-584`
item 3 — Trustee-ratified — left standing *"for the donor roster"*); trigger *"before the first death claim's pool is frozen in production"*; ⛔ code here |
| Read surfaces + the contribution loop (said, not built) | The family can still READ news / surveys; contribution pushes continue (AI-7-2) | ⛔ an item unless BigDev wants one; recorded in the decision entry's "Not decided here" |
| roster Row 66 leg (d) (`docs/launch-gate-inventory/inventory-roster.md`) | *"row `3-14a-…` landed (news, surveys and the 3.8 steps skip a member with a standing death report)"*; legs (a)–(f) | Task 0.5: DL3 (B)'s new leg (g) (dated line). Landing: (d) read as **MET as narrowed by `-589`**; Row 66 stays OPEN on its other open legs |
| roster Row 67 | "owned by other rows" names *"the per-member guards of rows `3-14a` / `3-14b` on the same job (Row 66 (d))"*; legs (a)–(d) MET, (e) OPEN at `25a534b4` | Task 0.5: DL3 (B)'s new leg (dated line). Landing: a dated line (3-14a's guard landed) |
| `sprint-status.yaml` row `3-14b` block | Adds ONE "removed" predicate to the same three readers | Task 0.5: a dated line listing the shared edit points ("Coordination with row 3-14b") |
| `sprint-status.yaml` row `3-17a` block | Widens the renewal job's never-paid arm; adds NO guard | ⛔ edit — its new candidates pass through step (3), so this story's guard covers them |
| `sprint-status.yaml` row `3-19a` block | The `-586` card | Task 0.5: a dated line pointing at the in-app cards item |

### Coordination with row 3-14b (the removed-member filter — same files, later)
Row `3-14b` (`-584` Q3 A) adds ONE "removed" predicate to the SAME edit points: `news-blog/audience.ts` both arms; `surveys/read.ts` both paths and the
"ONE AUTHORITY" header this story rewrites; `renewal-scheduler.ts` step (3), `RenewalTickResult` and the jobs info output / return object. So: add this
story's conjunct as its own element of `and(…)` (3-14b adds a sibling element, ⛔ edits this one); write the "ONE AUTHORITY" correction so it can take a
second exclusion; and keep `deathReported` meaning ONLY a standing death report. Under THIS story a reported member is counted in `deathReported`
whatever else holds; whether a member both reported and removed stays counted here is row `3-14b`'s decision.

## Tasks / Subtasks

> Per [[feedback_governance_commits_precede_implementation]]: the decision entry is committed FIRST, alone, on this branch, before any code. Per
> [[feedback_spec_edits_must_propagate_to_tasks]]: every AC above is carried by a Task below — if you change an AC, change its Task.

- [x] **Task 0 — Preflight and records (BEFORE any code)** (AC: 8)
  - [x] 0.1 Work ONLY in this worktree, by absolute path ([[feedback_worktree_session_never_cd_to_main_checkout]]); `git branch --show-current` before EVERY
        commit ([[feedback_concurrent_review_agents_mutate_tree]]). `git fetch origin`; rebase onto `origin/main` if it moved. Re-derive LIVE on every ref
        and worktree (`git worktree list` immediately before each commit): the next decision id (`-589` on `25a534b4`; peers: `story/14-5-…` at `-581`,
        `story/3-14-…` at `-586`), the ledger letter (`2026-12-13l` is this story's creation line ⇒ next `2026-12-13m`, unless it moved), the next free
        leg letters on Row 66 (`(g)` at `25a534b4`) and Row 67 (`(f)`). No migration (high-water `0237`, untouched).
        **2026-12-13 (dev):** `git fetch origin` — `origin/main` still `25a534b4` (no rebase owed); branch checked before the code
        commit `266136b1`; no migration added (237 applied on a fresh container).
  - [x] 0.2 Put DL1–DL4 to BigDev (recommended first, one `AskUserQuestion` round; DL1 with its two-question split, DL3 as the Panel's question with its
        routing options), plus the Policy-meaning sentence. Record the answers in the decision entry.
        **ANSWERED 2026-12-13 (BigDev, two dialogs):** DL1 *"A: reminders only (Recommended)"*; DL2 *"A: fix it here (Recommended)"*; DL3 *"B: gate by
        two legs (Recommended)"*; DL4 *"A: in each resolver's SQL (Recommended)"*. On the sentence BigDev asked *"false death reporting deosn't discharge
        the person from his duties of contribution and of course the Pariwar's fee. You have included the pariwar's fee, what happened to
        contribution ?"* — traced (Policy meaning, "The contribution duty, as built"); the revised sentence *"Use the revised sentence (Recommended)"*;
        the own-pool gap *"New deferred item (Recommended)"*.
  - [x] 0.2b (Every DL answer is the recommended option; the sentence was amended in place.) If any answer differs from the recommended option, amend "The rule", every AC, every Task, the triggers table and the Policy-meaning
        sentence that carry the old answer BEFORE any code, and grep the file for the old wording ([[feedback_re_rank_options_after_validate_findings]]).
        DL1 (B) or (C): re-run the AI-10-1 note (a benefit gate) and put that choice's own Panel question.
  - [x] 0.3 Re-read the Niyamavali (§2.3, §2.5, R10(B), and a search for news / notice / survey / reminder / death / मृत्यु) and record the result in the
        decision entry (at creation: silent on the subject; R10(B) consistent; §2.5 superseded in effect by `-588` Q3 A — ⛔ a cost).
        **DONE 2026-12-13:** silent on news / surveys / reminders after a reported death; CONSISTENT — R10(B) (~:164), R7(G) (~:81, *"Personal events do
        not excuse a missed contribution"*) and §1.2 / §4.2 / §3.3 (contribution voluntary, *"not a legally enforceable debt"*, bears on standing) agree
        with `-589` item 6; §2.3 fixes the cycle; §2.5 ⛔ a cost. Recorded in `-589`.
  - [x] 0.4 **DONE 2026-12-13 — `2026-12-13-589` committed ALONE `00523fe4`** (id re-derived live on every ref and worktree; DL3 (B), so no routing
        note now). Decision entry (author-commit) carrying DL1–DL4, the narrowing of `-582` item 4, roster Row 66 (d) and the `3-14a` row block BY NAME, the
        Policy-meaning sentence (labelled OUR reading),
        the ratified-vs-reading table of "The rule", DL3's routing, the Niyamavali result and "Not decided here" — written FIRST, committed ALONE
        (`governance(3.14a): …`). Anchor the insert on `^### Decision ` with `re.M` (the preamble quotes the heading); try the write first, ask once if
        refused ([[project_decision_log_writes_user_inserted]]). If DL3 (A): the routing note from the template, committed alone, Hindi to BigDev first.
  - [x] 0.5 **DONE 2026-12-13** (in-progress lines on `3.14-N4`, `3.19-CR2-W1`, `3.19-CR2-W2`; a line on `3.19-CR2-W4`; NEW `3.14a-P1`, `3.14a-D1`,
        `3.14a-D2`, `3.14a-D3`; roster Row 66 (g) + (d) narrowed, Row 67 (f), a Row 59 pointer; row blocks 3-14a, 3-14b, 3-19a). Dispose every row of "Everything this landing triggers" that says "Task 0.5" (in-progress lines, NEW items with owners and triggers, the Row 67
        leg, the Row 59 pointer, the row-block dated lines). ⛔ "built" or "Closed by" before landing ([[feedback_record_unattested_no_backfill]]).
  - [x] 0.6 **DONE 2026-12-13.** Add the **Story 3.14a** block to `epics.md` after Story 3.14 (this story's ACs, summarised; the 3.8 half narrowed to reminders by `-589`).
  - [x] 0.7 **DONE 2026-12-13 — ledger `2026-12-13p`, row → `in-progress`.** Ledger line in `sprint-status.yaml` — SAFE prepend ([[project_sprint_status_safe_prepend]]; read first, guard on size, verify `yaml.safe_load`
        and the row count); row `ready-for-dev → in-progress`.

- [x] **Task 1 — News dispatch** (AC: 1, 5, 6)
  - [x] 1.1 `packages/domain/src/news-blog/audience.ts`: import `noStandingDeathReportSql` from `../claim/death-report.js`; add the conjunct as its own
        element of the `members-all` and `state` arms' `.where(and(…))`. Keep every existing comment about literal qualifiers, fail-closed and "⛔ NO
        `.limit()`". Correct the header's `members-all` bullet and the `NEWS_DISPATCH_MEMBER_STATES` doc (AC6).
  - [x] 1.2 Legs in `packages/domain/tests/integration/news-blog/news-blog.spec.ts` (`members-all`, ~:220-230 seeds before `enterAppScope`) and
        `packages/domain/tests/integration/member-geo/news-blog-state-audience.spec.ts` (`state`, ~:48-61) — AC1 (a)–(f) with each leg's pre-check; leg
        (d) as superuser before `enterAppScope`. Seed claims with `seedClaim` (`tests/integration/_helpers.ts:432`, `deceasedMemberId`, `currentState`;
        it sets and resets `app.claim_state_writer` itself; no nominee or case rows needed). A released claim needs a `claim_nominee_findings` row:
        NOT NULL `finding_id` (uuid PRIMARY KEY, NO default — 0119:293), `claim_case_id` (FK → claims), `pariwar_id`, `kind = 'member_found_innocent'`, `recorded_by_actor_id`, `recorded_by_display`; `rank`
        NULL; at most one innocent-or-guilty finding per claim (`0196:26`). Copy the local `innocent()` helper from
        `tests/integration/claim/death-report.spec.ts` ~:19-29 (not exported) — ⛔ export it from `src`, and keep the `'member_found_innocent'` literal in
        TEST files only (the N1 fence scans `src`).

- [x] **Task 2 — Survey dispatch** (AC: 2, 5)
  - [x] 2.1 `packages/domain/src/surveys/read.ts`: the same conjunct, as its own element, on both paths of `resolveSurveyAudienceMemberIds`; correct the
        "ONE AUTHORITY" header (AC2) so it can take 3-14b's second exclusion — ⛔ touch `isMemberInSurveyAudience` or `SURVEY_DISPATCH_MEMBER_STATES`.
  - [x] 2.2 Legs in `packages/domain/tests/integration/surveys/surveys.spec.ts` beside the existing `resolveSurveyAudienceMemberIds` legs (~:618-669) —
        seed members and claims BEFORE `enterAppScope` (AC2's ⚠); leg (d) as superuser.

- [x] **Task 3 — Renewal reminders** (AC: 3, 4, 6)
  - [x] 3.1 `packages/domain/src/member/renewal-scheduler.ts`: keep the value of `lockAndReadDeathReport`; in step (3)'s offset loop, when it is `true`,
        push no reminder and push the member id to `deathReported` instead (AC3). Add `deathReported: string[]` to `RenewalTickResult` (doc: "a reminder
        due today was withheld — a standing death report (Story 3.14a, DL1)") and to the `result` initialiser (~:340-355). Counted INSIDE the candidate
        transaction like the other counters (`3.19-CR2-W4` — over-counts only if COMMIT fails after the push; not fixed here). Correct the header's step
        (b) / (f) text (AC6). ⛔ Change the scan, the pre-classification, the order of reads, `RENEWAL_REMINDER_OFFSETS` or the `FeeRequiredReader`
        contract.
  - [x] 3.2 `apps/jobs/src/member-renewal-lifecycle.ts`: `deathReported` in the info JSON AND the worker return object; header sentence (AC4).
        `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts`: `emptyResult()` gains `deathReported: []`; the R15 leg and its `toEqual` gain the key
        (non-zero); a NEW `console.info` spy leg asserts the key.
  - [x] 3.3 Live-DB legs (AC3 (a)–(d)) in a NEW `packages/domain/tests/integration/member/renewal-death-report.spec.ts`, own-committing (the tick commits
        per candidate — the rollback helpers do not apply), every tick scoped with `pariwarIds: [p]`, fresh Pariwars, assertions on THIS run's member ids
        ([[project_ci_flakes_seen_2026_12_02]]; `3.19-CR3-W3`). Fee required ONLY by injection (`const required: FeeRequiredReader = async () => true`) —
        ⛔ a `joining_fee_required` flag row (other specs' unscoped ticks would read it). Seed the member with the `renewal-fee-switch.spec.ts` helpers
        (~:33-45: `yearBefore` + `activeMember` — `seedMembershipYearMember(pool, { pariwarId, state: 'active', joinedAt: yearBefore(P), payments:
        [joinedAt], joining: 'submitted' })`) with `P = now − 30 d` (or `− 2 d` for leg (b)), then tick at `new Date()`. The tick compares
        `toISTDateString` of JS instants (~:451-453) — ⛔ SQL `current_date`; the only risk is an IST midnight between seed and tick. Seed the claim the
        way `lock-in-expiry.spec.ts`'s DL4 leg does (~:322-331: a raw `INSERT INTO claims … 'intake_pending'` under `SET LOCAL app.claim_state_writer =
        'on'`, committed) and assert `isDeathReportStanding` true before the tick. For (c): commit the claim, assert true, THEN commit the finding (with
        `finding_id`) in a SECOND transaction and assert false — one transaction for both leaves no "true" check, and a fixture with no claim at all
        would pass.

- [x] **Task 4 — (DL2 (A) only) The lock-in tick's abort guard** (AC: 7)
  - [x] 4.1 `packages/domain/src/member/lock-in-expiry.ts`: drop `lastStarted !== null` from the abort line; `resumeAfter` keeps `opts.startAfter` when
        nothing started; correct the header (~:43), `signal` (~:120-122), `unprocessed` (~:145) and `resumeAfter` (~:147-149) docs. No other code change.
  - [x] 4.2 REWRITE the R2-P6 leg (`lock-in-expiry.spec.ts` ~:441-455) into the already-aborted leg; ADD the `startAfter` leg; shape from
        `renewal-membership-year.spec.ts` ~:111-156.

- [x] **Task 5 — Proofs and gates** (AC: 1–7)
  - [x] 5.1 Every new leg is run against a mutant of the code it protects; say "proven RED" only for legs actually mutated
        ([[feedback_say_proven_red_only_for_legs_actually_mutated]]). The mutants:
        - the conjunct removed from ONE arm / path at a time (news `members-all`, news `state`, survey fast path, survey geo path);
        - the Pariwar binding broken: `` sql`c.pariwar_id` `` passed as the pariwar expression (renders `c.pariwar_id = c.pariwar_id`, a tautology) —
          RED on leg (d) run as superuser. ⛔ "the Column objects" as a mutant: drizzle 0.45.2 renders a Column inside `sql` as `"members"."pariwar_id"`
          (`drizzle-orm/sql/sql.js` ~:118-127) — byte-identical to the literal, an EQUIVALENT mutant. The literals stay the house convention;
        - the conjunct swapped for `namedByClaimSql` (no release) — RED on the (c) legs; for the renewal (c) leg, the `lockAndReadDeathReport` value
          replaced by an any-claim read;
        - the `deathReported` guard removed (RED on AC3 (a)); `deathReported` recorded right after the death read, before the switch (RED on (b) and (d));
        - AC7: the abort fix alone reverted (RED on the already-aborted leg); the ring line alone reverted (RED on the `startAfter` leg).
        Legs (e) and AC3 (b)'s "no reminder" half are CONTROLS. `vitest -t` is a regex — a name with `(a)` matches nothing
        ([[project_vitest_t_filter_regex_false_green]]).
  - [x] 5.2 `EXPLAIN (ANALYZE, BUFFERS)` of the news `members-all` query with the conjunct at ≥ 10k `active` members in one Pariwar and ≥ 100 claims (some
        released), run as the superuser / BYPASSRLS login inside a `SET LOCAL app.pariwar_id` transaction — the jobs worker's posture (Facts:
        `withPariwarScope` sets no role; a `twt_app` plan adds RLS quals the worker never has) — on `postgres:16.16`; record it in the Debug Log. Expected: both `NOT EXISTS` pulled up into anti-joins on
        `claims_deceased_member_id_idx` (0051:73) and `claim_nominee_findings_claim_case_id_idx` (0119:314) / the partial unique `…_one_member_finding_per_claim_uq`
        (0196:26). An index only with evidence (none expected).
  - [x] 5.3 The N1 fence (`apps/api/tests/unit/erasure-and-death-report-fence.test.ts`) passes UNEDITED; the domain UNIT suite passes (import cycle);
        `typecheck` in domain and jobs (the wrapper fixture), lint (ESLint runs per package cwd — [[project_eslint_config_per_package_cwd]]).
  - [x] 5.4 `ci:local` on a fresh dedicated container (`postgres:16.16-alpine` — 3.14 / 3.19 practice; known machine-load reds: [[index_ci_and_db_tests]]);
        the friction-budget gate may need a "Story 3.14a disposition" block ([[project_friction_budget_baseline_ratchet]]). GitHub `ci.yml` on the PR tip
        is the judge; `code-escrow-mirror` is red on every push for an unrelated reason ([[project_code_escrow_mirror_red_on_every_push]]).

- [x] **Task 6 — Landing and records** — ✅ DONE 2026-12-13 (landed after code review rounds 1-2) (3.14 / 3.19 practice: the land waits for review; the AC8 "Landing only" records
      are written only when it lands)
  - [x] 6.1 First push with an explicit refspec (`git push -u origin story/<key>:refs/heads/story/<key>` — the branch has no upstream;
        [[project_story_branch_upstream_is_main]]); PR; land by fast-forward (`scripts/land.sh <PR>`, dry run first — [[feedback_land_prs_by_fast_forward]]).
  - [x] 6.2 Records AT landing only (AC8 "Landing only"): ledger "LANDED", row `review → done`, the "Closed by" lines (naming what stays open), roster
        Row 66 dated line (leg (d) MET as narrowed by `-589`; ⛔ "merged ≠ live"), the Row 67 dated line, the `epics.md` LANDED line.

### Review Findings

Code review round 1 — 2026-12-13, baseline `25a534b4`, reviewed tip `a5756b94`. All three layers completed (Blind Hunter,
Edge Case Hunter, Acceptance Auditor): 0 decision-needed, 1 patch, 0 defer, 0 dismissed. No behavioral defect identified.

- [x] [Review][Patch][Low] R1-P1 — Remove the two local predicate wrappers forbidden by "The rule". Both
  `packages/domain/src/news-blog/audience.ts:73` and `packages/domain/src/surveys/read.ts:50` introduce
  `notDeathReported = () => noStandingDeathReportSql(...)`, despite the explicit constraint "NOT a new function wrapping the
  fragment". Inline the existing exported `noStandingDeathReportSql` call, with the same literal outer-column qualifiers, at
  all four query sites; retain the relevant binding comments. This is a literal implementation-constraint mismatch, not a
  second SQL definition or a behavioral misfilter. No Panel decision is needed.
  **Resolved 2026-12-13 (BigDev: option 1):** both wrappers removed and all four call sites use the existing exported
  fragment directly with the same literal qualifiers. Binding comments retained on the resolvers. Domain typecheck,
  ESLint on both edited files, the domain barrel import check (2/2), and the unchanged source fence (26/26) pass.
  No open review findings remain. Status and sprint row remain `review`: Task 6 and AC8 explicitly reserve `done` and
  landing closure records for the actual landing. Patch committed as `5cda19ef`; review records saved separately. No landing claimed.

**Review verification:** jobs `member-renewal-lifecycle-wrapper.test.ts` 19/19 and API
`erasure-and-death-report-fence.test.ts` 26/26 passed. The five affected domain integration suites were attempted against the
story's dedicated database on :5489, but every connection failed with sandbox `EPERM`; the escalation request was aborted
before dispatch. Those runs provide no live behavior evidence. This review does not claim a full CI rerun or repeat the dev
agent's mutant/EXPLAIN proofs.

**Touched invariant families:** (1) guards — covered by the AC3 and R2-P6 tests inspected; (2) concurrency/idempotency —
covered by construction (existing intake-lock order and mutation guards retained); (3) tenant boundaries — covered by the
news AC1 d/f-d and survey AC2 d/state-d tests inspected; (7) aggregates — covered by construction (distinct reminder offsets;
the existing pre-commit overcount limitation remains disclosed under `3.19-CR2-W4`); (9) deliberate bypass — covered by
construction (explicit BYPASSRLS and tenant-binding documentation); (10) closure honesty — covered by construction (landing
records remain pending and verification limits are disclosed); (11) policy meaning — covered by construction (stated member
experience, Niyamavali comparison, and Panel ruling `-590`). No REAL GAP identified. Test coverage here describes inspected
tests; the live suites could not be executed successfully in this review.

#### Code review round 2 — 2026-12-13, baseline `25a534b4`, reviewed tip `d4f43ded` (code diff `25a534b4...HEAD` over `apps/` + `packages/`, 13 files, +588/-39)

All three layers completed (Blind Hunter, Edge Case Hunter, Acceptance Auditor), read-only and parallel. Triage: 0 decision-needed,
2 patch, 1 defer, 17 dismissed. No AC violation, no REAL GAP on a touched checklist family (1, 2, 3, 7, 9, 10, 11), no finding above Low.
No Panel question: the one finding that looked like one (a living member reported dead can lapse with no reminder, raised by two layers)
is the cost `-590` item 1 quotes and the Trustees accepted — dismissed, not routed.

- [x] [Review][Patch][Low] R2-P1 — A false sentence is left in the jobs lock-in wrapper header. `apps/jobs/src/member-lock-in-expiry.ts:15-16` says a
  restart costs "at most one budget-limited tick of order, ⛔ correctness (each tick still advances by at least one candidate)". After
  AC7 a tick aborted before its first candidate advances none and hands back its `startAfter`. AC7 listed four domain docs only, so this is
  not a violation of its letter — it is a leftover false statement of the kind AC6 exists to remove. Add one clause (the already-aborted tick).
- [x] [Review][Patch][Low] R2-P2 — The survey `(d)` legs carry no control member. `packages/domain/tests/integration/surveys/surveys.spec.ts`
  "AC2 d" (:732) and "AC2 state-d" (:760) assert only `expect(ids).toContain(subject)`; AC1's "each with a control member (same Pariwar, no claim)
  asserted present" applies to AC2 through "AC1's pre-checks", and the news `(d)` leg seeds one. Cannot give a false green (the subject being
  present proves a non-empty result) — a letter-of-AC and consistency gap. Add the control to both legs.
- [x] [Review][Defer] R2-W1 — The renewal-death-report fixtures read the clock twice and shift a year with `setUTCFullYear` (`renewal-death-report.spec.ts:47-50, 114`):
  a `P` of 29 February rolls the joining day by one, and `P` and the tick's `new Date()` can straddle an IST midnight. One day in four years / a
  millisecond window; the helper is copied from `renewal-fee-switch.spec.ts`, so the pattern is pre-existing — deferred, fix the shared helper once.

**Dismissed (17), with the reason — so a later review does not re-raise them:**
(1) *Living member lapses with no reminder* (Blind + Edge) — ratified: `-590` item 1 "can reach grace and lapse without the reminder pushes", Cost as put, accepted; gated by Row 67 leg (f).
(2) *Legs b and d "cannot fail"* (Blind) — b's reminder assertion is a labelled control; its load-bearing assertion is "NOT listed on a non-reminder day", which fails if the list is written before the offset match; d's `not.toContain` fails if the list is written before the fee switch (M10 RED per the Debug Log).
(3) *Only P+30 tested* (Blind) — one `continue` in a loop over distinct offsets; the control member's reminder at P+30 proves the loop is live.
(4) *"No alarm however many" tested with 2* (Blind) — the alarm kinds are a closed list; the leg asserts the absence of every alarm.
(5) *`deathReported` a required field on the exported type* (Blind) — typecheck passes; a missed literal fails the build, which is the intent.
(6) *JSDoc "over-counts only if COMMIT fails after the push"* (Blind) — "push" is the array push; the wording mirrors `3.19-CR2-W4`'s disclosure and `-589` cost (5).
(7) *The abort change lacks a wrapper-level test* (Blind) — the wrapper only forwards `resumeAfter`/`signal` (`member-lock-in-expiry.ts:92-93`); the domain legs are the right place.
(8) *Stale `startAfter` returned unchanged* (Blind + Edge) — `orderLockInCandidatesFrom` compares ids, so an anchor no longer in the set is tolerated; with the budget the first candidate always starts, so the fallback is reachable only on an abort.
(9) *JS `.sort()` vs Postgres uuid order in the ring leg* (Blind) — lower-case hex uuids sort identically (the function's own header says so).
(10) *Fragment hard-wired to un-aliased `"members"`* (Blind) — the spec's own rule ("literal outer-column qualifiers"); an alias breaks the SQL and every AC1/AC2 leg, so it cannot drift silently.
(11) *Per-row EXISTS cost* (Blind) — `claims_deceased_member_id_idx` exists (Edge); EXPLAIN 4.9 ms at 12k members is in the Debug Log.
(12) *A report filed during fan-out, or between a commit and a send, does not stop the push; a released member never gets the news/survey they missed* (Blind + Edge) — one set-based snapshot read; equal to a push sent just before the filing. `-590` states "reminders missed meanwhile are not sent late"; news/survey are the same rule.
(13) *Other broadcast surfaces untouched* (Blind + Edge) — the story's "Senders this story does NOT change" names them; `-589` item 6 and `3.14a-D1`..`D3` own them.
(14) *Test-coverage asymmetry between surfaces* (Blind) — each AC's legs are listed and mutant-checked; the arms differ by design (state arm vs members-all).
(15) *`innocentFinding` duplicated across specs* (Blind) — test-helper style; no behavioural risk.
(16) *Comment volume* (Blind) — the story's AC6 and the repo's comment convention require the decision ids.
(17) *A cancelled lock-in job alarms "time budget ran out"* (Edge) — not new: an abort after the first candidate already produced the same alarm; only the count changed.

## Dev Notes

### Files this story touches (UPDATE = read it completely first)

| File | Today | This story | Preserve |
|---|---|---|---|
| `packages/domain/src/news-blog/audience.ts` (UPDATE) | `members-all` / `state` select on state only | + the conjunct in both arms; header + doc corrected | literal qualifiers in the district subquery, fail-closed empty audience, no `.limit()`, `role`/`cohort` arms, the moderation-blind comment |
| `packages/domain/src/surveys/read.ts` (UPDATE) | both paths select on state only | + the conjunct on both; "ONE AUTHORITY" header corrected | `isMemberInSurveyAudience` as the authority, the in-memory lift, no `.limit()`, the re-declared state list |
| `packages/domain/src/member/renewal-scheduler.ts` (UPDATE) | death answer discarded; reminders pushed for every due member on the day | answer kept; reminders withheld; `deathReported` | scan, pre-classification, read order, intake key FIRST, marker before switch, one step per tick, `FeeRequiredReader` + SAVEPOINT contract, budget, ring, R6 resume |
| `apps/jobs/src/member-renewal-lifecycle.ts` (UPDATE) | info JSON + return object without it | + `deathReported` count in both | cron, reader memo, alarm kinds, `singletonKey` on `P`, no-op sink |
| `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts` (UPDATE) | `emptyResult()` builds a full `RenewalTickResult`; `toEqual` pins the return object | + `deathReported` in the fixture, the R15 leg, the `toEqual`; + a `console.info` spy leg | every existing leg |
| `packages/domain/src/claim/death-report.ts`, `claim/death-report-lock.ts` (UPDATE — header comments only) | caller lists | + the new callers; the renewal-tick clause (~:10-12) | the predicate, the leaf import rule, the lock-in clause |
| `packages/domain/src/member/lock-in-expiry.ts` (UPDATE — DL2 (A) only) | abort exempts the first candidate; null resume when none started | AC7 (code + four doc comments) | everything else (DL4 A: no death guard) |
| `packages/domain/tests/integration/member/lock-in-expiry.spec.ts` (UPDATE — DL2 (A) only) | R2-P6 pins "the first still starts" | R2-P6 rewritten; + the `startAfter` leg | every other leg |
| News / survey specs (UPDATE) + `renewal-death-report.spec.ts` (NEW) | — | AC1–AC3 legs | existing legs |

### ⛔ Do not touch (each is fenced; a reviewer will treat a change here as a finding)
- The release SQL or the `'member_found_innocent'` literal anywhere in `src` but `claim/death-report.ts` (N1 fence); the fence's allow-list.
- `peer-mesh-read.ts`, `known-people.ts`, `nominee/member-links.ts` — already filtered; and ⛔ a moderation predicate anywhere (row `3-14b`; AI-7-2 still
  stands for the donor roster — `payload.ts`).
- `VALID_STATES` / `deriveIsValid` / `deriveIsAssignable` / `assignable-roster.ts` — the deceased-on-the-roster gap is NOT this row's.
- `member/overlay.ts` and its freeze constants (the STANDING FENCE in [[project_death_is_an_overlay_not_a_state]]: a new source or reason for the freeze
  must re-examine the directory). This story reads the claim predicate, never the overlay.
- `packages/channels/src/dispatch.ts` and the `suppression:` deps in `boot.ts` (DL4 — C2-D4 / Row 40 stays as recorded); the contribution loop.
- The reducer, event registry, payload schemas, `members.state` (projector-only), `RENEWAL_REMINDER_OFFSETS`, `GRACE_END_OFFSET_DAYS`.
- The read surfaces: `banners/audience.ts`, `listOpenSurveysForMember`, the news feed reads; the Home cards (`-586`, row `3-19a`).

### Facts already established (do not re-investigate)
- After filing, no claim path reads the deceased's lifecycle state / validity / membership year to decide anything (traced 2026-12-13): the intake door
  runs before the first claim (`icp.ts` `tryConverge` / `overrideIntakeAttempt`, only when no report stands) and is open for grace and lapsed; the
  membership check reads the joining and first lock-in events, KYC columns and the death date (`membership-check-read.ts`, `joining-wait.ts`,
  `fee-death-date.ts`); approval warnings read the CLAIM's state. Two side effects only: the verifier console's validity panel (display, computed at
  `now`) and the donor roster at later cycle freezes.
- **The jobs pool is the BYPASSRLS service login in production** (`apps/jobs/src/boot.ts:12` *"SERVICE_DATABASE_URL (the BYPASSRLS service login) in
  prod"*, :394; `renewal-scheduler.ts` ~:200-201) and superuser in CI. The news and survey resolvers run inside the worker's `withPariwarScope`
  transaction, but RLS does not bind that login: the predicate's own `c.pariwar_id = "members"."pariwar_id"` binding is the ONLY tenant guard, which is
  why AC1/AC2 (d) run as superuser. `claims` and `claim_nominee_findings` are granted to `twt_app` (0051:67, 0119:308) with plain tenant-isolation
  policies — the same posture as `members` / `news_posts` / `surveys`, which these workers already read; the renewal tick already reads `claims` through
  `lockAndReadDeathReport` on the same login. No new grant.
- `claims.deceased_member_id` is NOT NULL with no FK and no unique index; `claims` has one trigger (`claims_state_write_guard`, needs
  `app.claim_state_writer = 'on'`); terminal states insert directly (`claim/death-report.spec.ts` ~:58, :67 do).
- The renewal tick's reminders reach members only through `remindersDue` → `boss.send(QUEUE_NAMES.RENEWAL_REMINDER, …)` in the jobs glue; ONE place to
  withhold them (step (3)'s offset loop). Reminders fire only where the fee is required and only on the exact IST day (`3.17 W9`, not retried — so a
  reminder withheld while a report stood is never sent late after a release). Step (2)'s transition runs before step (3) in the same tick, so one
  tick can append `grace_entered` AND push a reminder.
- `seedMembershipYearMember` (`packages/domain/src/test-utils/membership-year-seed.ts`) commits; options `pariwarId`, `memberId`, `state`, `joinedAt`,
  `identityVerifiedAt`, `payments`, `joining`; it back-dates the joining history (Story 3.19). The renewal and lock-in ticks accept `pariwarIds`; the
  lock-in tick takes `signal` (~:123) and `startAfter` (~:128).
- `project-context.md` does not exist; the persistent facts are `_bmad/custom/bmad-create-story.toml`; the review checklist is
  `_bmad/custom/load-bearing-invariant-checklist.md` (families 1–13 — 3 tenant boundary, 9 deliberate-vs-oversight, 10 closure honesty, 11 AI-10-1 apply here).

### Existing patterns to reuse (do not reinvent)
- `directory-read.ts` `NOT_DECEASED` (~:184-185) — the set-based call with literal `"members"` qualifiers.
- `identity-validation.ts` (~:739) and `kyc/identity-documents.ts` (~:725, :735) — `noStandingDeathReportSql` inside a list query.
- `lock-in-expiry.spec.ts` DL4 leg (~:315-366) — seeding a committed standing report for an own-committing tick, and asserting it reads set first.
- `claim/death-report.spec.ts` ~:19-29 `innocent()`; `identity-validation.spec.ts` ~:448-455 and `claim-fraud-investigation-policy-regression.spec.ts`
  ~:93 — raw finding inserts.
- `renewal-fee-switch.spec.ts` ~:33-45 (`yearBefore`, `activeMember`) and ~:58-70 (grace + one reminder at P + 30); `renewal-membership-year.spec.ts`
  ~:52-57 (`payer`) and ~:111-156 (the aborted-signal legs).

### Traps recorded by earlier stories (read the story where one applies)
- Drizzle drops a Column's table prefix inside a SELECT-LIST (projection) subquery, where a same-named outer column then collapses to a tautology
  ([[project_epic6_drizzle_correlated_subquery_bug]]); inside `.where()` it renders qualified. Pass `` sql`"members"."member_id"` `` all the same (the
  house convention). A broken Pariwar binding is caught only by a superuser leg (RLS masks it under `twt_app`).
- A fixture that does not actually set the overlay makes "is excluded" pass for the wrong reason — assert each leg's pre-check first (3.14 R2-P2).
- Live specs run in parallel forks: scope every tick (`pariwarIds`), assert on THIS run's ids (`3.19-CR3-W3`); other specs run UNSCOPED renewal ticks
  (`renewal-fee-switch.spec.ts` ~:67, :88, :117; `apps/jobs/tests/member-renewal-cron-wrapper-live.test.ts` ~:109) that write the Day-0 marker and take
  the intake key on your members — never assert on the marker, assert the skip lists are empty for your ids.
- Markdown `**…**` inside a JSDoc can close it ([[project_markdown_emphasis_closes_jsdoc]]); Prettier is not enforced — hand-format
  ([[project_prettier_not_enforced]]).
- A type-only import closing a runtime cycle is invisible to `tsc` ([[project_type_only_import_cycle_trap]]).

### Project Structure Notes
- No new module, package, migration, route, contract, copy key or flag. One new spec file; the rest are edits.

### Previous-story intelligence (3.19, landed 2026-12-13, PR #393; 3.14, landed 2026-12-12, PR #392)
- 3.19 rewrote the renewal tick to scan members, take the intake key first and read the year unbounded; its header step (b) is where this story starts.
  Its round-2 deferrals name this row twice (`3.19-CR2-W1`, `-W2`); its round 2 also added Row 67 (e) because a trigger in prose could be walked past
  — DL3 (B)'s precedent.
- 3.14's DL4 A is the reason this row exists; its Policy-meaning table lists the six `active` readers and which already filter a death.
- Test practice: a dedicated `postgres:16.16-alpine` container; jobs pools need `?sslmode=disable`; `ci:local` known reds are machine load.
- Commit titles: `records(3.14a): …`, `governance(3.14a): …`, `fix(3.14a): …` / `feat(3.14a): …` — governance and records each committed alone.

### References
- `.decision-log.md` `2026-12-12-582` (Decision type §0 gate; item 4 DL4 A; Costs (2); item 5 Row 66 (d)), `-584` (§0; item 4 T2; Q3 A → row `3-14b`),
  `-585` (Policy meaning), `-586` (item 2), `-587` (item 9 DL9 A — order), `-588` (Q4 A); `-423` (its "Our readings — ⛔ NOT RATIFIED"); `-477` Q1 B;
  `-484` Q7 A; `-508` item 5 (1); `-333` D1 A.
- `_bmad-output/implementation-artifacts/3-14-lock-in-expiry-producer.md` (Policy-meaning table, DL4), `3-19-membership-year-anchored-on-joining-and-verification.md`
  (AC6–AC8, DL7).
- `_bmad-output/implementation-artifacts/deferred-work.md` `3.14-N4`, `3.14-N5`, `3.19-CR2-W1`, `3.19-CR2-W2`, `3.19-CR2-W4`, `3.19-CR3-W3`.
- `docs/launch-gate-inventory/inventory-roster.md` Rows 40, 59, 66, 67.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-when-the-lock-in-ends.md` (T2 ~:174-176; Q3); `…-3-14-pay-button-for-paid-members.md`
  (`-586`); `…/trustee-panel-routing-note-TEMPLATE.md` (§0).
- `packages/channels/src/dispatch.ts` ~:14-17, ~:80-83; `apps/jobs/src/boot.ts` ~:885-887; `apps/jobs/src/scheduler/contribution-notify-triggers.ts` ~:898-899.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`) — `bmad-dev-story 3.14a` (Tasks 1–5), 2026-12-13.

### Debug Log References

**Test database.** The story's OWN container `twt-3-14a-pg` (`postgres:16.16-alpine`, :5489, fresh, 237 migrations — BigDev's
"dedicated container" practice from 3.14 / 3.19); `ci:local` on a second fresh container `twt-3-14a-ci` (:5490, 237 migrations).

**Red first (every new leg run against today's code before the change).**
- News: AC1 (a), (b) ×2 (`denied`, `closed`), (e) (its `named`-member half) and (f) RED; (c) and (d) GREEN before the change — they pin
  what must NOT change (a released report, another Pariwar's claim), and are proven by the mutants below instead.
- Survey: AC2 (a) and the `state` leg RED; (c) and (d) green before (same reason).
- Renewal: AC3 (a) RED on the behaviour (a reminder WAS pushed for the reported member); (b)–(d) RED on the missing `deathReported` field.
- Jobs wrapper: the R15 `toEqual` and the new `console.info` leg RED.
- Lock-in: the rewritten R2-P6 leg and the new `startAfter` leg RED on the behaviour (one member expired under an aborted signal; the
  ring reset to `null`). ⚠ My first draft asserted `candidates: 0` — in the LOCK-IN tick `candidates` counts the scan (3), not the
  candidates started (the renewal tick's meaning); the assertion was corrected to `3` and "none started" is asserted by
  `expiredPendingValid: []`, `unprocessed` and no `lock_in_expired` appended. A test error, not a code finding.

**Mutants (each applied alone to the code, the touching spec run, the file restored; `vitest -t` not used).** "Proven RED" for these legs only:

| # | Mutant | RED on |
|---|---|---|
| M1 | news `members-all` conjunct removed | AC1 (a), (b) `denied`, (b) `closed`, (e) (its `named` half) |
| M2 | news `state` conjunct removed | AC1 (f) |
| M3 | news Pariwar binding → `` sql`c.pariwar_id` `` (tautology) | AC1 (d), AC1 f-d |
| M4 | news conjunct → an any-claim `NOT EXISTS` (no release — the `namedByClaimSql` shape) | AC1 (c) |
| M5 | survey fast-path conjunct removed | AC2 (a) |
| M6 | survey geo-path conjunct removed | AC2 `state` |
| M7 | survey Pariwar binding → `c.pariwar_id` | AC2 (d), AC2 state-d |
| M8 | survey conjunct → any-claim (no release) | AC2 (c) |
| M9 | renewal `if (deathReported)` guard → `false` | AC3 (a) |
| M10 | `deathReported` recorded right after the death read (before the switch) | AC3 (b), AC3 (d) |
| M11 | renewal death answer OR an any-claim read (no release) | AC3 (c) |
| M12 | jobs info line without `deathReported` | the new `console.info` leg |
| M13 | jobs return object without `deathReported` | the R15 `toEqual` leg |
| M14 | lock-in abort fix reverted (`lastStarted !== null` back) | both R2-P6 legs |
| M15 | lock-in ring line reverted (`: lastStarted`) | the `startAfter` leg |

CONTROLS (⛔ "proven RED"): AC1 (e)'s subject half; AC3 (b)'s "no reminder" half. Two legs beyond the AC list, added so each arm's own
Pariwar binding has a superuser leg: AC1 f-d (news `state` arm) and AC2 state-d (survey geo path) — both RED under M3 / M7.

**EXPLAIN (Task 5.2)** — `postgres` 16.16 (`twt-3-14a-pg`), as the superuser (the jobs worker's BYPASSRLS posture) inside a
`SET LOCAL app.pariwar_id` transaction, `jit = off`, after `ANALYZE`; fixture in the same transaction, ROLLED BACK (the container keeps
no rows): 12,000 members in the target Pariwar (10,000 `active`, 2,000 `active-in-grace`) + 10,000 in a second Pariwar; 162 claims in
the target Pariwar (325 in all), 50 released by `member_found_innocent`. The news `members-all` query with the conjunct:
`Hash Anti Join` (members × claims) over `Index Scan using members_pariwar_id_idx`, the inner `NOT EXISTS` a `Hash Right Anti Join`
(findings × claims) — both `NOT EXISTS` PULLED UP into anti-joins, no SubPlan; 11,888 rows; shared hit 179; planning 0.72 ms,
**execution 4.9 ms**. At this claim count the planner seq-scans `claims` (325 rows) rather than `claims_deceased_member_id_idx`; the
index is there for when the table grows. ⛔ An index added (no evidence for one).

**Gates (Task 5.3).** `turbo run typecheck lint` for `@twt/domain` + `@twt/jobs` (and their dependencies): 22/22. Domain UNIT suite
(`env -u DATABASE_URL vitest run` — loads the whole barrel at runtime, so an import cycle would show): 258 files passed, 4,796 tests,
0 failed. N1 fence `erasure-and-death-report-fence.test.ts`: 26/26, allow-list UNEDITED. Jobs unit suite: 70 files, 1,633 tests, 0 failed.
Live neighbours on :5489: `packages/domain/tests/integration/{member,claim,news-blog,surveys,member-geo}/` — 143 files, 1,916 tests,
0 failed; `apps/jobs` `member-renewal*`, `member-lock-in*`, `scheduler/news*`, `scheduler/survey*` — 6 files, 50 tests, 0 failed.

**`ci:local` (Task 5.4)** on `266136b1`, a FRESH `postgres:16.16-alpine` (`twt-3-14a-ci`, :5490, 237 migrations): **40 / 42** — every
static job and every gate green (incl. `friction-budget` — no disposition block needed — `microcopy`, `domain-invariants`,
`member-state-invariant`, `governance-boundary`). Two reds, ONE test each, neither in a file this branch touches (`git diff --stat
25a534b4..HEAD -- apps/mobile apps/api` is empty):
- `test (unit)` — `apps/mobile` `field-worker-people-render.test.ts` "[hi] the name whole; the SEVEN steps …" (element not found — the
  render had not landed): the SAME file 3.14 recorded as a machine-load red. Alone ×3: 36/36 each.
- `integration-tests` — `apps/api` `medical/medical-disclose.spec.ts` "AC1/AC2/AC3/AC6 … no PII" (:271): it asserts the stored
  `disclosed_conditions_ciphertext` does not CONTAIN the plaintext `'ckd'` — and this run's random base64 ciphertext held `ckd` by
  chance (`…dCRFJGckdKVVJVU…`). A probabilistic test defect (any random envelope can contain a 3-letter run), pre-existing and outside
  this story; alone ×3 on :5490: 21/21 each. NOT fixed here (no Task maps to it). It was ALREADY a deferred item (`deferred-work.md`,
  "Deferred from: 10-21 dev-story completion pass (2026-08-15)", OPEN, owner unnamed); BigDev 2026-12-13 asked for it to be recorded —
  a dated "seen again" line added there, ⛔ a duplicate item.
GitHub `ci.yml` on the PR tip remains the judge (Task 6).

### Completion Notes List

- 2026-12-13 — Ultimate context engine analysis completed - comprehensive developer guide created (`bmad-create-story 3.14a`, v1.0). Ready AT TASK 0:
  DL1–DL4 and the Policy-meaning sentence are BigDev's to answer; no code until the decision entry is committed.
- 2026-12-13 — Task 0.2 answered (v1.2): DL1–DL4 all A / B as recommended; the Policy-meaning sentence revised to name the contribution duty (BigDev's
  question) and confirmed; a NEW deferred item for a reported member assigned to their own claim's pool. Next: Task 0.3 (Niyamavali) and 0.4 (`-589`).
- 2026-12-13 — Tasks 0.3 and 0.4 done (v1.3): the Niyamavali re-read (silent; R10(B), R7(G), §1.2 / §3.3 consistent); decision `2026-12-13-589`
  (author-commit) committed ALONE `00523fe4` — DL1–DL4, the narrowing of `-582` item 4 by name, "a death report discharges no duty", the Panel half
  routed by two legs. Next: Task 0.5 (records), 0.6 (`epics.md`), 0.7 (ledger; row → in-progress).
- 2026-12-13 — Task 0 COMPLETE (v1.4): Task 0.5 records, Task 0.6 `epics.md` block, Task 0.7 ledger `2026-12-13p`; row and Status → in-progress.
  The new deferred ids are `3.14a-P1` (the Panel's living-member question) and `3.14a-D1..D3`; Row 66's new leg is (g), Row 67's is (f). Next: Task 1.
- 2026-12-13 — `3.14a-P1` put to the Panel: `trustee-panel-routing-note-2026-12-13-3-14a-member-wrongly-reported-dead.md` (`8783167b`), SENT by BigDev
  (*"note sent"*); no ruling yet. Non-blocking — the build proceeds on A; a B or C ruling changes AC1–AC3 (amend the story first).
- 2026-12-13 — RULED: `-590` (Trustee-ratified, DR + KB) — option A, as built. No AC or Task changes; the Policy-meaning sentence now rests on the
  ruling for these three surfaces. Next: Task 1.
- 2026-12-13 — **Tasks 1–5.3 BUILT** (`bmad-dev-story 3.14a`; code commit `266136b1`):
  - AC1 / AC2 — news dispatch (`members-all` and `state` arms) and survey dispatch (fast path and geo path) each add
    `` noStandingDeathReportSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`) `` as its OWN element of `and(…)` (a call-time
    helper in each file, the `directory-read.ts` `NOT_DECEASED` shape — ⛔ a module-load constant). The survey header's "ONE AUTHORITY"
    now says the notified set is a SUBSET of what the read shows, with a list that row `3-14b` can extend. ⛔ `isMemberInSurveyAudience`,
    the state lists, the read surfaces, a moderation word.
  - AC3 — the renewal tick keeps `lockAndReadDeathReport`'s answer; step (3)'s offset loop pushes no reminder for a standing report and
    lists the member in the NEW `RenewalTickResult.deathReported`. The scan, the pre-classification, the read order, the marker, the
    switch and the one transition per tick are unchanged.
  - AC4 — `deathReported` count on the jobs info line AND the worker's return object; the header's "⛔ an alarm for …" sentence names it.
  - AC5 / AC6 — `death-report.ts`'s caller list and `death-report-lock.ts`'s renewal-tick clause (the lock-in clause kept); the news
    header and state-list doc, the renewal header steps (b) and (f), the `RenewalTickResult` doc. No SQL copy, no
    `'member_found_innocent'` literal outside `death-report.ts` in `src`; the N1 fence passes unedited.
  - AC7 (DL2 A) — the lock-in tick: an already-aborted job starts no candidate; a tick that started none returns the `startAfter` it was
    given; four doc comments corrected; R2-P6 rewritten (the next tick now finishes all three), a `startAfter` leg added.
  - Proofs: every new leg red-first; 15 mutants, each RED on its target legs (Debug Log); EXPLAIN 4.9 ms at 12k members, both
    `NOT EXISTS` as anti-joins, no index; typecheck, lint, the domain unit suite, the jobs suite and the touching live suites green.
  - Task 6 (push, PR, landing, the AC8 "Landing only" records) waits for code review, as in 3.14 / 3.19. ⛔ "Closed by" written
    anywhere — closure is at landing only.
- 2026-12-13 — Task 5.4: `ci:local` 40/42 on a fresh container; the two reds are one test each in files this branch does not touch
  (a mobile load-timing red; a medical "no PII" leg that fails when random ciphertext happens to contain `ckd`), each 3/3 alone
  (Debug Log). Story → **review**; ledger `2026-12-13s`; row in-progress → review. Next: `bmad-code-review 3.14a` (a different model
  recommended), then Task 6.

### File List

- `_bmad-output/implementation-artifacts/3-14a-reported-dead-member-skipped-by-news-surveys-renewal.md` (NEW — this story)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — ledgers `2026-12-13l` … `s`; row `3-14a` backlog → ready-for-dev → in-progress → review; dated lines in the 3-14a, 3-14b, 3-19a blocks
- `.decision-log.md` — `2026-12-13-589` (committed alone `00523fe4`)
- `_bmad-output/implementation-artifacts/deferred-work.md` — Task 0.5 lines; NEW section "Deferred from: Story 3.14a"
- `docs/launch-gate-inventory/inventory-roster.md` — Row 59 pointer; Row 66 (g); Row 67 (f)
- `_bmad-output/planning-artifacts/epics.md` — Story 3.14a block
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-13-3-14a-member-wrongly-reported-dead.md` (NEW — the 3.14a-P1 note; RULED block)
- Code (commit `266136b1`):
  - `packages/domain/src/news-blog/audience.ts` — the conjunct in both arms; header + state-list doc (AC1, AC6)
  - `packages/domain/src/surveys/read.ts` — the conjunct on both paths; the "ONE AUTHORITY" header (AC2)
  - `packages/domain/src/member/renewal-scheduler.ts` — the death answer kept; reminders withheld; `deathReported`; header (AC3, AC6)
  - `packages/domain/src/member/lock-in-expiry.ts` — the abort guard, the ring line, four docs (AC7)
  - `packages/domain/src/claim/death-report.ts`, `packages/domain/src/claim/death-report-lock.ts` — header comments only (AC5)
  - `apps/jobs/src/member-renewal-lifecycle.ts` — `deathReported` on the info line and the return object; header (AC4)
- Tests (commit `266136b1`):
  - `packages/domain/tests/integration/news-blog/news-blog.spec.ts` — AC1 (a)–(e)
  - `packages/domain/tests/integration/member-geo/news-blog-state-audience.spec.ts` — AC1 (f), f-d
  - `packages/domain/tests/integration/surveys/surveys.spec.ts` — AC2 (a), (c), (d), `state`, state-d
  - `packages/domain/tests/integration/member/renewal-death-report.spec.ts` (NEW) — AC3 (a)–(d)
  - `packages/domain/tests/integration/member/lock-in-expiry.spec.ts` — R2-P6 rewritten; the `startAfter` leg (AC7)
  - `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts` — `emptyResult()`, the R15 leg, a `console.info` leg (AC4)

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-13 | v1.12 | **LANDED** on `main` by fast-forward (PR #394, `25a534b4..4f54397f`, fast-forward, 17 commits, SHAs unchanged, `scripts/land.sh 394`; `ci.yml` on the PR tip 42/42, run 49138851823; main CI run 49141421033 on the landed tip 42/42). Row `3-14a-…` review -> done; Status done; Task 6 [x]. The AC8 "Landing only" records: "Closed by Story 3.14a" on `3.14-N4` (news dispatch, survey dispatch, the renewal reminders), `3.19-CR2-W1` and `3.19-CR2-W2`, each naming what stays OPEN; the "Story 3.14a LANDED" section; roster Row 66 leg (d) read as MET AS NARROWED by `-589` (never plain MET) and a Row 67 dated line; the `epics.md` LANDED line. ⛔ merged != live: the lock-in expiry cron and the renewal job are not deployed and no Pariwar's fee is required. `code-escrow-mirror` failed on this push as on every main push (`MIRROR_DESTINATION_URL` unset) - not this story's. |
| 2026-12-13 | v1.11 | Code review round 2 (all three layers, read-only, parallel; tip `d4f43ded`): 0 decision-needed, 2 patch (R2-P1 a stale restart sentence in the jobs lock-in wrapper header; R2-P2 control members on the survey (d) legs — BigDev: apply every patch), 1 defer (`3.14a-CR2-W1`), 17 dismissed with reasons. No AC violation, no REAL GAP, nothing above Low; no Panel question (the lapse-without-reminder cost is `-590` item 1's). Patches verified: ESLint clean on the spec; the survey 3.14a legs 5/5 on the dedicated :5489 container (the other four suites not re-run). Status stays `review` — `done` is reserved for the landing (Task 6 / AC8). |
| 2026-12-13 | v1.10 | Code review round 1: all three layers completed; one low constraint mismatch (two local predicate wrappers), fixed on BigDev's option 1 in `5cda19ef`. Four direct shared-fragment calls, binding comments retained. Typecheck, targeted lint, import check 2/2 and source fence 26/26 pass. Review's earlier jobs wrapper check 19/19 passed; live verification blocked by sandbox access, escalation aborted. No open review findings; Status remains review pending Task 6 landing. |
| 2026-12-13 | v1.0 | Created (`bmad-create-story 3.14a`) on `story/3-14a-…` (own worktree, off `origin/main` `25a534b4`). Scope from `-582` item 4, `-584` T2, `-587` item 9, the row block, `3.14-N4`, Row 66 (d). Traced: no claim path reads the deceased's state after filing (DL1 (A)'s basis). DL1–DL4 PROPOSED. |
| 2026-12-13 | v1.1 | Validated (`bmad-create-story validate 3.14a`; three read-only verifiers — code as built / governance / premises and test design; BigDev: "all"). `-423`'s withdrawn-or-refused reading relabelled NOT ratified (`-477` Q1 B is the ratified innocence-only release; the use here is OUR reading); DL1 split as a mixed question — the living wrongly-reported member is DL3, the Panel's (precedents `-508` item 5 (1), `-484` Q7 A, `-477` Q1 B), DL3 (C) removed, DL3 (B) gated by two NEW legs — Row 66 (news / surveys, before the lock-in cron deploys) and Row 67 (reminders); DL1 (A) NARROWS `-582` item 4's "3.8 renewal steps" by name; T2 quoted from the note; Task 0.5 lines "in progress, stays OPEN" (⛔ "built" before code); Policy-meaning sentence corrected (guilty finding, withdrawn claim, lapse, not sent late); Niyamavali R10(B) / §2.5; AC3 legs re-dayed (P + 30 / P + 2 d; fee-optional at P + 30); AC1/AC2 (d) as superuser (the jobs pool is BYPASSRLS — "RLS on" was false); AC4 both outputs + the wrapper fixture; AC7 rewrites R2-P6 and copies from `renewal-membership-year.spec.ts`; the dispatcher's suppression boundary argued (DL4 (C) added); the contribution loop and in-app cards recorded as unchanged senders; 3-14b coordination; mutant list, EXPLAIN under `twt_app`, parallel-fork guards. Then a fresh-context review of the PATCH diff (2 HIGH, 3 MEDIUM, 10 LOW — all the pass's own, all applied): the "12-month rejoin lock after a lapse" cost removed (`-588` Q3 A; built only for withdrawal); DL3's news / survey half gated on Row 66, ⛔ only on the fee flip; the Column-object mutant dropped as equivalent (drizzle renders it qualified in `.where()`) for a `c.pariwar_id` tautology mutant; the EXPLAIN on the worker's BYPASSRLS posture; the never-paid "Membership fee" card added to the cards item with a Row 66 trigger; precedent labels, quote marks, AC7 target wording, AC3 (c)'s two-transaction fixture and `finding_id`, the DL1 (B) legs, the 3-14b counter left to 3-14b. |
| 2026-12-13 | v1.2 | Task 0.2 answered by BigDev: DL1 A, DL2 A, DL3 B (two legs), DL4 A. BigDev asked what happens to the contribution duty — traced (roster, asks, pay route, missed-cycle facts; nothing exempts a reported member; the restoration lock-in is built but OFF); the Policy-meaning sentence now says duties do not change (contribution still asked and recorded; the fee still owed) — CONFIRMED. NEW deferred item: a reported member can be assigned to the pool for their own death claim. |
| 2026-12-13 | v1.3 | Task 0.3 (Niyamavali: silent; R10(B), R7(G), §1.2 / §3.3 consistent) and Task 0.4 (decision `2026-12-13-589`, author-commit, committed alone `00523fe4`) done. |
| 2026-12-13 | v1.6 | The Panel ruled the note: **A** (`-590`, Trustee-ratified, DR + KB, *"by DR and KB / option A"*) — as built; no AC changes. `3.14a-P1` closed by `-590`; roster Row 66 (g) and Row 67 (f) MET; the note's ruling block. |
| 2026-12-13 | v1.5 | DL3 (B)'s Panel note written (`8783167b`, from the template — one question A / B / C, our reading A, no new member words) and SENT by BigDev (*"note sent"*); ⛔ ruled. Dated lines: `3.14a-P1`, roster Row 66 (g), Row 67 (f). The build proceeds on A. |
| 2026-12-13 | v1.9 | The medical `ckd` flake recorded (BigDev: *"yes, add the deferred item"*): it already existed (10.21, 2026-08-15, OPEN) — a dated "seen again" line added to it, ⛔ a duplicate. |
| 2026-12-13 | v1.8 | Task 5.4: `ci:local` 40/42 on a fresh `postgres:16.16-alpine` — two single-test reds outside this branch's files (mobile load timing; the medical "no PII" leg vs a random ciphertext containing `ckd`), each 3/3 alone. Status → review; ledger `2026-12-13s`. |
| 2026-12-13 | v1.7 | **Built** (`bmad-dev-story 3.14a`, code `266136b1`): Tasks 1–4 and 5.1–5.3 — news and survey dispatch skip a member whose death report stands (both arms / both paths, the ONE predicate); the renewal tick withholds the reminders and lists them in `deathReported` (marker, grace and lapse unchanged); the jobs glue counts it without an alarm; the lock-in tick's already-aborted guard and ring position (DL2 A). 21 new or rewritten legs red-first; 15 mutants RED on their targets; EXPLAIN 4.9 ms at 12k members (anti-joins, no index); the N1 fence unedited. Task 5.4 (`ci:local`) running; Task 6 waits for code review. |
| 2026-12-13 | v1.4 | Task 0 complete: Task 0.5 records (deferred-work `3.14a-P1`, `-D1..D3` and in-progress lines; roster Row 66 (g), Row 67 (f), Row 59 pointer; row blocks), Task 0.6 `epics.md` block, Task 0.7 ledger `2026-12-13p`; Status → in-progress. |
