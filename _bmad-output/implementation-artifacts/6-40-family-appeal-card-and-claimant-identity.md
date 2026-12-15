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
cannot yet open their own claim in the app … we have placed that work before going live"*). Strip the citations: *"the appeal screen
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

Status: ready-for-dev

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
| `2026-11-21-473` Q3 B; `-474` items 4–5 | Q3 B: the family's line for a fee refusal, on *"the family's appeal card"*. `-474` item 4: *"The member read carries ONE closed value … ⛔ the reason code"* (amended by `-535` item 7 / `-536` item 4 to two values, ⛔ `joining_wait_days`). Item 5: the identity-wait line rides the death-certificate read. `-473` §0: *"what a family is told about a person after a claim is filed"* is the Panel's. | ratified (Q3 B); author-commit (`-474`, amended) — N3 |
| `2026-09-21-239`; `2026-10-07-291` Q1 A; `-292` RF14; `-293` item 1 B | `-239`: a nominee change dated on or after the death ⇒ the District Admin refuses; *"THE REFUSAL IS APPEALABLE ONCE"*; the true nominee refiles. `-291` Q1 A: a `-239` refusal can be appealed **within 90 days**; *"Every other refusal keeps ⛔ no time limit"*. `-292` RF14 (b): the helpline appeal screen shows the date and files the appeal. `-293` item 1 B: the refused filer is texted the last day. RF14 v1.4's warning: a resolver *"would have told the true nominee to appeal a refusal whose success closes her own claim"*. | ratified (`-239`, `-291`, `-293` item 1 B); author (`-292`) — DL2 |
| `2026-10-01-273` §9 | *"THE MEMBER'S STATUS RIDES THE CLAIM-ENTRY GATE'S READ"* (`GET …/death-certificate`, keyed on the deceased); the card's legs *"are correct from the day the card is mounted; they are recorded as unmounted, ⛔ not this story's to fix."* | author-commit — DL1, DL3 |
| `2026-09-26-249` §2 (B2) | Only a LIVE filed claim redirects the claim entry to the shepherd screen; a terminal one (e.g. `denied`) falls through to the wizard so `-239` (b)'s refile stays reachable. | author-commit — DL3 *Not chosen* (c) |
| `2026-09-24-396` Q1 A | A nominee's member account is recorded *"only to keep them out of the five asked"*. | Trustee-ratified — DL1 *Not chosen* (c) |
| Story 6.2 Decision #1 | *"There is no distinct "Ravi" actor entity in v1 (nominees/relatives aren't members). Set `events_log.actor_id` = the deceased's member id (the acting session) and set `claim_case.claimant_actor_id` = **`null`** for v1"* — *"The true nominee-as-claimant binding lands with Story 6.8's claim-time nominee collection."* (it ⛔ landed as a member identity: 6.19a's `claim_contacts` records the claimant's nominee version or contact block, ⛔ an account). | story decision — G2 |
| roster Row 60 `joining-wait-claim-check` | (c) *"the staff and member surfaces seen on a real device / browser"* — (a) MET (`1aa4c4ae`), (b) MET, (c) the STAFF half seen; *"the MEMBER half OPEN on row `6-40`"* ⇒ **Row 60 stays open on (c)**. Also owed before go-live, outside (a)–(c): the helpline's words before a family files (`-535` item 9). | open — this story carries (c)'s member half |
| roster Row 46 `members-claims-go-live` | Recorded limit: *"the family's two lines (`-473` Q3 B, Q4 B) still have ⛔ device check"*. | a dated line only (DL9) |
| `deferred-work.md` | the 6.19c item *"The member appeal routes 404 for every production claim, and `AppealStatusCard` is mounted on ⛔ no screen"* (⭐ Trigger: *"the story that mounts the appeal card or settles the claimant identity"*); 6.39b-DL13b (**Trigger:** row `6-40`); 6.24a review round 2 *"Member appeal-status `can_initiate` ignores RF14"* (⭐ Trigger: *"the story that makes the member appeal routes reachable"*); 6.39 Task 8 *"Q3 B's line stops at the appeal"* (**Trigger:** *"any pass over the appeal card's copy"*); 6.36d *"`-340` / `-341`'s filer exclusions exclude NOBODY in v1"*; 6.1 review *"Claims upsert never refreshes `intakeChannels`/`claimantActorId`"*; CR-11b.2a-COMBINED-W3 (a second member-scoped persisted query); 6.39b-DL13a (the helpline's words before filing). | dispositions at Task 0.6 / Task 7 / Task 8 |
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
6.39); that anyone is warned BEFORE filing (`-535` item 9 — owed, ⛔ here).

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
converged onto (a cross-channel intake returns the canonical claim, which the wizard stamps as the pointer — G8) (DL8). Roster Row 60 (c)'s member half is written MET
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
  `assertAppealInitiable` already reads it for RF14. `isSuspicionRefusalStanding` is the certificate read's twin.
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
  `not_assigned`, ⛔ when a shepherd with a phone / WhatsApp is assigned (the usual state of a decided claim). The CLAIM ENTRY (`ClaimProxyFlowEntry` →
  `(claim)/index`) routes a `denied` claim to the wizard (`resolveClaimEntryDecision` — `-249` §2 B2), so a refused family reaches the card
  through the HOME entry, ⛔ the claim entry. A refile on the same phone moves the pointer to the new claim.
- **G9 — Who has an account.** ⛔ actors table; a member session's actor id is the `member_id`. A number with ⛔ membership gets only a
  `signup_continuation` token, which `requireMemberSession` rejects ⇒ a non-member nominee or relative has ⛔ app identity of their own.
  Login is blocked for withdrawn / anonymized / terminated members, ⛔ for a death-reported one (death is an overlay —
  [[project_death_is_an_overlay_not_a_state]]); `lib/session.ts`: phone + OTP + device is transferable by design (Ravi-mode), ⛔ identity
  binding. ⚠ Not traced: whether a refresh token outlives the weeks a claim takes — the device pass observes it (Task 6).
- **G10 — The client.** `createMemberClaimClient` (`CLAIMS_BASE = '/api/v1/member/claims'`) has `getShepherd`, `getDeathCertificateStatus`
  — `call(url, Schema, body, true, 'GET')`, snake_case returned as-is — and ⛔ appeal method. `apps/mobile/lib/claim-api.ts` wires
  `claimApi`. `ApiError` carries the status and code.
- **G11 — The query pattern.** `useIdentityCheckNoticeQuery.ts`: key `['identity-check-notice','v1',pariwarId,memberId]`, `enabled` only
  with the session ids, `{ gcTime: 0, staleTime: 0 }` (the persister in `components/Provider.tsx` skips it), `queryFn: withTimeout(…,
  CALL_TIMEOUT_MS)` (`lib/with-timeout.ts`, 15 s — the transport has ⛔ timeout), re-read on `useFocusEffect` and AppState `'active'`,
  render from `isSuccess` only, a `clear…Cache(queryClient)` export called from `lib/session-context.tsx` on an account change. Defaults
  (`lib/query-client.ts`): staleTime 1 h, gcTime 7 d, ⛔ refetch on focus / reconnect.
- **G12 — Mobile tests.** Vitest, `tests/unit/**/*.test.ts` only (⛔ JSX — `createElement`), node env by default, `// @vitest-environment
  jsdom` for renders, `@testing-library/react` (DOM), `afterEach(() => cleanup())` in every jsdom file. Harness precedent:
  `tests/unit/identity-check-notice-card.test.ts` (real `QueryClient`, real `t()` both locales, mocks of `lib/member-api`,
  `lib/session-context`, `react-native`, `expo-router`, `tamagui` as plain elements forwarding a11y props + testID) and
  `tests/unit/death-refusal-claim-screens.test.ts` (mounts real claim screens; mocks `lib/claim-api`, `lib/filed-claim`,
  `components/common/CallHelplineCTA`). Mobile tests are outside `tsc`.
- **G13 — Fences a change here meets.** `tests/unit/helpline-cta-presence.test.ts` (a source scan over a named list — the contribution
  surfaces, `refile-helpline.tsx`, `cannot-file.tsx`, the PDF template; ⛔ the shepherd screen, ⛔ `AppealStatusCard` — Task 5 adds the
  card); `tests/unit/fee-status-cache-clear.test.ts` (pins by regex the clear-call sequence `clearIdentityCheckNoticeCache(queryClient)` →
  `clearVyawasthaShulkStatusCache…` → `clearLockInStatusCache…`, EXACTLY 4 times — `lib/session-context.tsx` has FOUR account-change
  sites); `tests/unit/app-link-route-map.test.ts` (⛔ new route here ⇒ untouched); `tests/unit/offer-section-render.test.ts` (mocks every
  HOME widget — ⛔ new home widget here ⇒ untouched); the friction-budget AC-4 declaration facet fires on any `apps/mobile/**` change
  (`friction-budget.md` needs this story's line — DL10); the microcopy gate (`microcopy.yaml` `code_globs`) lists `shepherd.tsx` and
  `lib/appeal-status.ts` but ⛔ `AppealStatusCard.tsx` (precedent 6.21b D7 / 6.19c: every new or edited mobile file is added).
  `openapi/v1.yaml` carries ⛔ claims route (⛔ regeneration); ⛔ error-code registry exists.
- **G14 — The API test.** `apps/api/tests/integration/claims/appeal.spec.ts` (19 legs) drives a claim to `denied` "owned by
  `claimantActorId`" — it seeds `claimant_actor_id` with a random owner id and signs the member session as that owner: a shape ⛔
  production path makes (its `seedDeniedClaim` also uses that id as the intake event's `events_log.actor_id`). Every member-route leg
  there must be re-keyed: session = the deceased (a real `members` row; `signAccessToken` mints any id), `claimant_actor_id` NULL, the
  intake `actorId` = the deceased (Task 1.3). Fixtures that parse `MemberAppealStatusResponse` and will need the new field:
  `packages/contracts/tests/claims-membership-check.test.ts` (its `appeal` fixture — contracts tests are outside `tsc`, so only the run
  catches it) and the mobile `appeal-status.test.ts`, `joining-wait-family-copy-resolves.test.ts`,
  `panel-473-family-copy-resolves.test.ts` (outside `tsc` — an absent field reads as false; add it). ⛔ Admin consumer of the contract.
  `initiateAppeal` (`appeal-persist.ts`) already reads `readSuspicionChainStart` UNDER the claim-row lock (after `lockClaim`; its comment:
  *"stable here: `reviseDecision` takes this same row lock"*) and passes `{ chain, clock }` to `assertAppealInitiable`. `eligibilityOf` is
  module-private; it takes the scope `Db`, as the helpline read passes it.
- **G15 — Writing the column would wake dead code.** `peer-mesh-read.ts` / `peer-mesh-request.ts` carry `-340` / `-341` filer exclusions
  that bind *"as soon as the column is written"* (deferred 6.36d item); `claim/project.ts`'s upsert never refreshes `claimantActorId` after
  the first INSERT (deferred 6.1 review item). ⇒ DL1 *Not chosen* (b).
- **G16 — Nominee links.** `member_nominee_links` (6.36e, `0181`) records a nominee's member account — by `-396` Q1 A *"only to keep them
  out of the five asked"* (the schema header says the same). Using it to show a claim to the nominee's OWN account is a new purpose ⇒ a
  consent / basis question (the Panel's and counsel's). ⇒ DL1 *Not chosen* (c).

## Build decisions — PROPOSED (BigDev answers at Task 0.2; each "Not chosen" option is the alternative put)

- **DL1 — The claimant identity: the dead member's own account (Recommended).** Both member appeal routes replace `claimRow.claimantActorId
  !== memberIdStr` with the sibling rule `claimRow.deceasedMemberId !== ids.memberId(memberIdStr)` (N1). `claimant_actor_id` stays NULL
  and unread; the appeal's `initiated_by_actor` is the dead member's id — as intake's `events_log.actor_id` already is (6.2 Decision #1).
  **Basis (§0): the author's — a MATCH:** the same account already reads the same claim's shepherd, certificate status and identity-wait
  line; the Panel was told *"a family cannot yet open their own claim in the app"* and that the work is placed before go-live; the UX spec's
  bereaved family *"reaches TWT either through a relative using the deceased's phone (Ravi-mode) or through the helpline"*; `-273` §9 keys
  member status on the same read. *Not chosen:* (b) **write `claimant_actor_id` at intake** (the dead member's id, or a filer id) — the
  filer has ⛔ identity to write (G9); writing it wakes the `-340` / `-341` peer-mesh filer exclusions and the projector never refreshes it
  (G15); every existing claim stays NULL (a backfill); (c) **a nominee who is a member opens the claim from their OWN account** — a new
  purpose for nominee links (G16): the Panel's and counsel's — ⛔ built, recorded (Task 0.6); (d) **accept either key** — two ownership
  rules, one of them dead in production.
- **DL2 — "You can ask" comes from the guard; a `-239` refusal is asked through the helpline (Recommended).** (i) `getMemberStatus`
  computes eligibility with `assertAppealInitiable` (lock-free, as `eligibilityOf` does — reuse or export that helper, ⛔ copy its rules) —
  closes the deferred 6.24a *"`can_initiate` ignores RF14"* item. (ii) It reads `readSuspicionChainStart`; when the claim is initiable AND
  on a `-239` chain: `can_initiate: false`, new `appeal_via_helpline: true`; otherwise `appeal_via_helpline: false` and `can_initiate` =
  initiable. (iii) The member POST refuses a `-239`-chain claim with a NEW 409 `appeal.suspicion_refusal_via_helpline` — built IN THE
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
  revises it; the family's text from `-293` already told them the last day). The same holds for a journey `closed` by RF4 (another claim
  won its appeal): ⛔ appeal line, the CTA. **Why:** a `-239`
  appeal decides between two families — an allowed appeal closes the true nominee's claim (`-291`); whoever holds the dead member's phone
  may be either (RF14 v1.4's warning); the helpline identifies the caller and shows the date (RF14 (b)), and the refused filer is texted
  the date (`-293` item 1 B). The right is untouched; only the channel. *Not chosen:* (b) the in-app button for a `-239` refusal with the
  "no time limit" line suppressed — RF14 v1.4's hazard; (c) a dated line *"until {date}"* — new member words (BigDev + Hindi, and a
  disclosure the Panel ruled through a text, `-293`) — ⛔ built; (d) (i) alone — the card would still say "no time limit" for a `-239`
  refusal within its 90 days.
- **DL3 — Where: the existing post-filing claim screen (Recommended).** A new container `apps/mobile/components/claim/AppealStatusSection.tsx`
  rendered in `app/(claim)/shepherd.tsx` BELOW the certificate notice. It renders the card ONLY when the read succeeded AND there is
  something appeal-related to say: `claim_state === 'denied' || appeal_status !== null || closed_no_response`; otherwise `null` (a live
  claim shows exactly today's screen). The card keeps its ALWAYS-rendered `<CallHelplineCTA />` — ⛔ prop to hide it: `ShepherdContactCard`
  renders one ONLY in its error / ⛔-channel states (G8), so the card's CTA is the ONLY way to ask in the usual state and the `-239` family's
  only way to ask (DL2 (iv)). Two CTAs appear only when the shepherd card is in its error or ⛔-channel state — accepted (both call the same
  helpline). The screen gains a `ScrollView` (`contentContainerStyle={{ flexGrow: 1 }}`) around its stack — a bare flex stack compressed
  Home's tail entries on the emulator until it scrolled (`(tabs)/index.tsx`'s own comment), and the card at font 2.0 would push the
  button and "back to home" off screen. *Not chosen:* (b) a new screen
  `(claim)/appeal.tsx` with its own Home entry — a new route, a new Home widget (the `offer-section-render` mock list, the route map) and
  one more hop for a grieving family; (c) route a `denied` claim's CLAIM ENTRY to the shepherd screen — it would close `-239` (b)'s refile
  path (`-249` §2 B2).
- **DL4 — The read (Recommended: the TanStack pattern of G11).** `apps/mobile/components/claim/useMemberAppealStatusQuery.ts`: key
  `['member-appeal-status','v1',pariwarId,memberId,claimCaseId]`; `enabled` with the session ids and a claim id; `{ gcTime: 0, staleTime: 0
  }`; `queryFn: withTimeout(claimApi.getAppealStatus(claimCaseId), CALL_TIMEOUT_MS)`; `retry: false` on a 404; re-read on focus and on
  AppState `'active'`; render from `isSuccess` only; export `clearMemberAppealStatusCache(queryClient)` and call it at ALL FOUR
  account-change sites of `lib/session-context.tsx`, AFTER `clearLockInStatusCache(queryClient)` (⛔ between the pinned calls —
  `fee-status-cache-clear.test.ts` pins that sequence by regex, 4 times — G13). Eligibility on the GET: export `eligibilityOf` (or a thin
  exported wrapper) — ⛔ re-implement it. A 404, an error or a timeout renders ⛔ section (⛔ new words); the next
  focus re-reads. *Not chosen:* (b) a calm load-error line — new member words for a read the screen does ⛔ depend on (the shepherd card
  and its CTA stay); (c) the older `useState` + seq-guard pattern of `use-death-certificate-status.ts` — it predates the query cache and
  duplicates what the pattern gives.
- **DL5 — The ask (Recommended).** `useMutation` with `PEER_REQUEST_MUTATION_OPTIONS`' shape (`peer-request-cache.ts`: `gcTime: 0,
  networkMode: 'always', meta: { persist: false }` — the provider's `shouldDehydrateMutation` would otherwise persist a paused mutation)
  → `withTimeout(claimApi.initiateAppeal(claimCaseId), CALL_TIMEOUT_MS)`; ONE request per press (an in-flight ref, the
  `shepherd.tsx` `openingRef` precedent — ⛔ rely on `disabled` alone, it lags a render); while in flight the button is disabled WITH
  `accessibilityState={{ disabled: true }}`. On 201 → await the status refetch (the card shows `appeal.status_stage1`), then `announce()`
  that line ONCE through `lib/announce.ts` ([[project_talkback_drops_identical_announcement]] — the fence bars `announceForAccessibility`
  elsewhere). On a 409 with any `appeal.*` code or a 404 → refetch only (the card re-renders to the server's truth; ⛔ error line). On a
  network error or a timeout → refetch FIRST ([[feedback_timeout_is_unknown_outcome_not_failure]] — a timed-out POST may have filed): if
  the refetch shows the appeal open, ⛔ error line; else show the new key **`appeal.file_error`** under the button — its EN and HI are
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
  ⛔ pointer on the dead member's phone ⇒ ⛔ entry — UNLESS an app filing on that phone later converged onto it (G8, N7). Reaching it needs a server list of the dead member's claims shown to whoever signs in to
  that account — a claim that person may ⛔ have filed ⇒ a new disclosure audience ⇒ the Panel's. (a) **⛔ Build; a `deferred-work.md`
  item (owner BigDev; trigger: the row BigDev places for the helpline's claim words — 6.39b-DL13a — or a Panel question), a dated line on
  6.39b-DL13a (the helpline's words are owed AFTER a refusal too: `HelplineAppeal.tsx` shows ⛔ reason), and Row 60's dated line names the
  limit** (Recommended); (b) put *"should the app show a claim filed through the helpline to whoever signs in to the person's account?"*
  to the Panel now (non-blocking; ONE note with DL7 (b) if both are chosen).
- **DL9 — Roster and go-live.** ⛔ New row. Row 60 (c)'s member half: written MET only from Task 6's evidence, with the device and build
  named, AND — if the pass ran on the emulator only — only after BigDev says, verbatim, that the emulator meets *"a real device"* (else:
  *"seen on the emulator; (c) stays OPEN for a physical device"*). Row 60 itself then closes only if (a), (b), (c) are all MET — the
  helpline's words before filing (`-535` item 9) are owed before go-live OUTSIDE (a)–(c) and stay owed. Row 46: a dated line that the
  family's `-473` Q3 B line was seen on a device (⛔ leg moves — the row's (c) is already ruled and built). TalkBack legs: run if the
  device allows, ⛔ blocking (`-568`, [[feedback_talkback_pass_non_blocking]]).
- **DL10 — The friction ledger.** A `friction-budget.md` paragraph (the line-354 "read-only … Zero deliberate friction introduced" shape):
  the claim screen's appeal section — a read plus one tap, ⛔ OTP / step-up (Story 6.16's choice: *"a denied family's right to appeal must
  be low-friction"*); the `-239` refusal sends the family to the helpline (DL2) — name it as a channel, ⛔ a new forced step.

## No Panel note (unless DL7 (b) or DL8 (b) is chosen)

§0 applied to every open item: DL1 is a MATCH (above); DL2 changes the CHANNEL of an appeal the Panel already ruled (`-291` Q1 A, `-293`),
⛔ who may appeal or what they are owed; DL3–DL6 and DL10 are "the code should do X"; DL7 and DL8 are the Panel's IF built, and the
recommended answer builds neither — it records them for the note that is already owed before go-live (the helpline's words, TL3 of the
`-536` note: *"We will bring the helpline's words to you before going live."*). If BigDev chooses (b) on either, write ONE note from the
template (by path, ⛔ copied), plain-English question first, THE ONE FACT, options with an honest cost on each, evidence LAST — committed
alone, status WRITTEN, ⛔ sent (BigDev sends); it blocks ⛔ build ([[feedback_told_line_must_not_carry_panel_choice]] — "who is told" is a
question, ⛔ a told line).

## Acceptance Criteria

1. **AC1 — One ownership rule (API; N1).** In `appeal.spec.ts`, on a claim of PRODUCTION shape (`claimant_actor_id` NULL — seeded so, ⛔
   a random owner): (i) the dead member's session gets GET 200 and, on a `denied` claim, POST 201 with a `claim_appeals` row
   `initiated_by_actor` = the dead member's id, `initiated_on_behalf = false`; (ii) another member of the same Pariwar gets 404
   `claim.not_found` on both, with a body byte-equal to a missing claim's; (iii) a session whose id equals a claim's seeded
   `claimant_actor_id` but ⛔ its deceased gets 404 (the old rule's subject is now refused — proves the swap, ⛔ an addition); (iv) a non-owner
   on a NON-denied claim gets 404, ⛔ 409 `appeal.not_denied` (#46). The leg (iii) is proven RED against the old rule before the swap
   ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
2. **AC2 — The card and the write agree (N2; DL2).** For each world — plain `denied`; `denied` + an open journey; `denied` + an
   `upheld_final` journey; closed for no response; a `-239` refusal within 90 days; a `-239` refusal past 90 days (the clock set as the
   6.24a RF14 legs set it); `appeal_stage_1`; a live claim; a `-239` refusal REVISED to another reason; another reason revised ONTO `-239`
   (within 90 days) — the GET's `(can_initiate, appeal_via_helpline)` is exactly: `(true,false)`, `(false,false)`, `(false,false)`,
   `(false,false)`, `(false,true)`, `(false,false)`, `(false,false)`, `(false,false)`, `(true,false)`, `(false,true)`; and in each world the
   POST answers 201 iff `can_initiate` (else the 409 the guard names — `appeal.suspicion_refusal_time_limit_passed` for the `-239` world
   past 90 days — or `appeal.suspicion_refusal_via_helpline` for a `-239` world within them). A DOMAIN leg: `initiateAppeal` with the new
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
   open appeal the stage line and ⛔ refusal line; a live claim, a 404, an error and a timeout render ⛔ `appeal-status-card`; whenever the
   card renders, its own helpline CTA is present (the `-239` state included), and the screen has at least one helpline CTA in every
   shepherd state where the card renders. `ShepherdContactCard` is driven through its REAL states (`error`, `not_assigned`, `assigned` with
   a phone) via a mocked `claimApi.getShepherd` — ⛔ a stub component, or the CTA legs are vacuous; `lib/use-death-certificate-status` is
   mocked. `helpline-cta-presence.test.ts` gains `AppealStatusCard.tsx` in its scanned list.
5. **AC5 — The ask (DL5, DL6).** A press sends ONE POST even on a double tap; the button is disabled with `accessibilityState.disabled`
   while in flight; a 201 → the refetched card shows `appeal.status_stage1` and `announce` is called ONCE with that line; a 409 → a refetch
   and ⛔ error line; a network error with the refetch still `denied` → `appeal.file_error`; a timeout whose refetch shows the appeal open →
   ⛔ error line. Through the real `useQuery` / `useMutation` (TanStack traps: hold the second read open; wait on the query state, ⛔
   `mock.results`).
6. **AC6 — ⛔ Persisted (N6).** The query's cache entry is gone in the press tick after unmount (`gcTime: 0`); the persister's dehydrate
   filter excludes it; `clearMemberAppealStatusCache` is called at all FOUR account-change sites (a count leg) and
   `fee-status-cache-clear.test.ts` stays green unedited.
7. **AC7 — Words (N4).** At Task 7 (before Task 8's `$comment` annotation), `git diff origin/main -- packages/i18n/locales` shows ONLY
   `appeal.file_error` and `$comment.file_error`, in both files; each `appeal.file_error` value equals that file's `relationship.error`
   value (a test reads both from the JSON); en / hi parity green; `microcopy.yaml` `code_globs` gains `AppealStatusCard.tsx`,
   `AppealStatusSection.tsx` and `useMemberAppealStatusQuery.ts` and the microcopy gate is green.
8. **AC8 — Regression and fences.** The whole `appeal.spec.ts` (re-keyed, G14), the 6.16 / 6.19c / 6.24a / 6.39 / 6.39b appeal and
   membership suites, `helpline-cta-presence`, `app-link-route-map`, `offer-section-render`, `death-refusal-claim-screens`; the
   friction-budget check with DL10's paragraph; `git diff --stat origin/main` touches ⛔ file named in N5 (re-grep:
   `claim-entry-gate.ts`, `HelplineAppeal.tsx`, `listHelplineAppealEligibility`'s body, the intake handlers, `peer-mesh-*`);
   `pnpm ci:local` on a FRESH container ([[index_ci_and_db_tests]]); the API build.
9. **AC9 — Seen on a device (DL9; N7).** The emulator pass run by the session ([[feedback_run_emulator_pass_without_asking]]), on a
   dev-client against a local API with untracked seeds, Hindi (the default) then English, font scale 2.0 for at least the refusal screens:
   for a claim filed IN THE APP on that device — a fee refusal, a wait refusal, a plain refusal (press "Ask for a review" → the stage line),
   a `-239` refusal within 90 days (⛔ button, the helpline CTA), a live claim (⛔ card) — each leg PASS / FAIL with the words seen; every
   control (the button, the CTA, "back to home") reachable by scrolling at font 2.0; plus the session surviving the claim's life (G9 —
   re-launch the app after seeding the refusal). Legs not run are named, ⛔ backfilled. TalkBack:
   run if possible, else *"TalkBack pass: not run (non-blocking, `-568`)"*.
10. **AC10 — Records.** At Task 7 / Task 8 as written there: the 6.19c item, 6.39b-DL13b and the 6.24a RF14 item dispositioned with
    [[feedback_closure_language_precision]] (*"Closed by"* only for what landed); dated lines on the 6.36d filer-exclusion item and the 6.1
    upsert item (⛔ fired — the column is ⛔ written), CR-11b.2a-COMBINED-W3 (`gcTime: 0` — its trigger (iii) met without a persisted
    query), the 6.39 Task 8 item (DL7), 6.39b-DL13a (DL8); the new DL8 item (and a DL1 (c) item for the nominee-account question); Row 60 and
    Row 46 dated lines per DL9; the `$comment.refused_within_wait` sentence *"The card is mounted on ⛔ screen yet (row `6-40`)"* is
    ANNOTATED in place at landing (⛔ deleted — a `$comment` is a record), e.g. *"Mounted by row `6-40` on `(claim)/shepherd.tsx`."*

## Tasks / Subtasks

- [ ] **Task 0 — Governance FIRST, ⛔ code** ([[feedback_governance_commits_precede_implementation]])
  - [ ] 0.1 `git fetch origin`; confirm `355f6f43` is an ancestor of HEAD — if `origin/main` moved, rebase (backup branch first);
        `git diff --name-only 355f6f43 origin/main -- apps packages scripts` — re-derive G1–G16 for any path named here; read any new
        decision entry (`git log 355f6f43..origin/main -- .decision-log.md`) — especially one on claimant identity, the appeal card or
        Row 60 ([[feedback_check_later_rulings_before_calling_unruled]]). `ListAgents` + `git branch --show-current` before every commit
        ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [ ] 0.2 Put DL1–DL10 to BigDev (each answerable alone; DL2's four parts, DL5's error-line choice, DL7 and DL8's (a) vs (b) as
        separate questions). Record the answers in the Debug Log, then AMEND the N's, ACs and these Tasks to the answers as given — a
        PROPOSED default left standing in an AC gets built ([[feedback_spec_edits_must_propagate_to_tasks]]).
  - [ ] 0.3 Show BigDev `appeal.file_error`'s Hindi (it is `relationship.error`'s, byte for byte) beside the English
        ([[user_bigdev_reads_hindi_member_copy]]) — a courtesy, ⛔ a gate; record the reply verbatim.
  - [ ] 0.4 Decision entry — AUTHOR-COMMIT, the next free number READ LIVE across every ref and worktree (`-592` at authoring): DL1–DL10
        as answered; DL1's basis as a MATCH (the sources in DL1) and what it does ⛔ decide (DL1 (c), DL8); DL2 as a channel decision under
        `-291` Q1 A / `-293` item 1 B, ⛔ a change to who may appeal; the new 409 code; the one copied error line; closes ⛔ ratified text;
        supersedes ⛔ ratified text; Policy meaning sentence. Committed ALONE, first ([[project_decision_log_writes_user_inserted]] — stage,
        try, verify; ask once on a refusal).
  - [ ] 0.5 ONLY if DL7 (b) or DL8 (b): ONE routing note from the template — committed alone, WRITTEN, ⛔ sent.
  - [ ] 0.6 Records: find every item first — `grep -n "AppealStatusCard\|claimant_actor_id\|claimantActorId\|6-40\|ignores RF14\|stops at
        the appeal\|DL13a\|DL13b\|COMBINED-W3" _bmad-output/implementation-artifacts/deferred-work.md` (paste the command and its hits in the
        Debug Log — footgun #60 (a)); a dated line on the 6.19c item and on 6.39b-DL13b (*"in build on row `6-40`"*); Row 60 a dated line
        (*"(c)'s member half in build on row `6-40`; ⛔ leg moves"*); the row-`6-40` dated comment in `sprint-status.yaml`; ledger line +
        row `ready-for-dev → in-progress` ([[project_sprint_status_safe_prepend]] — `yaml.safe_load` and the row count).
- [ ] **Task 1 — The API (AC1, AC2)**
  - [ ] 1.1 `getMemberStatus` and `postMemberInitiate`: the ownership swap (DL1) — the comment cites the sibling rule and 6.2 Decision #1.
  - [ ] 1.2 `getMemberStatus`: eligibility from `assertAppealInitiable` + `readSuspicionChainStart` (DL2 (i)–(ii)) — export `eligibilityOf`
        (or a thin exported wrapper) and call it inside the same scope tx. The `-239` refusal (DL2 (iii)) IN THE DOMAIN: the
        `InitiateAppealInput` option, checked in `initiateAppeal` AFTER `assertAppealInitiable` with the chain it read under the lock; the new
        error class; `postMemberInitiate` passes the option (after its ownership check); ONE `translateAppealError` branch. ⛔ Change to the
        on-behalf route.
  - [ ] 1.3 `appeal.spec.ts`: re-key every member-route leg to the deceased's session with `claimant_actor_id` NULL and the intake
        `actorId` = the deceased (G14); AC1 (i)–(iv); AC2's ten worlds; the domain leg in `packages/domain/tests/integration/claim/`. Prove AC1 (iii) and AC2's `-239` legs RED against the unswapped / un-guarded code first.
- [ ] **Task 2 — Wire and client (AC3)** — contract field + test + the `claims-membership-check.test.ts` fixture; `getAppealStatus` /
      `initiateAppeal`; the mobile mirror and `deriveAppealView`; pure legs; the three mobile fixtures gain the field (G14).
- [ ] **Task 3 — The card (AC4, AC5; DL2 (iv), DL6)** — the helpline-appeal branch (`appeal-helpline-line`); the Button a11y and layout
      fixes; its CTA stays unconditional; ⛔ copy change.
- [ ] **Task 4 — The section and the screen (AC4–AC6; DL3–DL5)** — `useMemberAppealStatusQuery.ts` + `clearMemberAppealStatusCache` (wired
      in `session-context.tsx`); `AppealStatusSection.tsx` (the render rule, the mutation, the in-flight ref, the announce, the error line);
      mounted in `shepherd.tsx` below the certificate notice, the screen wrapped in a `ScrollView` (DL3); `appeal.file_error` +
      `$comment.file_error` in both `claim.json` files; the three files added to `microcopy.yaml` `code_globs` (AC7).
- [ ] **Task 5 — Tests (AC4–AC8)** — jsdom harness after `identity-check-notice-card.test.ts` (mock `lib/claim-api` — incl.
      `getShepherd` driving `ShepherdContactCard`'s REAL states — `lib/use-death-certificate-status`, `lib/session-context`, `expo-router`
      incl. `useFocusEffect`, `react-native`, `tamagui`, `lib/announce`); real `t()` both locales; the source pin and its RED proof; the
      `appeal.file_error` = `relationship.error` leg; `helpline-cta-presence.test.ts` gains the card; DL10's `friction-budget.md`
      paragraph; then the regression suites and fences of AC8.
- [ ] **Task 6 — The device pass (AC9)** — after the `13-3c` recipe (Task 8 there; [[project_mobile_android_emulator_setup]]): a throwaway
      PG container, the dev API with the copied git-ignored `.env`, an UNTRACKED seed (`apps/api/…seed-6-40.ts`, deleted after) that files
      claims through the member intake path on the test member's session (so the pointer exists on the device — G8) and drives them to each
      refusal; Metro `-c`, `adb reverse`; per-leg PASS / FAIL with the Hindi seen; the device's starting settings restored. Record in the
      Debug Log; ⛔ backfill ([[feedback_record_unattested_no_backfill]]).
- [ ] **Task 7 — Close (AC8, AC10)** — `ci:local` on a FRESH container; the API build; the N5 diff-stat; records: Row 60 / Row 46 dated
      lines per DL9 (only with Task 6's evidence); `deferred-work.md` per AC10 (re-run Task 0.6's grep; every item named; *"Not addressed"*
      items with a reason); Completion Notes, File List, Change Log; Status → review.
- [ ] **Task 8 — At landing (⛔ before)** — the 6.19c item and 6.39b-DL13b *"Closed by"* row `6-40` with the landed SHA (the member half
      of Row 60 (c) per DL9); the 6.24a RF14 item *"Closed by"*; the `$comment.refused_within_wait` annotation (AC10); Row 60's status line
      if (c) is MET.

## Dev Notes

### Traps

- **TR1 — Do ⛔ write `claimant_actor_id`.** Not at intake, not on appeal, not in a fixture that claims to be production-shaped (G15).
- **TR2 — The ownership check comes first, always.** A 409 before it is an existence / state oracle (#46). The new `-239` 409 too.
- **TR3 — ⛔ A second copy of the guard.** If the card's rule and the POST's rule are written twice they will drift (the very defect the
  6.24a item records). Call `assertAppealInitiable` (N2).
- **TR4 — The claim entry is ⛔ the way in.** A `denied` claim's claim entry opens the WIZARD by ruling (`-249` §2 B2). The card is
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
  export only, ⛔ rule change); `packages/domain/src/claim/appeal-persist.ts` (UPDATE — the DL2 (iii) option + error);
  `packages/contracts/src/claims/appeal.ts` (UPDATE); `packages/api-client/src/index.ts` (UPDATE).
- Mobile: `components/claim/AppealStatusCard.tsx` (UPDATE), `components/claim/AppealStatusSection.tsx` (NEW),
  `components/claim/useMemberAppealStatusQuery.ts` (NEW), `lib/appeal-status.ts` (UPDATE), `app/(claim)/shepherd.tsx` (UPDATE),
  `lib/session-context.tsx` (UPDATE — one clear call); tests under `apps/mobile/tests/unit/`.
- i18n: `packages/i18n/locales/{en,hi}/claim.json` (UPDATE — one key + one `$comment`).
- Ledger: `friction-budget.md` (UPDATE — DL10); `microcopy.yaml` (UPDATE — `code_globs`).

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

### Debug Log References

### Completion Notes List

- 2026-12-15 — Story context created by `bmad-create-story 6.40` (three read-only research passes + the author's reads at `355f6f43`).

### File List

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-15 | Story created (`bmad-create-story 6.40`), `ready-for-dev`. DL1–DL10 PROPOSED for BigDev at Task 0.2; ⛔ Panel note unless DL7 (b) / DL8 (b). |
| 1.1 | 2026-12-15 | Fresh-context validation (checklist) applied: the shepherd card's CTA shows only in its error / ⛔-channel states — the card's CTA is kept unconditional (DL3, TR5, AC4; G8 corrected); the `-239` in-app refusal built in the domain under the claim-row lock, ⛔ in the handler, and member-route-only (DL2 (iii), AC2, AC3, Task 1.2); the four session-context clear sites and their regex fence (DL4, AC6, G13); the contracts / mobile fixtures (G14); the screen's ScrollView and the font-2.0 reachability leg; the microcopy globs; N7 / DL8 name the converged-claim case; the 6.2 quote verbatim; two AC2 worlds; `panel-473-family-copy-resolves.test.ts` already resolves the 6.39 line (G6). |
