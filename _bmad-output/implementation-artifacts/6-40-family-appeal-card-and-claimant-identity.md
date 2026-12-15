---
baseline_commit: 355f6f43
---

<!--
PINNED (authoring): `355f6f43` = `origin/main` (`git fetch origin` 2026-12-15, at authoring — Story 14.5 landed `done`, the 14.5
comment-only follow-up on top). Authored in its OWN worktree `/Users/dev/Developer/projects/TWT/.claude/worktrees/6-40-family-appeal-card`,
branch `story/6-40-family-appeal-card-and-claimant-identity` (upstream UNSET — push with an explicit refspec,
[[project_story_branch_upstream_is_main]]). The main checkout was ⛔ switched ([[feedback_shared_tree_branch_switch]]). Every `apps/` /
`packages/` claim below was traced at `355f6f43` on 2026-12-15 by three read-only research passes plus the author's own reads. Re-locate
by FUNCTION, ⛔ by line number — line numbers rot.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): the stub left
the claimant identity's basis *"the author's or the Panel's as the create-story finds"*. FOUND: **the author's** — DL1 keys the member
appeal routes on the SAME account every other member claim route already serves (the dead member's own account, signed in on their phone
— "Ravi-mode"), so the Trust discloses the refusal line to ⛔ new audience: that account already reads the same claim's shepherd, its
certificate status and `-474` item 5's identity-wait line. It is a MATCH with what the Panel was told in the `-536` note (*"a family
cannot yet open their own claim in the app … we have placed that work before going live"*) — **for a claim filed in the app on that
phone** (the pointer, G8). For a family that filed through the helpline or on another phone, the note's THE ONE FACT and TL2 stay
INCOMPLETE after this story — true as worded, but they implied every family would reach the screen, and for these families it never
opens; that is RECORDED (DL8 (a): the decision entry says so, and the next Panel note — the helpline's words, owed by TL3 —
carries it as *"Corrected in this note"*), ⛔ decided here. Strip the citations: *"the appeal screen
checks the same account every other claim screen checks"* — ⛔ embarrassing in front of a trustee. Every OTHER identity that was
considered — a nominee who is a member opening the claim from their OWN account (a new purpose for `member_nominee_links`, `-396` Q1 A),
or showing a helpline-filed claim to whoever signs in to the dead member's account (a claim that person may ⛔ have filed) — WOULD widen
to whom the Trust discloses, is therefore the Panel's, and is ⛔ built (DL1 *Not chosen*, DL8). ⛔ Panel note is written by this story
unless BigDev chooses DL7 (b) or DL8 (b).

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action; `⚠` a hazard. ⛔ No `file:NNN` into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the decision id, the item's phrase or the row key.
⛔ Niyamavali text is quoted anywhere in this file — sections are cited by number and paraphrased ([[project_legal_corpus_private_repo_split]]).

NUMBERS: ⛔ claimed by this file. Read 2026-12-15 at `355f6f43` across every ref and worktree: decision top **`-591`** on `main` and on
`story/14-5a-flip-owner-comments`; the `3-14b` worktree holds `-590` (⇒ next free `-592` — READ LIVE at Task 0.4, a sibling may take it
first); migration top **`0238_benefit-mechanism-v1-only`** (this story mints ⛔ migration); roster highest **Row 67** (this story mints ⛔
row — it carries Row 60 (c)'s member half); ledger newest `2026-12-14j` (⇒ `2026-12-15a` = this file's creation line). ⛔ New permission
key, ⛔ new event type, ⛔ feature flag (`governance_boundary.yaml` bars flags under `claim/` — footgun #80 (a)).

LETTERS: **G** = found facts (G1–G16); **DL** = build decisions (DL1–DL10 — PROPOSED, BigDev answers at Task 0.2); **N** = invariants
(N1–N8); **TR** = traps (TR1–TR14); **AC1–AC10**.
-->

# Story 6.40: A Family Can Open Their Own Claim's Status and the Reason It Was Refused

Status: done

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** The family's appeal card (`AppealStatusCard`, Story 6.16; the refusal lines of 6.39 and 6.39b)
> exists, but ⛔ family can see it: it is mounted on ⛔ screen, ⛔ client calls its routes, and the two member appeal routes answer 404
> for every real claim because they match the claim's `claimant_actor_id` — which every intake path writes NULL (the v1 null-claimant
> policy, Story 6.2 Decision #1). This story makes the two routes answer the dead member's own account — the account a relative files from
> on the member's phone, which every other member claim route already serves — derives the card's "you can ask" from the SAME guard the
> appeal write uses (so the card and the write never disagree, including the 90-day limit on a refusal on suspicion of a post-death
> nominee change), mounts the card on the existing post-filing claim screen (`(claim)/shepherd.tsx`, reached from Home), lets the family
> press "Ask for a review" there, and sees it all on a device. ⛔ New member words except one error line that reuses already-approved
> words; ⛔ change to the claim door, the wizard, intake, the membership check, the deny vocabularies or any staff surface.

**What already ships and this story REUSES — rebuild none of it:**
- The two member appeal routes and their handlers — `GET` / `POST /api/v1/member/claims/:claimCaseId/appeal`
  (`apps/api/src/modules/claims/claims.appeal.routes.ts`; `claims.appeal.handlers.ts` — `getMemberStatus`, `postMemberInitiate`;
  `memberSession` preHandler only, ⛔ step-up, ⛔ permission key) (G1, G2).
- `assertAppealInitiable` — the ONE definition of "may an appeal be initiated now" (four guards: `denied`; ⛔ a no-response closure; ⛔
  an existing journey; ⛔ a `-239` refusal past its 90 days), and its read-only reuse pattern `listHelplineAppealEligibility` /
  `eligibilityOf` (`packages/domain/src/claim/appeal-eligibility.ts`) (G4).
- `readSuspicionChainStart` / `suspicionRefusalAppealUntil` (`packages/domain/src/claim/suspicion-refusal.ts`) (G4).
- `readStandingMembershipRefusal` → `refusal_reason` (6.39 / 6.39b) — unchanged (G3).
- `AppealStatusCard.tsx` + `apps/mobile/lib/appeal-status.ts` (`MemberAppealStatus`, `deriveAppealView`) and every `appeal.*` key in
  `packages/i18n/locales/{en,hi}/claim.json` (G6, G7).
- The post-filing claim screen `apps/mobile/app/(claim)/shepherd.tsx`, its Home entry `ClaimPointOfContactEntry` and the MMKV filed-claim
  pointer (`lib/filed-claim.ts`) (G8).
- The member claim client `createMemberClaimClient` (`packages/api-client/src/index.ts`, `getShepherd` / `getDeathCertificateStatus` are
  the shape to copy) and `apps/mobile/lib/claim-api.ts` (G10).
- The session-scoped TanStack pattern `components/identity-check/useIdentityCheckNoticeQuery.ts` (G11) and `lib/announce.ts`.

## Story

As **a family whose claim for their member's death was refused**,
I want **to open the claim in the app — on the member's own phone and account, the one we filed it from — and read why it was refused and
ask for a review there**,
so that **we are told the true reason the Trust's Panel approved, and the one review the Trust promises is a tap away — or, where only the
helpline can file it, we are pointed to the helpline**.

## The rulings and records this story builds on

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| `2026-12-01-535` item 10 | **A new row `6-40-…`**: *"mount the family's appeal card on a screen and settle the claimant identity so a family can reach its own claim's status (today the card is on ⛔ screen and the member appeal routes answer 404 for every production claim …). It gives roster Row 60 (c)'s MEMBER half a path to closing; 6.39's line (`-474` item 4) waits on it too. Order: before go-live."* | author-commit (BigDev) — this row |
| `2026-12-01-536` Q1 B | The words, ⛔ number (EN + HI, built as `appeal.refused_within_wait`). *"What the Panel was told for both options holds: the family sees the words only once a staff member refuses the claim; one review, no time limit; a review can change the result only if a date was wrong."* "What this does NOT cover": *"mounting the appeal card (row `6-40`); Row 60 (c)."* | Trustee-ratified (DR + KB) |
| the `-536` note's THE ONE FACT | *"The screen that shows a family why a claim was refused exists in the system, but no family can reach it yet — a family cannot yet open their own claim in the app. So the words below will be seen only once that screen is opened to families (we have placed that work before going live)."* TL2: *"it goes live with that screen."* | what the Panel was TOLD — DL1's MATCH |
| `2026-11-21-473` Q3 B, Q4 B; `-474` items 4–5 | Q3 B: the family's line for a fee refusal; Q4 B: the identity-wait line (`certificate.identity_wait`, on `DeathCertificateNotice`). `-474` item 4 places Q3 B's line on *"the family's appeal card"* and reads: *"The member read carries ONE closed value … ⛔ the reason code"* (amended by `-535` item 7 / `-536` item 4 to two values, ⛔ `joining_wait_days`). Item 5: the identity-wait line rides the death-certificate read. `-473` §0: *"what a family is told about a person after a claim is filed"* is the Panel's. | ratified (Q3 B); author-commit (`-474`, amended) — N3 |
| `2026-09-21-239`; `2026-10-07-291` Q1 A + its readings; `-292` RF14; `-293` item 1 B; the 6.24 note | `-239`: a nominee change dated on or after the death ⇒ the District Admin refuses; *"THE REFUSAL IS APPEALABLE ONCE"*; the true nominee refiles. `-291` Q1 A: a `-239` refusal can be appealed **within 90 days** — *"The refused person has a fixed time to appeal, **and is told the refusal can be appealed**. ⭐ Every other refusal keeps ⛔ no time limit."* `-291`'s reading (*"⚠ Our reading — ⛔ NOT RATIFIED"*): *"is told"* = *"the claim's appeal status and the helpline operator's appeal screen … show the **last date** for a `-239` refusal"* — **amended by `-292` RF14 v1.3** because ⛔ such surface was reachable (*"`AppealStatusCard` is mounted on ⛔ no screen, the member appeal routes 404 for every production claim"*), ⇒ RF14 (b): the helpline appeal screen shows the date and files the appeal; *"⛔ The mobile `AppealStatusCard` stays unmounted (its deferred item is ⛔ not this story's)."* RF14 decides ⛔ channel for the app. `-293` item 1 B (ratified): one text to the refused person — *"The claim for [member] could not go ahead. It can be appealed until [date]. Please call the helpline."* — *"⚠ Go-live waits on counsel"*. The 6.24 note (`trustee-panel-routing-note-2026-10-07-6-24-telling-the-refused-person.md`), THE ONE FACT: *"Today the system tells ⛔ nobody that a claim was refused. So unless they are texted, the refused person learns of the refusal — and of the 90 days — only by calling the helpline or being called. A person who never calls can lose the appeal without knowing the clock ran."* — the GAP the Panel closed by choosing the text (`-293` Q3 item 1 B), ⛔ a ruling on the channel. RF14 v1.4's warning (an author's reasoning about a TEXT resolver, ⛔ the app): a resolver *"would have told the true nominee to appeal a refusal whose success closes her own claim"*. | ratified (`-239`, `-291` Q1 A, `-293` item 1 B); readings ⛔ ratified; author (`-292`) — DL2 |
| `2026-10-01-273` §9 | *"THE MEMBER'S STATUS RIDES THE CLAIM-ENTRY GATE'S READ"* (`GET …/death-certificate`, keyed on the deceased); the card's legs *"are correct from the day the card is mounted; they are recorded as unmounted, ⛔ not this story's to fix."* | author-commit — DL1, DL3 |
| `2026-09-26-249` §2 (B2) | Only a LIVE filed claim redirects the claim entry to the shepherd screen; a terminal one (e.g. `denied`) falls through to the wizard so `-239` (b)'s refile stays reachable. Narrowed since: `-273` §9 (`refile_requires_confirmation` → the helpline screen) and `-292` RF12 (`closed` → the helpline screen) — so "a `denied` claim opens the wizard" holds only where neither applies. | author-commit — DL3 *Not chosen* (c) |
| `2026-10-24-396` Q1 A | The Trust records which member account a nominee is *"ONLY TO KEEP THAT PERSON OUT OF THE FIVE ASKED"* (the entry's heading). | Trustee-ratified — DL1 *Not chosen* (c) |
| `2026-09-20-231` A; `-255` F2 A | `-231` A: a closure is ⛔ appealable. `-255` F2 A: a refusal is appealable once *"unless the claim has already had its one appeal"*; *"A Super Admin **closure** stays ⛔ **not appealable**"*. | Trustee-ratified — the Policy-meaning sentence's limits |
| Story 6.2 Decision #1 | *"There is no distinct "Ravi" actor entity in v1 (nominees/relatives aren't members). Set `events_log.actor_id` = the deceased's member id (the acting session) and set `claim_case.claimant_actor_id` = **`null`** for v1"* — *"The true nominee-as-claimant binding lands with Story 6.8's claim-time nominee collection."* (it ⛔ landed as a member identity: 6.19a's `claim_contacts` records the claimant's nominee version or contact block, ⛔ an account). | story decision — G2 |
| roster Row 60 `joining-wait-claim-check` | (c) *"the staff and member surfaces seen on a real device / browser"* — (a) MET (`1aa4c4ae`), (b) MET, (c) the STAFF half seen; *"the MEMBER half OPEN on row `6-40`"* ⇒ **Row 60 stays open on (c)**. Also owed before go-live, outside (a)–(c): the helpline's words before a family files (`-535` item 9). | open — this story carries (c)'s member half |
| roster Row 46 `members-claims-go-live` | Recorded limit: *"the family's two lines (`-473` Q3 B, Q4 B) still have ⛔ device check"*. | a dated line only (DL9) |
| `deferred-work.md` | the 6.19c item *"The member appeal routes 404 for every production claim, and `AppealStatusCard` is mounted on ⛔ no screen"* (⭐ Trigger: *"the story that mounts the appeal card or settles the claimant identity"*); 6.39b-DL13b (**Trigger:** row `6-40`); 6.24a review round 2 *"Member appeal-status `can_initiate` ignores RF14"* (⭐ Trigger: *"the story that makes the member appeal routes reachable"*); 6.39 Task 8 *"Q3 B's line stops at the appeal"* (**Trigger:** *"any pass over the appeal card's copy"*); 6.36d *"`-340` / `-341`'s filer exclusions exclude NOBODY in v1"*; 6.1 review *"Claims upsert never refreshes `intakeChannels`/`claimantActorId`"*; the 6.3 review item on `initiateIntake`'s `attribution` partial-field defaulting (it names `claimantActorId`); CR-11b.2a-COMBINED-W3 (a second member-scoped persisted query); 6.39b-DL13a (the helpline's words before filing); the 6.39b-D1 sub-line *"(c)'s member half stays OPEN on row `6-40`"*. | dispositions at Task 0.6 / Task 7 / Task 8 |
| Niyamavali §6.1, §6.5, R10(E) | Paraphrased, ⛔ quoted: a nominee or bereaved relative initiates a claim, including through an assisted proxy flow; refusals are visible only to the family and the audit trail; internal resolution through the appeal is the primary path for a grievance. A rulebook, ⛔ ratified ([[feedback_niyamavali_rulebook_not_spec]]). | Policy-meaning check only |

## 📜 Policy meaning (AI-10-1)

**This story CHANGES a predicate that gates a family's access to the remedy that leads to a benefit** — who may ask, in the app, for the
review of a refused claim. Today the member appeal routes admit the account whose id is the claim's `claimant_actor_id` — a column every
real claim leaves empty — so in practice ⛔ account can. After this story they admit the dead member's own account (DL1), and the app
offers the ask only where the appeal write would accept it, routing a refusal on suspicion of a post-death nominee change to the
helpline (DL2).

*In the member's terms (ONE sentence):* **"If a claim for your death is refused, your family — signed in to your account on your phone,
the account they filed the claim from — can open it in the app, read why it was refused, and ask once for a review there with no time
limit; if it was refused because your nominee was changed on or after the day you died, the app points them to the helpline, which can
file that review for them within 90 days."**

⚠ What the sentence deliberately does ⛔ promise: that a family who filed through the helpline, or from another phone, sees the claim in
the app — ⛔ entry point reaches it (DL8, N7); that the reason stays on screen once a review is asked for (DL7 — it does ⛔, as built by
6.39); that anyone is warned BEFORE filing (`-535` item 9 — owed, ⛔ here); that every refusal can be reviewed — a closure is ⛔
appealable (`-231` A, `-255` F2 A), and a claim that has had its one appeal has ⛔ second (`-255` F2 A, 6.16 D-F); that a `-239` family is
shown the last date in the app (DL2 (c), the `-291` reading — BigDev's at Task 0.2).

**Checked against the Niyamavali** (the git-ignored copy in the main checkout, `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md`,
read 2026-12-15 by ABSOLUTE path, [[feedback_worktree_session_never_cd_to_main_checkout]]; paraphrased, ⛔ quoted) — result: **CONSISTENT**,
⛔ conflict:
- §6.1 — the bereaved relative initiates, including through an assisted proxy flow: CONSISTENT — the account that files is the account that
  reads and appeals.
- §6.5 — a refusal is visible only to the family and the audit trail: CONSISTENT — the read stays on the family's own account; ⛔ public
  surface; the reason leaves the server only as one closed value (N3).
- R10(E) — internal appeal as the primary grievance path: CONSISTENT — this story opens that path in the app; Part 9's stages are ⛔
  touched.
- The rulebook is SILENT on the channel of an appeal and on the 90-day limit (ruled by `-291` Q1 A).

## ⭐ THE INVARIANTS

**N1 — One ownership rule.** Both member appeal routes answer 404 `claim.not_found` unless `claimRow.deceasedMemberId` equals the session
member — byte-for-byte the sibling routes' rule (`getShepherdMember`, `getDeathCertificateStatusMember`). `claimant_actor_id` is ⛔ read
by the two routes and ⛔ written anywhere by this story. The ownership check stays FIRST: a non-owner gets 404 for every claim state,
never a 409 that reveals the state (footgun #46).

**N2 — The card and the write never disagree.** `can_initiate` and the new `appeal_via_helpline` are derived from `assertAppealInitiable`
ITSELF (the `eligibilityOf` pattern) — ⛔ a second copy of its four guards. Wherever the card offers "Ask for a review", the member POST
answers 201; wherever it does ⛔, the POST refuses (409). The POST is AUTHORITATIVE: it judges under the claim-row lock (`initiateAppeal`),
the GET lock-free — a card one read stale gets a 409 and re-reads (DL5), ⛔ an appeal the card would ⛔ have offered.

**N3 — ⛔ The reason code on the wire.** `refusal_reason` keeps its two closed values (`-474` item 4 as amended); ⛔ new member-told value.
The `-239` case is signalled by a boolean that names the CHANNEL (`appeal_via_helpline`), ⛔ the reason.

**N4 — Approved words, by key, byte-equal.** The card renders only keys that already exist, plus ONE new key `appeal.file_error` whose EN
and HI are `relationship.error`'s approved words copied byte for byte (DL5). ⛔ Other `claim.json` value changes. Every Panel-approved line
(`appeal.refused_not_member`, `appeal.refused_within_wait`) is proved through the RENDERED card with the real `t()` in both locales.

**N5 — ⛔ Beyond the card.** ⛔ Change to the claim-entry gate (`lib/claim-entry-gate.ts` — a `denied` claim still falls through to the
wizard, `-249` §2), the wizard, intake, `claim_contacts`, the peer mesh, the membership check, either deny vocabulary, the staff appeal
routes, the helpline appeal screen (`HelplineAppeal.tsx`), `listHelplineAppealEligibility`'s output, or any staff surface.

**N6 — ⛔ Persisted.** The new query is never persisted (`gcTime: 0`, `staleTime: 0` — the persister skips it; CR-11b.2a-COMBINED-W3) and
is cleared on an account change (`lib/session-context.tsx`).

**N7 — Say only what was seen.** ⛔ Record says "a family is told" beyond what the device pass shows, and every record names the limit:
only a claim whose id the phone holds is reachable — one filed in the app on that phone, or the EXISTING claim an app filing on that phone
converged onto (a cross-channel intake returns the canonical claim, which the wizard stamps as the pointer — G8) (DL8) — "reachable", ⛔
"authorised": the server authorises the account for any claim of the death (DL1). Roster Row 60 (c)'s member half is written MET
only with the device evidence (Task 6) — ⛔ ahead of it ([[feedback_record_unattested_no_backfill]]).

**N8 — ⛔ Tier-1 out of logs and audits.** Ids, states and codes only (the existing `member_claim.appeal_initiated` audit context is
unchanged).

## Found facts (traced at `355f6f43`, 2026-12-15)

- **G1 — The two routes.** `claims.appeal.routes.ts`: `POST` and `GET /api/v1/member/claims/:claimCaseId/appeal`, `preHandler:
  [memberSession]` (`requireMemberSession` — the access JWT's `sub` is the `member_id`, set as `requestContext.actorId`; ⛔ step-up — the
  file's header: a CLAIMANT action, deliberately outside the adjudication-human-actor set; filing is ⛔ behind the D-G legal-review gate,
  only the stage adjudications answer 503). Body `InitiateAppealRequest = z.object({}).strict()`; 201 `InitiateAppealResponse`.
- **G2 — Why they 404.** Both handlers: `if (!claimRow || claimRow.claimantActorId !== memberIdStr) throw new NotFoundError('Claim not
  found', 'claim.not_found')`. Every production intake writes `claimant_actor_id` NULL: the member app (`claims.handlers.ts` → `claims.service.ts`
  defaults the absent `IntakeAttribution` to null — *"null under the v1 null-claimant policy on BOTH paths"*), the helpline
  (`claims.helpline.handlers.ts`, explicit null) and the convergence override (copies the attempt's null). `claims.claimant_actor_id` is
  `uuid` NULL, ⛔ FK, ⛔ CHECK (`0051`). Every OTHER member claim route matches `claimRow.deceasedMemberId !== ids.memberId(memberIdStr)` →
  404: shepherd, death-certificate (*"the family's own status read (D1)"*), documents, nominee-bank, dpdpa-consent, nominee-declaration
  (*"the claim's deceased MUST be this member (Ravi-mode), else 404"*).
- **G3 — The status body today.** `getMemberStatus` returns `claim_case_id, claim_state, can_initiate, appeal_status, current_stage,
  appeal_exhausted, closed_no_response, refusal_reason` (`MemberAppealStatusResponse`, `packages/contracts/src/claims/appeal.ts`,
  `.strict()`). `can_initiate = currentState === 'denied' && journey === undefined && !closedNoResponse` — ⛔ RF14 (the deferred 6.24a
  item). `refusal_reason` from `claim.readStandingMembershipRefusal`: `fee_paid_after_death` → `'not_a_member_when_died'`,
  `died_within_joining_wait` → `'not_through_joining_wait'`, else null. `joining_wait_days` is GONE from the member contract (`-536`; it
  survives only on the STAFF membership-check contract — ⛔ touch).
- **G4 — The guard.** `assertAppealInitiable(db, pariwarId, claimCaseId, opts)` throws, in order, `AppealNotDeniedError`,
  `AppealClosedNoResponseError`, `AppealAlreadyExhaustedError` (with the journey `status`), `AppealTimeLimitPassedError` (with
  `appeal_until`). It is read-only (the helpline screen calls it lock-free; `initiateAppeal` calls it under the claim-row lock with its own
  clock). `eligibilityOf` maps it to `can_appeal | under_appeal | time_limit_passed | already_appealed | not_appealable`.
  `readSuspicionChainStart(db, pariwarId, claimCaseId)` returns the current unbroken `-239` decision chain's start (or null) —
  `assertAppealInitiable` already reads it for RF14. ⚠ It is ⛔ "standing": non-null iff the LIVE `claim_verifier_decisions` row is a `-239`
  denial — blind to `claim_appeals` and `claims.current_state`; an allowed appeal leaves that row live (the file's header), so the chain
  stays non-null on an `appeal_stage_*`, `reversed` or upheld claim (AC2's worlds 11–13). `isSuspicionRefusalStanding` is the certificate
  read's twin. The guard's opts are `{ clock?, chain? }`; with none it reads the chain itself (a lock-free caller passes nothing).
  `eligibilityOf(db, pariwarId, claimCaseId)` is module-private and takes ⛔ opts.
  States the AC2 worlds meet: during an appeal the claim is `appeal_stage_1|2|3`; after a reversal `reversed` (or `closed` if the death
  was already paid); after `upheld_final` `denied`; "closed for no response" is a `claim_correction_closures` row (`state='closed'`) on a
  `denied` claim — ⛔ a claim state, ⛔ a journey status. `AppealJourneyStatus` = `open | reversed | upheld_final | closed`.
  `initiateAppeal` inserts the `open` anchor and moves `denied → appeal_stage_1` in ONE transaction ⇒ "`denied` + an open journey" is
  reachable only by seeding.
- **G5 — The write.** `postMemberInitiate` → `claim.initiateAppeal(scopeTx.client, { claimCaseId, pariwarId, initiatedByActor:
  memberIdStr, initiatedOnBehalf: false, actor: 'member' })`; `translateAppealError` maps the guard's errors to 409 `appeal.not_denied`,
  `appeal.closed_no_response`, `appeal.already_exhausted`, `appeal.suspicion_refusal_time_limit_passed` (`details.appeal_until`); success
  audits `member_claim.appeal_initiated`. The operator's on-behalf route (`POST /api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal`,
  `claim.file`, `initiatedOnBehalf: true`) and the helpline list (`GET …/admin/members/:memberId/appeals`) are wired in
  `HelplineAppeal.tsx` — **a family can already appeal by calling the helpline**; that screen shows ⛔ `refusal_reason`.
- **G6 — The card.** `apps/mobile/components/claim/AppealStatusCard.tsx` (Story 6.16; edited by 6.39, 6.39b, the `-536` swap) — purely
  presentational: props `status`, `onFileAppeal`, `filing?`; `useClaimT()`; `deriveAppealView`. `showFileAffordance` (`can_initiate &&
  !closed_no_response && appeal_status !== 'closed'`) renders `t(view.eligibleKey)` (testID `appeal-eligible-line`), `appeal.no_deadline`,
  and a Tamagui `Button` (`appeal-file-button`, `disabled={filing}`, ⛔ `accessibilityState` — the known trap). Then the stage line
  (`appeal-status-line`, only while `appeal_status === 'open'`), `appeal.reversed`, the exhausted block with `appeal.external_remedy`, and
  ALWAYS `<CallHelplineCTA />`. `git grep AppealStatusCard apps/mobile` → only the component (⛔ screen, ⛔ render test). Tests:
  `tests/unit/appeal-status.test.ts` (pure `deriveAppealView`), `tests/unit/joining-wait-family-copy-resolves.test.ts` (the `-536` line
  through the real `t()`), `tests/unit/panel-473-family-copy-resolves.test.ts` (`appeal.refused_not_member` through the real `t()`, both
  locales). ⛔ Test RENDERS the card — the new evidence here is the rendered-card leg (AC4).
- **G7 — The words.** `packages/i18n/locales/{en,hi}/claim.json`, flat keys `appeal.eligible`, `appeal.refused_not_member`,
  `appeal.refused_within_wait` (+ `$comment.refused_within_wait`: English Panel-approved `-536`, Hindi read by BigDev, *"The card is mounted
  on ⛔ screen yet (row `6-40`)"*), `appeal.no_deadline`, `appeal.file_button`, `appeal.status_stage1|2|3`, `appeal.reversed`,
  `appeal.upheld_final`, `appeal.external_remedy`. `relationship.error` — EN *"Something went wrong on our side. Please try again, or call us
  — we'll help."*; HI *"हमारी ओर से कुछ गड़बड़ हुई। कृपया पुनः प्रयास करें, या हमें कॉल करें — हम मदद करेंगे।"* Interpolation throws on a missing
  param (moot: ⛔ `appeal.*` key has a param).
- **G8 — How a family reaches a claim.** Filing in the app stamps the MMKV pointer `filed-claim:<memberId>` at acknowledgement
  (`setFiledClaimCaseId`); it is ⛔ cleared when the claim turns terminal. A cross-channel intake (`claims.service.ts` — *"records a
  `pending` attempt, returns the EXISTING canonical claim"*) hands the wizard that claim's id, so an app filing that converges onto a
  helpline-filed claim stamps THAT claim as the pointer. Home (`app/(tabs)/index.tsx`) mounts `ClaimPointOfContactEntry` UNGATED (⛔
  death / frozen check; `app/_layout.tsx` has ⛔ such redirect); it renders whenever the pointer exists and pushes
  `/(claim)/shepherd?claimCaseId=…`; `getShepherdMember` has ⛔ state gate (a `denied` claim answers). `shepherd.tsx` is a bare `<YStack
  flex={1}>` (⛔ scroll) rendering `<ShepherdContactCard>` and `<DeathCertificateNotice>` fed by `useDeathCertificateStatus(claimCaseId, {
  refetchOnForeground: true })` plus a `useFocusEffect` refetch; a "back to home" `router.replace('/(tabs)')`. ⚠ `ShepherdContactCard`
  renders `<CallHelplineCTA />` ONLY in its `error` phase and its assigned-but-⛔-channel branch (`shepherd-contact-arranging`) — ⛔ in
  `not_assigned`, ⛔ when a shepherd with a phone / WhatsApp is assigned (the usual state of a decided claim). ⚠ `DeathCertificateNotice`
  is a THIRD helpline site: `{copy.helplineLabelKey ? <CallHelplineCTA label={t(copy.helplineLabelKey)} /> : null}` — shown for a
  `closed` certificate status (`closed.call`) and for `missing` / `replacement_requested` when an upload is allowed
  (`lib/death-certificate-view.ts`). `ShepherdContactCard` fetches with `useState` / `useEffect` through `claimApi.getShepherd` and imports
  `cacheShepherd` / `clearCachedShepherd` / `loadCachedShepherd` from `lib/filed-claim` (→ `lib/mmkv`, native) and `expo-linking`; a
  401 / 403 / 404 → `error`, any other error → the cache, else `error`. `app/(claim)/relationship.tsx` also stamps the pointer for a
  `closed` intake (`mayRecordClosedClaimPointer`) — harmless here (the section renders nothing for a plain closed claim). The CLAIM ENTRY (`ClaimProxyFlowEntry` →
  `(claim)/index`) routes a terminal claim — `denied` included — to the wizard (`resolveClaimEntryDecision` — `-249` §2 B2, as narrowed by
  `-273` §9 and `-292` RF12), so a refused family reaches the card through the HOME entry, ⛔ the claim entry. A refile on the same phone
  moves the pointer to the new claim.
- **G9 — Who has an account.** ⛔ actors table; a member session's actor id is the `member_id`. A number with ⛔ membership gets only a
  `signup_continuation` token, which `requireMemberSession` rejects ⇒ a non-member nominee or relative has ⛔ app identity of their own.
  Login is blocked for withdrawn / anonymized / terminated members, ⛔ for a death-reported one (death is an overlay —
  [[project_death_is_an_overlay_not_a_state]]); `lib/session.ts`: phone + OTP + device is transferable by design (Ravi-mode), ⛔ identity
  binding. The session outlives a claim: `requireMemberSession` makes ⛔ DB call (it checks the JWT's `typ`, sets `actorId = sub`,
  `pariwarId = pariwar_id`); `MEMBER_REFRESH_TTL_MS` is 90 days and `MEMBER_REFRESH_ABSOLUTE_MS` 180 days (`config.ts`), and
  `rotateRefresh` inserts a NEW row on each use, so the window slides; the only session denials are withdrawn, anonymized and — when its
  flag is on — terminated (`termination-block-seam.ts` `resolveSessionDenial`); ⛔ death or freeze check on any member route. A lapsed
  session re-logs in by OTP to the member's own number. The device pass still re-launches after seeding (Task 6).
- **G10 — The client.** `createMemberClaimClient` (`CLAIMS_BASE = '/api/v1/member/claims'`) has `getShepherd`, `getDeathCertificateStatus`
  — `call(url, Schema, body, true, 'GET')`, snake_case returned as-is — and ⛔ appeal method. `apps/mobile/lib/claim-api.ts` wires
  `claimApi`. `ApiError` carries the status and code.
- **G11 — The query pattern.** `useIdentityCheckNoticeQuery.ts`: key `['identity-check-notice','v1',pariwarId,memberId]`, `enabled` only
  with the session ids, `{ gcTime: 0, staleTime: 0 }` (the persister in `components/Provider.tsx` skips it), `queryFn: withTimeout(…,
  CALL_TIMEOUT_MS)` (`lib/with-timeout.ts`, 15 s — the transport has ⛔ timeout), re-read on `useFocusEffect` and AppState `'active'`,
  render from `isSuccess` only (⚠ this story's section deliberately differs — DL4), a `clear…Cache(queryClient)` export called from `lib/session-context.tsx` on an account change. Defaults
  (`lib/query-client.ts`): staleTime 1 h, gcTime 7 d, ⛔ refetch on focus / reconnect.
- **G12 — Mobile tests.** Vitest, `tests/unit/**/*.test.ts` only (⛔ JSX — `createElement`), node env by default, `// @vitest-environment
  jsdom` for renders, `@testing-library/react` (DOM), `afterEach(() => cleanup())` in every jsdom file. Harness precedents — take each
  for what it HAS: `tests/unit/identity-check-notice-card.test.ts` for the real `QueryClient` + `useFocusEffect` / AppState pattern and
  its 10 ms `retryDelay` (⚠ its `@twt/i18n/react` mock hard-codes `namespace: 'common'` — `useClaimT` (`lib/claim-i18n.ts`) passes
  `{ namespace: 'claim' }`, so that mock looks every `appeal.*` key up in the wrong catalog; ⚠ its tamagui `Button` mock forwards only
  `onPress`, `testID`, `accessible`, `accessibilityLabel`, `accessibilityRole`); `tests/unit/death-refusal-claim-screens.test.ts` for the
  i18n mock (it honours `opts.namespace`) and real claim screens (it mounts `cannot-file` and `relationship`, ⛔ `shepherd`; its
  `lib/filed-claim` mock exports only `getFiledClaimCaseId` / `setFiledClaimCaseId`; its `CallHelplineCTA` stub renders
  `createElement('button', null, label)` — an EMPTY button for a bare `<CallHelplineCTA />`; its `Button` mock forwards `disabled` but
  ⛔ `testID` / `accessibilityState`). The real `CallHelplineCTA` has ⛔ testID. `lib/query-client.ts` sets `retry: 1`. Mobile tests are
  outside `tsc`.
- **G13 — Fences a change here meets.** `tests/unit/helpline-cta-presence.test.ts` (a source scan over a named list — the contribution
  surfaces, `refile-helpline.tsx`, `cannot-file.tsx`, the PDF template; ⛔ the shepherd screen, ⛔ `AppealStatusCard` — Task 5 adds the
  card as its OWN `describe` block, the refile / cannot-file precedent — `CONTRIBUTION_SURFACES` is a contribution list; the card's real
  `<CallHelplineCTA />` passes the comment-stripped scan); `tests/unit/fee-status-cache-clear.test.ts` (pins by regex the clear-call
  sequence `clearIdentityCheckNoticeCache(queryClient)` → `clearVyawasthaShulkStatusCache…` → `clearJoiningNextStepCache…` →
  `clearLockInStatusCache…`, EXACTLY 4 times — `lib/session-context.tsx` has FOUR account-change sites; the regex has ⛔ trailing anchor,
  so a call appended AFTER `clearLockInStatusCache(queryClient)` stays green); `tests/unit/app-link-route-map.test.ts` (⛔ new route here
  ⇒ untouched); `tests/unit/offer-section-render.test.ts` (mocks every HOME widget — ⛔ new home widget here ⇒ untouched); the
  friction-budget AC-4 declaration facet fires on any `apps/mobile/**` change and passes ONLY on a new / amended row or a new heading
  matching `^\*\*Story\s+(\S+?)\s+disposition\b` (`scripts/friction-budget/lib.ts` `dispositionHeadings`) — a body paragraph alone fails
  `no-declaration` (DL10); the microcopy gate (`microcopy.yaml` `code_globs`) lists `shepherd.tsx` and `lib/appeal-status.ts` but ⛔
  `AppealStatusCard.tsx` (precedent 6.21b D7 / 6.19c: every new or edited mobile file is added) — it scans COMMENTS too (⛔ comment
  stripping in `scripts/microcopy/lib.ts`): a vocabulary term matched `\b<term>\b` (e.g. "death report") or a hex-colour lookalike
  (`#395` — "PR #395") in a comment fails it.
  `openapi/v1.yaml` carries ⛔ claims route (⛔ regeneration); ⛔ error-code registry exists.
- **G14 — The API test.** `apps/api/tests/integration/claims/appeal.spec.ts` (**11** `it(` legs) drives a claim to `denied` "owned by
  `claimantActorId`" — it seeds `claimant_actor_id` with a random owner id and signs the member session as that owner: a shape ⛔
  production path makes (its `seedDeniedClaim` also uses that id as the intake event's `events_log.actor_id`). **8** legs call the member
  routes (D-G, D-D, P1 IDOR, 6.39 AC16, 6.39b AC8, the Stage-2 finalize step-up, 6.27b X3, the Stage-3 step-up) and must be re-keyed:
  session = the deceased (a real `members` row; `signAccessToken` mints any id), `claimant_actor_id` NULL, the intake `actorId` = the
  deceased — ⚠ including the 6.39 AC16 leg's own INLINE reversal `emit` (`claimantActorId: owner`; the upsert never updates the column
  on conflict, so it changes nothing at runtime, but the fixture must be honestly production-shaped). The AC10 401 leg needs ⛔ re-key.
  `seedDeniedClaim` is local to this file (re-keying breaks ⛔ other spec) and keeps an OPTIONAL owner parameter for AC1 (iii) only. ⛔
  Other spec calls `/api/v1/member/claims/:id/appeal` (`suspicion-refusal-routes.spec.ts`, `one-payment-per-death-routes.spec.ts` use
  the operator route). Error bodies carry a per-request `request_id` (`http-errors.ts` `toErrorResponse`) ⇒ ⛔ "byte-equal" body
  compares. Fixtures that parse `MemberAppealStatusResponse` and will need the new field:
  `packages/contracts/tests/claims-membership-check.test.ts` (its `appeal` fixture — contracts tests are outside `tsc`, so only the run
  catches it) and the mobile `appeal-status.test.ts`, `joining-wait-family-copy-resolves.test.ts`,
  `panel-473-family-copy-resolves.test.ts` (outside `tsc` — an absent field reads as false; add it). ⛔ Admin consumer of the contract.
  `initiateAppeal` (`appeal-persist.ts`) already reads `readSuspicionChainStart` UNDER the claim-row lock (after `lockClaim`; its comment:
  *"stable here: `reviseDecision` takes this same row lock"*) and passes `{ chain, clock }` to `assertAppealInitiable`. `eligibilityOf` is
  module-private; it takes the scope `Db`, as the helpline read passes it.
- **G15 — Writing the column would wake dead code.** `peer-mesh-read.ts` / `peer-mesh-request.ts` carry `-340` / `-341` filer exclusions
  that bind *"as soon as the column is written"* (deferred 6.36d item); `claim/project.ts`'s upsert never refreshes `claimantActorId` after
  the first INSERT (deferred 6.1 review item); `apps/jobs/src/shepherd-notification-hook.ts` carries `claimantActorId` as *"the push
  recipient the Epic-5 fan-out resolves"*. ⇒ DL1 *Not chosen* (b).
- **G16 — Nominee links.** `member_nominee_links` (6.36e, `0181`) records a nominee's member account — by `-396` Q1 A *"ONLY TO KEEP
  THAT PERSON OUT OF THE FIVE ASKED"* (the entry's heading). Using it to show a claim to the nominee's OWN account is a new purpose ⇒ a
  consent / basis question (the Panel's and counsel's). ⇒ DL1 *Not chosen* (c).

## Build decisions — PROPOSED (BigDev answers at Task 0.2; each "Not chosen" option is the alternative put)

> ⭐ **ANSWERED 2026-12-15 (Task 0.2) — recorded in [`2026-12-15-592`](../../.decision-log.md#decision-2026-12-15-592):** DL1 the dead
> member's own account; DL2 **(a)** (⛔ date in the app; the departure from `-291`'s reading recorded by name); DL3 **(i)** (the RF4-`closed`
> card keeps only its CTA); DL5 **(a)**; DL7 **(a)**; **DL8 (b) — a Panel note NOW** (⛔ the recommended (a)): written as
> `trustee-panel-routing-note-2026-12-15-6-40-helpline-filed-claim-in-the-app.md` (WRITTEN, ⛔ sent; blocks ⛔ build / merge), which also
> carries DL8 (a)'s correction (THE ONE FACT / TL2 / Q1 B INCOMPLETE) as *"Corrected in this note"*; the DL8 deferred item is `6.40-Q1`;
> DL4, DL6, DL9, DL10 as proposed. Every other proposal below is therefore BUILT AS WRITTEN; where DL8's text says "(a)", read (b) as above.

- **DL1 — The claimant identity: the dead member's own account (Recommended).** Both member appeal routes replace `claimRow.claimantActorId
  !== memberIdStr` with the sibling rule `claimRow.deceasedMemberId !== ids.memberId(memberIdStr)` (N1). `claimant_actor_id` stays NULL
  and unread; the appeal's `initiated_by_actor` is the dead member's id — as intake's `events_log.actor_id` already is (6.2 Decision #1).
  ⚠ The rule AUTHORISES the account for ANY claim of that death — a helpline-filed one included — exactly as the sibling routes already
  do; what limits the app is the ENTRY (only the pointer's claim id is reachable — ⛔ member route lists claim ids), ⛔ the
  authorisation. The decision entry says "reachable", ⛔ "authorised", for the DL8 limit.
  **Basis (§0): the author's — a MATCH for a claim filed in the app on that phone:** the same account already reads the same claim's
  shepherd, certificate status and identity-wait line; the Panel was told *"a family cannot yet open their own claim in the app"* and
  that the work is placed before go-live (for the other families see DL8); the UX spec's
  bereaved family *"reaches TWT either through a relative using the deceased's phone (Ravi-mode) or through the helpline"*; `-273` §9 keys
  member status on the same read. *Not chosen:* (b) **write `claimant_actor_id` at intake** (the dead member's id, or a filer id) — the
  filer has ⛔ identity to write (G9); writing it wakes the `-340` / `-341` peer-mesh filer exclusions and the projector never refreshes it
  (G15); every existing claim stays NULL (a backfill); (c) **a nominee who is a member opens the claim from their OWN account** — a new
  purpose for nominee links (G16): the Panel's and counsel's — ⛔ built, recorded (Task 0.6); (d) **accept either key** — two ownership
  rules, one of them dead in production.
- **DL2 — "You can ask" comes from the guard; a `-239` refusal is asked through the helpline (Recommended).** (i) `getMemberStatus`
  computes eligibility with `assertAppealInitiable` (lock-free, as `eligibilityOf` does — ⛔ copy its rules): a thin EXPORTED domain
  wrapper beside `eligibilityOf` reads `readSuspicionChainStart` ONCE and returns `{ eligibility, onSuspicionChain }`; `eligibilityOf`
  gains an OPTIONAL `chain` it passes through to `assertAppealInitiable`, and the wrapper calls it — so the error → eligibility mapping
  stays in ONE place (TR3); exporting `eligibilityOf` as-is would read the chain twice, in two snapshots — closes the deferred
  6.24a *"`can_initiate` ignores RF14"* item. (ii) When the claim is initiable AND on a `-239` chain: `can_initiate: false`, new
  `appeal_via_helpline: true`; otherwise `appeal_via_helpline: false` and `can_initiate` = initiable. ⚠ BOTH conjuncts are required —
  the chain stays non-null after an appeal is filed, upheld or allowed (G4), so `chain !== null && !limitPassed` alone is WRONG (AC2
  worlds 11–13 catch it). (iii) The member POST refuses a `-239`-chain claim with a NEW 409 `appeal.suspicion_refusal_via_helpline` — built IN THE
  DOMAIN, ⛔ in the handler: `InitiateAppealInput` gains an explicit option (e.g. `refuseSuspicionChain: true`) that `initiateAppeal` checks
  AFTER `assertAppealInitiable(db, …, { chain, clock })`, using the SAME `chain` it already read under the claim-row lock (G14) — so a
  `-239` refusal past its 90 days still answers `appeal.suspicion_refusal_time_limit_passed`, and a `reviseDecision` racing the press
  cannot slip a `-239` appeal past the card. ⛔ Keyed on `actor === 'member'` (domain tests call `initiateAppeal` with `actor: 'member'`);
  only `postMemberInitiate` passes the option; the operator's on-behalf route is ⛔ changed. A new error class beside
  `AppealTimeLimitPassedError` + ONE `translateAppealError` branch — the code is member-route-only (⛔ admin client, ⛔ OpenAPI, ⛔ registry
  — G13). (iv) The card, for `appeal_via_helpline`, shows `t('appeal.eligible')` (testID `appeal-helpline-line`), ⛔ `appeal.no_deadline`
  (it would be untrue — `-291` Q1 A), ⛔ the button; its own helpline CTA (always rendered — DL3) is the way to ask; the helpline can always
  file it within the 90 days (`listHelplineAppealEligibility` lists it `can_appeal`; the on-behalf initiate is ⛔ behind D-G). Past the 90
  days both are false and the card shows ⛔ appeal line — only its CTA (named, ⛔ hidden: the refusal is then final unless a person
  revises it; the `-293` text told the refused filer the last day — IF that text is live: its go-live waits on counsel, `-293` item 1).
  The same holds for a journey `closed` by RF4 (another claim won its appeal): ⛔ appeal line, the CTA. **Why — a MATCH with the `-293` item
  1 B text:** the ratified text the Panel chose sends the refused person to the helpline (*"It can be appealed until [date]. Please call
  the helpline."*). (The 6.24 note's THE ONE FACT described the GAP that text closes — ⛔ a channel ruling; ⛔ cite it as one.) ⛔ Ruling
  or note told the Panel a `-239` refusal is appealed in the app (`-292` RF14 decides ⛔ app channel — it left
  the card unmounted). OUR reasoning, ⛔ ruled: a `-239` appeal decides between two families — an allowed appeal closes the true
  nominee's claim (`-291`), and whoever holds the dead member's phone may be either; the helpline identifies the caller and shows the
  date (RF14 (b)). `-291` Q1 A's *"is told the refusal can be appealed"* is met by `appeal.eligible` (*"… you can ask us to look at it
  again"*) and the CTA. The right is untouched; only the channel. ⚠ `appeal_via_helpline` is true ONLY when a `-239` refusal is
  within its 90 days AND still appealable, so it is a proxy for the reason on the wire (N3 holds to the letter only): justified by the ratified `-293` text
  — but that text goes to the refused FILER's number, this field to whoever holds the dead member's account (the decision entry names
  the difference). ⚠ **A departure from `-291`'s reading** (⛔ ratified): *"is told"* = *"the claim's appeal status … show[s] the last
  date"* for a `-239` refusal; `-292` RF14 v1.3 amended that because ⛔ surface, member OR helpline, was reachable; the helpline
  half was then built (RF14 (b)); this story makes the member half reachable, so THAT half of the reason lapses. Recommended (a) keeps ⛔ date in the app and the decision entry records the departure BY NAME
  ([[feedback_supersede_never_reinterpret]]); (c) below follows the reading — BigDev chooses at Task 0.2. *Not chosen:* (b) the in-app
  button for a `-239` refusal with the "no time limit" line suppressed — the in-app ask the Panel was never told of; (c) **follow
  `-291`'s reading: a dated line on the card** (*"until {date}"*) — the wire gains `appeal_until` (a second reason proxy, to the
  account's holder); the words: the Panel's English for the sentence exists only inside the SMS `suspicion_sms.appeal_notice` (its
  Hindi agent-authored, ⛔ human-reviewed — roster Row 23), and `appeal_helpline.until` (*"Can be appealed until {date}."*) is the
  HELPLINE STAFF screen's — either way a new member-facing key (BigDev + Hindi review); (d) (i) alone — the card would still say "no time
  limit" for a `-239` refusal within its 90 days.
- **DL3 — Where: the existing post-filing claim screen (Recommended).** A new container `apps/mobile/components/claim/AppealStatusSection.tsx`
  rendered in `app/(claim)/shepherd.tsx` BELOW the certificate notice. It renders the card ONLY when the read has data — the last good
  read, DL4 (`data !== undefined`, ⛔ `isSuccess`) — AND there is
  something appeal-related to say: `claim_state === 'denied' || appeal_status !== null || closed_no_response`; otherwise `null` (a live
  claim shows exactly today's screen). The card keeps its ALWAYS-rendered `<CallHelplineCTA />` — ⛔ prop to hide it: `ShepherdContactCard`
  renders one ONLY in its error / ⛔-channel states (G8), so the card's CTA is the ONLY way to ask in the usual state and the `-239` family's
  only way to ask (DL2 (iv)). Two CTAs appear when the shepherd card is in its error or ⛔-channel state, or when the certificate notice
  shows its own (`closed`, or an upload-allowed `missing` / `replacement_requested` — G8) — accepted (all call the same helpline). ⚠ A
  journey `closed` by RF4 (`appeal_status === 'closed'`) renders a card holding ONLY its CTA — recommended: keep it (it says nothing
  untrue, and a family whose claim another claim's appeal closed is pointed to a person); alternative: leave `appeal_status === 'closed'`
  out of the render rule — BigDev's at Task 0.2 (DL3 (i) / (ii)). The screen gains a `ScrollView` (`contentContainerStyle={{ flexGrow: 1 }}`) around its stack — a bare flex stack compressed
  Home's tail entries on the emulator until it scrolled (`(tabs)/index.tsx`'s own comment), and the card at font 2.0 would push the
  button and "back to home" off screen. *Not chosen:* (b) a new screen
  `(claim)/appeal.tsx` with its own Home entry — a new route, a new Home widget (the `offer-section-render` mock list, the route map) and
  one more hop for a grieving family; (c) route a `denied` claim's CLAIM ENTRY to the shepherd screen — it would close `-239` (b)'s refile
  path (`-249` §2 B2).
- **DL4 — The read (Recommended: the TanStack pattern of G11).** `apps/mobile/components/claim/useMemberAppealStatusQuery.ts`: key
  `['member-appeal-status','v1',pariwarId,memberId,claimCaseId]`; `enabled` with the session ids and a claim id; `{ gcTime: 0, staleTime: 0
  }`; `queryFn: withTimeout(claimApi.getAppealStatus(claimCaseId), CALL_TIMEOUT_MS)`; `retry: false` on a 404; re-read on focus and on
  AppState `'active'`. The key and `clearMemberAppealStatusCache(queryClient)` live in a react-free
  `apps/mobile/components/claim/member-appeal-status-cache.ts` (the `joining-next-step-cache.ts` / `offers-cache.ts` precedent — so
  `session-context.tsx` imports ⛔ `lib/claim-api`); call it at ALL FOUR account-change sites of `lib/session-context.tsx`, AFTER
  `clearLockInStatusCache(queryClient)` (⛔ between the pinned calls — `fee-status-cache-clear.test.ts` pins that sequence by regex, 4
  times — G13). **Render rule — ⚠ this DIFFERS from the identity-check card on purpose:** render from `data !== undefined` (the last good
  read), ⛔ `isSuccess`. TanStack keeps the old data and sets `status: 'error'` on a failed re-read; the identity card hides then, but here
  hiding would unmount the button and `appeal.file_error` exactly when a press failed offline (POST network error → refetch fails too),
  and a focus re-read during a network blip would pull the button from under the family's finger. A stale card is safe — the POST is
  authoritative (N2). With ⛔ data yet (a first read 404 / error / timeout), ⛔ section renders (⛔ new words); the next focus re-reads; an
  account change clears the cache, so ⛔ data crosses accounts. *Not chosen:* (b) a calm load-error line — new member words for a read the screen does ⛔ depend on (the shepherd card
  and its CTA stay); (c) the older `useState` + seq-guard pattern of `use-death-certificate-status.ts` — it predates the query cache and
  duplicates what the pattern gives.
- **DL5 — The ask (Recommended).** `useMutation` with `PEER_REQUEST_MUTATION_OPTIONS`' SHAPE, ⛔ the constant spread
  (`components/peer-request/peer-request-cache.ts`: `{ mutationKey: ['peer-requests'], gcTime: 0, networkMode: 'always', meta: { persist:
  false } }` — spreading it would tag this mutation `peer-requests` and `clearPeerRequestsCache` would remove it): its own `mutationKey:
  ['member-appeal-initiate']`, `gcTime: 0`, `networkMode: 'always'`, `meta: { persist: false }` (the provider's `shouldDehydrateMutation`
  would otherwise persist a paused mutation) → `withTimeout(claimApi.initiateAppeal(claimCaseId), CALL_TIMEOUT_MS)`; ONE request per press (an in-flight ref, the
  `shepherd.tsx` `openingRef` precedent — ⛔ rely on `disabled` alone, it lags a render); while in flight the button is disabled WITH
  `accessibilityState={{ disabled: true }}`. On 201 → await the status refetch (the card shows `appeal.status_stage1`), then `announce()`
  that line ONCE through `lib/announce.ts` ([[project_talkback_drops_identical_announcement]] — the fence bars `announceForAccessibility`
  elsewhere). On a 409 with any `appeal.*` code or a 404 → refetch only (the card re-renders to the server's truth; ⛔ error line) **[AMENDED 2026-12-15 by the second code review's D1, BigDev "D1 1": ⛔ error line holds only where the card CHANGED; where the re-read still offers the button, or fails and the card keeps its last good read, `appeal.file_error` shows and is announced once — a transient write conflict is also a 409; where the card moved on, nothing is shown or spoken that is not drawn. Original wording kept]**. On a
  network error or a timeout → refetch FIRST ([[feedback_timeout_is_unknown_outcome_not_failure]] — a timed-out POST may have filed): if
  the refetch shows the appeal open, ⛔ error line; else — the refetch still `denied`, OR the refetch failed too (the card stays on its
  last good data, DL4) — show the new key **`appeal.file_error`** under the button — its EN and HI are
  `relationship.error`'s words byte for byte (G7), with a `$comment.file_error` in both files saying so. *Not chosen:* (b) render
  `t('relationship.error')` directly — a key named for another step; (c) new words — BigDev + Hindi for a line that already exists.
- **DL6 — The card's button, made right while it is mounted (Recommended).** `accessibilityState={{ disabled: !!filing }}`; the one-line
  Button text trap — `height="auto" minH={48} py="$2" noTextWrap` with a `<Text shrink={1} text="center">` child ([[project_tamagui_button_text_one_line]]);
  every `t()` dependency keyed on `locale`, ⛔ `t` ([[project_uset_fresh_closure_memo_trap]]). ⛔ Copy change.
- **DL7 — The reason after a review is asked (Recommended: as built, record).** Once an appeal is open the card shows the stage line and ⛔
  the reason (6.39's choice; `-473` does ⛔ say whether the reason follows the family through the appeal). This story's one copy addition
  (DL5) arguably fires the 6.39 Task 8 item's trigger (*"any pass over the appeal card's copy"*). (a) **Keep as built; a dated line on the
  item: trigger fired, ⛔ addressed — showing the reason past the moment ruled is a disclosure (`-473` §0), the Panel's; re-triggered on the
  helpline-words note (DL8) or a family's question** (Recommended — the Panel will get a note for the helpline words before go-live anyway);
  (b) put it to the Panel now, in a note of its own (non-blocking).
- **DL8 — Families this story does ⛔ reach (Recommended: record, ⛔ build).** A claim filed through the helpline, or on another phone, has
  ⛔ pointer on the dead member's phone ⇒ ⛔ entry — UNLESS an app filing on that phone later converged onto it (G8, N7). The server
  already AUTHORISES that account for such a claim (DL1); what is missing is an ENTRY — a server list of the dead member's claims shown to
  whoever signs in to that account — a claim that person may ⛔ have filed ⇒ a new disclosure audience ⇒ the Panel's. ⚠ This leaves part
  of what the Panel was TOLD INCOMPLETE — true as worded (each states a necessary condition), but it implied every family would reach
  the screen: the `-536` note's THE ONE FACT (*"the words below will be seen only once that screen is opened to
  families"*) and TL2 (*"it goes live with that screen"*), and `-536` Q1 B's *"the family sees the words only once a staff member refuses
  the claim"* — for these families the screen never opens, and `HelplineAppeal.tsx` shows ⛔ reason. Who is told is a Panel question,
  ⛔ a told line ([[feedback_told_line_must_not_carry_panel_choice]]). (a) **⛔ Build; record: the decision entry (Task 0.4) states that
  THE ONE FACT / TL2 / Q1 B's "the family sees" are INCOMPLETE for a helpline-filed or other-phone family (true as worded; the
  screen never opens for them); the next Panel note — the
  helpline's words, already owed by TL3 — carries it as *"Corrected in this note"* with this question beside it; a `deferred-work.md`
  item (owner BigDev; trigger: that note — 6.39b-DL13a's row — or a Panel question), a dated line on 6.39b-DL13a (the helpline's words
  are owed AFTER a refusal too: `HelplineAppeal.tsx` shows ⛔ reason), and Row 60's dated line names the limit** (Recommended); (b) put *"should the app show a claim filed through the helpline to whoever signs in to the person's account?"*
  to the Panel now (non-blocking; ONE note with DL7 (b) if both are chosen).
  - **[ANSWERED 2026-12-15 — [`2026-12-15-593`](../../.decision-log.md#decision-2026-12-15-593), Trustee-ratified, DR + KB, relayed by BigDev: Q1 A.** The app keeps its current entry (the claim remembered from an app filing on that phone, new or joined); B and C are ⛔ built; ⛔ code follows. ⛔ answered: the helpline's words after a refusal, and whether the question blocks go-live. The sending of the note is ⛔ recorded. Original wording kept.**]**
- **DL9 — Roster and go-live.** ⛔ New row. Row 60 (c)'s member half: written MET only from Task 6's evidence, with the device and build
  named, AND — if the pass ran on the emulator only — only after BigDev says, verbatim, that the emulator meets *"a real device"* (else:
  *"seen on the emulator; (c) stays OPEN for a physical device"*). Row 60's STATUS is ⛔ flipped to closed while `-535` item 9 (the
  helpline's words before filing — *"owed BEFORE GO-LIVE, recorded on roster Row 60"*) is owed: Row 60's dated lines are that item's
  ONLY roster carrier — unless BigDev first places a roster row for the helpline's words (number read live). ⚠ This hold adds a
  condition BEYOND Row 60's own "ALL THREE" ((a)–(c)) — an amendment of the row, recorded BY NAME in the decision entry (Task 0.4), ⛔
  a reading of it. With (a)–(c) all MET and
  item 9 still owed, Row 60's dated line says so and the row stays open on item 9. Row 46: its recorded limit names TWO family lines
  (*"the family's two lines (`-473` Q3 B, Q4 B) still have ⛔ device check"*) — a dated line for each line SEEN on a device (Q3 B on the
  appeal card; Q4 B, `certificate.identity_wait`, on the same screen's `DeathCertificateNotice`), and a line NOT seen is named "not run"
  (⛔ leg moves — the row's (c) is already ruled and built). TalkBack legs: run if the device allows, ⛔ blocking (`-568`,
  [[feedback_talkback_pass_non_blocking]]).
- **DL10 — The friction ledger.** A NEW block headed `**Story 6.40 disposition (declaration affirmed, no new row):**` in
  `friction-budget.md` — the gate passes ONLY on that heading shape or a new / amended row; a body paragraph alone fails `no-declaration`
  (G13). Its body in the "read-only … Zero deliberate friction introduced" shape:
  the claim screen's appeal section — a read plus one tap, ⛔ OTP / step-up (Story 6.16's choice: *"a denied family's right to appeal must
  be low-friction"*); the `-239` refusal sends the family to the helpline (DL2) — name it as a channel, ⛔ a new forced step.

## No Panel note (unless DL7 (b) or DL8 (b) is chosen)

> ⭐ 2026-12-15: DL8 (b) WAS chosen ⇒ ONE note written (Task 0.5); the reasoning below is kept as written.

§0 applied to every open item: DL1 is a MATCH (above); DL2 changes the CHANNEL of an appeal the Panel already ruled (`-291` Q1 A, `-293`),
⛔ who may appeal or what they are owed; DL3–DL6 and DL10 are "the code should do X"; DL7 and DL8 are the Panel's IF built, and the
recommended answer builds neither — it records them for the note that is already owed before go-live (the helpline's words, TL3 of the
`-536` note: *"We will bring the helpline's words to you before going live."*), and that note carries DL8's correction of THE ONE FACT /
TL2 (incomplete for helpline-filed / other-phone families) as *"Corrected in this note"*. DL2 is a MATCH with the ratified `-293` item 1
B text (*"Please call the helpline."*); its departure
from `-291`'s READING is the author's (the reading is ⛔ ratified) and is recorded by name in the decision entry. If BigDev chooses (b) on either, write ONE note from the
template (by path, ⛔ copied), plain-English question first, THE ONE FACT, options with an honest cost on each, evidence LAST — committed
alone, status WRITTEN, ⛔ sent (BigDev sends); it blocks ⛔ build ([[feedback_told_line_must_not_carry_panel_choice]] — "who is told" is a
question, ⛔ a told line).

## Acceptance Criteria

1. **AC1 — One ownership rule (API; N1).** In `appeal.spec.ts`, on a claim of PRODUCTION shape (`claimant_actor_id` NULL — seeded so, ⛔
   a random owner): (i) the dead member's session gets GET 200 and, on a `denied` claim, POST 201 with a `claim_appeals` row
   `initiated_by_actor` = the dead member's id, `initiated_on_behalf = false`; (ii) another member of the same Pariwar gets 404
   `claim.not_found` on both, with `error.code` and `error.message` equal to a missing claim's (the bodies compared with
   `error.request_id` removed — it differs per request, G14); (iii) a session whose id equals a claim's seeded
   `claimant_actor_id` but ⛔ its deceased gets 404 (the old rule's subject is now refused — proves the swap, ⛔ an addition); (iv) a non-owner
   on a NON-denied claim gets 404, ⛔ 409 `appeal.not_denied` (#46). The leg (iii) is proven RED against the old rule before the swap
   ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
2. **AC2 — The card and the write agree (N2; DL2).** For each world — (1) plain `denied`; (2) `denied` + an open journey (SEEDED —
   defensive: ⛔ production path makes it, G4); (3) `denied` + an `upheld_final` journey; (4) closed for no response (a
   `claim_correction_closures` row on a `denied` claim); (5) a `-239` refusal within 90 days; (6) a `-239` refusal past 90 days (the clock
   set as the 6.24a RF14 legs set it); (7) `appeal_stage_1`; (8) a live claim; (9) a `-239` refusal REVISED to another reason; (10)
   another reason revised ONTO `-239` (within 90 days — counted from the REVISION row's `decided_at`: the chain stops at the non-`-239`
   predecessor, so the original denial's date does ⛔ count); (11) a `-239` refusal under appeal (`appeal_stage_1`); (12) a `-239`
   refusal with an `upheld_final` journey; (13) a `-239` refusal reversed by appeal (`reversed`) — the GET's `(can_initiate,
   appeal_via_helpline)` is exactly: (1) `(true,false)`, (2) `(false,false)`, (3) `(false,false)`, (4) `(false,false)`, (5) `(false,true)`,
   (6) `(false,false)`, (7) `(false,false)`, (8) `(false,false)`, (9) `(true,false)`, (10) `(false,true)`, (11)–(13) `(false,false)` —
   worlds 11–13 are on a `-239` chain while blocked for another reason, so they FAIL a naive `chain !== null && !limitPassed` — seed
   them WITHIN the chain's 90 days, or they cannot fail it; and in each
   world the POST answers 201 iff `can_initiate` (else the 409 the guard names — `appeal.suspicion_refusal_time_limit_passed` for world 6,
   the guard's own code for worlds 11–13 — or `appeal.suspicion_refusal_via_helpline` for worlds 5 and 10). Seeding: worlds 9 and 10 use
   ONE fresh deceased each and RAW `claim_verifier_decisions` rows (`superseded_at`, `supersedes_decision_id`, `decided_at`), as
   `suspicion-refusal-routes.spec.ts` does — the real `reviseDecision` throws `SuspicionReasonLockedError` (RF13) off `-239` while another
   claim of the death is ⛔ `closed`, and runs `assertPostDeathRefusalGrounded` onto it. A DOMAIN leg: `initiateAppeal` with the new
   option on a `-239` claim throws the new error, without it (the operator path) succeeds. `refusal_reason` is unchanged in every 6.39 /
   6.39b leg.
3. **AC3 — Wire and client.** `MemberAppealStatusResponse` gains `appeal_via_helpline: z.boolean()` (required; the response stays
   `.strict()`; ⛔ installed app parses it today — G10, so a required field breaks ⛔ client); the contracts test pins it and the
   `claims-membership-check.test.ts` `appeal` fixture gains the field (G14); the new error code is member-route-only — its error class and
   ONE `translateAppealError` branch (⛔ `HelplineAppeal.tsx`, ⛔ admin tests, ⛔ OpenAPI — N5, G13). `createMemberClaimClient` gains `getAppealStatus(claimCaseId)` (GET) and
   `initiateAppeal(claimCaseId)` (POST `{}`), the `getShepherd` shape, with JSDoc naming the 404 rule. `apps/mobile/lib/appeal-status.ts`'s
   `MemberAppealStatus` gains the field; `deriveAppealView` gains `showHelplineAppeal` (= `appeal_via_helpline`), and `showFileAffordance`
   is false whenever `showHelplineAppeal` is true; pure legs in `appeal-status.test.ts`.
4. **AC4 — Mounted and seen through the real words (DL3; N4).** jsdom render tests of `shepherd.tsx` (or of `AppealStatusSection` plus a
   source pin that `shepherd.tsx` mounts it — prove the pin RED by removing the mount) with the real `t()` in BOTH locales: a fee refusal
   shows `appeal.refused_not_member`'s text byte-equal; a wait refusal shows `appeal.refused_within_wait`'s; a plain refusal
   `appeal.eligible`; a `-239` refusal within 90 days `appeal.eligible` with ⛔ `appeal.no_deadline` text and ⛔ `appeal-file-button`; an
   open appeal the stage line and ⛔ refusal line; a live claim and a FIRST-read 404, error and timeout render ⛔ `appeal-status-card`;
   a FAILED RE-read after a good one keeps the card (DL4); an RF4-`closed` journey and a `-239` refusal past its 90 days render per
   DL3's answer — ⛔ eligible line, ⛔ button, the card's CTA (or, under DL3 (ii), ⛔ card for the RF4-`closed` journey); whenever the card renders, its own helpline CTA is present — asserted
   `within(getByTestId('appeal-status-card'))` (⛔ a page-wide count: in the shepherd `error` state two CTAs exist and a count passes with
   the card's dropped; the `YStack` mock forwards `testID`, a stubbed `CallHelplineCTA` carries a marker) — the `-239` state included, and
   the screen has at least one helpline CTA in every shepherd state where the card renders. `ShepherdContactCard` is driven through its
   REAL states (`error`, `not_assigned`, `assigned` with a phone) via a mocked `claimApi.getShepherd` — ⛔ a stub component, or the CTA
   legs are vacuous; `lib/use-death-certificate-status` is mocked. `helpline-cta-presence.test.ts` gains `AppealStatusCard.tsx` as its own
   `describe` block (G13).
5. **AC5 — The ask (DL5, DL6).** A press sends ONE POST even on a double tap; the button is disabled with `accessibilityState.disabled`
   while in flight — the tamagui `Button` mock forwards `disabled`, `accessibilityState` (e.g. as `aria-disabled`) and `testID` (⛔ the
   precedent mocks do — G12), and the leg is proven RED by deleting the prop; a 201 → the refetched card shows `appeal.status_stage1` and
   `announce` is called ONCE with that line; a 409 → a refetch and ⛔ error line **[AMENDED 2026-12-15, review D1: for a 409 / 404 whose refetch still offers the button or fails → `appeal.file_error`, announced ONCE; a 409 whose refetch CHANGES the card keeps ⛔ error line and ⛔ announcement; original wording kept]**; a network error with the refetch still `denied` →
   `appeal.file_error`; a network error AND a failed refetch → the card STAYS, with `appeal.file_error` under the button (DL4's render
   rule); a timeout whose refetch shows the appeal open → ⛔ error line. Through the real `useQuery` / `useMutation` (TanStack traps: hold
   the second read open; wait on the query state, ⛔ `mock.results`); the client's `retry: 1` makes error / timeout legs retry once (~15 s
   + 1 s + 15 s) — use fake timers or the identity precedent's 10 ms `retryDelay`.
6. **AC6 — ⛔ Persisted (N6).** The query's cache entry is gone after one timer tick following unmount (`gcTime: 0` schedules removal
   with `setTimeout(…, 0)` — ⛔ the same tick); the persister's dehydrate filter excludes it (`shouldDehydrateQuery: … &&
   query.options.gcTime !== 0`); `clearMemberAppealStatusCache` is called at all FOUR account-change sites (a count leg) and
   `fee-status-cache-clear.test.ts` stays green unedited.
7. **AC7 — Words (N4).** At Task 7 (before Task 8's `$comment` annotation), `git diff origin/main -- packages/i18n/locales` shows ONLY
   `appeal.file_error` and `$comment.file_error`, in both files; each `appeal.file_error` value equals that file's `relationship.error`
   value (a test reads both from the JSON); en / hi parity green; `microcopy.yaml` `code_globs` gains `AppealStatusCard.tsx`,
   `AppealStatusSection.tsx`, `useMemberAppealStatusQuery.ts` and `member-appeal-status-cache.ts` and the microcopy gate is green (it
   scans comments: ⛔ "report", ⛔ `#NNN` in a comment — G13).
8. **AC8 — Regression and fences.** The whole `appeal.spec.ts` (re-keyed, G14), the 6.16 / 6.19c / 6.24a / 6.39 / 6.39b appeal and
   membership suites, `helpline-cta-presence`, `app-link-route-map`, `offer-section-render`, `death-refusal-claim-screens`; the
   friction-budget check with DL10's paragraph; `git diff --stat origin/main` touches ⛔ file named in N5 (re-grep:
   `claim-entry-gate.ts`, `HelplineAppeal.tsx`, `listHelplineAppealEligibility`'s body, the intake handlers, `peer-mesh-*`);
   `pnpm ci:local` on a FRESH container ([[index_ci_and_db_tests]]); the API build.
9. **AC9 — Seen on a device (DL9; N7).** The emulator pass run by the session ([[feedback_run_emulator_pass_without_asking]]), on a
   dev-client against a local API with untracked seeds, Hindi (the default) then English, font scale 2.0 for at least the refusal screens:
   for a claim filed IN THE APP on that device — a fee refusal, a wait refusal, a plain refusal (press "Ask for a review" → the stage line),
   a `-239` refusal within 90 days (⛔ button, the helpline CTA), a live claim (⛔ card), and a claim waiting on an identity staff cannot
   yet confirm (the member read: an `accepted` certificate with `identity_check_waiting: true` — the `-473` Q4 B line
   `certificate.identity_wait` on `DeathCertificateNotice`, for Row 46) —
   each leg PASS / FAIL with the words seen; every
   control (the button, the CTA, "back to home") reachable by scrolling at font 2.0; plus the session surviving the claim's life (G9 —
   re-launch the app after seeding the refusal). Legs not run are named, ⛔ backfilled. TalkBack:
   run if possible, else *"TalkBack pass: not run (non-blocking, `-568`)"*.
10. **AC10 — Records.** At Task 7 / Task 8 as written there: the 6.19c item, 6.39b-DL13b and the 6.24a RF14 item dispositioned with
    [[feedback_closure_language_precision]] (*"Closed by"* only for what landed, and only for a claim whose id the phone holds — the
    helpline-filed / other-phone remainder carried by the new DL8 item); dated lines on the 6.36d filer-exclusion item, the 6.1 upsert
    item and the 6.3 attribution-defaulting item (⛔ fired — the column is ⛔ written), CR-11b.2a-COMBINED-W3 (`gcTime: 0` — its trigger
    (iii) is ⛔ met: ⛔ persisted query is added, the 11b.4 / `-398` precedent), the 6.39 Task 8 item (DL7), 6.39b-DL13a (DL8), the
    6.39b-D1 sub-line (*"(c)'s member half stays OPEN on row `6-40`"* — per DL9's outcome); the new DL8 item (and a DL1 (c) item for the
    nominee-account question); Row 60 and Row 46 dated lines per DL9; the `$comment.refused_within_wait` sentence *"The card is mounted on
    ⛔ screen yet (row `6-40`)"* and the code comment in `apps/mobile/tests/unit/joining-wait-family-copy-resolves.test.ts` (*"on ⛔ screen
    yet: row `6-40`"*) are ANNOTATED in place at landing (⛔ deleted — a `$comment` is a record), e.g. *"Mounted by row `6-40` on
    `(claim)/shepherd.tsx`."*

## Tasks / Subtasks

- [x] **Task 0 — Governance FIRST, ⛔ code** ([[feedback_governance_commits_precede_implementation]])
  - [x] 0.1 `git fetch origin`; confirm `355f6f43` is an ancestor of HEAD — if `origin/main` moved, rebase (backup branch first);
        `git diff --name-only 355f6f43 origin/main -- apps packages scripts` — re-derive G1–G16 for any path named here; read any new
        decision entry (`git log 355f6f43..origin/main -- .decision-log.md`) — especially one on claimant identity, the appeal card or
        Row 60 ([[feedback_check_later_rulings_before_calling_unruled]]). `ListAgents` + `git branch --show-current` before every commit
        ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [x] 0.2 Put DL1–DL10 to BigDev (each answerable alone; DL2's four parts, DL2's date question — (a) ⛔ date in the app, the departure
        from `-291`'s reading recorded by name, vs (c) a dated line, DL3's RF4-`closed` render choice, DL5's error-line choice, DL7 and
        DL8's (a) vs (b) as separate questions). Record the answers in the Debug Log, then AMEND the N's, ACs and these Tasks to the answers as given — a
        PROPOSED default left standing in an AC gets built ([[feedback_spec_edits_must_propagate_to_tasks]]).
  - [x] 0.3 Show BigDev `appeal.file_error`'s Hindi (it is `relationship.error`'s, byte for byte) beside the English
        ([[user_bigdev_reads_hindi_member_copy]]) — a courtesy, ⛔ a gate; record the reply verbatim.
  - [x] 0.4 Decision entry — AUTHOR-COMMIT, the next free number READ LIVE across every ref and worktree (`-592` at authoring): DL1–DL10
        as answered; DL1's basis as a MATCH for a claim filed in the app on that phone (the sources in DL1), "reachable" ⛔ "authorised",
        and what it does ⛔ decide (DL1 (c), DL8); DL8's record that `-536` THE ONE FACT / TL2 / Q1 B's "the family sees" do ⛔ hold for a
        helpline-filed or other-phone family — INCOMPLETE, true as worded — owed to the next Panel note as *"Corrected in this note"*;
        DL9's hold of Row 60 on `-535` item 9, BEYOND the row's own (a)–(c), recorded as an amendment of the row BY NAME
        ([[feedback_supersede_never_reinterpret]]); DL2 as a channel decision — a MATCH with the `-293` item 1 B text, ⛔ a change to who
        may appeal — and, if (a), its departure from `-291`'s
        reading (*"is told"* = the claim's appeal status shows the last date) named as such, ⛔ reinterpreted; `appeal_via_helpline` as a
        reason proxy and its audience; the new 409 code; the one copied error line; closes ⛔ ratified text; supersedes ⛔ ratified text;
        Policy meaning sentence. Committed ALONE, first ([[project_decision_log_writes_user_inserted]] — stage,
        try, verify; ask once on a refusal).
  - [x] 0.5 ONLY if DL7 (b) or DL8 (b): ONE routing note from the template — committed alone, WRITTEN, ⛔ sent.
  - [x] 0.6 Records: find every item first — `grep -n "AppealStatusCard\|claimant_actor_id\|claimantActorId\|6-40\|ignores RF14\|stops at
        the appeal\|DL13a\|DL13b\|COMBINED-W3" _bmad-output/implementation-artifacts/deferred-work.md` (paste the command and its hits in the
        Debug Log — footgun #60 (a)); expected at `355f6f43`, by item: 6.39b DL13a, DL13b and the D1 sub-line; 6.39 *"Q3 B's line stops at
        the appeal"*; 6.36d filer exclusions; 6.24a *"`can_initiate` ignores RF14"*; the 6.19c 404 / unmounted-card item; the 6.1 upsert
        item; the 6.3 attribution-defaulting item; COMBINED-W3 — plus unrelated 6.36f hits where "6-40" sits inside the decision id `2026-10-26-407` (name them
        and set them aside); a dated line on the 6.19c item and on 6.39b-DL13b (*"in build on row `6-40`"*); Row 60 a dated line
        (*"(c)'s member half in build on row `6-40`; ⛔ leg moves"*); the row-`6-40` dated comment in `sprint-status.yaml`; ledger line +
        row `ready-for-dev → in-progress` ([[project_sprint_status_safe_prepend]] — `yaml.safe_load` and the row count).
- [x] **Task 1 — The API (AC1, AC2)**
  - [x] 1.1 `getMemberStatus` and `postMemberInitiate`: the ownership swap (DL1) — the comment cites the sibling rule and 6.2 Decision #1.
  - [x] 1.2 `getMemberStatus`: eligibility from `assertAppealInitiable` + `readSuspicionChainStart` (DL2 (i)–(ii)) — `eligibilityOf`
        gains an optional `chain` passed through to the guard; the thin exported domain wrapper reads the chain ONCE, calls
        `eligibilityOf` with it, and returns `{ eligibility, onSuspicionChain }` — called inside the same
        scope tx with its `Db` (`tx.tx`); `appeal_via_helpline = eligibility is initiable && onSuspicionChain`. The `-239` refusal (DL2 (iii)) IN THE DOMAIN: the
        `InitiateAppealInput` option, checked in `initiateAppeal` AFTER `assertAppealInitiable` with the chain it read under the lock; the new
        error class; `postMemberInitiate` passes the option (after its ownership check); ONE `translateAppealError` branch. ⛔ Change to the
        on-behalf route.
  - [x] 1.3 `appeal.spec.ts`: re-key the 8 member-route legs to the deceased's session with `claimant_actor_id` NULL and the intake
        `actorId` = the deceased, the 6.39 AC16 leg's inline reversal `emit` included; `seedDeniedClaim` keeps an optional owner for AC1
        (iii) only (G14); AC1 (i)–(iv); AC2's thirteen worlds (worlds 9–10 seeded per AC2); the domain leg in `packages/domain/tests/integration/claim/`. Prove AC1 (iii) and AC2's `-239` legs RED against the unswapped / un-guarded code first.
- [x] **Task 2 — Wire and client (AC3)** — contract field + test + the `claims-membership-check.test.ts` fixture; `getAppealStatus` /
      `initiateAppeal`; the mobile mirror and `deriveAppealView`; pure legs; the three mobile fixtures gain the field (G14).
- [x] **Task 3 — The card (AC4, AC5; DL2 (iv), DL6)** — the helpline-appeal branch (`appeal-helpline-line`); the Button a11y and layout
      fixes; its CTA stays unconditional; ⛔ copy change.
- [x] **Task 4 — The section and the screen (AC4–AC6; DL3–DL5)** — `member-appeal-status-cache.ts` (the key + `clearMemberAppealStatusCache`,
      wired in `session-context.tsx`) + `useMemberAppealStatusQuery.ts`; `AppealStatusSection.tsx` (the render rule — `data !== undefined`,
      DL4 — the mutation with its own `mutationKey`, the in-flight ref, the announce, the error line);
      mounted in `shepherd.tsx` below the certificate notice, the screen wrapped in a `ScrollView` (DL3); `appeal.file_error` +
      `$comment.file_error` in both `claim.json` files; the four files added to `microcopy.yaml` `code_globs` (AC7).
- [x] **Task 5 — Tests (AC4–AC8)** — jsdom harness (G12 — the query pattern from `identity-check-notice-card.test.ts`, the i18n mock
      from `death-refusal-claim-screens.test.ts`, which honours `opts.namespace`). Mocks: `lib/claim-api` (incl. `getShepherd` driving
      `ShepherdContactCard`'s REAL states); `lib/filed-claim` with ALL FIVE exports (`getFiledClaimCaseId`, `setFiledClaimCaseId`,
      `cacheShepherd`, `clearCachedShepherd`, `loadCachedShepherd → null` — a two-export mock throws inside `.then` / `.catch` and leaves
      the card in `loading`), or `lib/mmkv` as `fee-status-cache-clear.test.ts` does; `expo-linking`; `lib/use-death-certificate-status`;
      `lib/session-context`; `expo-router` incl. `useFocusEffect`, `useLocalSearchParams`, `useRouter().replace`; `react-native` incl.
      `ScrollView` if DL3's comes from there; `tamagui` incl. `Paragraph`, `H2`, `H4`, `XStack`, `YStack` (forwarding `testID`), `Text`,
      and a `Button` forwarding `disabled`, `accessibilityState` and `testID`; `lib/announce`; a `CallHelplineCTA` stub with a marker. Real
      `t()` both locales; fake timers or a 10 ms `retryDelay` (AC5); the source pin and its RED proof; the `appeal.file_error` =
      `relationship.error` leg; `helpline-cta-presence.test.ts` gains the card as its own `describe`; DL10's
      `**Story 6.40 disposition …**` block in `friction-budget.md`; then the regression suites and fences of AC8.
- [x] **Task 6 — The device pass (AC9)** — after the `13-3c` recipe (Task 8 there; [[project_mobile_android_emulator_setup]]): a throwaway
      PG container, the dev API with the copied git-ignored `.env`, an UNTRACKED seed (`apps/api/…seed-6-40.ts`, deleted after) that files
      claims through the member intake path on the test member's session (so the pointer exists on the device — G8) and drives them to each
      refusal, plus one claim left `accepted` with its identity check waiting (`identity_check_waiting: true` — AC9's Q4 B leg); Metro `-c`, `adb reverse`; per-leg PASS / FAIL with the Hindi seen; the device's starting settings restored. Record in the
      Debug Log; ⛔ backfill ([[feedback_record_unattested_no_backfill]]).
- [x] **Task 7 — Close (AC8, AC10)** — `ci:local` on a FRESH container; the API build; the N5 diff-stat; records: Row 60 / Row 46 dated
      lines per DL9 (only with Task 6's evidence); `deferred-work.md` per AC10 (re-run Task 0.6's grep; every item named; *"Not addressed"*
      items with a reason); Completion Notes, File List, Change Log; Status → review.
- [x] **Task 8 — At landing (⛔ before)** *(2026-12-15: the LANDING RECORDS are written — Status `done`, the row, `epics.md`, `deferred-work.md`'s landing section and the three "Closed by" lines, Row 60's landing line, the ledger. ⛔ NOT done, owed: the `$comment.refused_within_wait` and test-comment annotations — a comment-only follow-up that needs a PR (locale JSON and test files).)* — — the 6.19c item and 6.39b-DL13b *"Closed by row `6-40` (<landed SHA>) for a claim whose id
      the phone holds; the helpline-filed / other-phone remainder carried by <the DL8 item>"* (the member half of Row 60 (c) per DL9); the
      6.24a RF14 item *"Closed by"*; the `$comment.refused_within_wait` and test-comment annotations (AC10); Row 60's status line per DL9
      (⛔ closed while `-535` item 9 is owed and has ⛔ roster row of its own).

### Review Findings

**Code review 2026-12-15** — baseline `355f6f43`, reviewed HEAD `f885c611`; full Blind Hunter / Edge Case Hunter / Acceptance Auditor run.
Five medium-severity patch findings; no decision needed, no defer; six other candidates dismissed after checking the approved scope,
existing guards and landing-only Task 8. BigDev chose **1 — Apply every patch**; all five are now resolved below.

- [x] [Review][Patch] **R1 — Start a fresh status read after submission (medium; AC5 / DL5).**
  [`apps/mobile/components/claim/AppealStatusSection.tsx:56`] `refetch({ cancelRefetch: false })` can join a focus/foreground GET
  that captured `denied` before the POST committed. After 201, its old result leaves the filing button visible and skips the stage
  announcement; unknown-outcome recovery can likewise show a false failure. Ensure post-submit recovery reads begin after the write
  outcome, including the 409 branch at line 78. Reproduced with a held pre-submit GET and a successful POST using the real query hooks.
- [x] [Review][Patch] **R2 — Preserve a confirmed filing when its follow-up GET fails (medium; AC5 / DL5).**
  [`apps/mobile/components/claim/AppealStatusSection.tsx:73`] The successful `InitiateAppealResponse` is discarded, and a false result
  from `rereadAndAnnounce()` is ignored. A 201 followed by a failed/timed-out GET retains the old denial, re-enables submission and
  gives no confirmation; another press can only receive 409 until a later read succeeds. Retain the server-confirmed initiation
  independently of the follow-up read, without treating an unknown POST outcome as confirmed. Reproduced separately from R1.
- [x] [Review][Patch] **R3 — Announce the filing error and a recovered open appeal (medium; checklist 13(d), AC5).**
  [`apps/mobile/components/claim/AppealStatusCard.tsx:68`; `apps/mobile/components/claim/AppealStatusSection.tsx:78`]
  `appeal.file_error` is only an ordinary Paragraph, with no live region or announcement. Also, when a retry gets 409 because an earlier
  timed-out POST committed, the plain refetch can reveal the open appeal without announcing its stage. Announce each relevant outcome
  once using the existing accessibility patterns. Both paths reproduced with the real hooks: visible result, zero announcements.
- [x] [Review][Patch] **R4 — Exercise the changed member ownership rule across Pariwars (medium; checklist 3).**
  [`apps/api/tests/integration/claims/appeal.spec.ts:610`] The member-route ownership legs use the claim's own Pariwar; the existing
  cross-Pariwar tests elsewhere exercise staff/operator routes. Add genuine Pariwar-B member requests for a Pariwar-A claim to both
  member appeal routes, assert the missing-claim 404 code/message and no appeal/event write. This is required regression coverage;
  no cross-tenant exploit was demonstrated.
- [x] [Review][Patch] **R5 — Correct the Panel note's deciding fact and option A (medium; N7).**
  [`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-6-40-helpline-filed-claim-in-the-app.md:35`]
  The meeting prose says a helpline-filed claim is never shown in the app and that a refusal is shown only on its original filing
  phone. E3 correctly records the exception: a later app filing can converge onto that helpline-filed claim and store its canonical
  id on this phone. Carry the known exception into the deciding fact, options, recommendation and repeated summaries before the note
  is sent. This corrects the author's factual account; it does not require a new Panel decision.

**Review verification (before patches):** 68 focused mobile tests, 27 contract tests and 40 live API appeal/closure tests passed (135 total). The API tests
used the existing local test database on :5433 after sandbox access was granted; no fresh-container CI or emulator pass was repeated.
Four additional temporary render reproductions failed against the reviewed implementation (R1, R2 and the two R3 outcomes), kept outside
the repository at `/private/tmp/twt-6-40-review/race.test.ts`; output: `/private/tmp/twt-6-40-review/repro.log`.
The durable regressions now live in the repository's `appeal-status-section-render.test.ts`.

**Invariant lens at review (touched families):** 1 covered by AC2's world matrix and the closure-route leg; 2 server serialization covered by
construction (the channel check follows the canonical guard under the existing locks), client overlap REAL GAP R1; 3 REAL GAP R4;
6 covered by explicit response fields and AC6 cache tests; 10 REAL GAP R5, with device omissions otherwise honestly recorded;
11 covered by the policy-meaning sentence and `-592`; 12 covered by AC1 (i)–(iv) and existing-journey worlds; 13 REAL GAP R3.
Other families are untouched. The absent Q4 B / TalkBack device passes and landing-only annotations are disclosed/authorized limits,
not extra review findings.

**Patch resolution (2026-12-15):** R1 uses a replacing refetch after 201, unknown outcome and 409/404; three held-read regressions
cover 201 / network error / 409, and prove that a late pre-submit response cannot overwrite the fresh result. R2 writes the confirmed
201 stage to the existing, session-scoped, never-persisted cache before refreshing; failed and timed-out GET legs keep the stage and
remove the submission button. Unknown POST outcomes still require a successful status read before being called filed. R3 announces
the visible error once (EN + HI) and announces an open appeal recovered after 409 once. All eight new mobile legs were RED on the
reviewed implementation and GREEN after the patch. R4 adds two live tests (denied + live claim) using a real member of Pariwar B
against Pariwar A: GET/POST equal a missing claim's 404 code/message, with no appeal or event write; the true owner still reads 200.
R5 corrects the unsent note's deciding fact, A/C, recommendation and summaries; its correction history names the earlier draft error.
All eight E4 checks were run: seven positive matches; the absent helpline refusal-reason field is the expected negative finding.
The note remains WRITTEN, NOT SENT; no decision text or disclosure policy was changed.

**After-patch verification:** the full mobile suite passed **174 files / 3,603 tests** (including the eight new legs); live API appeal
and closure suites passed **42 tests** (including R4's two new legs) against the existing :5433 test DB. Mobile typecheck, changed-file
mobile/API lint, API build, microcopy gate and `git diff --check` passed. Full fresh-container `ci:local` and the emulator/TalkBack pass
were not repeated; the earlier Task 7 CI evidence is not represented as evidence for these patches. Families 2, 3 and 13's review
gaps are now covered by the named regression tests; family 10's note contradiction is corrected. No unresolved review findings.
Story and sprint row → **done**. Task 8 remains owed only at landing; the row is not a claim that the branch has landed.

**Code review, second pass 2026-12-15** — fresh pass requested by BigDev ("code-only, fresh pass"); baseline `355f6f43`, reviewed HEAD `7361241e`;
code-only diff (25 files, 1,959 lines; the seven records files read directly); Blind Hunter / Edge Case Hunter / Acceptance Auditor, all
three completed, none failed. **1 decision-needed (BigDev's — ⛔ Panel: no change to what the Trust discloses or owes; the words are the
already-ratified `appeal.file_error`), 2 patch, 0 defer, 16 dismissed.** The Auditor found no AC1–AC10 violation, no REAL GAP in a touched
checklist family, and re-verified R1–R5 as holding.

- [x] [Review][Patch] **D1 (decided: BigDev chose option 1 = A, 2026-12-15 — now a patch; it AMENDS AC5's "⛔ error line" for the one case where the card did ⛔ change) — A refused ask can leave the card unchanged with nothing seen or heard (medium; AC5 as written vs DL5's intent;
  checklist 13(d)).** [`apps/mobile/components/claim/AppealStatusSection.tsx:98-106`] AC5 says a 409 → *"a refetch and ⛔ error line"*. But
  `translateAppealError` maps `ClaimStreamConcurrencyError` (a transient write conflict) to the SAME 409 (`appeal.stream_conflict`,
  `claims.appeal.handlers.ts:163`), and a 404/409 whose re-read fails or still reports `can_initiate: true` re-enables the button with no error
  line and no announcement — the family presses "Ask for a review" and nothing happens (Blind #4 + Edge #1). Related, same branch: (a) when the
  409 re-read lands on a NON-open state (card flips to the helpline line, `reversed`, or CTA-only) nothing is spoken — AC5 ratifies only the
  open-appeal announcement, so this is not an AC violation (Auditor #2); (b) on a network error / timeout the code calls
  `announce(t('appeal.file_error'))` even when the re-read then shows a state that hides the button — the line is never drawn but TalkBack
  says it (Edge #2). **Options:** **(A, recommended)** after ANY re-read in the 404/409 and unknown-outcome branches, set the error line AND
  announce `appeal.file_error` iff the fresh view still offers the button (`deriveAppealView(fresh).showFileAffordance`) or the re-read
  failed, and announce NOTHING when the card has moved on — an amendment of AC5's *"⛔ error line"* for the one case where the card did ⛔
  change; ⛔ new words (the line is `relationship.error` byte for byte); cost: AC5's 409 leg is rewritten (it asserts no error line today) and a
  genuine stale card whose re-read fails shows "something went wrong, try again or call" once. **(B)** leave AC5 as written — cost: a
  transient write conflict is a silent dead-end until the family presses again. ⛔ Panel (stripped: *"show the existing error line when the
  button is still there after a refused press"* — a UI-state question).
- [x] [Review][Patch] **P1 — `done` was written before the branch landed, ahead of its evidence (low-medium; checklist 10; records).**
  [`6-40-…md:45` `Status: done`; `sprint-status.yaml` row `6-40-family-appeal-card-and-claimant-identity: done`; ledger `2026-12-15e`] Every
  landed story in this repo flips `review → done` in its LANDING records commit (e.g. 14.5: *"row 14-5 review -> done"* in `16f6da64`, after the
  PR landed and `main` CI ran). Here `7361241e` flips it on the branch with Task 8 unchecked, `ci:local` last run at `544adab3` (BEFORE the
  press-flow rewrite in `AppealStatusSection.tsx`) and the emulator pass pre-dating it — the prose discloses all three, but the status and
  *"No unresolved review findings"* read as closed. Also: the ledger line says *"Uncommitted, not pushed"* though it IS committed; the Change
  Log's `| 1.5 |` row sits OUTSIDE the table (blank line above it) and `1.4` precedes `1.3`. Fix: Status and row back to `review` until the landing
  records commit; correct the ledger wording; repair the table. ⛔ code. The fresh-container `ci:local` and the press-flow device leg are owed
  before landing (Task 8), not by this review.
- [x] [Review][Patch] **P2 — DL5's mutation constraints are pinned by no test (low; DL5, AC6).**
  [`apps/mobile/components/claim/AppealStatusSection.tsx:32-37`; `apps/mobile/tests/unit/appeal-status-section-render.test.ts`]
  `MEMBER_APPEAL_INITIATE_MUTATION_OPTIONS` (own `mutationKey`, `gcTime: 0`, `networkMode: 'always'`, `meta.persist: false`) is referenced only in
  the component (grep over `apps/mobile`). AC6's leg covers the QUERY; reverting the key to the peer-request constant or dropping
  `persist: false` stays green. Add a leg that pins the four fields (and that the key is ⛔ `['peer-requests']`), proven RED by mutating each.

**Dismissed (16), with the reason a future reader needs:** a `refused-on-suspicion` leak through the 409 code / `appeal_via_helpline` (Blind #1 —
named and accepted, `-592` item 2 and cost (3); the app never shows the 409 code); a living member falsely reported dead holds a session for
the claim (Blind #2 — `-592` item 1 and cost (4), "Ravi-mode by design"); `refuseSuspicionChain` an opt-in flag (Blind #3 — DL2 (iii) rules
"a member-only option"; the only two `initiateAppeal` callers are the member and operator routes); `appeal.file_error` for 401/403/429/5xx (Blind
#5 — the words are ratified and byte-equal `relationship.error`, AC4); an unmapped guard error turning the GET into a 500 (Blind #6 —
`eligibilityOf` rethrows only what the helpline list already rethrows; the claim row is read first); non-atomic GET reads (Blind #7, Edge #3 —
self-healing on the next focus read, the POST re-judges under the claim-row lock, no wrong write is possible); `ids.memberId` throwing (Blind #8,
Edge — session actor ids are UUIDs); CTA-only cards (Blind #9 — DL3 (i), BigDev's answer); stale comments (Blind #10 — `$comment` is Task 8's;
`shepherd.tsx`'s "⛔ changed" NEGATES "changed", the two sentences agree); a query per claim (Blind #11 — DL3, one read, `staleTime: 0` by
design); Button text styling (Blind #12 — seen on the emulator by BigDev); source-text test pins (Blind #13 — the repo's own pin idiom);
fixture naming (Blind #14 — cosmetic, the test asserts a same-Pariwar non-deceased member is refused); OpenAPI (Blind #15 — no `can_initiate`
in any OpenAPI yaml; the member routes are deliberately outside it, DL2 (iii)); a cleared cache on a 201 returning early (Blind #16 — by
design, the comment at the call site: it must not recreate the previous account's entry); a 201 followed by a throwing `announce`/`refetch`
(Auditor #1 — `announce` is two `AccessibilityInfo` calls and `refetch` resolves rather than throws; not reachable).

**Second-pass patch resolution (2026-12-15; BigDev "D1 1", then "1" — apply every patch):** **D1** — `AppealStatusSection.tsx`: every refusal
(409 / 404, network error, timeout) re-reads FIRST (an open appeal ⇒ its stage line, once); otherwise `appeal.file_error` is shown and announced
once iff the card — read from the cache after the re-read, so a failed re-read keeps its last good read — still offers the button
(`deriveAppealView(...).showFileAffordance`); a card that moved on shows and says nothing. AC5 and DL5 carry dated AMENDED notes (original wording
kept). Five new legs — a 409 `appeal.stream_conflict` and a 404, each × (the re-read still offers the button / fails too) → the line + ONE
announcement; a network error whose re-read hides the button → neither — all RED on the reviewed code, GREEN after; the retitled "409 whose
re-read CHANGES the card" leg is unchanged in behaviour. Mutants: the `showFileAffordance` conjunct dropped (2 legs fail), the error never
shown (8 legs fail). **P2** — two legs: the constant `toEqual`s DL5's four fields (⛔ `peer-requests`), and a press runs THROUGH them (the in-flight
mutation in the real `MutationCache` carries the key, `gcTime: 0`, `networkMode`, `meta.persist: false`); mutants: key → `peer-requests`
(2 fail), the spread dropped (1 fails — the constant leg alone would have stayed green), `persist: true` (2), `gcTime` (2) — all killed. **P1** —
Status back to `review`, the row back to `review`, the `2026-12-15e` ledger line's "review -> done / Uncommitted" corrected by a newer line
(`2026-12-15f`), the Change Log ordered and `1.5` brought inside the table; `done` is the LANDING records commit's. **Verification:** full mobile suite **174 files / 3,610 tests** green
(3,603 + the seven new legs), mobile `tsc --noEmit` clean, `eslint` on the two changed files rc 0. Not re-run: the API suites (⛔ API change in this pass), the fresh-container `ci:local` (last at `544adab3`) and the emulator press-flow leg — owed before landing
(Task 8). No decision text, disclosure or word changed. Status stays **review**.

## Dev Notes

### Traps

- **TR1 — Do ⛔ write `claimant_actor_id`.** Not at intake, not on appeal, not in a fixture that claims to be production-shaped (G15).
- **TR2 — The ownership check comes first, always.** A 409 before it is an existence / state oracle (#46). The new `-239` 409 too.
- **TR3 — ⛔ A second copy of the guard.** If the card's rule and the POST's rule are written twice they will drift (the very defect the
  6.24a item records). Call `assertAppealInitiable` (N2).
- **TR4 — The claim entry is ⛔ the way in.** A `denied` claim's claim entry opens the WIZARD by ruling (`-249` §2 B2; the helpline
  screen where `-273` §9 or `-292` RF12 applies). The card is
  reached from HOME (`ClaimPointOfContactEntry` → shepherd). ⛔ "Fix" the gate.
- **TR5 — ⛔ Hide the card's helpline CTA.** `ShepherdContactCard` renders one only in its error / ⛔-channel states (G8); in the usual
  decided-claim state the card's CTA is the ONLY one on the screen, and for a `-239` refusal it is the only way to ask (DL2 (iv)).
- **TR6 — `'/'` is ⛔ Home.** Any navigation home names `'/(tabs)'` ([[project_expo_router_slash_resolves_to_claim_index]]).
- **TR7 — Typed routes prove nothing in a worktree.** Guard the mount with a source pin proven RED ([[project_mobile_typed_routes_worktree]]).
- **TR8 — Tamagui `disabled` goes stale for a11y** — add `accessibilityState` ([[project_tamagui_disabled_a11y_state_stale]]).
- **TR9 — TanStack.** `onSettled` runs before success callbacks; `mutate()` callbacks fire only for the latest call — use `mutateAsync`
  per press; a refetch joins a hung fetch — bound it (`withTimeout`); a Retry on an error with ⛔ data flips to pending
  ([[index_tanstack_traps]]).
- **TR10 — A timeout is an unknown outcome** — refetch before you tell the family it failed (DL5).
- **TR11 — ⛔ Say "a family is told"** in any record beyond what Task 6 saw, and always name the DL8 limit (N7).
- **TR12 — `-239` world clocks.** Build the 90-day legs the way the 6.24a RF14 specs do (the chain's first decision row dated in the past);
  ⛔ sleep, ⛔ server-local dates ([[project_ist_vs_utc_test_date_window]]).
- **TR13 — `vitest -t` is a regex** — a name with `(…)` silently skips everything ([[project_vitest_t_filter_regex_false_green]]).
- **TR14 — The `$comment` is a record.** Annotate `$comment.refused_within_wait`, ⛔ rewrite it (AC10).

### What this story does ⛔ do

Write `claimant_actor_id`; reach a helpline-filed or other-phone claim (DL8); show the reason during an appeal (DL7); change the claim entry,
the wizard, intake, the peer mesh, the membership check, the deny vocabularies, the operator's appeal route or `HelplineAppeal.tsx`; draft
the helpline's words (`-535` item 9 — owed before go-live, its own row); add a migration, a permission key, an event type or a flag.

### Previous story intelligence (6.39b — landed `1aa4c4ae`; 14.5 the last landing)

- 6.39b built the family line on a DRAFT, then swapped it to the Panel's `-536` words (`15703aae`) — the card already calls bare
  `t(view.eligibleKey)`; ⛔ params remain anywhere in the appeal path.
- 6.39b's review R2 forbade a test title claiming "the family is told why" while the card was unmounted (TR10 there, N7 here). Once this
  story mounts it, say exactly what the tests prove: the RENDERED card shows the words.
- 6.39b's browser pass seeded four claims with an untracked launcher, then removed it — the same discipline for Task 6.
- Records discipline from 6.39b: Task 0 governance commit ALONE, records second, ⛔ "MET" ahead of evidence, landing records at landing.

### Git intelligence

`355f6f43` (14.5 comment-only follow-up) on `16f6da64` (14.5 landing records). Nothing on `main` since 6.39b touched the appeal handlers,
the card, `appeal-status.ts` or `claim.json`'s `appeal.*` block after `15703aae` (re-check at Task 0.1).

### Latest technical information

⛔ New library. TanStack Query v5 (already in `apps/mobile`): `useMutation` / `mutateAsync`, `gcTime` (the v5 name of `cacheTime`);
Expo Router `useFocusEffect`; Tamagui `Button`. Use the versions in `apps/mobile/package.json` — ⛔ `npx expo install` (it re-sorts
devDependencies).

### Project Structure Notes

- API: `apps/api/src/modules/claims/claims.appeal.handlers.ts` (UPDATE); domain `packages/domain/src/claim/appeal-eligibility.ts` (UPDATE —
  one thin exported wrapper beside `eligibilityOf`, ⛔ rule change); `packages/domain/src/claim/appeal-persist.ts` (UPDATE — the DL2 (iii) option + error);
  `packages/contracts/src/claims/appeal.ts` (UPDATE); `packages/api-client/src/index.ts` (UPDATE).
- Mobile: `components/claim/AppealStatusCard.tsx` (UPDATE), `components/claim/AppealStatusSection.tsx` (NEW),
  `components/claim/useMemberAppealStatusQuery.ts` (NEW), `components/claim/member-appeal-status-cache.ts` (NEW), `lib/appeal-status.ts` (UPDATE), `app/(claim)/shepherd.tsx` (UPDATE),
  `lib/session-context.tsx` (UPDATE — one clear call); tests under `apps/mobile/tests/unit/`.
- i18n: `packages/i18n/locales/{en,hi}/claim.json` (UPDATE — one key + one `$comment`).
- Ledger: `friction-budget.md` (UPDATE — DL10's `**Story 6.40 disposition …**` block); `microcopy.yaml` (UPDATE — `code_globs`).

### References

- `_bmad-output/planning-artifacts/epics.md` — Story 6.40 (stub), Story 6.16, Story 6.19a, Epic 6 intro.
- `.decision-log.md` — `-535` item 10, `-536`, `-473`, `-474`, `-239`, `-291`, `-292` (RF14), `-293`, `-273` §9, `-249` §2, `-396`.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-01-joining-wait-family-words.md` — THE ONE FACT, TL2, TL3.
- `_bmad-output/implementation-artifacts/6-39b-joining-wait-at-claim-time.md` (G13, N9, DL13, TR10), `6-39-…md` (Task 8),
  `6-19c-…md` (AC7, S-T7), `6-2-…md` (Decision #1), `13-3c-field-worker-visit-plan.md` (the device-pass record shape).
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 46, 60.
- `_bmad-output/planning-artifacts/ux-design-specification.md` — the bereaved family (Ravi-mode, helpline), grief register.
- PRD FR-37, FR-41, FR-43A.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 6.40`, 2026-12-15.

### Debug Log References

- **Task 0.1 (2026-12-15):** `git fetch origin` — `origin/main` = `355f6f43` (unmoved); `355f6f43` is an ancestor of HEAD; `git diff
  --name-only 355f6f43 origin/main -- apps packages scripts` EMPTY; ⛔ new decision on `main`. Decision top `-591` on every ref and worktree ⇒
  `-592`. `ListAgents`: ⛔ other session.
- **Task 0.2 — BigDev's answers (verbatim option labels):** DL1 "Dead member's account (Rec.)"; DL2 "Helpline, no date (Rec.)"; DL3 "Card with
  only its CTA (Rec.)"; DL5 "New key, copied words (Rec.)"; DL7 "Keep as built, record (Rec.)"; DL8 **"Panel note now"**; DL4 / DL6 / DL9 /
  DL10 "All as proposed (Rec.)". Amendments: the ANSWERED block under the Build-decisions heading and the line under "No Panel note"; every
  N / AC / Task already carried the recommended options, so ⛔ AC text changed (AC10's "the new DL8 item" = `6.40-Q1`).
- **Task 0.3:** `appeal.file_error`'s Hindi (= `relationship.error`'s) shown — BigDev: **"Reads fine"**.
- **Task 0.4:** `2026-12-15-592` committed ALONE — `45ea3842` (amended once before any push: one anchor `-568` mis-dated 12-08 → 12-09;
  every anchor in the entry then resolved by script). Quotes re-grepped: `-291`, `-293`, `-292` RF14, `-535` items 9–10, `-536` items 1, 5.
- **Task 0.5:** the note committed ALONE — `470ac41d`; its E4 commands run before commit (the `HelplineAppeal.tsx` path corrected to
  `modules/helpline-claims/`; the reason grep rc 1 = ⛔ reason there).
- **Task 0.6:** `grep -n "AppealStatusCard\|claimant_actor_id\|claimantActorId\|6-40\|ignores RF14\|stops at the appeal\|DL13a\|DL13b\|COMBINED-W3" deferred-work.md`
  → the 6.39b DL13a / DL13b / D1 sub-line; 6.39 Task 8 *"Q3 B's line stops at the appeal"*; the 6.36d filer-exclusion item; 6.24a
  *"`can_initiate` ignores RF14"*; the 6.19c item; the 6.1 upsert item; the 6.3 attribution item; COMBINED-W3 — plus 6.36f hits where
  "6-40" sits inside `2026-10-26-407` (set aside). Written now: dated lines on the 6.19c item, 6.39b-DL13b (in build), 6.39b-DL13a (DL8 —
  widened), the 6.39 Task 8 item (DL7 — fired, ⛔ addressed); a new section (6.40-Q1, 6.40-DL1c); Row 60's dated line (incl. `-592` item 9's
  amendment); the row comment + ledger `2026-12-15c`; row → `in-progress` (`yaml.safe_load` row count 345 before = after). The rest of AC10
  at Task 7 / Task 8.
- **Tasks 1–2 (2026-12-15; `34000e28`):** story DB `twt-6-40-pg` (:5492, `postgres:16.16-alpine`, 238 migrations). Baseline `appeal.spec.ts`
  11/11 before any change. The re-keyed + new spec on the UNCHANGED code: 23 failed (the re-keyed legs 404 under the old rule; AC1 (iii)
  *"expected 200 to be 404"* — the old key's session admitted ⇒ **AC1 (iii) proven RED**). After: 27/27. **AC2 mutants** (handler edited,
  run, restored): M1 chain ignored ⇒ worlds 5, 10 RED; M2 naive `appeal_via_helpline = onSuspicionChain` ⇒ worlds 6, 11, 12, 13 RED;
  M3 the POST without `refuseSuspicionChain` ⇒ worlds 5, 10 RED. World 4 (closed for no response) through the REAL closure routes in
  `correction-closure.spec.ts` (13/13) — its parents (R9 session, trustee decision, run) are too deep to raw-seed honestly. Domain
  `appeal.spec.ts` 15/15 (the DL2 (iii) leg); contracts 27/27; typecheck domain / contracts / api-client / api 17/17.
- **Tasks 3–5 (`79e6e2a9`, lint follow-ups `011fdf14`, `544adab3`):** mobile pure legs 19/19; `appeal-status-section-render.test.ts` 34/34 (real `t()` both locales,
  `ShepherdContactCard`'s real states). **Mutants:** M1 no `accessibilityState` ⇒ the double-tap leg RED; M2 no in-flight ref ⇒ SURVIVED the
  first shape (two `fireEvent.click`s re-render between taps, and the disabled button swallows the second) — the leg rewritten to tap twice
  inside ONE `act`, then M2 RED (*"expected 1, got 2"*); M3 no mount ⇒ 30 legs RED incl. the source pin; M4 an `isSuccess` render rule ⇒ the
  two last-good-read legs RED; M5 a timeout treated as failure ⇒ the timeout leg RED. Microcopy gate green; friction gate green only after
  the disposition block was COMMITTED (it diffs committed history); mobile `tsc` clean; lint clean (two unused bindings fixed). Full mobile
  suite 174 files / 3595 tests green.
- **Regression (AC8, before the device pass):** API `tests/integration/claims` 805/807 — the 2 reds in `approval-warnings-every-approver.spec.ts`
  (6.27b neighbour kinds) PASS alone 51/51; that run shared the story DB with the dev API and ran beside the emulator build. Cause
  UNPROVEN (load is the known class — [[project_known_livedb_test_failures]]); ⛔ called innocent beyond that. Domain `tests/integration/claim`
  104 files / 1448 green.
- **Task 6 — the device pass (2026-12-15, 10:47–11:01 IST) — EMULATOR ONLY:** `Pixel_9` AVD (Android 15), the dev client installed
  2026-12-08 (⛔ native dep changed since — `3ff29c8e` touched only dev deps), Metro `-c` at this branch (the served bundle grepped:
  `AppealStatusSection` 11, `member-appeal-initiate` 1), the dev API on :3000 → `twt-6-40-pg`. ⚠ The emulator's framework boot-looped once
  (the boot animation back, `window` service missing) during the parallel API regression run; cold-booted (`-no-snapshot`), then clean.
  **Setup:** member `7398846f…` (mobile `9876500640`) created through the real OTP + signup routes; a nominee declared through
  `POST /member/nominees` (the handover code goes to the nominee's phone — without one the wizard stops at step 1); the member walked to
  `active` by an UNTRACKED seed spec (real member events — the claim door refused `pending-kyc` with *"they were not a member of the Trust
  when they died"*). **The claim filed IN THE APP on the device:** handover code → relationship (spouse) → intake ⇒ claim `1fa221d6…`,
  `intake_converged`, `claimant_actor_id` NULL (production shape); then `twtp05://acknowledgement` by deep link — ⚠ the wizard's consent /
  document / bank / contact steps SKIPPED (the pointer is stamped from the draft at acknowledgement; same code path). Refusals seeded by the
  same untracked spec (raw decision rows, the spec's shape), deleted after the pass. Per leg, the claim screen opened from Home
  (*"आपका दावा — संपर्क व्यक्ति"*):
  - **live claim** — shepherd card, the certificate notice, ⛔ appeal card; the device's `GET …/appeal` answered **200** to the dead member's
    own session — PASS.
  - **fee refusal (hi, 1.0)** — `appeal.refused_not_member` word for word, `appeal.no_deadline`, *"समीक्षा के लिए कहें"*, the card's
    *"सहायता के लिए कॉल करें"* — PASS.
  - **wait refusal (hi)** — `appeal.refused_within_wait` word for word — PASS.
  - **`-239` within 90 days (hi)** — `appeal.eligible`, the CTA; ⛔ "no time limit", ⛔ button — PASS.
  - **`-239` past 90 days (hi)** — a card holding ONLY its CTA (DL3 (i)); the API `(false, false)` — PASS.
  - **plain refusal (hi, 1.0 and 2.0)** — `appeal.eligible`; at 2.0 everything on one screen — PASS. (The first capture after the font
    change, taken before the re-read landed, showed ⛔ card — the designed "⛔ data yet ⇒ nothing"; the read at 10:56:28 answered 200 and the
    card rendered.)
  - **English** (after seeding `pariwar_passport` — the language read 503'd on the fresh DB): plain (1.0); fee, wait, `-239` within (2.0) —
    word for word; at 2.0 "Back to home" reachable by scrolling — PASS.
  - **session survives** — `am force-stop` + relaunch: ⛔ sign-in, the claim screen reached from Home — PASS.
  - **the ask (en, 2.0)** — one press ⇒ ONE `POST …/appeal` **201**; the card re-read to *"A reviewer is taking a fresh look at your
    claim."*, ⛔ reason, the CTA kept; DB: `initiated_by_actor` = the dead member, `initiated_on_behalf` false, `claimant_actor_id` NULL — PASS.
  - **NOT RUN (named, ⛔ backfilled):** the identity-wait line (Row 46's Q4 B — needs an accepted certificate with a waiting identity check);
    `appeal.file_error` on a device (the claim had used its one appeal); TalkBack — *"TalkBack pass: not run (non-blocking, `-568`)"*; a
    physical device.
  - Seen in passing, ⛔ this story's files: the certificate notice's helpline button text cut to one line (*"…हेल्पलाइन पर कॉल …"*) and the
    claim entry's *"No — this is my own ph…"* at 2.0 — the known one-line Tamagui Button trap on pre-existing screens.
  - Restored: font scale 1.0; the app's data cleared; the seed spec deleted; the copied `.env` files removed; API + Metro stopped; the
    emulator shut down. **BigDev, asked whether the emulator meets Row 60 (c)'s "a real device":** *"idk, I cannot confirm you have launch the
    emulator again and tell me what to check"* — ⇒ ⛔ MET written; the emulator relaunched for BigDev's own look (below).
- **Task 7 (2026-12-15):** `ci:local` on a FRESH `postgres:16.16-alpine` (:5493) at `544adab3` — **42 / 42 jobs green**, incl. `lint`,
  `typecheck`, `build` (the API build), `test (unit)`, `friction-budget`, `microcopy`, `i18n-parity`, `integration-tests`. N5: `git diff
  --name-only origin/main` touches ⛔ `claim-entry-gate.ts`, `HelplineAppeal.tsx`, intake handlers, `peer-mesh-*`; `listHelplineAppealEligibility`'s
  body unchanged (`eligibilityOf` gained an OPTIONAL `chain` it does ⛔ pass). AC7: the locale diff is ONLY `appeal.file_error` +
  `$comment.file_error`, both files.
- **BigDev's own look (2026-12-15, 11:38 IST):** a fresh demo DB, member `2068ec5b…` / claim `d3fc474e…` filed in the app on the emulator the
  same way, left on the fee refusal with a checklist. BigDev: *"done, seen exactly what you mentioned"*; then, asked whether the emulator counts
  as Row 60 (c)'s device: **"Emulator counts"**. ⇒ Row 60 dated line: (c) MET as a pass (staff half 2026-12-01, member half now); the row stays
  OPEN on `-535` item 9 (`-592` item 9). Row 46 dated line: Q3 B seen, Q4 B not run. The demo torn down (DB removed, seed spec deleted, `.env`
  copies removed, font scale 1.0, app data cleared, emulator off).

### Completion Notes List

- 2026-12-15 — Story context created by `bmad-create-story 6.40` (three read-only research passes + the author's reads at `355f6f43`).
- 2026-12-15 — **Implemented (`bmad-dev-story 6.40`).** Governance first: `-592` (author-commit, DL1–DL10 as answered) and, for BigDev's DL8 (b),
  the Panel note on helpline-filed claims (WRITTEN, ⛔ sent — BigDev sends; blocks ⛔ build / merge). **API:** both member appeal routes key on
  the claim's `deceased_member_id` (the sibling routes' rule; `claimant_actor_id` ⛔ read, ⛔ written); `can_initiate` / new `appeal_via_helpline`
  from the appeal write's own guard via `claim.readMemberAppealEligibility` (closes the 6.24a RF14 defect at landing); a still-initiable `-239`
  refusal refused on the member route with 409 `appeal.suspicion_refusal_via_helpline`, judged in the domain under the claim-row lock.
  **Mobile:** `AppealStatusSection` mounts the card on `(claim)/shepherd.tsx` (in a ScrollView), from a never-persisted query rendered from the
  last good read; one request per press, a timeout re-read before any error line; `appeal.file_error` = `relationship.error`'s words; the
  card's helpline-appeal branch, `accessibilityState` and the one-line button fix. **Tests:** AC1 (i)–(iv), AC2's thirteen worlds (three mutants
  killed), the domain leg, the contracts pin, the mobile render harness (34 legs, five mutants killed), the fences. **Seen** on the emulator by
  the session and by BigDev (*"Emulator counts"*). **Limits:** only a claim whose id the phone holds is reachable (DL8 — with the Panel);
  ⛔ physical phone; Q4 B's line and TalkBack not run; two pre-existing one-line button truncations seen on other screens (⛔ this story's).
  Owed at landing (Task 8): the 6.19c item, 6.39b-DL13b and the 6.24a RF14 item *"Closed by"*; the `$comment.refused_within_wait` and test-comment
  annotations; Row 60's landing line.

### File List

- `.decision-log.md` — Decision `2026-12-15-592`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-6-40-helpline-filed-claim-in-the-app.md` (new)
- `_bmad-output/implementation-artifacts/6-40-family-appeal-card-and-claimant-identity.md`, `deferred-work.md`, `sprint-status.yaml`
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 46, 60 dated lines
- `friction-budget.md`, `microcopy.yaml`
- `apps/api/src/modules/claims/claims.appeal.handlers.ts`
- `apps/api/tests/integration/claims/appeal.spec.ts`, `apps/api/tests/integration/claims/correction-closure.spec.ts`
- `packages/domain/src/claim/appeal-eligibility.ts`, `packages/domain/src/claim/appeal-persist.ts`
- `packages/domain/tests/integration/claim/appeal.spec.ts`
- `packages/contracts/src/claims/appeal.ts`, `packages/contracts/tests/claims-membership-check.test.ts`
- `packages/api-client/src/index.ts`
- `packages/i18n/locales/en/claim.json`, `packages/i18n/locales/hi/claim.json`
- `apps/mobile/app/(claim)/shepherd.tsx`, `apps/mobile/lib/appeal-status.ts`, `apps/mobile/lib/session-context.tsx`
- `apps/mobile/components/claim/AppealStatusCard.tsx`, `AppealStatusSection.tsx` (new), `useMemberAppealStatusQuery.ts` (new),
  `member-appeal-status-cache.ts` (new)
- `apps/mobile/tests/unit/appeal-status-section-render.test.ts` (new), `appeal-status.test.ts`, `helpline-cta-presence.test.ts`,
  `joining-wait-family-copy-resolves.test.ts`, `panel-473-family-copy-resolves.test.ts`

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-15 | Story created (`bmad-create-story 6.40`), `ready-for-dev`. DL1–DL10 PROPOSED for BigDev at Task 0.2; ⛔ Panel note unless DL7 (b) / DL8 (b). |
| 1.1 | 2026-12-15 | Fresh-context validation (checklist) applied: the shepherd card's CTA shows only in its error / ⛔-channel states — the card's CTA is kept unconditional (DL3, TR5, AC4; G8 corrected); the `-239` in-app refusal built in the domain under the claim-row lock, ⛔ in the handler, and member-route-only (DL2 (iii), AC2, AC3, Task 1.2); the four session-context clear sites and their regex fence (DL4, AC6, G13); the contracts / mobile fixtures (G14); the screen's ScrollView and the font-2.0 reachability leg; the microcopy globs; N7 / DL8 name the converged-claim case; the 6.2 quote verbatim; two AC2 worlds; `panel-473-family-copy-resolves.test.ts` already resolves the 6.39 line (G6). |
| 1.2 | 2026-12-15 | Second fresh-context validation (checklist; three read-only verifiers + the author's spot-checks), all applied (BigDev: "all"): DL2's basis re-grounded on the `-293` item 1 B text (a MATCH; the 6.24 note's THE ONE FACT quoted whole as the GAP that text closed, ⛔ a channel ruling), `-291` Q1 A quoted whole, its date READING and `-292` RF14 v1.3's amendment named — the departure is now a Task 0.2 question (DL2 (a) vs (c); (c)'s cost line corrected — the Panel's English for the date exists in the SMS), `appeal_via_helpline` named a reason proxy, the `-293` text "if live"; DL1's MATCH scoped to a claim filed in the app on that phone, "reachable" vs "authorised"; DL8 records that `-536` THE ONE FACT / TL2 / Q1 B are INCOMPLETE (true as worded) for helpline-filed / other-phone families ("Corrected in this note" in the next note); DL9 — Row 60 ⛔ closed while `-535` item 9 is owed, recorded as an amendment of the row by name; Row 46's Q4 B line added (AC9); Task 8 "Closed by" scoped; AC2 worlds 11–13 (a `-239` chain blocked for another reason — the chain survives an appeal, G4), world 2 marked seeded, worlds 9–10 seeding and clock; AC1 (ii) compares code + message (`request_id`); G14 corrected (11 legs, 8 member-route, the inline emit); DL4 renders from the last good data (a failed re-read keeps the card) + AC4 / AC5 legs; DL3 the certificate notice's CTA and the RF4-`closed` choice; Task 5's mocks (five `filed-claim` exports, the namespace-honouring i18n mock, Button / YStack forwarding) and AC4's in-card CTA assert; DL10's disposition heading; DL5's own `mutationKey`; a react-free cache file; G4 / G8 / G9 / G12 / G13 / G15 facts; the Policy-meaning limits (`-231` A, `-255` F2 A); the `-396` date and quote; `-249` §2's later narrowings; AC10's COMBINED-W3 wording and three more records. One verifier claim did ⛔ survive (`-535` item 7 amends `-474` item 4, already cited) and was dropped. A review of this pass's own patch found 13 defects in it (1 HIGH — the 6.24 note half-quoted and called a MATCH; 5 MEDIUM — DL3's stale render rule, worlds 11–13 vacuous past 90 days, "untrue" ⇒ "incomplete", Row 60's hold as an unnamed amendment, RF14 v1.3's reason narrowed; 7 LOW), all fixed before commit. |
| 1.3 | 2026-12-15 | `bmad-dev-story 6.40` Task 0: BigDev's answers (all recommended except **DL8 (b)**); `-592` committed alone; the DL8 Panel note committed alone (WRITTEN, ⛔ sent); records (Row 60, deferred-work, sprint-status). Status → in-progress. |
| 1.4 | 2026-12-15 | `bmad-dev-story 6.40` Tasks 1–7: API ownership swap + guard-derived eligibility + the `-239` helpline channel; contract field; client methods; the card mounted on the claim screen; one copied error line; tests and mutants; `ci:local` 42/42 on a fresh container; emulator device pass, then BigDev's own look (*"Emulator counts"*) — Row 60 (c) MET as a pass, row open on `-535` item 9; Row 46 Q3 B seen, Q4 B not run. Status → review. Task 8 owed at landing. |
| 1.5 | 2026-12-15 | Code review: five medium findings fixed (BigDev option 1), eight mobile regression legs RED then GREEN and two cross-Pariwar API legs; full mobile 3603/3603, live API appeal/closure 42/42, typecheck/lint/build/microcopy green. Panel note corrected, unsent. Status → done (⛔ premature — corrected by 1.6: `done` is written by the landing records commit); Task 8 owed at landing. Full fresh CI and emulator not repeated. |
| 1.6 | 2026-12-15 | Second code review (fresh pass, code-only; BigDev "code-only, fresh pass", D1 "1", patches "1"): D1 — a refused press that leaves the button standing (a 409 `appeal.stream_conflict` is a transient write conflict) or whose re-read fails now shows and announces `appeal.file_error` ONCE; a card that moved on shows and says nothing (AC5 / DL5 AMENDED, original wording kept); P2 — DL5's mutation options pinned by two legs (the constant, and the in-flight mutation); P1 — Status and the row back to `review` (`done` is the landing records commit's), ledger wording and this table repaired. Seven new legs: the five D1 legs RED first on the reviewed code; six mutants killed (two on D1, four on P2). Mobile suite and changed-file lint re-run (see Review Findings). Full fresh-container `ci:local` and the press-flow device leg still owed before landing (Task 8). |
| 1.7 | 2026-12-15 | The Trustee Panel answered the DL8 note — **Q1 A** (DR + KB, relayed by BigDev; Decision `2026-12-15-593`, committed alone `632a123c`; the note's ruling block `5dbb211c`): the app keeps its current entry; B and C ⛔ built; ⛔ code change. `6.40-Q1` DISCHARGED in `deferred-work.md` (Closed by `-593` for the answer, ⛔ for the families); `6.40-DL1c` and `6.39b-DL13a` dated lines; roster Row 60 dated line (stays open on `-535` item 9). ⛔ answered and ⛔ recorded: the helpline's words, whether the question blocks go-live, and when / how the note was sent. Status stays `review`. Records only. |
| 1.8 | 2026-12-15 | CI on `00650115` (run `49501168032`) was RED in the `test` job — ⛔ a records problem: this story's own double-tap test (`appeal-status-section-render.test.ts`) held its POST open while the harness's 60 ms `CALL_TIMEOUT_MS` could abandon it on a slow runner (an unknown outcome → a re-read → OPEN → the button gone: *"Unable to find an element by: [data-testid=\"appeal-file-button\"]"*); the same test had passed on `398554df` twice. Reproduced by shrinking the default to 5 ms (the same error), fixed by `mock.callTimeoutMs = 5000` in that test and in the new P2 "runs THROUGH" test, which holds its POST the same way (R1's legs already did): the whole file passes at a 5 ms default after the fix. Full mobile 174 files / 3,610 tests, `tsc` clean, lint rc 0. ⛔ product code changed. |
| 1.9 | 2026-12-15 | **LANDED on `main` by fast-forward** — PR #397, `355f6f43..8b767d88`, 17 commits, SHAs unchanged, `scripts/land.sh 397`; `ci.yml` on the PR tip `8b767d88`: run `49508231151`, 42/42 on attempt 2 (attempt 1: `integration-tests`, the Story 6.36c race `workplace-admin-concurrency.spec.ts:329` in a spec this story does not touch; only that job re-run); `main` CI run `49521642906` on the landed tip: 42/42 on attempt 1; `code-escrow-mirror` red, as on every push to `main`. `pnpm ci:local` 42/42 on a FRESH `postgres:16.16-alpine` at `8b767d88`. The Panel answered the DL8 note — Q1 A, `-593`. **NOT run:** the press-flow device re-check at the landed tip — skipped by BigDev ("skip the emulator", 2026-12-15); the emulator pass and BigDev's look predate the review rewrites. **Owed:** the `$comment.refused_within_wait` / test-comment annotations (a comment-only follow-up PR). Status `done`; row `review` → `done`. Records only. |
| 1.10 | 2026-12-15 | The owed annotations LANDED — PR #398, `7c0d235b..7a21edf9` (fast-forward, 2 commits; `ci.yml` run `49544001660` 42/42 on attempt 1): the `$comment.refused_within_wait` sentence in both locales and the comment in `joining-wait-family-copy-resolves.test.ts` are annotated in place (AC10). The PR's first CI run was RED on `friction-budget` (AC-4 fires on a comment-only edit to an `apps/mobile` test file) — fixed by a `Story 6.40a disposition` block. Task 8's one owed item is done; the press-flow device re-check at the landed tip is still ⛔ run (BigDev skipped it). Records only. |
