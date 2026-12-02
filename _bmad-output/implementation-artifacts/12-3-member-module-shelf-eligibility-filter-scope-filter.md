---
baseline_commit: 49c79179
---

<!--
PINNED: `49c79179` = `origin/main` (2026-12-01, after `git fetch origin`). The story lives on branch
`story/12-3-member-module-shelf-eligibility-filter-scope-filter` in its OWN worktree
(`.claude/worktrees/12-3-member-module-shelf`), cut from `origin/main` because a peer session (twt-f5) is live in the main
checkout. Two facts, kept apart: (1) the pin is an ancestor of HEAD (durable); (2) every `apps/` / `packages/` / `scripts/`
claim below was re-derived at the pin on 2026-12-01 — and v1.2's own re-check then found and corrected G8, G11, G12 and Task 7,
so treat no claim as settled (perishable — `git diff --name-only 49c79179..origin/main -- packages apps scripts` and a re-check
of each G by function at Task 0.1). Re-locate by FUNCTION, ⛔ by line.

STATUS: ready-for-dev (2026-12-01 — v1.4 (QE1–QE26 answered, `-538`); v1.3 (PQ1–PQ3 ruled, `-537`); v1.2: created by `bmad-create-story 12.3` as v1.0, validated the same day (v1.1), and
re-validated against v1.1's own output (v1.2); see Change Log). ⭐ **TASKS 0.2, 0.3 AND 0.3b ARE DONE; NEXT IS TASK 0.4 (records), THEN CODE.** The build decisions
QE1–QE26 are ANSWERED — Decision `2026-12-01-538` (author-commit, committed ALONE before any code —
[[feedback_governance_commits_precede_implementation]]): QE3 A, QE12 A, QE16 A (who acts: not routed), QE21 A, QE26 does not fire. ⭐ THREE questions ARE the Panel's
(§0 table): PQ1 commission disclosure, PQ2 what a member is told about a stopped / undelivered / sent interest (incl.
whether the data download says the details were sent), PQ3 the `trust_sends` form's wording. PQ1 and PQ2 were PROMISED to the
Panel for exactly this moment (see "Why now"); PQ3 is the wording `-484` and `-486` both left *"not covered"* and named 12.3
for. That a withdrawal does not give the place back is the author's and already TOLD (Told 1 / Told 3) — the note repeats it
as a told line, never a question. ⭐ **ALL THREE RULED 2026-12-01 — Decision `2026-12-01-537` (Trustee-ratified, DR + KB): Q1 A,
Q2 A, Q3 A** — each on the side this story already builds (no fee line; dates only, app and download; the drafts approved as
written, English and Hindi). The routing note `trustee-panel-routing-note-2026-12-01-12-3-member-offers.md` is RULED (its sending
inferred from the relayed ruling). The shelf's go-live still waits on a NEW roster row (QE23).

GLYPH REGISTER: `⛔` NEGATES the word or phrase it precedes (used ONLY in this header comment, the rulings and §0 tables, and the
G / QE prose) · ⭐ = action / emphasis · ⚠ = hazard. ⭐ In Policy meaning, ACs, Invariants, Tasks, Dev Notes and Traps,
negations are written in PLAIN WORDS ("No …", "Do NOT …", "is NOT …"), so a skim cannot invert them.

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml`. They are newest-first
files, so cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints.
Legal files (`docs/legal/*`, git-ignored, main checkout) are cited by NAME and described in our own words — ⛔ pasted (the repo
is public). Grep them by ABSOLUTE path ([[feedback_worktree_session_never_cd_to_main_checkout]]).

LETTERS: G = found facts · QE = build decisions · PQ = Panel questions · I = invariants · TR = traps · KC = carried to sibling
stories. ⚠ `C1`, `C5`, `C8`, `C9`, `C12`, `C13` with NO hyphen are ALWAYS Story 12.1's carried items; `K-1` … `K-13` are Story
12.5's; `KB-1` … `KB-9` are Story 12.5b's; `RVD2` / `RD5` are 12.1 / 12.2 review items. This story's own carried items are
`KC-1` … `KC-9`.

NUMBERS — re-read 2026-12-01 across every ref (heads and remotes, backups excluded) and the live sibling worktree
(`6-39b-joining-wait-at-claim-time`). Every number is a FLOOR, never a value; the number belongs to the first COMMIT, on any
branch (`-366` decision 6).
- Decisions: newest on `main` is `2026-11-30-534`; `story/6-39b-…` holds `-535` and `-536`; THIS branch holds the Panel's ruling
  `2026-12-01-537` and this story's author-commit `2026-12-01-538` (re-grepped 2026-12-01 after `-536` appeared on 6-39b).
- Migrations: highest on `main` is `0223_member-identity-documents`; `story/6-39b-…` has COMMITTED `0224`–`0226` (re-read
  2026-12-01 afternoon — the morning's "untracked `0224`" was already stale) ⇒ this story takes **≥ `0227`**. ONE file: the
  export's `twt_service` grants (QE18) and the positions table (QE3 A, `-538`). Journal `when`
  above every sibling's ([[project_sibling_migration_when_order_shared_db]]).
- ADRs: highest `ADR-0047` — this story writes ⛔ new ADR.
- RBAC: this story adds NO key and NO role (I9). `PERMISSION_CATALOG_VERSION` = `67` at the pin.
- Ledger: `main` newest `2026-11-30f`; `story/6-39b-…` holds `2026-12-01a`–`c` ⇒ this story's creation entry is **≥ `2026-12-01d`**.
- Roster: highest row is Row 61 (`identity-documents-live`) ⇒ the shelf's own row (QE23) is **≥ Row 62**.
⭐ Re-grep ALL of these at Task 0.1 and again at the commit that takes each.
-->

# Story 12.3: Member Module Shelf — Eligibility Filter + Scope Filter `[SURFACE]`

Status: done

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

Stories 12.1, 12.2, 12.5 and 12.5b built everything behind a partner offer: the offer record, the admin wizard, the sending of
a member's four details to a partner (`trust_sends`), and the partner's-own-page route (`partner_form`). **No member has ever
seen an offer.** This story builds the member's side, end to end:

1. **The shelf** — on the home screen, directly below the My Pool card: the offers that are open now and that this member is in
   the audience for (scope + eligibility, fail-closed), in the order the Pariwar's admins set, a page at a time.
2. **The `trust_sends` card** — a short form that shows the four details the Trust would send, the consent sentence, and one
   button. Submitting runs 12.5's seam exactly (seal → lead → consent → handoff).
3. **The `partner_form` card** — the Panel's own sentence (R5) first, then the partner's page in the phone's own browser via
   12.5b's opener, after a server re-check, plus 12.5b's per-offer counts.
4. **"Withdraw my interest"** — the member takes back a `trust_sends` interest; the transport then cancels a pending send.
5. **The member's data export** learns the lead section (12.1 C8 (b)).

The shelf filter is NOT an authorization (C9): every act re-checks on the server with the SAME predicate the list used. A
member whose account is frozen, whose death is reported, or who has left / been removed / been erased sees no offer and can act
on none (the server side of 12.4; 12.4 still owns the client's structural absence). Three questions are the Panel's (PQ1–PQ3)
and are built on the narrow side. **Merge ≠ go-live** ([[project_not_in_production_merge_is_not_golive]]): no offer reaches a
member until the shelf's own roster row (QE23), Row 54 (for `trust_sends`) and Row 55 (for `partner_form`) close.

## ⭐ Names at a glance

| Thing | Name (proposed — QE) |
|---|---|
| Domain (NEW files) | `packages/domain/src/marketplace/shelf.ts` (audience predicate, member context, shelf page, the C9 re-check, positions) · `marketplace/lead-form.ts` (the four details + digest) · `marketplace/interests.ts` (the member's interests, withdraw) — ⛔ any of it in `lead-handoff.ts` (partner-boundary fence rule (c), G16) |
| Pure predicate | `isMemberInModuleAudience(ctx, scopeFilter, eligibilityFilter): boolean` — the ONLY audience rule; list and re-check both call it (I2) |
| Re-check | `checkMemberMayUseOffer(db, client, { pariwarId, moduleId, memberId }) → { ok: true, module } \| { ok: false, refusal }` (branded ids; `client` because the standing reader needs one — G6) |
| Migration (NEW, ≥ `0227`) | `NNNN_marketplace-member-offers.sql` — `twt_service` SELECT on `marketplace_lead_handoffs` + `marketplace_partners` (QE18) and the table `marketplace_module_shelf_positions` (QE3 A) (`pariwar_id`, `module_id` PK, `position`, `set_by_actor_id`, `audit_id`, `updated_at`) |
| API (NEW module) | `apps/api/src/modules/modules-shelf/` (architecture's name) — member routes under `/api/v1/member/offers` |
| Member routes | `GET /offers` · `GET /offers/:moduleId/interest-form` · `POST /offers/:moduleId/interest` · `POST /offers/:moduleId/partner-page` · `POST /offers/counts` · `GET /offers/interests` · `POST /offers/interests/:moduleId/withdraw` |
| Lead id | derived on the server: `uuidV5(LEAD_ID_NAMESPACE, "<pariwarId>:<memberId>:<moduleId>:<Idempotency-Key>")` (a local helper — G8b) — never sent to or taken from the app |
| Error codes | `module.*` (the marketplace prefix — `module.not_found` precedent), held in a contracts constant `MEMBER_OFFERS_ERROR_CODES` (the `KNOWN_PEOPLE_ERROR_CODES` shape) |
| Admin route (NEW) | `PUT /api/v1/p/:pariwarId/modules/:moduleId/shelf-position` (`module.manage`) |
| Contracts (NEW) | `packages/contracts/src/member-offers/{dto,index}.ts` (`.strict()`, snake_case) |
| api-client | `createMemberOffersClient` + `apps/mobile/lib/offers-api.ts` |
| Mobile | `components/offer-shelf/` (`OfferShelf.tsx`, `OfferCard.tsx`, `useOfferQueries.ts`, `offers-cache.ts`) · route group `app/(offers)/` with a REAL path segment: `offer/[moduleId]/interest.tsx` (`/offer/:moduleId/interest`), `offer/[moduleId]/partner-page.tsx`, `offer-interests.tsx` (`/offer-interests`) — a group adds NO URL segment, so `(offers)/[moduleId]/…` would be a third root dynamic route (G19b) |
| Copy | namespace `marketplace` (exists — 12.5b) gains FLAT dotted keys `shelf.*`, `interestForm.*`, `interests.*`, `partnerPage.*` (G23); `partnerForm.notice` is UNCHANGED (R5) |
| Decisions | `-427`, `-429`, `-433`, `-483`, `-484` (Trustee), `-485`, `-486` (Trustee), `-489`, `-519` (Trustee), `-537` (Trustee — PQ1–PQ3 ruled) · this story's author-commit `-538` (QE1–QE26 answered) · Panel note `trustee-panel-routing-note-2026-12-01-12-3-member-offers.md` (RULED by `-537`) |
| Roster | NEW row ≥ 62 `module-shelf-live` (QE23) · dated lines on Row 54 (d) / (i), Row 55 |

## Story

As **Reena, a member looking at my home screen below My Pool**,
I want **to see only the partner offers that are open and meant for members like me, to show interest in one by agreeing to
send exactly the details I can see, or to go to the partner's own page knowing what happens there — and to take my interest
back**,
so that **I see relevant offers without noise, and nothing about me reaches a partner that I did not see and agree to.**

## 📜 Policy meaning (AI-10-1)

**This story introduces a predicate that decides which partner offers a member SEES and may act on.** A partner offer is not
a benefit the Trust owes (`-485`'s own policy-meaning line), so the predicate gates no Trust benefit — the note is written
anyway because it decides what a member is shown.

**In a member's terms:** *"You see a partner offer only while it is open, still has a place, and is meant for members of your
area and your membership standing; an offer where the Trust sends your details is shown only once your name is on record with
the Trust. You never see one, and cannot act on one, once your account is frozen, once your death has been reported to the
Trust (even after the claim is settled), or once you have left the Trust or been removed from it. You can show interest in each
offer once. You can take that interest back; that stops a sending that has not happened yet, and does not give you the place
back."*

The predicate's parts are each a ratified or author-committed meaning, not new policy: offerable = `-429` / C1; audience =
`-429`'s visibility bullets (in summary, our words: `members-all` is the whole Pariwar, zero clauses restrict nothing beyond
scope, values compare byte for byte, an empty or unknown audience reaches nobody); withdrawn / anonymized refused = C9; frozen =
12.4's overlay; death reported (also after settlement) = `-484` Q7 A and `-486` R4 A (Trustee-ratified); once per offer =
`-427` QE8. ⭐ ONE conjunct is NEW and the author's: a `trust_sends` offer is hidden from a member with no name on record
(QE25) — it only narrows (the form could not show the four details `-484` Q3 A requires), it is stated in the sentence above
so it is not invisible, and because it AMENDS `-427` QE9 (*"zero clauses means no restriction beyond scope"*) and `-429`'s
visibility meaning for that one route, the author-commit names both (Task 0.3). The withdrawal's "does not give you the place
back" is the author's (`-429` A7 edge 4) and was already TOLD to the Panel (12.5 note, Told 1 / Told 3 / Told 4); because
`-427` Consequence 3 said the inability lasts *"until a later story adds a re-register or withdraw path"*, the author-commit
AMENDS Consequence 3 BY NAME — the withdraw path this story adds does not restore registering again. A lead that fails or is
stopped for another reason stays `-519` T2's question.

**Checked against the Niyamavali:** 2026-12-01, grep of `niyamavali.md` and `niyamavali.hi.md` (main checkout, absolute path)
for partner / साझेदार / पार्टनर / offer / ऑफ़र / commission / कमीशन / marketing: **0 matches in both — SILENT**. Outside the
Niyamavali, two trust-deed drafts speak of partner arrangements (described in our own words — the files are private): one
draft's objects allow fees from partners on the condition that the arrangement is disclosed; the later objects draft names
partnerships without that condition; which draft governs is recorded nowhere (`-433` QE6 (A)). That is PQ1, routed, not decided
here.

## The rulings this story builds on (quoted, never paraphrased)

> **`2026-11-21-484`, Trustee-ratified (DR + KB):**
> - **Q1 C:** *"Both — each offer works one way or the other."* … *"The costs of A and of B, as put, ride with it."* (Option C's
>   own wording, *"As A for some offers and as B for others; the member sees which before going on."*, is the 12.5 note's and
>   `-485`'s, not `-484`'s text.) ⭐ Option A's description as put (the 12.5 note's "What changes for a person" column) is
>   carried by C (option A for some offers), and with it: *"Before agreeing, the member is told that the partner will handle
>   the details under the partner's own terms."*
>   ⇒ the `trust_sends` form MUST carry that line (`interestForm.partnerTerms`, PQ3). Counsel's Q10 (whether the notice may
>   say the partner handles the details under its own terms, and whether it may go further on misuse) and Q6 (withdrawing as
>   easy as agreeing; telling members plainly that taking the agreement back stops only a send that has not happened yet) bear
>   on its words — the counsel file is "WRITTEN, NOT yet sent" (Row 54 (b)).
> - **Q2 A:** *"Never per lead. The Trust may be paid only when a member takes up the partner's product, and the policy says so
>   in plain words."* — and recorded with it: whether each OFFER shows it *"stays deferred"*.
> - **Q3 A:** *"The four, for every partner. The member sees all four on the form before agreeing."*
> - **Q6 A:** *"The Trust tells the partner and asks it to delete — a duty written into the partner agreement, carried out by
>   staff."*
> - **Q7 A:** *"Stop from the moment the death is reported, and stay stopped after the claim is settled."*
> - **Not covered:** *"Q1 — the wording to members, including whether a notice may say the Trust is not responsible for
>   misuse"*; *"Q6 A — who on staff does it, how staff learn of a withdrawal after delivery, and the clause's words"*.

> **`2026-11-22-486`, Trustee-ratified (DR + KB):** **R4 A** — *"Hidden from the moment the death is reported, and still hidden
> after the claim is settled."* **R5** — the member sees only *"You are being directed to [partner]'s page, where [partner] may
> ask for your contact information."* Not covered: *"R5 — the Hindi text (tone review); the `trust_sends` route's wording (12.3,
> `-484` Q3 A)."* ⭐ The Hindi of R5 EXISTS and was accepted by BigDev through tone review on 2026-11-22 (`partnerForm.notice`,
> `docs/tone-review-checklist.md`) — ⛔ reworded here.

> **The 12.5 routing note's two promises to the Panel** (`trustee-panel-routing-note-2026-11-21-12-5-partner-lead-data.md`,
> ruled by `-484`; that it was SENT is inferred from the relayed ruling — `-484` records that BigDev's words on sending it are
> not recorded):
> - Q2: *"whether a member is **shown** that the Trust earns from an offer — is not asked here. It comes to you when the offers
>   themselves are first shown to members."*
> - Told 8: *"Whether a member is told that their interest was stopped or could not be delivered is not decided. It is built
>   with the screen that shows the offers, and it will come to you then."*
> ⇒ **This story is "then".** PQ1 and PQ2 are owed by promise, not by choice.

> **Author-commits that bind (each quoted at its source; ⛔ re-read here):** `-427` QE7 (*"12.3's shelf must treat 0 places as
> not offerable"*), QE8 (one place per member per module), Consequence 3 (*"A member who registered interest and wants to
> register again … cannot, until a later story adds a re-register or withdraw path."* — a recorded COST that expected a later
> withdraw path; this story builds the withdraw, ⛔ a re-register — the lost place is TOLD, never asked (§0)); `-429` C9 + the visibility meanings;
> `-433` QE6 (A) (the commission re-trigger — *"Story 12.3's create-story (the first time a member sees an offer)"*), QE8 (logo),
> QE21 (RVD2); `-483` QE18 (the seam), its §0 (9)/(10) and Not covered (*"the consent copy and the member's withdraw-my-interest
> act (12.3); whether a member is told that a lead was stopped or failed (12.3's §0)"*); `-485` items 1, 7; `-489` QE14 (one
> key, *"⛔ second sentence"*), QE18 (not built: *"the member shelf, card, C9 re-check route and count emitters (12.3)"*).

> **`-519`, Trustee-ratified (the ADR sign-off note):** ADR-0046's two member-owed questions *"stay ⛔ ruled"*, promised to the
> Panel at the first partner agreement (T2). The first (a lead that fails for good still uses up the member's one registration,
> `-427` Consequence 3) stays `-519` T2's — owed to the Panel at the first partner agreement, NOT told or asked here; this
> story builds no re-register and changes nothing about it. The second (*"a partner may receive the same details more than
> once"*) is NOT this story's either. Both get a dated line only (Task 0.4).

### Why now (the triggers that fire at this create-story)

| Item | Trigger text (its source) | State 2026-12-01 |
|---|---|---|
| Commission disclosure | `-433` QE6 (A): *"whichever comes first: OQ-4 answered …; the first PRODUCTION publish …; Story 12.3's create-story"* | OQ-4 open; nothing in production ⇒ **fires now** ⇒ PQ1 |
| Told a lead stopped / failed | `-483` Not covered; 12.5 K-1; the note's Told 8 | **fires now** ⇒ PQ2 |
| `trust_sends` wording | `-484` Not covered (Q1 wording); `-486` Not covered (R5 → *"12.3"*); Row 54 (d) *"consent copy approved"* | **fires now** ⇒ PQ3 |
| How staff learn of a withdrawal after delivery | `-484` Not covered (Q6 A); K-13 trigger *"… or Story 12.3's create-story"* | fires ⇒ QE16 (ASK) |
| RVD2 | `-433` QE21: *"the first lead caller (12.3 / 12.5)"* | fires ⇒ QE10 |
| Partner logo | `-433` QE8: *"carried to 12.3's create-story"* | fires ⇒ QE19 |
| RD5 admin copy | 12.2 RD5: *"… or 12.3's create-story, whichever comes first"* | fires ⇒ QE20 |
| R5 "owed to the Panel" (`epics.md` 12.3 K-12 note) | stale: `-486` R5 ruled it | dated line at Task 0.4 |
| Where commission data is stored (`deferred-work.md` 12.1 "`commission_terms` has no home"; `-433` (A1) moved it to QE6's re-trigger) | *"… OR Story 12.3's create-story … Then route it to the Panel from the template"* | **fires now** ⇒ carried INSIDE PQ1 (storage follows disclosure); dated line Task 0.4 |
| 12.2's "The commission-disclosure question" item | same trigger | ⇒ PQ1; dated line |
| KB-8 (`trust_sends` counts) | *"Story 12.3 or a partner asks for card figures on a sending offer"* | fires; stays NOT built (KC-8); dated line |
| The external-URL CTA item (12.1) | *"Trigger: Story 12.3's shelf"* | fires; the CTA is `partner_form` via R5 + 12.5b's opener (QE11, QE14); dated line |
| RVD1 | *"… or 12.3's load test"* | no load test in this story; dated line keeps the trigger |
| `resolveMemberGeoNode`'s standing re-trigger (`member-geo/index.ts` header, `-103` D1): *"The first authorization or routing consumer … requires reassessment"* | QE4 refuses acts on the member's geo | evaluated — **does NOT fire** (`-538` item 2; QE26) |

### §0 — whose decision is each edge (`trustee-panel-routing-note-TEMPLATE.md` §0)

| Edge | Whose | Why |
|---|---|---|
| **PQ1 — is a member shown, on or with an offer, that the Trust may earn from it?** | ⭐ **Panel** — RULED `-537` Q1 A | what the Trust DISCLOSES to a member; `-433` §0 (4) *"IS the Panel's"*; one deed draft conditions partner fees on disclosure, the later one does not (Policy meaning); promised (Q2) |
| **PQ2 — is a member told that their interest was stopped, could not be delivered, or was sent; and does their data download say so?** | ⭐ **Panel** — RULED `-537` Q2 A | whether a person is told ([[feedback_told_line_must_not_carry_panel_choice]] shape 2); what a member's data download contains has gone to the Panel before (`-508` Q3, `-531` Q5); promised (Told 8). One rule for the app AND the download ([[feedback_withholding_must_be_uniform]]) |
| That a WITHDRAWAL (the member's own act) does not give the place back and allows no second interest | author — TOLD, never asked | `-427` QE8; `-429` A7 (*"stays the author's call … a lead is ⛔ a benefit"*, edge 4); already Told 1 / Told 3 / Told 4 in the 12.5 note (its sending inferred from `-484`). The note repeats it as a told line. It AMENDS `-427` Consequence 3 BY NAME (*"cannot, until a later story adds a re-register or withdraw path"*): the withdraw path this story adds does NOT restore registering again. A lead that FAILS or is STOPPED for any other reason is `-519` T2's promised question, not this line. A re-register path would be new build AND reopen `-484` Q7 C (*"C when a way to register again exists"*) |
| **PQ3 — the `trust_sends` form's words (consent sentence, the partner's-terms line, what a withdrawal says)** | ⭐ **Panel** — RULED `-537` Q3 A | the words the Trust says to a member before their details leave — a consent basis; `-484` Not covered names *"the wording to members"* and `-486` Not covered names *"the `trust_sends` route's wording (12.3 …)"*; the Panel rewrote R5's draft itself. (Row 54 (d)'s owner is Stories 12.3 / 12.4 — the row needs the copy approved, it does not make it the Panel's) |
| Audience predicate, offerable rule, fail-closed (QE1, QE2) | author | carries out `-429` / C1 / C9 meanings verbatim; narrows only |
| Server-side refusal for frozen / death-reported / gone members (QE6) | author | narrow side of Q7 A / R4 A (ratified) + C9; 12.4 owns the client absence |
| Uniform 404 for every "you may not use this offer" reason (QE7) | author | [[feedback_withholding_must_be_uniform]]; tells less, never more |
| Ordering — curated positions (QE3) | author — ANSWERED `-538`: A | the AC names it; a mutable table (C12) + an admin control is scope BigDev confirms. ⚠ The AC says *"partner-trustee-curated"*; `module.manage` is held by `pariwar_admin`, NOT `trustee_panel` / `state_trustee` (`-433` QE2) — a variance the author-commit records |
| Four details read on the server, shown, digest-checked, sealed (QE8) | author | carries out Q3 A; the member sees exactly what is sealed |
| Preferred language when the member never chose one (QE9) | author | the member CHOOSES it on the form (narrow — ⛔ a default the Trust picks for them); Q3 A holds |
| Hide `trust_sends` offers from a member with no name on record (QE25) | author | narrows only (an offer is not something the Trust owes — `-429` A7); stated in the Policy-meaning sentence; AMENDS `-427` QE9 / `-429`'s visibility meaning BY NAME in the author-commit |
| `resolveMemberGeoNode` re-trigger evaluation (QE26) | author | engineering classification, recorded in the file and the author-commit (the 6.17 / 10.15 precedent) |
| Variances from architecture §3.2 (`has_more`) and §4.5 (cold-start order) | author | engineering; recorded in the author-commit (QE2, QE24) |
| Server-minted, deterministic lead id (QE5) | author | engineering; closes the 0193 cross-tenant collision note |
| RVD2 — no outer retry (QE10) | author | engineering |
| Visit + count routes, log level (QE11, QE13) | author | keeps R2 C's 90 days true in logs (KB-2) |
| Counts emitted from the client, batched (QE12) | author — ANSWERED `-538`: A | engineering + R2W2 lock cost |
| The notice is a step, not a line (QE14) | author | Q1 C *"sees which before going on"*; R5 shown alone; friction declaration |
| What the card / status shows (QE15) | RULED `-537` Q2 A | the dates the interest was shown / withdrawn, nothing about delivery |
| How staff learn of a withdrawal after delivery (QE16) | author — ANSWERED `-538`: A | building the signal is the author's; WHO on staff acts is `-484` *"not covered"* — NOT routed now (`-538`; BigDev did not answer that half — the recommendation was recorded) |
| Withdraw = revoke this lead's consent rows (QE17) | author (mechanism) | `-483` QE18; the transport already cancels on revocation. Its cost (the place is not given back, no re-register) is the author's and TOLD (row above) |
| Data export lead section — the narrow side (QE18) | author (narrow side of PQ2) | offer, partner, shown / withdrawn dates; whether the details were SENT is PQ2 (iii), ⛔ built until ruled |
| Logo deferred (QE19); RD5 copy unchanged (QE20) | author | — |
| Feature flag (QE21) | author — ANSWERED `-538`: A (no flag) | a new flag is a capability-bar entry (`governance_boundary.yaml`) |
| Placement below My Pool, not a tab (QE22) | author | FR-65 + the epic; the UX spec's bottom-bar line is the variance, recorded |
| The shelf's own go-live row (QE23) | author | decision-authored row, like Rows 54 / 55 |

## FOUND FACTS (G) — derived at `49c79179`, 2026-12-01 (re-verify each by function at Task 0.1)

- **G1 — nothing evaluates an audience, and nothing lists offers for a member.** `grep -rniE "isOfferable|offerable|matchesScope|
  listOfferable|shelf"` over domain / api / jobs / contracts finds only comments saying it is 12.3's. `filters.ts` (header)
  states the meanings to evaluate (G2). `read.ts` (header): `getModule` / `listModulesForPariwar` / `pageModulesForPariwar` are
  ADMIN shapes (they carry `lead_handoff_url`, the secret name, `audit_id`) — the shelf read must field-pick (C9, RV9).
- **G2 — the filter grammars.** `ScopeFilterV1Schema` = `{version:1, scope:'members-all'}` | `{version:1, scope:'state'|'district',
  values: string[]}` (1–200 unique, 1–120 chars, ⛔ trimmed, ⛔ case-folded). `EligibilityFilterV1Schema` = `{version:1,
  clauses: ≤ 8, each kind once}`; the only clause kind is `{kind:'member_state_in', states}` over `ELIGIBILITY_MEMBER_STATES`
  (every lifecycle state except `withdrawn`, `anonymized`). `role` / `cohort` / `age_band` do not exist (refused at write).
- **G3 — the house shape for an audience predicate exists.** `banners/audience.ts` `isMemberInBannerAudience(scope, scopeValue,
  memberGeo: MemberGeoNode | null, logger)` — pure, synchronous, fail-closed; the member's geo resolved ONCE per request and
  injected; `state` denies on any typed absence; byte-identical compare. `surveys/audience.ts` is the second precedent.
- **G4 — member geo.** `resolveMemberGeoNode(db, pariwarId, memberId, tree, now)` (`member-geo/resolve.ts`) with the tree from
  `geoTree.loadGeoTree(db, pariwarId, at)`; returns `MemberGeoNode` with `state` / `district` as `{available:true, value}` |
  `{available:false, reason}` (`no-posting-row | no-tree-published | node-not-in-tree | no-ancestor-at-dimension |
  no-member-attribute`). No tree ⇒ district-only; no posting ⇒ no geo ⇒ *"in no audience, fail-closed, never 'in all'"* (1.19).
- **G5 — member state is a REPLAY, with a permissive default.** `getCurrentMemberState(db, memberId)` returns `pending-kyc` for
  an empty stream ⇒ run `memberExists(db, pariwarId, memberId)` first. `members.state` is a projected cache. Frozen, death,
  terminated are OVERLAYS, not states.
- **G6 — the shared standing reader exists.** `readMemberStandingP2toP5(db, client, pariwarId, memberId, { fieldsGone })`
  (exported from `lead-handoff.ts`) → `'member_erased' | 'member_withdrawn' | 'member_terminated' | 'account_frozen' |
  'death_reported' | null`, in that order (replayed `anonymized` → withdrawn → moderation `terminated` →
  `listAccountFrozenMemberIds` at `clock_timestamp()` → `isDeathReportStanding`). Its caller must run `memberExists` (P0) first.
  It needs a pg `client` AS WELL AS `Db` (it runs `SELECT clock_timestamp()`) ⇒ every 12.3 function that calls it takes
  `(db, client, …)` — the `readLeadHandoffPredicates(db, client, …)` shape — with branded `PariwarId` / `MemberId`.
  `fieldsGone` means "this lead's sealed ciphertext is NULL" and applies to leads only; `openPartnerFormVisit` passes `false`.
  `openPartnerFormVisit` and the 12.5 sweep both use it — ⭐ the shelf CALLS it, never copies it (one rule, three readers).
- **G7 — no auto-archive exists.** 12.6 is backlog; `archiveModule` is called only by the admin handler. An expired offer stays
  `active` ⇒ the shelf must apply `now() ∈ [valid_from, valid_until)` itself (C1). 12.2's sweep activates `scheduled` → `active`
  every 5 minutes.
- **G8 — the lead commands.** `checkModuleLeadAllowed(db, {pariwarId, moduleId, memberId, leadId})` → `{ok:true, replayed}` |
  `{ok:false, refusal}`; order `not_found → partner_form_route → (replay) → not_active → outside_window → slots_exhausted →
  duplicate_lead → already_submitted`; read-only, no lock; *"necessary, not sufficient"*. `submitModuleLead(client,
  {pariwarId, moduleId, leadId, memberId, auditId, actor:'member', actorId: memberId})` — `ModuleProjectorInputError` unless
  `actorId === memberId`; `SAVEPOINT module_lead_append`, `FOR UPDATE`, retries `ModuleStreamConcurrencyError` up to
  `MAX_LEAD_APPEND_ATTEMPTS = 3` under one `auditId`; replay → `{replayed:true, …}` writes nothing. READ COMMITTED required
  (REPEATABLE READ / SERIALIZABLE give an untyped 40001). A first write returns `{ eventId, eventVersion, fromState,
  state, replayed: false, slotsRemainingAfter }`; a replay returns `{ replayed: true, leadId, eventVersion, slotsRemainingAfter
  }` — NO timestamp either way. ⚠ The pre-check reads only THIS module's stream; a lead id already used on ANOTHER module passes it and then
  throws `ModuleLeadDuplicateError` on the GLOBAL `module_lead_id_uq` at append (`project.ts`) — so a derived id MUST include the
  module (QE5). ⚠ With a throw-away id, `decideLead` answers a member who already showed interest with `already_submitted`
  while the offer is active, in window and has places; with `slots_exhausted` if they took the last place (that check comes
  first); with `not_active` / `outside_window` once it ended.
- **G8b — the lead id must NOT be client-chosen.** `0193_marketplace-modules.sql` (`module_lead_id_uq`, a GLOBAL unique index):
  *"⭐ RE-EXAMINE if Story 12.3 lets a CLIENT choose the lead_id: a reused id would then be a cross-tenant collision oracle —
  derive it server-side, or key (pariwar_id, lead_id)"* (same note in `marketplace/errors.ts`). 12.2 QE13 mints ids on the
  server inside the idempotency claim (`marketplace/handlers.ts` header). ⚠ There is NO `uuid` dependency in the repo; the house
  precedent is a hand-written `uuidV5` (`apps/api/src/modules/data-protection/handlers.ts`, `apps/jobs/src/scheduler/
  claim-correction-reminders.ts`, `moderation-notify.ts`) — copy it into `modules-shelf`, add no dependency.
  ⚠ `createKeyedStore` does NO request fingerprinting: a key reused on another module returns the first module's stored result
  unless the module is IN the key.
- **G9 — the seam (12.5 QE18 as amended by `-489`).** (1) `sealLeadMemberFields(pool, {kms, kekRef}, {pariwarId, moduleId,
  leadId, fields})` OUTSIDE any transaction — it opens its own short scoped read of `lead_route` that commits before KMS; refuses
  `partner_form` (`ModuleLeadRouteRefusedError(…,'seal')`); validates `leadMemberFieldsInputSchema` (`.strict()`: `full_name`
  1–120 never trimmed, `mobile` → `+91…` or refused, `district: string | null`, `preferred_language: 'hi' | 'en'`). (2) In ONE
  READ COMMITTED transaction: `submitModuleLead` FIRST; on `{replayed:true}` write NOTHING more; otherwise
  `consent.recordConsent(db, {pariwarId, subjectId: memberId, consentType: 'module_lead_handoff', consentArtifactRef: leadId,
  grantedViaActor: 'member_self', consentPayload, auditId})`, then `recordLeadHandoff(client, {pariwarId, leadId, moduleId,
  memberId, consentId, sealedFields, auditId})` with the `auditId` of a `module.lead_handoff_recorded` intent line (that action
  string has NO user yet). K-1 (`deferred-work.md`): *"12.3 passes the module of the lead it just wrote, in that same
  transaction, and pins it in its tests."* `recordLeadHandoff` returns `void`. No audit-action registry exists (`writeAuditEntry`
  only checks `/^[a-z0-9_]+(\.[a-z0-9_]+)+$/`, ≤ 128 chars) ⇒ the three action strings need no registration.
  `recordConsent(db: Db, …)` does no zod validation; `ConsentPayload` has `checkboxTextShown` / `copyVersion` + an index
  signature; it returns the row incl. `grantedAt` (= the handoff's `created_at` — both `now()` in one transaction).
- **G10 — the partner-form functions (12.5b).** `openPartnerFormVisit(client, {pariwarId, moduleId, memberId}) → {visitId,
  partnerFormUrl}` (savepoint; one visit row + one `went_to_partner`; URL byte for byte; ⛔ audit, ⛔ event, ⛔ log; refusals
  `PartnerFormVisitRefusedError` — `not_found | not_partner_form | not_active | outside_window | member_not_in_pariwar |
  member_erased | member_withdrawn | member_terminated | account_frozen | death_reported`). It does NOT check scope or
  eligibility — that is 12.3's. `countPartnerFormEvent(client, {pariwarId, moduleId, kind: 'card_shown' | 'card_opened' |
  'came_back'})` — no member argument, IST day from the DB, ⛔ audit; throws `ModuleNotPartnerFormError` for `trust_sends`,
  `RangeError` for `went_to_partner`; does NOT check the offer is active. R2W2: each bump holds a row lock to the caller's
  commit; two kinds bumped in opposite order in one transaction can deadlock.
- **G11 — no member reads its own leads.** No `list*Member*Lead*` function exists. `marketplace_lead_handoffs` has index
  `(pariwar_id, member_id)` and one row per `trust_sends` lead (written in the SAME transaction as `module.lead_submitted`).
  `getLeadHandoffStatus(q, {pariwarId, memberId, leadId})` → `'pending_retry' | 'delivered' | 'failed_delivery' | 'cancelled'
  | null`, keyed by the member (another member's lead reads null); it never returns `partner_reference`. ⚠ No MEMBER-keyed read
  returns a handoff row's `created_at` (the sweep's `claimDueLeadHandoff` reads it as the envelope's `submitted_at`) ⇒ `shown_at`
  needs a NEW single-lead read (Task 3), OUTSIDE `lead-handoff.ts` (fence (c)) and never naming `partner_reference` (fence (b)).
- **G12 — withdraw needs no transport change.** The 12.5 sweep's waiting pass (`runWaitingPass` in
  `apps/jobs/src/scheduler/module-lead-handoff.ts` → `readLeadHandoffPredicates` P1 → `cancelWaitingLeadHandoff`; a 10 s
  TIME budget per tick, `LEAD_HANDOFF_WAITING_BUDGET_MS`, in pages of 50) re-reads consent for every `due` row and cancels with `consent_revoked` (`-487` item 2, `-488` item 1); S6
  re-checks before every attempt. `revokeConsent`'s `reason` is a free string (no CHECK, nothing to mint) — but it is
  MEMBER-VISIBLE: the export's `consent_records.json` carries `revocationReason` and `consentArtifactRef` (the lead id). `consent.revokeConsent(db, {pariwarId, consentId, reason,
  revokedAuditId?})` (throws `ConsentStateError` if already revoked); `listConsentsForArtifact(db, pariwarId, subjectId,
  consentType, artifactRef, {limit})` (includes revoked rows). ⚠ `revokeOpenConsentsOfType` is PER SUBJECT — it would revoke
  every lead of the member at once; do NOT use it.
- **G13 — the four details' sources.** Name: `member_kyc_profiles.name_ciphertext` (Tier-1; `encryption.decryptKycField`).
  Mobile: `member_identities.mobile_ciphertext` (Tier-1; `decryptMobile`). District: newest `member_postings.district`.
  Language: `members.preferred_locale` (`'hi' | 'en'`, **NULL until the member chooses**). Every Tier-1 encrypt / decrypt fires
  `kms.auditHook` → the global audit chain (`createKmsAuditHook`), so the form read (2 decrypts) and the seal (1 encrypt) are
  audited implicitly; `member-pool/handlers.ts` documents that cost. ⚠ A `pending-kyc` member may have NO
  `member_kyc_profiles` row ⇒ no name ⇒ the seal (`full_name` required) cannot run — and a `members-all` offer with zero clauses
  admits `pending-kyc` (QE25). `consent_records.ts` `ConsentPayload` documents `checkboxTextShown` (*"The exact checkbox/consent
  text shown"*) and `copyVersion` — the house record of WHAT was agreed.
- **G14 — API substrate.** `requireMemberSession(deps)` (preHandler; sets `requestContext.actorId` / `.pariwarId`; tagged for
  `login-wall.spec.ts`). Template: `apps/api/src/modules/known-people/` — `openScopeTx` per step (`BEGIN; SET LOCAL ROLE twt_app;
  SET LOCAL app.pariwar_id`; READ COMMITTED), rate limit `{max, timeWindow:'1 minute', keyGenerator: perMemberKey,
  hook:'preHandler'}`, `idempotency.createKeyedStore(deps.pool)` with the `Idempotency-Key` header, key
  `<feature>.<route>:<pariwar>:<member>:<key>`, eligibility checked BEFORE the claim. `withCompensatingAudit(servicePool,
  {auditIntent, mutate: ({auditId}) => …})` writes the intent on its own transaction, `<action>_rolled_back` on a throw.
- **G15 — Fastify `info` request lines carry `req.url`.** Precedent: `claims.peer-request.member.routes.ts` sets route
  `logLevel: 'warn'` so the URL reaches no log line (PM21 (e)). A path `/offers/:moduleId/partner-page` with the member in the
  session is exactly the member↔offer pairing R2 C limits to 90 days (KB-2). ⚠ And error lines: `middleware/error-mapping/
  index.ts` logs the WHOLE `err` on a 500; a `DrizzleQueryError` carries the query PARAMETERS (`checkModuleLeadAllowed` binds
  `moduleId` and `memberId`) ⇒ one 500 would log the pair. ⚠ Test servers log nothing unless built with `buildServer(deps, {
  logStream })` (`server.ts`) — a log assertion without that and a positive control cannot fail.
- **G15b — forced pagination.** `apps/api/tests/integration/forced-pagination.spec.ts` reads the live `app.swagger()` and judges
  only GETs whose DECLARED 200 schema is an array or `{ items: array }` — a route with no declared response schema is invisible
  to it. So each list route declares its 200 schema AND a `limit` query param with a `maximum`.
- **G16 — the fences.** `apps/api/tests/integration/partner-boundary.spec.ts`: every body-accepting route whose URL matches
  `/partner|lead-outcome|module-lead|/leads?…/` must carry the member or admin guard (`/partner-page` matches). 
  `scripts/partner-boundary-invariant`: (b) `partner_reference` in 4 files only; (c) `lead-handoff.ts` imports exactly 7 reads
  and writes only `marketplace_lead_handoffs` — new 12.3 code in that file trips it. `scripts/access-wrapper-invariants/check.ts`
  `MARKETPLACE_ROOTS = ['apps/api/src/modules/marketplace', 'packages/domain/src/marketplace']` — a new API dir is NOT scanned
  until added; the house precedent for a new dir is its OWN constant (see the `FIELD_WORKER_ROOTS` comment), not an edit of
  `MARKETPLACE_ROOTS`. ⚠ That scan only flags direct `writeAuditEntry` calls — a new root proves that absence and nothing more.
  `scripts/domain-accessor-invariants`: every dynamic `.limit()` needs `clampLimit`. `no-audit-wrapper-in-domain`
  (12.2 I11): no file under `packages/domain/src/marketplace/` calls `withCompensatingAudit`.
- **G17 — tables.** `marketplace_modules` (index `marketplace_modules_pariwar_state_idx (pariwar_id, current_state)` — commented
  *"12.3's active-module shelf scan"*; FORCE RLS; `twt_app` SELECT/INSERT/UPDATE). `marketplace_partners` — `display_name_en` /
  `display_name_hi`, **no logo column**. `branding_bundle` lives on the module and is all-null (12.2). **No rank / curation table
  exists** (C12: *"a curated rank goes in its own table"*). A `partner_form` offer has a NULL capacity (CHECK
  `marketplace_modules_route_columns`). ⚠ GRANTS: `marketplace_lead_handoffs` is granted to `twt_app` ONLY (`0215`; its header
  defers the jobs grant to Row 54 (g), open); `marketplace_partners` likewise (`0195`). Policies live in
  `packages/domain/src/policies/*-rls.ts` (`drizzle.config.ts` schema glob; precedent `marketplace-partner-form-counts-rls.ts`).
- **G18 — the export.** `data-export/assemble.ts` `profile.json` already has `partnerOfferVisits` (12.5b) and
  `consent_records.json` already lists every consent row (so `module_lead_handoff` consents appear with their artifact ref).
  There is NO lead section. The jobs export strict-parses every section (`SECTION_SCHEMAS`) ⇒ an `assemble.ts` key without its
  contract field breaks every member's export ([[project_data_export_sections_strict_parsed]]). ⚠⚠ The export runs on the JOBS
  pool (`apps/jobs/src/data-export.ts`, `withPariwarScope(deps.pool, …)`), whose production login holds only `twt_service`
  (roster Row 26) ⇒ a read of `marketplace_lead_handoffs` / `marketplace_partners` there is a PERMISSION ERROR in production
  while superuser CI stays green. Precedent: `0217` granted `twt_service` SELECT in its own migration + a Row 26 dated line.
- **G19 — mobile home.** `app/(tabs)/index.tsx` (`YogdaanTab`): a `ScrollView` → `YStack`; `<ActiveContributionCard />` (the My
  Pool card) first, then 24 entries. `ViewContributorsEntry` and `SahyogVivranEntry` show / hide in LOCK-STEP with the card;
  `PeerRequestEntry`'s comment: *"BELOW the My Pool card and its lock-step siblings (second-pass review S31)"*. Then the Trust's
  own requests and notices (peer, known people, nominee link, prompt cards, announcement channels, identity check), the status
  widgets (lock-in, joining fee, renewal), then the settings-style entries (`LifeEventsEntry` … `WithdrawalEntry`).
  `<RenewalStatusWidget />` is IMMEDIATELY before `<LifeEventsEntry />`. A FlatList cannot nest in it — the house "Show more"
  is `app/(life-events)/posting.tsx` (`useInfiniteQuery`, `hasNextPage`, the page-2 error in the button's place);
  `PeerRequestList.tsx` is a plain stack capped at five, NOT a "Show more". `sahyog-vivran-entry.test.ts` pins a mount on this
  file (comments stripped, one `indexOf` neighbour). ⚠ `joining-fee-home-card.test.ts` does NOT strip comments and requires
  `<RenewalStatusWidget />` EXACTLY ONCE — a JSX comment quoting that tag fails it; it is also the better template for a
  both-neighbours pin.
- **G19b — mobile routes.** A route group adds NO URL segment: `(g)/[x].tsx` is `/:x`. `tests/unit/app-link-route-map.test.ts`
  pins exactly two root dynamic routes (`(helpdesk)/[ticketId]`, `(polls)/[surveyId]` — *"no third root catch-all"*), but its
  regex only checks ONE-segment URLs, so `(offers)/[moduleId]/interest.tsx` (`/:moduleId/interest`) would slip past it while
  breaking its intent. The house fix is a real segment (`(contribution)/note/[id].tsx`). Groups are listed explicitly in
  `app/_layout.tsx` (`headerShown: false`), each with its own `_layout.tsx` `<Stack />` (the `(peer-request)` pattern).
- **G20 — mobile data.** Query defaults: `staleTime` 1 h, `gcTime` 7 d, persisted to MMKV; **`gcTime: 0` is the never-persist
  marker** (`peer-request-cache.ts` `shouldDehydrateQuery`; mutations `meta.persist !== false`). Template:
  `components/nominee-links/useNomineeLinkQueries.ts` + `nominee-links-cache.ts` (versioned keys `[feature,'v1',pariwarId,
  memberId,…]`, `{gcTime:0, staleTime:0}`, refusal kept as data, `clear…Cache(client)` called at the FOUR account-change sites
  in `lib/session-context.tsx`: terminated handler, rejected refresh, `signIn`, `signOut` — `clearNomineeLinksCache` appears at
  all four). `Idempotency-Key` travels as a header
  (`newIdempotencyKey()`; one key per press, reused on retry). `lib/with-timeout.ts` (`CALL_TIMEOUT_MS = 15_000`,
  `CallTimeoutError` — a timeout is an UNKNOWN outcome, [[feedback_timeout_is_unknown_outcome_not_failure]]) is the WRITE-side
  helper; reads are bounded by `withReadTimeout` (`components/known-people/useKnownPeopleQueries`) because the API client has no
  transport timeout. House mutations set `networkMode: 'always'`; hooks are `enabled` only once `pariwarId` and `memberId` are
  strings. The known-people client returns camelCase `nextCursor`; this story's contracts are snake_case `next_cursor` —
  `getNextPageParam` reads the right one. Dates: the house sends an IST date string and shows DD-MM-YYYY
  (`PeerRequestList` `askedOn.split('-').reverse().join('-')`); the microcopy gate flags `toLocaleString('hi…')`,
  `Intl.NumberFormat('hi…')` and Devanagari digits in scanned files. `came_back` precedent: `app/(signup)/whatsapp.tsx` — counts
  a return only after a real `background` (an iOS `inactive` blip does not count).
- **G21 — nothing on the client knows "frozen".** No overlay read anywhere in `apps/mobile`; each widget hides on its own server
  answer. So 12.3's server refusal is what keeps data off a frozen member's phone until 12.4 adds the client's structural absence.
- **G22 — 12.5b's mobile pieces.** `lib/partner-form-link.ts` `openPartnerForm(url): Promise<'opened' | 'failed'>` (`Linking.openURL`
  once; ⛔ `canOpenURL`). Its fence (`tests/unit/partner-form-link.test.ts`) reads ONLY that one file — it does not reach any new
  offer file, so AC11's offer-file fence is NEW (copy its forbidden list: `expo-web-browser`, `react-native-webview`,
  `WebBrowser`, `WebView`, `canOpenURL`). `lib/marketplace-i18n.ts` `useMarketplaceT()` (returns a fresh closure —
  [[project_uset_fresh_closure_memo_trap]]). `partnerForm.notice` en/hi with a single-brace `{partner}` token; the `$comment`
  says it is the Panel's text verbatim. `expo-web-browser` is a dependency (`(signup)/kyc.tsx`) — the wrong opener is one import
  away.
- **G23 — copy gates.** `t()` THROWS on a missing key / param (single braces). Catalog keys are FLAT dotted strings looked up as
  `catalog[key]` (`packages/i18n/src/resolver.ts`) — write `"shelf.heading"`, never nested objects. Comments are
  `"$comment.<prefix>"` keys (the existing `$comment.partnerForm`); the parity script does not skip them, so each new
  `$comment.*` must also be in `hi/marketplace.json` (mirrored in English). `marketplace.json` is in `microcopy.yaml`
  `copy_globs`, and the scan reads WHOLE lines — `$comment` text included — so a comment saying "death report" or "the user"
  fails ("reported" / "reports" do not match `\breport\b`). Mobile SOURCE files are scanned only when listed in `code_globs`
  (by name or per-directory wildcard, e.g. `components/peer-request/*.tsx`; brackets / parentheses are escaped literally). Banned
  in member copy: customer, donor, user, Late Teacher; everywhere: passbook, receipt, invoice, report. The scarcity rule's
  regex is `only\s+\d+\s+days?\s+left` — "only N places left" passes the regex and is held by tone review alone; do not write it.
  ⚠ COLOUR LITERALS ARE GATED: `magic_number.flag_color_literals: true` runs `checkMagicNumberColors` on every `code_globs`
  file, comments included (`#363` — a PR number — matches the 3-char hex pattern). Offer files use Tamagui tokens (`$red10`,
  `$color`, `$colorPress`), never a hex / rgb / hsl. `catalog-registration.test.ts` only checks a domain FILE is registered
  (marketplace already is) — it proves nothing about new keys; the real-`t()` template is
  `apps/mobile/tests/unit/marketplace-notice-copy.test.ts`.
- **G24 — no marketplace flag.** `feature-flags/registry.ts` `FLAG_DEFAULTS` holds 7 flags; every key must have a matching
  `allow` entry in `governance_boundary.yaml` (a CI leg) AND bumps its `count: 7` (the check compares it) — a new flag widens a
  governance-tracked bar.
- **G25 — the planning text.** FR-65: *"Members see their eligible-modules shelf on the home screen below My Pool. Each shelf
  entry is a card → details → CTA (external partner URL or in-app form)."* Architecture §3.2: cursor pagination
  (`cursor`, `limit`, `next_cursor`, `has_more`; cursor bound to tenant, resource, ordering key and expiry) — the house member
  and admin lists return no `has_more` (`next_cursor: null` is the end); variance recorded (QE2). §4.5 cold start: the FR-12A
  status read first, *"other queries (… Module Shelf …) queue behind"* — `apps/mobile` has NO sequencing mechanism to reuse;
  variance recorded (QE24). §3.7 (*"lead status … visible to the member in the
  Module Shelf entry"*) applies to `trust_sends` only (K-12) and is subject to PQ2. UX spec: *"partner colors are NOT applied to
  card backgrounds, CTAs, or surrounding chrome"*; *"no urgency theater"*; Hindi-first; ≥ 44 pt targets; 360 px floor. ⚠ The UX
  spec's bottom-bar line (*"Home / My Pool / Module Shelf / Sahyog / Contact"*) makes the shelf a TAB — it conflicts with FR-65
  and the epic (QE22). SM-C3: *"A high CTR on inappropriate-fit modules is worse than a low CTR on well-targeted ones."*
- **G26 — the four statuses with no member.** `active`, `pending-valid`, `active-in-grace`, `lapsed-unpaid` have no member until
  `member.lock_in_expired` has a producer (row `3-14`, backlog; no emitter in code). An offer whose eligibility names only those
  states reaches nobody today — correct, not a bug (12.2). Same for an orphaned scope value or a retired district spelling.
- **G27 — the geo re-trigger.** `packages/domain/src/member-geo/index.ts` (header): *"The first authorization or routing consumer
  of `resolveMemberGeoNode` requires reassessment."* (`-103` D1). Two evaluations are kept there as bullets: 6.17 (did not
  fire) and 10.15 (did not fire — a member-attribution read that answers *"which audience is …"* is not an authorization
  decision). 12.3 consumes it twice: the shelf list (as 10.15 did) AND QE4's re-check, which REFUSES acts (submit, the partner
  URL, counts) on the member's geo — so it must be evaluated, not assumed (QE26).

## ⚖️ Build decisions QE1–QE26 — ANSWERED, Decision `2026-12-01-538` (the four asks as recommended; the rest accepted as a set)

**QE1 — one audience predicate, pure.** `isMemberInModuleAudience(ctx, scope, eligibility)` in `shelf.ts`, modelled on G3:
- `ctx` = `{ memberState, geo: MemberGeoNode, hasNameOnRecord }` resolved ONCE per request
  (`loadMemberAudienceContext(db, client, { pariwarId, memberId })` — G6).
- Scope: `members-all` → true; `state` / `district` → true only if that level is `available` AND its value is byte-identical to
  one listed value; any typed absence → false.
- Eligibility: zero clauses → true; each `member_state_in` clause → the replayed state is in `states`; all clauses must pass.
- An unparseable stored filter (`safeParse` fails) → false and ONE logged warning (no member id in it).
- `withdrawn` / `anonymized` → false regardless of clauses (C9 / `filters.ts`).

**QE2 — offerable + the shelf page.** `listShelfModulesForMember(db, client, {pariwarId, memberId, limit, after})`:
- Candidates in SQL: `marketplace_modules` WHERE `current_state = 'active'` AND `now() >= valid_from` AND `now() < valid_until`
  AND (`slot_capacity IS NULL` OR `slots_remaining > 0`), joined to `marketplace_partners` (names), left-joined to the position
  table; ORDER BY `COALESCE(position, 10000) ASC, valid_from ASC, module_id ASC` and the KEYSET predicate as a row-value compare
  on that SAME triple IN SQL. Do NOT write `NULLS LAST` — it breaks a row-value keyset compare; `10000` is the sentinel above
  the CHECK's 1–9999.
- Fill loop: read candidates in batches (`clampLimit`, 50), filter each batch in JS with QE1 (+ QE25), stop when the page holds
  `limit + 1` items or the candidates run out, with a hard cap on batches (e.g. 10) — never a silent cut at a fixed candidate
  count (footgun #62 (e)); hitting the batch cap returns the page so far with a `next_cursor` (the next call continues).
- Opaque base64url cursor over the triple, validated strictly (bad → 400, the `decodeModuleCursor` precedent). It carries
  `valid_from` as the exact `valid_from::text` (sub-millisecond precision is allowed at write), never a JS `Date` — as
  `decodeModuleCursor` does for `created_at`. `limit` default 10, max 20. No `has_more`: `next_cursor: null` ends the list (the
  house shape; architecture §3.2 variance recorded in the author-commit). "No gap, no repeat" holds while positions stay fixed;
  an admin re-ordering mid-scroll may repeat or skip one card (accepted; stated in the author-commit).
- The member's own leads are joined in (QE15) so a card can show the interest state.
- **Field pick** — each item: `module_id`, `lead_route`, `partner_name_en`, `partner_name_hi`, `name_en`, `name_hi`,
  `description_en`, `description_hi`, `interest` (`{ shown_at, withdrawn_at | null } | null`, `trust_sends` only). NOT: any URL,
  secret name, capacity, places left, branding, partner id, lead id, offer dates, `audit_id`.

**QE3 — curated order (the AC's "partner-trustee-curated relevance") — ANSWERED `-538`: A.**
- **(A — CHOSEN)** NEW table `marketplace_module_shelf_positions` (C12: mutable data in its own table): `pariwar_id`,
  `module_id` (PK; composite FK `(pariwar_id, module_id)` → `marketplace_modules_pariwar_module_unique`), `position integer
  CHECK (position BETWEEN 1 AND 9999)`, `set_by_actor_id`, `audit_id`, `updated_at`; FORCE RLS with per-command SELECT / INSERT /
  UPDATE policies on `app.pariwar_id`; `twt_app` SELECT, INSERT, UPDATE (`position`, `set_by_actor_id`, `audit_id`,
  `updated_at`); NO `twt_service` grant (only the API touches it); its policies in
  `policies/marketplace-module-shelf-positions-rls.ts`. Admin route `PUT …/modules/:moduleId/shelf-position`
  (`module.manage`, audited, UPSERT) and a number field on `ModuleDetailPage`. Unpositioned offers follow positioned ones.
  Cost: one table in the story's migration (which exists anyway for QE18's grants), one admin control. ⚠ The control sits
  with `pariwar_admin` (`module.manage`), not a trustee — the epic's *"partner-trustee-curated"* is met by the Pariwar's admins;
  variance recorded in the author-commit.
- (B — not chosen) No table: order by `valid_from ASC, module_id`.

**QE4 — the C9 re-check, one function, WITHOUT the offerable rule.** `checkMemberMayUseOffer(db, client, {pariwarId, moduleId,
memberId})`: `memberExists` → `readMemberStandingP2toP5(…, { fieldsGone: false })` (as `openPartnerFormVisit` passes) → the
module row (field-picked; any state) → `isMemberInModuleAudience` (+ QE25 for `trust_sends`). Returns `{ ok: true, module: {
leadRoute, partnerNameEn, partnerNameHi, … } }` or `{ ok: false, refusal }`. It runs in a short scoped transaction (TR3).
⚠ It does NOT apply the offerable rule (state / window / places): those are refused by the domain commands' OWN checks, which
answer a REPLAY first — `checkModuleLeadAllowed` replays before `not_active` / `slots_exhausted`, `submitModuleLead` replays under
the lock, `openPartnerFormVisit` refuses `not_active` / `outside_window`. If QE4 refused a closed offer, a timeout-retry of a
submit that DID take the last place would answer 404 for a recorded interest. The list and the re-check share QE1 and the
audience context loader — never two copies (I2); the list alone applies QE2's offerable SQL.

**QE5 — the routes** (`apps/api/src/modules/modules-shelf/`, every route `preHandler: [memberSession]`, rate-limited per member,
`Cache-Control: private, no-store`, route `logLevel: 'warn'` — QE13):

| Route | Does |
|---|---|
| `GET /api/v1/member/offers?cursor&limit` | QE2 page `{ items, next_cursor, has_interests }`; standing refusal → `{ items: [], next_cursor: null, has_interests: false }` (QE6) |
| `GET /offers/:moduleId/interest-form` | QE4 + `checkModuleLeadAllowed` with a throw-away id (TR11); `trust_sends` only; returns the details + `details_digest` + `language_choice_required` (QE8, QE9). Refusal mapping: `already_submitted` → 409 `module.interest_already_shown` (the form is NOT served); `not_active` / `outside_window` / `slots_exhausted` → 404 (QE7); `partner_form_route` → 409 `module.offer_route_mismatch` |
| `POST /offers/:moduleId/interest` | body `{ details_digest, agreed: true, preferred_language? }` + `Idempotency-Key`; the seam (below). No `lead_id` in the body (G8b) |
| `POST /offers/:moduleId/partner-page` | QE4 (`partner_form` only) → `openPartnerFormVisit` in one scoped tx → `{ url }` |
| `POST /offers/counts` | body `{ events: [{ module_id, kind }] }` ≤ 20; QE12 |
| `GET /offers/interests?cursor&limit` | the member's `trust_sends` interests, also on ended offers, paginated (`clampLimit`, default 20, max 50 — G15b); standing refusal → empty page (QE6) |
| `POST /offers/interests/:moduleId/withdraw` | `Idempotency-Key` (store key `member-offers.withdraw:<pariwar>:<member>:<module>:<key>`); QE17 (keyed by module: one interest per member per module, and the lead id never reaches the app) |

**The lead id (G8b).** Derived on the SERVER, deterministically: `lead_id = uuidV5(LEAD_ID_NAMESPACE,
"<pariwarId>:<memberId>:<moduleId>:<Idempotency-Key>")` — a fixed namespace constant and the house's hand-written `uuidV5`
copied into `modules-shelf` (no new dependency — G8b). A retry with the same key on the same offer re-derives the SAME id, so
the domain's replay works even when the first attempt committed but `recordResult` did not; another member, Pariwar or OFFER
never reaches the same id (all three are in the hash; pariwar and member from the session, module from the path). Without the
module, a key reused on a second offer would be a real `duplicate_lead` on the GLOBAL index (G8). It is never returned to or
accepted from the app.

The `interest` submit, in order (12.5 QE18 + `-489`; every step tested):
1. Validate the body in JS (TR12); require `Idempotency-Key`; derive `lead_id`.
2. In ONE short scoped transaction run QE4 (refusal → 404, QE7; route `partner_form` → 409 `module.offer_route_mismatch`) —
   BEFORE the key store is touched, so a member frozen / death-reported / gone since a recorded attempt gets the 404, never the
   old 201 (the known-people `idempotent()` order and its review R6). Then the known-people envelope:
   `claim(member-offers.interest:<pariwar>:<member>:<module>:<key>)` — the MODULE is in the key (`createKeyedStore` does no
   request fingerprinting, G8b). On `already_claimed`: the stored result if one was recorded, else 409 (in flight).
3. Holding the claim, run `checkModuleLeadAllowed` with the derived id. `replayed` (an earlier attempt committed, its result was
   never recorded) → read `shown_at` (Task 3), `recordResult`, answer 201 with NO seal. `already_submitted` → 409;
   `not_active` / `outside_window` / `slots_exhausted` → 404; `duplicate_lead` cannot arise for a module-scoped derived id → 500
   with a typed internal error, logged without ids. Every refusal `release`s the claim.
4. Read the stored three details in a short scoped transaction, COMMIT, then decrypt (the known-people step-5 shape); recompute
   the digest (QE8, QE9); mismatch → 409 `module.details_changed` (the app reloads the form).
5. `sealLeadMemberFields(deps.pool, encDeps, { pariwarId, moduleId, leadId, fields })` — NO transaction open (TR6).
6. `withCompensatingAudit(servicePool, { auditIntent: 'module.lead_submitted', … mutate })` → inside it a SECOND
   `withCompensatingAudit` (`'module.lead_handoff_recorded'`) → inside that ONE `openScopeTx` (READ COMMITTED):
   - re-run `readMemberStandingP2toP5` (cheap; a death report between step 2 and here refuses → 404: no lead, consent or
     handoff row — the two audit intents and their two `_rolled_back` lines ARE written, TR13);
   - `submitModuleLead(scopeTx.client, { …, actor: 'member', actorId: memberId /* the SESSION */, auditId: <lead intent> })`;
     if `replayed` → commit, go to 7;
   - `recordConsent(scopeTx.tx, { …, consentArtifactRef: leadId, auditId: <lead intent>, consentPayload: QE8 })` — with NO
     `grantedAt` override, so `granted_at` and the handoff's `created_at` are the same `now()`;
   - `recordLeadHandoff(scopeTx.client, { …, moduleId /* of the lead just written */, consentId, sealedFields, auditId:
     <handoff intent> })`;
   - `closeScopeTx(scopeTx, true)` (COMMIT inside the inner `mutate`).
7. After COMMIT, on BOTH paths: `shown_at` = `readMemberLeadShownAt` (Task 3) — the handoff's `created_at` as an IST date,
   `to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')` computed in SQL (the same form QE15 renders). Then
   `recordResult`; respond `201 { shown_at }`. Any throw: `closeScopeTx(false)`, `release` the key, map the error (QE7, QE13).

**QE6 — the server side of grief suppression.** Any standing refusal (erased / withdrawn / terminated / frozen / death reported)
makes BOTH LISTS (offers and interests) return the empty page, every ACT (form, submit, partner page, withdraw) return 404
(QE7), and the counts route skip that member's batch silently. (Withdraw refused for them loses nothing: the 12.5 sweep already
cancels every pending send for each of those standings — G12.) This is the narrow side of `-484` Q7 A and `-486` R4 A, and
C9's *"grief-context suppression"* on the lead route. 12.4 still owns: the client never calling the endpoint, never rendering,
never caching (12.4 (a)–(e)), and its own `-147` cl.3 re-examination. ⚠ The list returning an empty page for a frozen member is
NOT 12.4's structural absence — it only guarantees no offer data leaves the server (KC-1).

**QE7 — one refusal shape.** Every "you may not use this offer" reason — not found, not offerable, outside the window, no places,
not in the audience, any standing refusal — answers **404 `module.offer_not_found`** with the same body, on every member
route. Distinct codes only for: `module.offer_route_mismatch` (409, an app bug), `module.interest_already_shown` (409,
`already_submitted`), `module.details_changed` (409), `module.offer_busy` (503, QE10), `module.cursor_invalid`
(400). A per-reason code would tell a frozen member's phone that it is frozen ([[feedback_withholding_must_be_uniform]]). The codes
use the marketplace's existing `module.*` prefix (`module.not_found` precedent) and live in a contracts constant
`MEMBER_OFFERS_ERROR_CODES` (the `KNOWN_PEOPLE_ERROR_CODES` shape) that the app and the API both import.

**QE8 — the four details, shown then sealed.** `readLeadFormDetails(db, enc, {pariwarId, memberId})` → `{ full_name, mobile,
district, preferred_language | null }` (G13; the name WHOLE, never shortened — [[feedback_never_mangle_member_names]]) and
`details_digest` = SHA-256 (hex) over the canonical JSON of the stored three + the stored language (or `null`). The form shows
all four read-only (language: QE9), then the line `interestForm.partnerTerms` (*"{partner} will handle these details under its
own terms."* — option A's description as put, carried by `-484` Q1 C; DRAFT wording, PQ3), then the consent sentence. On submit the server re-reads and re-computes; only an equal digest proceeds; the SEALED
fields are the re-read ones, never the client's — except the language when QE9 applies. `consentPayload` = `{ version: 1,
checkboxTextShown: <the partner's-terms line + the consent sentence, rendered ON THE SERVER through `t()` in the request's
locale with the partner's name>,
copyVersion: 'interestForm.consent@2026-12-01-537' (the words `-537` Q3 A approved; bumped whenever they change), locale,
details_digest }` — the house
`ConsentPayload` fields, so the record shows WHICH words were agreed (the wording is a DRAFT that PQ3 may change). The details
themselves live only in the sealed envelope.

> ⚠ **Superseded 2026-12-01 — [Decision `2026-12-01-539`](../../.decision-log.md#decision-2026-12-01-539) item 2 (code review, BigDev: "Key it")**: `details_digest` is no longer a SHA-256 over the canonical JSON; it is a keyed HMAC (the KMS HMAC key the repo uses for identifier hashes) over the canonical four details WITH the member id and the offer id bound in — hex, so the contract is unchanged. The sentence above is kept as it was ratified.

**QE9 — preferred language never chosen.** `members.preferred_locale` NULL ⇒ the form shows a REQUIRED two-option choice (हिन्दी /
English, nothing preselected; `language_choice_required: true`); the chosen value travels in the body and is what is sealed; it
is NOT written back to `members.preferred_locale` (that is the Language entry's job). A body `preferred_language` when the stored
value is non-NULL → 400. The member sees and picks it before agreeing (Q3 A) — ⛔ a default the Trust picks for them. Cost: one
extra tap for those members.

**QE10 — RVD2: no outer retry.** The route relies on `submitModuleLead`'s own ≤ 3 attempts. A `ModuleStreamConcurrencyError` that
escapes → 503 `module.offer_busy`, key released; the app retries with the SAME `Idempotency-Key` (the server re-derives the same lead id). No loop in
the route (`-433` QE21's re-trigger answered).

**QE11 — the partner-page route.** QE4 first (standing + scope + eligibility; route must be `partner_form` else 409), then
`openPartnerFormVisit` inside one `openScopeTx` — which refuses `not_active` / `outside_window` itself (a `partner_form` offer
has no capacity, G17); a `PartnerFormVisitRefusedError` → 404 (QE7). The response is
`{ url }` exactly as returned (I3 of 12.5b). The list NEVER carries the URL (KB-1) — so it is never prefetched or cached.

**QE12 — the count emitters (KB-3) — ANSWERED `-538`: A.**
- **(A — CHOSEN)** The app reports `card_shown` (a `partner_form` card RENDERED — on the first page, or on a page the
  member fetched with "Show more"; once per card per shelf load; nothing tracks on-screen visibility in the home `ScrollView`,
  and this story adds none), `card_opened` (the R5 step opened) and `came_back` (after an `'opened'`, the app goes to
  `background` and then back to `active` — once; an `inactive` blip does not count, the `(signup)/whatsapp.tsx` precedent) in
  ONE batched fire-and-forget `POST /offers/counts`. The server bumps each in its OWN short
  transaction, kinds in a FIXED order (`card_shown`, `card_opened`, `came_back`), modules sorted — never two bumps in one
  transaction (R2W2). Before any bump the batch is checked ONCE: the member's standing (QE6) and, per module, QE4's audience +
  route AND that the offer is offerable (QE2's fragment — `countPartnerFormEvent` does not check `active`, so a stale app could
  otherwise count an ended offer); a non-UUID id (checked in JS), an unknown id (`ModuleGenesisMissingError`), a `trust_sends` id or an out-of-audience id
  is skipped silently (no 4xx — the batch carries no member-meaningful refusal); a failed bump is dropped. Cost: one extra
  request per shelf view.
- **(B)** `card_shown` counted on the server during `GET /offers` (no extra request; counts "served", which inflates on
  refetch); the other two as (A).
- `went_to_partner` stays inside `openPartnerFormVisit` (12.5b). KB-8 (`trust_sends` counts) stays NOT built.

**QE13 — logs.** Every `modules-shelf` route sets `logLevel: 'warn'` (G15), so no `info` request line pairs the session member
with a module id. Errors: each handler catches every error, maps the typed ones itself (QE7), and for anything else logs
`{ route, code }` itself and throws a typed `OffersInternalError` that carries NO `cause` and no message parameters — so the global
error mapper's whole-`err` log (G15) never sees a drizzle error with `moduleId` / `memberId` bound. Task 0.1 checks the pino
serializers and the production log sink's retention and records the result in KC-2 (KB-2).

**QE14 — the R5 notice is a step.** Tapping a `partner_form` card opens `(offers)/offer/[moduleId]/partner-page`, which shows ONLY
`partnerForm.notice` (with the partner's display name in the app's locale) and two buttons, *Continue* / *Go back*. Continue →
`POST …/partner-page` → `openPartnerForm(url)`. Nothing else on the screen: no logo, no description, no second sentence (`-489`
QE14). Friction declarations (the root `friction-budget.md`, 12.5b's disposition asks for a row per forced step), at Task 9:
this step, the `trust_sends` consent form, and the withdraw confirmation.

**QE15 — what the member sees about an interest (RULED `-537` Q2 A — dates only, app and download).**
- A `trust_sends` card the member has shown interest in shows *"You showed interest on {date}."* and *Withdraw my interest*; after
  a withdrawal it shows *"You withdrew your interest on {date}."* and no button (no re-register exists). Nothing about delivery:
  no `pending_retry` / `delivered` / `failed_delivery` / `cancelled` word, no "your place is used". These date lines and the
  home link ARE PQ2's option A (the built side) — their keys sit in the PQ2 / PQ3 table, never in the chrome list. `{date}` is
  an IST date string (`YYYY-MM-DD`, computed in SQL) shown as DD-MM-YYYY (G20).
- `GET /offers/interests` lists every interest (also on offers that ended), the same lines each, so a member can always
  withdraw even after an offer leaves the shelf. A home link *"Offers you showed interest in"* appears only when
  `has_interests` is true.
- The interest form says nothing about "once per offer" (`-537` Q2 A — option C's line was not chosen; the AC's "brief" form; the 409
  `interest_already_shown` can only arise from a second device, and the app answers it by reloading the shelf).
- `getLeadHandoffStatus` is NOT called by any member route in this story. Variance from architecture §3.7 recorded (I8).

**QE16 — how staff learn of a withdrawal after delivery (K-13) — ANSWERED `-538`: A.**
- **(A — CHOSEN)** Build the signal, not the duty: the withdraw route, when the lead's handoff is `delivered`, does nothing
  extra; a NEW admin read on `ModuleDetailPage` (`module.manage`) lists *"Interests withdrawn after the details were sent"* —
  lead id + the two dates, no member name — from `marketplace_lead_handoffs` (`delivered`) joined to revoked consents. WHO on
  staff acts, and the partner clause's words, stay `-484` *"not covered"* and on Row 54 (e) (the partner agreement).
- (B — not chosen) Build nothing now.
- "Who on staff" is NOT routed now (`-538` records the recommendation; BigDev did not answer that half) — it has no reachable
  case until a partner agreement exists (Row 54 (e)).

**QE17 — withdraw.** `withdrawLeadInterest(db, client, {pariwarId, memberId, moduleId, auditId})` in `interests.ts` — first
`memberExists`, then `readMemberStandingP2toP5(…, { fieldsGone: false })` (QE6; NO audience check: a withdraw must work after an
offer leaves the shelf); then find THIS member's
lead on that module (`marketplace_lead_handoffs` by `(pariwar_id, member_id)` + `module_id`) → `listConsentsForArtifact(db,
pariwarId, memberId, 'module_lead_handoff', leadId)` → revoke each OPEN row with `revokeConsent(…, { reason:
'member_withdrew_interest', revokedAuditId: auditId })`; no lead for this member → 404 (QE7); all already revoked → 200
(idempotent); a `ConsentStateError` from a concurrent withdraw → 200. Standing-refused member → 404 (QE6). Wrapped by the route in
`withCompensatingAudit` (`module.lead_interest_withdrawn`). The 12.5 sweep cancels a `due` row within a tick (G12).
⚠ The COST is built as it stands — the author's (`-429` A7 edge 4) and already TOLD (Told 1 / Told 3 / Told 4); the note
repeats it as a told line: the place is NOT given back and there is no re-register (`-427` QE8; `-427` Consequence 3 amended by
name in the author-commit). The copy says nothing about either (`-537` Q2 A / Q3 A — the approved words carry no such line).
⚠ The reason string is MEMBER-VISIBLE (the export's `consent_records.json` carries `revocationReason`, G12) — keep it a plain
lower-case token a member can read (`member_withdrew_interest`) and list it in the PQ3 note as text the member will see.
⚠ Copy and tests must NOT claim "withdrawing always stops the send" (12.5 TR9: an `attempting` row may still deliver).

**QE18 — the data export's lead section (12.1 C8 (b)) — the narrow side of PQ2.** `profile.json` gains `partnerOfferInterests:
[{ moduleId, offerNameEn, offerNameHi, partnerNameEn, partnerNameHi, interestShownAt, withdrawnAt | null }]` from
`marketplace_lead_handoffs` (`(pariwar_id, member_id)` index) + `marketplace_partners` + the consent rows. The contract field
lands in the SAME change (`ProfileSection`, `.strict()`). It does NOT say whether the details were sent: that is PQ2 (iii),
with counsel on the member's right to know who holds their data (KC-6) — one rule for the app and the download.
⚠ The export runs as `twt_service` (G18) ⇒ the story's migration GRANTs `twt_service` SELECT on `marketplace_lead_handoffs`
and `marketplace_partners` (the `0217` precedent), the grants catalog spec pins both, and Row 26 gets a dated line. Row 54 (g)
(the sweep's own jobs grant) is a SEPARATE leg and stays open — its dated line says only that `twt_service` now holds SELECT
for the export, nothing more. Note: `consent_records.json`
already shows the lead id (`consentArtifactRef`) — "the lead id never reaches the member" is true of the APP only.

**QE19 — no partner logo (`-433` QE8).** The card's brand is the partner NAME only; the logo upload is NOT built (a new storage
surface with its own privacy and moderation cost). KC-4 with trigger "a partner supplies a logo for a live offer". The shelf DTO
has no branding field at all (C5 by construction).

**QE20 — RD5's admin copy stays.** `NO_MEMBER_YET_STATUSES` remains true: the shelf treats those four states exactly as the
filter says, and no member is in them until row `3-14` lands. RD5's trigger named 12.3 (*"whichever comes first"*), so 12.3
owns it now and hands it on BY NAME: dated line on RD5 at Task 0.4: *"12.3's create-story fired the trigger; no change; owner
now row `3-14-lock-in-expiry-producer`, trigger: its `member.lock_in_expired` producer."* — and Task 0.4 adds a dated pointer
under Story 3.14 in `epics.md`, because 3.14's own text never mentions RD5.

**QE21 — a kill switch — ANSWERED `-538`: A (none).**
- **(A — CHOSEN)** None. Go-live is held by the roster (QE23); after go-live, Withdraw on an offer (12.2) removes it from every
  shelf within one request. Cost: no single switch hides the whole shelf.
- (B — not chosen) A flag `module_shelf`. Do NOT add a flag: `FLAG_DEFAULTS` and `governance_boundary.yaml` stay unchanged.

**QE22 — placement.** `<OfferShelf />` mounts in `app/(tabs)/index.tsx` below the My Pool card AND its lock-step siblings AND
the Trust's own requests, notices and status widgets — i.e. after `<RenewalStatusWidget />` and before `<LifeEventsEntry />`
(G19): the Trust's business first, partner offers after it, above the settings-style entries. Still "below My Pool" (FR-65, the
epic). A plain stack with "Show more". Not a tab: the UX spec's bottom-bar line is the variance, recorded in Dev Notes.
No section renders when the first page is empty and `has_interests` is false — no heading, no empty-state, no placeholder (the
same absence 12.4 needs; SM-C3). Loading / error render nothing (the `ActiveContributionCard` precedent).

**QE23 — the shelf's own go-live row (≥ Row 62, `module-shelf-live`).** gate_name: *"No partner offer is shown to any member
until …"*. Legs: (a) PQ1–PQ3 ruled (✅ `-537`, 2026-12-01) and their answers built (open until this story lands); (b) Story 12.4 landed (structural absence); (c) KC-2's log check
done in production; (d) a device pass in Hindi with TalkBack; (e) for a `trust_sends` offer, Row 54 closed; for a `partner_form`
offer, Row 55 closed. Dated lines: Row 54 (d) *"withdraw act built by 12.3 — copy approval is PQ3"* and (i) *"12.3 landed"* only
at `done`; Row 55 a pointer to this row. ⛔ "Closed by" before `done` ([[feedback_closure_language_precision]]).

**QE24 — mobile caching.** Every offer query and mutation: `gcTime: 0`, `staleTime: 0`, `meta: { persist: false }`, versioned
keys `['offers','v1',pariwarId,memberId,…]`; `clearOffersCache(client)` at the FOUR account-change sites (G20). The interest-form
read (the four details) is never persisted. The `came_back` pending flag lives in component state only, never MMKV. House
details (G20): reads wrapped in `withReadTimeout`; mutations `networkMode: 'always'`; every hook `enabled` only once
`pariwarId` / `memberId` are strings; `getNextPageParam` reads `next_cursor`. Architecture §4.5's cold-start order (the FR-12A
status read first, the shelf behind it) is NOT built — no sequencing mechanism exists in `apps/mobile`; the shelf mounts below
everything the Trust shows and its query starts on mount. Variance recorded in the author-commit.

**QE25 — no name on record, no `trust_sends` offer.** A member with no `member_kyc_profiles` name (e.g. early `pending-kyc`) does
not see `trust_sends` offers (the shelf hides them; QE4 refuses → 404): the form could not show the four details Q3 A requires,
and the seal would refuse. `partner_form` offers are unaffected. Implemented as one EXISTS read in the audience context loader,
shared by list and re-check (I2). Stated in the Policy-meaning sentence. It AMENDS `-427` QE9 (*"zero clauses means no
restriction beyond scope"*) and `-429`'s visibility meaning for the `trust_sends` route — the author-commit names both (it
supersedes no Trustee text). The admin wizard's reach facts (`-433`) do not say that a `pending-kyc` audience on a
`trust_sends` offer now loses members with no name on record — KC-9.

**QE26 — the `resolveMemberGeoNode` re-trigger (G27) — AGREED `-538`: does NOT fire.** Record the result as a third dated bullet in
`member-geo/index.ts` and in the author-commit. Proposed: **DOES NOT FIRE** — on 10.15's ground, extended: the shelf list is
the same class of consumer as the banner and survey audiences (who is SHOWN something); QE4's re-check refuses a member's act
on a partner offer (which is not something the Trust owes, `-429` A7), grants nothing, is consulted by no permission check,
and the routes are authorized by the member session alone — the geo read and the authorization decision never meet. The
ROUTING limb: QE4 decides whether a member's details may be routed to a partner; proposed reading — that is the member's own
act gated by audience, not a routing of work by geo (no case, queue or staff assignment follows the member's district) — BigDev
to confirm. ⚠ BigDev
may judge the act-refusal differently; if it FIRES, the root goes on the prohibited list per the file's header and the story
is amended (Task 0.3b). Either way 10.4 stays the sole standing trigger — 12.3 does not discharge it.

## Panel questions (PQ) — the routing note is written at Task 0.2 from the template

Each is built on the narrow side now; none blocks the merge; all three are QE23 (a).

- **PQ1 — Is a member shown, on or beside an offer, that the Trust may be paid if they take up the partner's product?**
  ⭐ **RULED `-537` Q1 A — policy only; the offers say nothing (as built).**
  *The one fact that decides it:* `-484` Q2 A already put the payment rule in *"the policy … in plain words"*; the question is
  whether the policy alone is enough, or the member must also see it where the offer is. ⚠ Say plainly in the note (our words,
  the files are private): one trust-deed draft allows partner fees only if the arrangement is disclosed, the later objects draft
  carries no such condition, and which governs is recorded nowhere (`-433` QE6 (A)) — so the deed cannot settle it on its own.
  Options: **A** policy only — offers say nothing (as built); **B** one fixed line on every card, e.g. *"The Trust may receive a
  fee from {partner} if you take up this offer."*; **C** one line once, at the top of the shelf. Built: A, until ruled. The
  same answer settles where commission terms are stored (12.1's "`commission_terms` has no home", whose re-trigger fires now —
  `-433` (A1)): A ⇒ nothing stored for members; B / C ⇒ a stored per-partner fact the card reads — a later story.
- **PQ2 — What is a member told about an interest after showing it?** ⭐ **RULED `-537` Q2 A — dates only, app and download (as
  built).** Three parts, one rule for the app and the data download:
  (i) that it was stopped (a death report, leaving, a withdrawn offer); (ii) that it could not be delivered; (iii) that the
  details WERE sent to the partner — in the app, and in the member's data download (QE18).
  *The one fact:* the Trust knows each of these for every interest (the sending record), and today the member would see none of
  them — only the dates they showed or withdrew interest (QE15, QE18). Options: **A** told nothing beyond the dates (as built —
  the keys `interests.shownOn`, `interests.withdrawnOn`, `interests.title` and the home link are this option's words);
  **B** a plain status on each interest (*sent to {partner}* / *not sent*), no reasons, the same in the download; **C** B plus,
  on the form before agreeing, *"You can show interest in each offer once; withdrawing does not give it back."* Built: A. Cite
  Told 8, and that whether the download must name who holds the member's data is counsel's (KC-6).
- **TOLD (not a question), in the same note:** a WITHDRAWAL (the member's own act) does not give the place back and the member
  cannot show interest in that offer again (`-427` QE8; the author's — `-429` A7 edge 4; already Told 1 / Told 3 / Told 4 in
  the 12.5 note; `-427` Consequence 3 amended by name in the author-commit). A lead that fails or is stopped for any other
  reason is `-519` T2's promised question for the first partner agreement — not this line, not asked here. A re-register path
  would be new build and would reopen `-484` Q7 C (*"C when a way to register again exists"*).
- **PQ3 — The words on the `trust_sends` form and on withdrawing.** ⭐ **RULED `-537` Q3 A — approved as written.** Drafts (DRAFT — ⛔ approved by the Panel). BigDev read the
  Hindi on 2026-12-01 and accepted it with one change (`interests.withdrawConfirm` → *"ऑफ़र से"*); for
  `interestForm.partnerTerms` BigDev first proposed *"संभाल कर रखेगा"*, then kept *"संभालेगा"* ("keep" could read as a promise
  that the partner keeps the details safe — counsel's Q10):

  | Key | English draft | Hindi draft |
  |---|---|---|
  | `interestForm.title` | Show interest in this offer | इस ऑफ़र में रुचि दिखाएँ |
  | `interestForm.lead` | The Trust will send these four details to {partner}: | ट्रस्ट ये चार जानकारियाँ {partner} को भेजेगा: |
  | `interestForm.partnerTerms` | {partner} will handle these details under its own terms. | {partner} इन जानकारियों को अपनी शर्तों के अनुसार संभालेगा। |
  | `interestForm.consent` | I agree that the Trust sends these four details to {partner}, so that {partner} can contact me about this offer. | मैं सहमत हूँ कि ट्रस्ट ये चार जानकारियाँ {partner} को भेजे, ताकि {partner} इस ऑफ़र के बारे में मुझसे संपर्क कर सके। |
  | `interestForm.submit` | Agree and send | सहमत हूँ, भेजें |
  | `interestForm.languageChoose` | Which language should {partner} use with you? | {partner} आपसे किस भाषा में बात करे? |
  | `interestForm.districtNone` | Not recorded | दर्ज नहीं है |
  | `interestForm.label.name` / `.mobile` / `.district` / `.language` | Name / Mobile number / District / Language | नाम / मोबाइल नंबर / ज़िला / भाषा |
  | `interestForm.detailsChanged` | Your details have changed. Please check them again before agreeing. | आपकी जानकारी बदल गई है। सहमति देने से पहले कृपया इसे फिर से देखें। |
  | `interests.withdrawButton` | Withdraw my interest | मेरी रुचि वापस लें |
  | `interests.withdrawConfirm` | Withdraw your interest in this offer? | क्या आप इस ऑफ़र से अपनी रुचि वापस लेना चाहते हैं? |
  | `interests.withdrawn` | Your interest is withdrawn. | आपकी रुचि वापस ले ली गई है। |
  | `interests.withdrawnOn` | You withdrew your interest on {date}. | आपने {date} को अपनी रुचि वापस ली। |
  | `interests.shownOn` (PQ2 A) | You showed interest on {date}. | आपने {date} को रुचि दिखाई। |
  | `interests.title` / home link (PQ2 A) | Offers you showed interest in | जिन ऑफ़र में आपने रुचि दिखाई |

  The question: may these go to members as written; does `interestForm.partnerTerms` say enough (counsel's Q10 asks whether the
  notice may say the partner handles the details under its own terms, and whether it may go further on misuse — answer pending,
  Row 54 (b)); is withdrawing *"as easy as agreeing"* (counsel Q6 — one button + one confirmation); and does withdrawing after the
  details were sent say anything about the partner deleting them (Q6 A — the duty does not exist yet; 12.5's rule: *"do NOT put
  it in member copy until it exists"*)? Also shown to the Panel: the withdrawal reason `member_withdrew_interest` appears in the
  member's data download (QE17). Built with the drafts behind QE23 (a); the keys' `$comment` says DRAFT until ruled.
  ⭐ **RULED `-537` Q3 A — approved as written, English and Hindi** (the fifteen rows above). Each key's `$comment` says
  "approved by `2026-12-01-537` Q3 A — do NOT reword", ⛔ DRAFT.

The other new keys are chrome — house tone review (`docs/tone-review-checklist.md`), not the Panel's. BigDev read and accepted
the Hindi as drafted on 2026-12-01 (key names indicative; the dev settles them under the flat-key rule, G23):

| Key | English | Hindi |
|---|---|---|
| `shelf.heading` | Offers for members | सदस्यों के लिए ऑफ़र |
| `shelf.card.showInterest` | Show interest | रुचि दिखाएँ |
| `shelf.card.openPartnerPage` | Open {partner}'s page | {partner} का पेज खोलें |
| `shelf.showMore` | Show more | और दिखाएँ |
| `partnerPage.continue` / `.back` | Continue / Go back | आगे बढ़ें / वापस जाएँ |
| `interests.withdrawConfirmYes` / `.No` | Withdraw / Keep it | वापस लें / रहने दें |
| `offers.notAvailable` (404) | This offer is no longer available. | यह ऑफ़र अब उपलब्ध नहीं है। |
| `offers.alreadyShown` (409) | You have already shown interest in this offer. | आप इस ऑफ़र में पहले ही रुचि दिखा चुके हैं। |
| `offers.busy` (503) | We could not save this just now. Please try again. | अभी यह सहेजा नहीं जा सका। कृपया फिर से कोशिश करें। |
| `offers.unknownOutcome` (timeout) | We have not heard back yet. Your interest may or may not have been recorded. Please check again. | अभी तक जवाब नहीं आया। हो सकता है आपकी रुचि दर्ज हो गई हो, या न हुई हो। कृपया फिर से जाँचें। |
| `offers.checkAgain` | Check again | फिर से जाँचें |
| `offers.loadFailed` | This page did not load. Please try again. | यह पेज नहीं खुला। कृपया फिर से कोशिश करें। |

Each line that APPEARS ON THE CONSENT FORM is in PQ3's table, never here.

## Invariants (I)

- **I1 — The shelf list never carries a URL, a secret name, a capacity, places left, branding, a partner id, a lead id or an
  offer date** (`valid_from` / `valid_until`; the member's own `interest.shown_at` / `withdrawn_at` are the only dates). A
  contract test pins the item schema's exact key set.
- **I2 — One audience rule.** `isMemberInModuleAudience` and QE2's offerable fragment are the only implementations; the list and
  every act call them. A test fails if a second copy appears (grep fence over `apps/api/src/modules/modules-shelf`).
- **I3 — Every act re-checks on the server** (QE4) before any seal, write, count of `went_to_partner` or URL.
- **I4 — What is sealed is what was shown.** The digest gate (QE8); the session's member only; `actorId === memberId`.
- **I5 — The seam's order is 12.5's, exactly.** Seal outside any transaction; `submitModuleLead` first; replay writes nothing
  more; consent then handoff, the handoff with the module of the lead just written; one READ COMMITTED transaction.
- **I6 — No standing-refused member receives offer data** (QE6), and every refusal looks the same (QE7).
- **I7 — No log line pairs a member with a module** on these routes (QE13); no audit line or event names a visit (12.5b QE9).
- **I8 — No delivery status reaches the member's screen or data download** (`-537` Q2 A; QE15, QE18).
- **I9 — No new RBAC key or role.** `module.manage` covers the position field and QE16's read; catalog stays v67.
- **I10 — No inbound partner path.** The partner-boundary fence and spec pass unchanged except for the new member routes they
  must see guarded.
- **I11 — The opener is `openPartnerForm` only, after the R5 step.** No `expo-web-browser`, no WebView in any offer file.
- **I12 — Partner colours never touch the shelf** (C5): the DTO has no branding; a source fence forbids `branding_bundle` /
  `accent_color` in mobile offer files.

## Acceptance Criteria

1. **AC1 — audience (QE1).** A pure spec table covers: `members-all`; `state` / `district` match and miss; byte-identity (case,
   trailing space, NFC vs NFD all miss); every `MemberGeoNode` absence reason → false; zero clauses → true; `member_state_in`
   hit / miss; scope AND eligibility both required (scope hit + clause miss → false, and the reverse); `withdrawn` /
   `anonymized` → false with zero clauses; an unparseable filter → false — including a two-clause filter, which the v1 grammar
   refuses (each kind once, one kind exists), asserted as unparseable, NOT as an AND.
2. **AC2 — the shelf page (QE2, QE3, QE22).**
   - **Given** a Pariwar with offers in every state and window, **When** a member in the audience reads `GET /offers`, **Then**
     only `active` offers with `valid_from <= now() < valid_until` and places (or uncapped) appear — the `valid_until` boundary
     tested at the exact instant (time from the DB, TR5).
   - A capped offer at 0 places is absent (`-427` QE7); a `draft` / `scheduled` / `archived` offer is absent.
   - Order follows positions (unpositioned last), then `valid_from`, then id; pages of `limit` chain by `next_cursor` with no
     gap or repeat across ≥ 3 pages with positions fixed, including positioned AND unpositioned offers straddling a page
     boundary and two offers whose `valid_from` differ only below the millisecond; a tampered cursor → 400.
   - With more candidates than one batch, of which the early ones are out of the member's audience, the page still fills from
     later candidates (the fill loop — no silent cut); hitting the batch cap still returns a `next_cursor`.
   - A member with no name on record sees `partner_form` offers but no `trust_sends` offer (QE25).
   - The item key set equals I1's exactly (contract test).
   - Another Pariwar's offer never appears (RLS + the scoped query, tested with one member).
3. **AC3 — server-side suppression (QE6, QE7).** For each standing (erased, withdrawn, terminated, frozen, death reported AFTER
   the claim is settled): `GET /offers` and `GET /offers/interests` return the empty page; the form, submit, partner page and
   withdraw return the identical 404 body — byte-compared with the "not found" body; a counts batch bumps nothing. A control
   member in the same Pariwar sees and uses the offer in the same test.
4. **AC4 — the interest form and submit (QE5, QE8, QE9, QE10, QE25).**
   - The form for a member who already showed interest → 409 `module.interest_already_shown` (places remain) or 404 (they took
     the last place, or the offer ended) — the form is never served twice.
   - The form shows the partner's-terms line (`interestForm.partnerTerms`) before the consent sentence.
   - The form returns the details (name whole; NULL district shown as not recorded), the digest, and `language_choice_required`
     true exactly when the stored language is NULL; a submit then needs `preferred_language` (missing → 400), and a submit that
     sends one when the stored value exists → 400; the sealed language is the chosen one and `members.preferred_locale` stays NULL.
   - Submit with the right digest: one `module.lead_submitted` event (`actor: 'member'`, `actor_id` = the session member), one
     `module_lead_handoff` consent with `consent_artifact_ref = lead_id` and `consentPayload.checkboxTextShown` equal to
     `interestForm.partnerTerms` + `interestForm.consent` rendered by the real `t()` in that locale with the partner's name,
     plus `copyVersion`; one handoff row `due` with the SAME `module_id` (pinned), the sealed
     envelope decrypting to exactly the four shown, and audit intents `module.lead_submitted` and `module.lead_handoff_recorded`.
   - The lead id is the server's derivation: the response and the body carry no lead id; two members using the same
     `Idempotency-Key` get different lead ids; the same member + key re-derives the same one; the SAME member + SAME key on a
     SECOND offer gets a different lead id and its own 201 (not the first offer's stored answer, not a `duplicate_lead`).
   - `shown_at` (both the first and a replayed 201) equals the IST date of the handoff's `created_at`, compared in SQL;
     `granted_at = created_at` asserted in SQL (never JS `Date` — [[project_db_clock_ordering_tests_tie]]).
   - A key recorded BEFORE the member was frozen (or death-reported), replayed after → the same 404 body as any refusal, never
     the stored 201 (QE5 step 2). Two concurrent first requests with one key → one 201 and one 409 (in flight) or the stored 201.
   - The seal runs with no transaction open (the 12.5b AC4 pool-idle probe, reused).
   - Replay (same key, same body) returns the first answer and writes nothing; a retry after the first attempt committed but
     before `recordResult` (simulate by deleting the stored result) returns 201 through the domain replay with no second consent;
     ⭐ the member takes the LAST place, then retries the same key → 201 (not 404); a changed detail between form and submit → 409
     `details_changed`, nothing written; a `partner_form` offer → 409 `offer_route_mismatch` and no seal (the KMS fake records
     zero calls); a second interest for the same offer with a NEW key → 409 `interest_already_shown` while places remain, 404
     once the member's own interest took the last place; a stream drift past 3 attempts → 503 `offer_busy`, key released; a
     death report landing between the pre-check and the write → 404, no lead / consent / handoff row (the two intents and two
     `_rolled_back` lines asserted, TR13).
   - A member with no name on record → 404 on the form and the submit (QE25).
   - Every refusal leg asserts the reason AND that a control write succeeds afterwards (TR22 of 12.5b).
5. **AC5 — the partner page (QE11, QE14, I11).** The route returns `{ url }` byte-equal to the stored `partner_form_url`; one
   visit row and one `went_to_partner` bump; out-of-audience or standing-refused → 404 with NO visit row and NO count; a
   `trust_sends` offer → 409. The app shows only `partnerForm.notice` + Continue / Go back, and calls `openPartnerForm` once with
   the returned URL only after Continue.
6. **AC6 — counts (QE12 A).** Each kind increments by exactly one per report; a non-UUID, unknown,
   `trust_sends` or out-of-audience id is skipped and the rest of the batch still counts; no member id is stored or logged; two
   concurrent batches touching the same two modules in opposite order both complete (no deadlock — the R2W2 leg).
7. **AC7 — interests and withdraw (QE15, QE17, QE16).**
   - `GET /offers/interests` lists this member's interests (also on an ended offer), paginated, never another member's; both
     list routes declare their 200 schema and a bounded `limit`, and the forced-pagination spec SEES them (assert they are in
     its judged set, not merely that it passes — G15b).
   - Withdraw (by module) revokes every open consent of that member's lead on that module and nothing else (a second lead's
     consent stays open); repeat → 200, no second revocation; a concurrent second withdraw → 200; a module with no interest of
     this member → 404; the same withdraw key used on a second offer acts on that offer (the module is in the store key); the
     next sweep tick cancels the `due` row with `consent_revoked` (jobs leg); afterwards the card and the list show
     `withdrawn_at` and no button.
   - No member route calls `getLeadHandoffStatus`; the app shows no delivery word (source fence on mobile offer files for the
     four status words).
   - QE16 A: the admin list shows a delivered-then-withdrawn lead and nothing else (no member name; dates only).
   - ⚠ **Varied 2026-12-01 — [Decision `2026-12-01-539`](../../.decision-log.md#decision-2026-12-01-539) item 1 (code review, BigDev: "Widen the list")**: the staff list of interests withdrawn after the details were sent also names a lead whose consent was withdrawn WHILE the details were being sent (every delivered lead whose consent is revoked); the heading and the dates-only rule stand. The bullets above are kept as they were ratified.
   - ⚠ **Varied again 2026-12-01 — [Decision `2026-12-01-540`](../../.decision-log.md#decision-2026-12-01-540) (third review pass, D5; BigDev: "Widen now")**: the staff list ALSO names a withdrawn lead never recorded as delivered when an attempt was made that is not known to have sent nothing (`attempt_count > 0`: `attempting`, `due` after a released or lapsed attempt, `cancelled:consent_revoked`, `failed_delivery`). Such a row shows "May have been sent (no answer from the partner)" and has no sent day (`delivered_on: null`). A never-attempted lead is still NOT listed. Accepted limit: W13's manual requeue resets the count. Implemented by P35.
   - ⚠ **Superseded 2026-12-01 — [Decision `2026-12-01-541`](../../.decision-log.md#decision-2026-12-01-541) (BigDev: "Back to delivered-only")**: the line above no longer holds — its premise (that `attempt_count` is given back for every attempt that sent nothing) was false. The list is -539's again: delivered leads only. The may-have-been-sent case is `12.3-W13`.
8. **AC8 — logs (QE13).** An integration test builds the server with `buildServer(deps, { logStream })` and FIRST proves the
   capture works (a positive control: a route without `logLevel: 'warn'` does log its URL at `info`); then, for every
   `modules-shelf` route, at `info`, no captured line contains the module id or the member id; and a forced 500 (a stubbed domain
   throw carrying both ids as query parameters) logs neither.
9. **AC9 — export (QE18).** `profile.json` carries `partnerOfferInterests` for a member with one delivered, one withdrawn and one
   due interest, with the dates and NO sent / not-sent field; the jobs strict parse passes; a member with none gets `[]`. The
   grants catalog spec pins `twt_service` SELECT on `marketplace_lead_handoffs` and `marketplace_partners` (superuser CI cannot
   prove it otherwise — TR25), and a leg runs the export's read under `SET LOCAL ROLE twt_service`.
   - ⚠ **Not met, dated 2026-12-01 (third review pass, P33):** the last clause is NOT met as written. The real `readPartnerOfferInterests` succeeds only under a login holding `twt_app` AND `twt_service`. Under `twt_service` alone it is refused: the KNOWN-GAP leg in `packages/domain/tests/integration/data-export/partner-offer-interests.spec.ts` pins `42501` on `consent_records`. This is deferred as `12.3-W6` (`deferred-work.md`), and the production posture is on roster Row 26. The rest of AC9 is met. The clause is kept as written ([[feedback_supersede_never_reinterpret]]).
10. **AC10 — positions (QE3 A).** `PUT …/shelf-position` needs `module.manage`, is audited, UPSERTs; the CHECK refuses 0 and
    10000; another Pariwar's module → 404; the grants catalog test pins `twt_app`'s privileges and the policies (each USING /
    WITH CHECK REQUIRED, not filtered — 12.5b RP5), declared in `policies/marketplace-module-shelf-positions-rls.ts`.
11. **AC11 — mobile.**
    - The shelf mounts after `<RenewalStatusWidget />` and before `<LifeEventsEntry />` (QE22; a source pin in the
      `joining-fee-home-card.test.ts` shape — each tag exactly once, only the shelf between the two). No comment in
      `index.tsx` quotes `<RenewalStatusWidget />` (that test counts it unstripped — G19).
    - Routes: `/offer/:moduleId/interest`, `/offer/:moduleId/partner-page`, `/offer-interests`; the group registered in
      `app/_layout.tsx` with its own `_layout.tsx`; `app-link-route-map.test.ts` extended so a MULTI-segment URL starting with a
      root dynamic segment also fails, and it still lists exactly the two existing root dynamic routes.
    - Empty first page + no interests → nothing rendered (no heading); loading / error → nothing.
    - "Show more" fetches the next page; a page-2 error shows beside the button.
    - The `trust_sends` card → the form screen showing the four details and the consent; submit sends the same
      `Idempotency-Key` on retry (no lead id leaves the server); a timeout is an unknown outcome (Back / retry locked until answered).
    - Every query is `gcTime: 0` and absent from the MMKV dehydrate output; `clearOffersCache` is called at all four sites
      (a source pin per site, `signOut` included).
    - A NULL stored language shows the required हिन्दी / English choice; submit stays disabled until one is picked.
    - Fences: a NEW offer-file fence (G22's list: no `expo-web-browser` / `react-native-webview` / `WebBrowser` / `WebView` /
      `canOpenURL`); no `branding` / `accent` in them; no status word. Colour: offer files use Tamagui tokens only — the
      microcopy gate's colour-literal check fails any hex / rgb / hsl, comments included (G23), with no allow-list entry.
    - `came_back`: the `AppState` listener is attached BEFORE `openPartnerForm`, `left` is seeded from `AppState.currentState`
      (the `whatsapp.tsx` shape), and it counts only when the opener returned `'opened'` and the app went `background` →
      `active`; `card_shown` once per card per shelf load.
12. **AC12 — copy.** Every new key is a FLAT dotted key and exists in en and hi; each new `$comment.<prefix>` exists in both
    files; a real-`t()` leg per interpolated key in both locales (no stray brace — the `marketplace-notice-copy.test.ts`
    template); en/hi parity passes; every new mobile offer file is listed in `microcopy.yaml` `code_globs`; the microcopy gate
    passes without an allow-list entry (copy AND `$comment` text); `partnerForm.notice` and `$comment.partnerForm` are
    byte-unchanged; dates render DD-MM-YYYY from an IST date string, never `toLocaleString('hi…')`.
13. **AC13 — go-live stays gated (QE23), records kept.** The new roster row exists with its legs open; Row 54 / 55 dated lines
    as QE23; Row 26 dated line (QE18); merge ≠ go-live. `friction-budget.md` carries a NEW row (`| payer | protects | event_type |`)
    for each forced step — the R5 step, the consent form, the withdraw confirmation — answering the 12.5b disposition's item 3
    (*"a new or amended row if it is a forced or optional step"*), plus a `**Story 12.3 disposition …**` block in the 12.5b
    shape; the friction-budget AC-4 check passes against the committed file. The `member-geo/index.ts` header
    carries the QE26 bullet.

## Tasks / Subtasks

- [x] **Task 0 — governance FIRST (no code before 0.3)** — 0.2, 0.3, 0.3b done 2026-12-01; 0.1 and 0.4 done 2026-12-01 (dev)
  - [x] 0.1 `git fetch origin`; `git diff --name-only 49c79179..origin/main -- packages apps scripts`; re-locate every G by
        function; re-grep the NUMBERS on every ref and worktree ([[feedback_check_story_branches_before_analysis]]); check the
        pino serializers + log sink retention for KC-2 (QE13).
  - [x] 0.2 (2026-12-01 — answered; Hindi read; note written, sent, RULED `-537`) BigDev answers QE3, QE12, QE16, QE21 and accepts or amends the rest as a set. BigDev reads the PQ3 Hindi drafts and
        the chrome keys' Hindi (a question dialog with the table) BEFORE the note is written. Then write
        `trustee-panel-routing-note-2026-12-01-12-3-member-offers.md` (WRITTEN 2026-12-01) from the TEMPLATE (§0 first; question, the one fact,
        options with an honest cost each, our reading, what is at stake, how much to trust; evidence LAST) carrying PQ1–PQ3.
        Status "WRITTEN, not sent" until BigDev confirms it went.
  - [x] 0.3 (2026-12-01 — `2026-12-01-538`, committed alone) Author-commit Decision ALONE on this branch: QE1–QE26 as answered; the variances it records (architecture
        §3.7 status → QE15; §3.2 `has_more` → QE2; §4.5 cold-start order → QE24; the UX bottom-bar → QE22; the epic's
        *"partner-trustee-curated"* met by `pariwar_admin` → QE3; `epics.md`'s *"owed to the Panel"* for `partner_form` wording →
        ruled by `-486` R5); QE25 AMENDS `-427` QE9 and `-429`'s visibility meaning BY NAME, and QE17 AMENDS `-427`
        Consequence 3 BY NAME (the withdraw path does not restore registering again) — author-commits, not Trustee text;
        QE26's re-trigger evaluation; the roster row (QE23); RVD2 answered (QE10). It supersedes NO Trustee-ratified text and
        quotes `-484` / `-486` / `-519` verbatim where it carries them out ([[feedback_supersede_never_reinterpret]]). Stage it in the scratchpad first; if the
        write is refused, ask once ([[project_decision_log_writes_user_inserted]]).
  - [x] 0.3b (2026-12-01 — v1.4) Amend THIS story to BigDev's answers BEFORE any code (footgun #67 (e)): rewrite each answered QE, and every AC /
        Task / Invariant that depends on it (AC10 / Task 1 / Task 7 on QE3; AC6 on QE12; AC7 + Task 7 on QE16; QE21 (B) adds a
        flag task), then bump the story version. An AC that forbids what a Task orders ships the Task
        ([[feedback_spec_edits_must_propagate_to_tasks]]).
  - [x] 0.4 Records (a separate commit after 0.3): `deferred-work.md` "Deferred from: story 12-3-…" with KC-1 … KC-9; dated lines
        (never "Closed by" before code) on 12.5 K-1, K-13 (incl. its OTHER signal — an erasure after delivery — which QE16 does
        NOT cover), 12.5b KB-1, KB-2, KB-3, KB-8 (fired; stays not built — KC-8), R2W2, 12.2 RD5 (QE20 — owner handed to
        `3-14` by name), 12.2's "The commission-disclosure question" (→ PQ1), the logo item (QE19), 12.2's build items (orphaned
        scope value, unlisted district, the four empty statuses, partner names / publication record — the shelf treats each as
        "reaches nobody", G26; + KC-9's reach fact), 12.1 C1, C5, C6 (PQ1–PQ3 + Row 54 (b) carry it), C8 (a) (the counsel half —
        still open, unchanged) and C8 (b) (owner 12.3, building — QE18), C9, C12, C13 — the FIRST of the two "C13" items in the 12.1 section
        (operator-assisted leads → 12.3 / 12.5; unchanged: the lead's actor is the session member) — never the closed 12.2 one,
        12.1's "`commission_terms` has no home" (re-trigger fired → carried inside PQ1), 12.1's external-URL CTA item (fired →
        the `partner_form` route via R5 + 12.5b's opener), RVD1 (its *"12.3's load test"* trigger: no load test here; trigger
        kept), RVD2, `-519`'s carried T2 item (ADR-0046's second question — *"a partner may receive the same details more than
        once"* — not this story's; unchanged), and `age_band` (the epic AC names "age"; still Not addressed — the grammar has no
        such clause and it would decrypt Tier-1 DOB; trigger unchanged); a dated note under 12.3 in `epics.md` that R5 is ruled
        (`-486`); the roster row; a dated pointer under Story 3.14 in `epics.md` for RD5 (QE20). NOT in 0.4 (each record waits for
        its evidence — [[feedback_record_unattested_no_backfill]]): the Row 26 / Row 54 (g) lines go with the migration
        (Task 1); the QE26 bullet goes with the code (Task 2); Row 54 (d) / Row 55 / Row 54 (i) go in Task 9.
- [x] **Task 1 — migration (AC9, AC10)** — under EITHER QE3 arm: `NNNN_marketplace-member-offers.sql` (≥ `0227`; re-grep every
      branch and worktree first) + journal entry (`when` above every sibling's). Always: `GRANT SELECT` to `twt_service` on
      `marketplace_lead_handoffs` and `marketplace_partners` (QE18, the `0217` precedent). QE3 A: the positions table,
      drizzle schema `schema/marketplace_module_shelf_positions.ts` (exported) and its policies in
      `policies/marketplace-module-shelf-positions-rls.ts`. The grants / policies catalog test pins all of it. `db:migrate` on a
      FRESH container (BigDev runs it if the classifier refuses). Committed WITH the migration: the Row 26 dated line and the
      Row 54 (g) line (QE18 — `twt_service` holds SELECT for the export; the sweep's own grant stays open).
- [x] **Task 2 — domain: audience, offerable, page, re-check (AC1–AC3, AC13)** — QE1, QE2, QE4, QE6: `marketplace/shelf.ts`
      (`loadMemberAudienceContext`, `isMemberInModuleAudience`, the offerable SQL fragment, `listShelfModulesForMember`,
      `checkMemberMayUseOffer`, `setModuleShelfPosition` — each DB function `(db, client, …)` with branded ids, G6), barrel
      exports; pure specs + live-DB specs under `packages/domain/tests/integration/marketplace/`; the QE26 bullet in
      `member-geo/index.ts`.
- [x] **Task 3 — domain: the four details, interests, withdraw (AC4, AC7)** — QE8, QE9, QE15, QE17, QE16: `lead-form.ts`
      (`readLeadFormDetails`, `leadDetailsDigest`), `interests.ts` (`listMemberLeadInterests(db, client, …)` and
      `withdrawLeadInterest(db, client, …)` — each `memberExists` then the standing reader, no audience check (QE6, QE17),
      `readMemberLeadShownAt(db, { pariwarId, memberId, leadId })` — the single-lead read of the handoff's `created_at` as an IST `YYYY-MM-DD` computed in SQL, keyed by
      the member, never naming `partner_reference` (G11), QE16 A's admin read); live-DB specs incl. the
      sweep-cancels-after-withdraw jobs leg.
- [x] **Task 4 — contracts + api-client (AC2, AC4–AC7)** — `packages/contracts/src/member-offers/` (strict DTOs, the I1 key-set
      test, `MEMBER_OFFERS_ERROR_CODES`), added to the barrel `packages/contracts/src/index.ts` (`export *` — check for name
      clashes); `createMemberOffersClient` in `packages/api-client/src/index.ts` (the `createMemberKnownPeopleClient` shape).
      OpenAPI: optional — no test requires member routes in `openapi/v1.yaml` and the recent member modules are absent; if
      emitted, the determinism check must pass (TR25 of 12.5b — compare with anchors resolved).
- [x] **Task 5 — API (AC2–AC8, AC10)** — QE5, QE7, QE10–QE13: `apps/api/src/modules/modules-shelf/{routes,handlers,errors,
      index}.ts`, registered in `server.ts`; the position route in `apps/api/src/modules/marketplace/` (+ QE16 A's read); a NEW
      `MODULES_SHELF_ROOTS` constant in `scripts/access-wrapper-invariants/check.ts` scanned like `MARKETPLACE_ROOTS` (the
      `FIELD_WORKER_ROOTS` precedent — do NOT edit `MARKETPLACE_ROOTS`); the local `uuidV5` helper + `LEAD_ID_NAMESPACE`; a
      declared 200 schema + bounded `limit` on both list routes (G15b); integration specs incl. the log capture (AC8), the
      forced-pagination spec, the partner-boundary spec seeing the new routes guarded, and `login-wall.spec.ts`.
- [x] **Task 6 — export (AC9)** — QE18: `data-export/assemble.ts` + `contracts/data-export` `ProfileSection` in ONE change; the jobs
      export test.
      ⚠ Dated 2026-12-01 (third review pass, P33): ticked for the build. AC9's `twt_service`-alone leg is NOT met (see the line under AC9; `12.3-W6`, Row 26).
- [x] **Task 7 — admin (AC10, AC7)** — the admin app does not use `@twt/api-client`'s client FACTORIES (it
      imports other helpers from it): add the calls in
      `apps/admin/src/api/client.ts` (beside the module calls) and the hooks in `apps/admin/src/api/hooks.ts` (beside
      `useModuleDetail` / `useRecordPartnerFormTotals`); the position field on `ModuleDetailPage` (+ QE16 A's list); `i18n-en.ts`;
      component tests extending `apps/admin/tests/module-detail.test.tsx`; microcopy gate (no "report" in `apps/admin/src/**`).
- [x] **Task 8 — mobile (AC5, AC11, AC12)** — QE12, QE14, QE15, QE22, QE24: `components/offer-shelf/*`, `app/(offers)/offer/
      [moduleId]/{interest,partner-page}.tsx` + `app/(offers)/offer-interests.tsx` (+ the group in `app/_layout.tsx` and its
      `_layout.tsx`; the `app-link-route-map` test extended — G19b), `lib/offers-api.ts`, the mount in `app/(tabs)/index.tsx`, the
      interests link, `clearOffersCache` at the FOUR sites (a per-site pin, the `known-people-session.test.ts` `block()` shape),
      the `came_back` `AppState` listener; the flat locale keys (en + hi) with `$comment.<prefix>` in BOTH files (PQ2 / PQ3 keys'
      `$comment` cite `-537` Q3 A, never DRAFT); real-`t()` legs; `microcopy.yaml` `code_globs`; Tamagui tokens only; the new offer-file fence; render tests
      (jsdom).
      Typed routes: generate `.expo/types` and run `tsc` both ways ([[project_mobile_typed_routes_worktree]]).
- [x] **Task 9 — docs, gates, records (AC13)** — the friction-budget rows + disposition in the root `friction-budget.md` (QE14: the
      R5 step, the consent form, the withdraw confirmation — answering the 12.5b disposition's item 3); the fences (partner-boundary,
      marketplace module state, access-wrapper, domain-accessor, the `apps/api` unit source fence —
      [[project_source_fence_lives_in_api_unit_suite]], microcopy, i18n parity, catalog registration); `ci:local` on a FRESH
      container named for this story (DB `twt_dev`; `DATABASE_URL=<story port>` on every push —
      [[project_prepush_hook_inherits_5432]]); the device pass on the emulator in Hindi with TalkBack, recorded per screen
      ([[feedback_run_emulator_pass_without_asking]]); `sprint-status.yaml` safe prepend; roster dated lines (QE23): Row 54 (d)
      *"withdraw act built by 12.3 — copy approval is PQ3"* once the withdraw route and screen are merged, Row 55 a pointer to
      the new row, Row 54 (i) only at `done`.

### Review Findings

Code review 2026-12-01 (`bmad-code-review 12.3 om worktree`; BigDev: "proceed with code-only diff, chunked") of
`story/12-3-member-module-shelf-eligibility-filter-scope-filter` at `2df8d25b`, diffed from the merge-base `1aa4c4ae` — NOT from the
frontmatter `baseline_commit: 49c79179`, which predates the rebase onto 6.39b and would pull in that story's 21 commits (150 files
against 80). The 8 records files were left out (72 files, +6,766 −10), in three chunks: C1 domain + contracts (26 files, +2,959), C2 API +
jobs tests + api-client + i18n + microcopy + the access-wrapper gate (21, +2,004), C3 admin + mobile (25, +1,803). Blind Hunter + Edge Case
Hunter + Acceptance Auditor per chunk (nine read-only runs in parallel), the load-bearing-invariant lens on the Auditor. 4 decision-needed,
28 patch (P15–P17 came from BigDev's answers to D1 / D3 / D4; P18–P22 from the second pass over the patch round; P23–P28 from the three-layer re-run), 9 defer (W5 came from D2, after a trace correction; W6 was found while fixing P13; W7 from the second pass; W8, W9 from the re-run), 39 dismissed; all four decisions resolved. Every finding was re-read at HEAD before it was rated; the layers' own severities were discarded. Nothing
here is pushed. Committed, in this order: `0b682d8a` (Decision `-539`), `250409af` (server, domain, contracts), `934b9584` (admin), `8ce67c88` (mobile), then these records.

Two places where the layers disagreed and the code settled it. The C1 Auditor found no behavioural defect and did not raise D1, which the
C1 Blind Hunter and Edge Case Hunter both did — D1 is CONFIRMED from the code (the sweep's P1 check and the two timestamps). A Blind Hunter
MEDIUM on `microcopy.yaml` (`(offers)` and `[moduleId]` read as glob metacharacters, so the new screens would be silently exempt) is FALSE:
`scripts/microcopy/check.ts` escapes `( ) [ ]` before it builds the regex, and exits 1 when a declared glob matches no file.

- [x] [Review][Decision] D1 — **RESOLVED 2026-12-01 (BigDev: "Widen the list", option A) → patch P15, with a Decision entry first.** The staff list of "interests withdrawn after the details were sent" leaves out a withdraw that lands while the send is in flight. MEDIUM. `listInterestsWithdrawnAfterDelivery` keeps only `c.revoked_at > h.delivered_at`. A withdraw commits at its transaction-start `now()`; the sweep stamps `delivered_at = clock_timestamp()` when the 2xx settles; so a withdraw between the claim and the settle sorts BEFORE `delivered_at` and the lead is never listed. The sweep's P1 check cancels a lead whose consent was revoked before the claim (`consent_revoked`), so a `delivered` row with a revoked consent is exactly "revoked in flight or after" — the `>` drops the in-flight half. The module's own header says an `attempting` row may still deliver (12.5 TR9), and `interests.spec` asserts the exclusion on purpose ("withdrawn BEFORE it was delivered"). Effect: the partner holds details the member then withdrew consent for, staff are never prompted, and the member's screen says "withdrawn"; the window is the partner request's duration, per lead. Found by the C1 Blind Hunter and Edge Case Hunter. QE16 A is BigDev's answered build decision (`-538`), not the Panel's — who on staff acts stays "not covered". Options: (A, recommended) drop the `>` — list every delivered lead whose consent is revoked, and relabel "withdrawn on"; cost: the withdrawn day can equal or precede the sent day, one test and AC7's wording change, and QE16 A's words "after the delivery" need a dated supersession line, not a re-reading; (B) keep it and record the window as a known gap; cost: the partner silently keeps data inside that window; (C) compare to the claim time; cost: `claimed_at` is cleared when the row leaves `attempting`, so it needs a new column and a migration. [`packages/domain/src/marketplace/interests.ts:252`; `packages/domain/src/marketplace/lead-handoff.ts:406, 479`]
- [x] [Review][Decision] D2 — **RESOLVED 2026-12-01 (BigDev, re-asked on the corrected facts: "Narrow and carry") → defer W5; no Panel note, no code change.** A member who is frozen, has left or is terminated cannot record a withdrawal for details a partner already holds. ⚠ **TRACE CORRECTION 2026-12-01, after BigDev chose "Route to the Panel" and before any note was written: the reach is narrower than this entry first said, and the rating drops from MEDIUM to LOW; D2 was RE-ASKED on the corrected facts and RESOLVED (below).** A left (`withdrawn`), erased (`anonymized`) or terminated member holds no session at all — login and refresh are denied and their sessions are revoked (`apps/api/src/modules/auth/member/member-auth.service.ts:229-244`, `member-auth.handlers.ts:86-104`, `termination-block-seam.ts`) — so for them the only way a withdrawal or an erasure reaches a partner is the ratified staff path, `-484` Q6 A (carried as K-13 / KC-7, not built, trigger: the first partner agreement); that is not 12.3's refusal. What 12.3's refusal alone blocks is a FROZEN member: they keep a session, the shelf and the interests list are empty for them and the route answers 404, until the freeze lifts (a freeze is an overlay that lifts; `account_frozen` is a cancel word, so the sweep drops a pending send for it for good). The 12.3 note's Told 3 had already told the Panel that such a member "can act on none". The entry as first written follows, unedited, and its options are superseded by the re-asked question. `withdrawLeadInterest` and the route's pre-check refuse every standing stop with the uniform 404 (QE6), and the interests list is empty for them, so no screen reaches the button. The story's reason is "Withdraw refused for them loses nothing: the 12.5 sweep already cancels every pending send" — true only for a lead not yet delivered; for a delivered one the withdrawal is never recorded and D1's list never fires. A search of this story, the routing note and `deferred-work.md` finds the staff-signal item (K-13 / QE16) and nothing that weighs this case. Found by the C1 Blind Hunter only; traced here in `interests.ts:164-165`, `handlers.ts:429` and the QE6 text. Panel gate (template §0): stripped of citations the sentence is "a frozen member cannot withdraw consent for details a partner already holds" — a consent basis and what the Trust owes a member, so it looks like the Panel's (or counsel's), not the reviewer's; the engineering half (letting only the revoke through) is mine once it is ruled. NOT routed yet — BigDev to say whether a note is written (§0 first; the E4 commands before it goes). Options: (A, recommended) route it: write the note, build nothing until it is ruled, and record the premise limit meanwhile; cost: a Panel sitting's attention, and the gap stays open until then; (B) keep as built and record that QE6's "loses nothing" holds only before delivery; cost: a stopped member's withdrawal for delivered details is impossible and unrecorded; (C) let the revoke (not the lists, not the shelf) through for frozen / left / terminated now and tell the Panel afterwards; cost: a consent-basis change made before it is ruled, and which standings count is part of the question. [`packages/domain/src/marketplace/interests.ts:164-165, 192-195`; `apps/api/src/modules/modules-shelf/handlers.ts:429`; story QE6]
- [x] [Review][Decision] D3 — **RESOLVED 2026-12-01 (BigDev: "Key it", option A) → patch P16, with a Decision entry first.** The interest's `details_digest` is an unkeyed SHA-256 over the plaintext name, mobile, district and language, and it is stored in the consent payload. MEDIUM. `leadDetailsDigest` hashes the canonical JSON of the four; `interest` writes `details_digest` into `consent_records.consent_payload` (readable by anyone with database access, and in the member's own `consent_records.json`). A ten-digit mobile is 10^9–10^10 values, so anyone holding the digest and a guessed name can confirm a guess offline; the repo's convention for hashes of identifiers is a keyed HMAC (the dedup keys). QE8 as ratified says "SHA-256 digest" and the C2 Auditor classed it spec-mandated, so changing it supersedes QE8's word — BigDev's call (security design; nothing is disclosed to a third party, so not the Panel's). Found by the C1 Blind Hunter and the C2 Auditor (F11). Options: (A, recommended) key it — the form carries an HMAC (the KMS HMAC key already exists) and the consent payload stores that; cost: one KMS HMAC call on each form load and each submit (mind the audit-per-HMAC lock note), and a dated supersession of QE8's "SHA-256"; (B) keep as ratified and record the exposure as accepted; cost: a guessable-input hash of Tier-1 data sits readable in a table staff can query; (C) keep the compare but drop the digest from the stored payload; cost: the record no longer shows which details the member agreed to. [`packages/domain/src/marketplace/lead-form.ts` `leadDetailsDigest`; `apps/api/src/modules/modules-shelf/handlers.ts:268`]
- [x] [Review][Decision] D4 — **RESOLVED 2026-12-01 (BigDev: "Announce the approved line", option A) → patch P17.** Nothing is announced to a screen-reader user when "Agree and send" succeeds. LOW-MEDIUM. `interest.tsx` clears the key, lifts the lock and calls `router.back()`; there is no live region and no `announce()`, and the only change is the card's date line on the screen behind. Checklist 13(d): a state the AC makes reachable (AC4 / AC7 — the interest recorded) must be announced, not just shown. The device pass fixed five defects and disclosed three observations that need new words (the card buttons spoken without the offer's name by TAB, TAB order, "रहने दें" closing silently); this one is not among them. Found by the C3 Auditor (F9) and Edge Case Hunter. Options: (A, recommended) announce the line the card already shows — `interests.shownOn` with the recorded date, approved by `-537` Q2 A — when the form closes; no new words; cost: one more place that line is spoken, and a device look; (B) add it to roster Row 62 (d)'s open observations beside the other three and leave it; cost: a member using a screen reader is not told, at go-live unless (d) closes first; (C) a new confirmation sentence; cost: new member-facing words, so it goes to the Panel with the other three. [`apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx:84-87`]
- [x] [Review][Patch] P1 — The interest form answers "This offer is no longer available" and drops the Idempotency-Key for every failure it does not name. MEDIUM. Only a timeout, `module.offer_busy`, `details_changed` and `interest_already_shown` are handled; a 409 `module.idempotency_in_progress` (the server's answer to a same-key retry while the first request still runs, or after P2's TTL), a network error (a non-`ApiError`), 429, 5xx and the 400s all reach `setOutcome('gone')` with `key.current = null`. A member whose interest WAS recorded is told it is gone, and the next press uses a new key. Fix: `idempotency_in_progress`, any non-`ApiError` and any 5xx / 429 keep the key and show the busy / unknown lines (withdraw already maps non-404 to busy); only the 404 codes mean gone; a leg per code (the render test covers timeout → same key → `details_changed` only). [`apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx:93-103`] (blind + edge + auditor C3; auditor C2 F3, F10)
- [x] [Review][Patch] P2 — A same-key retry after the 300 s claim TTL answers 409 "in progress" for a request that completed. MEDIUM. `idempotent()` calls `recordResult` without `extendTtlSeconds`; `claim()` reclaims only an expired `pending` row, so a `completed` row past `expires_at` returns `already_claimed`; `getResult` ignores an expired row; the handler throws `idempotencyInProgress()`; the hourly purge is the only way out. The client reuses the key on an unknown outcome, so this is the intended retry, and the domain replay that would answer 201 is never reached. Same 409 for up to 300 s when `recordResult` fails (the claim stays `pending`). Fix: `recordResult(key, result, { extendTtlSeconds })` as the data-protection route does; a leg that retries past the TTL (the lost-result leg deletes the row, so it never covers this). [`apps/api/src/modules/modules-shelf/handlers.ts:130-146` (`:141`); `packages/domain/src/idempotency/keyed-store.ts` `claim` / `getResult`] (blind + edge + auditor C2)
- [x] [Review][Patch] P3 — A withdraw refused with 404 shows the member nothing. MEDIUM. `run()` sets the outcome `gone` but `confirming` stays true; the "no longer available" line is rendered only in the `!confirming` branch and the confirm view renders only `busy`, so the question and both buttons come back with no message and no announcement (a standing change since the screen loaded, or an offer with no interest row). Fix: render the `gone` line inside the confirm view (or leave the confirmation on 404), in a live region; add the 404, busy and "Check again" legs (the render test covers the happy path only). [`apps/mobile/components/offer-shelf/WithdrawInterest.tsx:39-40, 63-94`] (blind + auditor + edge C3)
- [x] [Review][Patch] P4 — The Panel's sentence takes the partner's name from navigation params, not from the server. MEDIUM. `partnerEn` / `partnerHi` come from `useLocalSearchParams` and default to `''`; `usePartnerPage` returns only `{url}`. The route is deep-linkable (`app-link-route-map.test.ts` lists it), so a crafted link with a real in-audience `partner_form` module id makes the R5 sentence name any string while Continue opens that offer's real page; with no params the sentence renders with holes ("…directed to 's page, where  may ask…"; the copy test's missing-token check cannot see `''`). Rated MEDIUM, not the Blind Hunter's HIGH: it needs a crafted link, nothing is disclosed and the opened page is the real one — but the sentence is the Panel's R5 words and an arbitrary string inside them is a spoof of the Trust's own notice. Fix: take the name from the shelf cache by `moduleId` (or add the two names to the `partner-page` response) and show the "no longer available" line when it is missing; never render the sentence with an empty name. [`apps/mobile/app/(offers)/offer/[moduleId]/partner-page.tsx:26-27`; `apps/mobile/components/offer-shelf/OfferCard.tsx` (the push, ~:42-44)] (blind + auditor + edge C3)
- [x] [Review][Patch] P5 — The home shelf loads once per process and never asks again. MEDIUM. `useOfferShelfQuery` has `staleTime: 0` but the app's query client sets `refetchOnWindowFocus` / `refetchOnReconnect` to false and the home tab mounts once, so a shelf shown at launch stays until the process dies: an offer the Trust ended, a re-order, and a member who has since been frozen or death-reported all keep their cards, and QE6's server-side suppression never reaches a screen that does not ask. `useAnnouncementChannelsQuery` documents this exact trap (`-419` item 5) and adds an AppState-`active` and `useFocusEffect` refetch. Fix: the same, with `cancelRefetch: false`. [`apps/mobile/components/offer-shelf/useOfferQueries.ts:41-52`; `OfferShelf.tsx`; `apps/mobile/lib/query-client.ts:21-22`] (edge C3)
- [x] [Review][Patch] P6 — The consent record's words and locale are what the server guesses, not what the phone showed. MEDIUM. QE8: the text is "rendered ON THE SERVER through `t()` in the request's locale". The handler has no request locale and uses `details.preferred_language ?? 'hi'` — `members.preferred_locale`, the server's copy of the language. The app shows `chosenLocale ?? the phone's stored language ?? 'hi'`, so a member whose phone shows English while the server's value is still null (the language PUT dropped or pending) has the Hindi sentence and the Hindi partner name recorded as `checkboxTextShown` — words they never saw, in the one field that evidences consent. Narrow trigger; disclosed only in the Completion Notes ("Interpretation recorded"), not in `-538`. Fix: the submit body (`MemberOfferInterestRequest`, `.strict()`, this story's own contract) carries the locale the screen rendered (`hi` | `en`); the server renders `checkboxTextShown`, `locale` and the partner name from it and keeps the stored language only for the sealed `preferred_language`; a leg with a null stored locale and the phone in English. [`apps/api/src/modules/modules-shelf/handlers.ts:260-267`; `apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx:76-86`] (blind C2 + edge C3 + auditor C2 F1)
- [x] [Review][Patch] P7 — A counts report with the same (offer, kind) twice bumps the figure twice. LOW-MEDIUM. AC6: "each kind increments by exactly one per report"; the handler filters, sorts and bumps once per array element, the route schema is only `.min(1).max(20)`, and the test sends distinct events, so one request can add up to 20 to a partner-facing figure. Fix: `[...new Set(modules)]`; a leg with duplicates. [`apps/api/src/modules/modules-shelf/handlers.ts:379`] (blind C1 + C2, edge C2)
- [x] [Review][Patch] P8 — The partner's-page step: Back during Continue still opens the browser; a double tap opens it twice; Continue goes dead after the first open. LOW-MEDIUM. (a) No mounted check after `await page.mutateAsync()`: Back inside the 15 s call runs the unmount cleanup while `cleanup.current` is still null, then the await resumes, attaches an AppState listener nobody removes and opens the browser for a member who left. (b) `opened.current` is set after `openPartnerForm` returns while `isPending` is already false, so a second tap in that window sends a second POST (a second visit row and a second `went_to_partner` bump), a second listener and a second open. (c) After the first `'opened'`, `if (opened.current) return` swallows every press while the button still looks and is announced as enabled. Fix: an in-flight ref, a mounted ref, and Continue disabled once opened (Back re-enters the step); legs for each. [`apps/mobile/app/(offers)/offer/[moduleId]/partner-page.tsx:43-73, 81`] (blind + edge + auditor C3)
- [x] [Review][Patch] P9 — Outcome lines rely on a bare `accessibilityLiveRegion`, which is Android-only. LOW-MEDIUM. The repo's own note (`peer-request/announce.tsx`) says a line made reachable is spoken through `announcementPlan` / `AnnouncedText` — the live region on Android, `announceForAccessibility` on iOS — and `AnnouncedText` is already used in ten screens. The offer screens use the bare prop for the form's unknown / busy / changed / already / gone lines, the partner step's problem line, withdraw's done / unknown / busy lines, and the page-2 and load errors; the device pass was TalkBack, so an iOS VoiceOver user is never told. Fix: `AnnouncedText` for those lines; keep the withdraw "done" line single-spoken. [`interest.tsx:62, 160, 176`; `partner-page.tsx:89`; `WithdrawInterest.tsx:46, 54, 91`; `offer-interests.tsx`; `OfferShelf.tsx`] (edge C3, auditor C3 verdict 13(d))
- [x] [Review][Patch] P10 — The "fail-closed" exhaustive arms return a truthy value. LOW. `const _exhaustive: never = clause.kind; return _exhaustive;` returns the kind string and the scope arm returns the scope object, so a clause kind or scope that reaches runtime through a cast passes `.every` / `inScope` and the offer reaches everybody — the comment says "it reaches nobody (fail-closed)". Unreachable while the zod parse and the type check hold. Fix: `return false` in both arms. [`packages/domain/src/marketplace/shelf.ts:137-138, 155-156`] (blind C1)
- [x] [Review][Patch] P11 — The admin shelf section: a hidden status region, a silent 200-row cap, and a "saved" beside the old position. LOW. (a) The `module-shelf-reason` paragraph has `empty:hidden` (`display: none` when empty) while the comment says the point is an always-mounted status region; text arriving in a node that was just un-hidden is the case many screen readers do not announce — drop the class. (b) The withdrawn list asks for `limit=200`, the server maximum, and returns no cursor, so offer 201 onwards is missing and the table looks complete (four layers flagged it; the header says "⛔ cursor — a first-partner-scale list" on purpose) — show a note when the list reaches the limit. (c) `onSuccess` returns the invalidation, so `mutateAsync` waits for the refetch: a failed GET shows "The position was saved" beside the old position (the `position.data` branch outranks `isError`), and a hung GET holds Save disabled — `void qc.invalidateQueries` is the house pattern. [`apps/admin/src/modules/marketplace/ModuleShelfSection.tsx` (the `module-shelf-reason` paragraph; the list's `limit`); `apps/admin/src/api/hooks.ts` (the position mutation); `apps/admin/src/api/client.ts`] (blind + edge C3; blind C1 + C2)
- [x] [Review][Patch] P12 — Words and comments that claim more than is true (closure honesty, checklist 10). LOW. (a) `$comment.interests` in both `marketplace.json` files and the `WithdrawInterest.tsx` header say the words are the Panel's, approved as written — `interests.withdrawConfirmYes` ("Withdraw") and `interests.withdrawConfirmNo` ("Keep it") are chrome (not in the routing note's tables, not in `APPROVED`); say so, and fix `offer-copy.test.ts`'s count comment ("20 approved (… interests 8)": `APPROVED` lists 18). (b) The `handlers.ts` header says "every step tested": the 503 `offer_busy` leg is a unit mapping of a hand-built error (the Completion Notes say so) and the key release is unpinned. (c) `member-geo/index.ts:67` still says "Do not read either discharge above as discharging this one" with three discharges above it, and the 12.3 bullet does not say 10.4 remains the sole standing trigger (QE26). (d) `apps/mobile/app/_layout.tsx:180-181`: the `(offers)` screen and its comment sit between the Story 3.17 fee comment and the `(fee)` screen it describes. (e) `apps/mobile/lib/marketplace-i18n.ts:5-6` still says "Today it holds ONE key … Production caller until Story 12.3". [`packages/i18n/locales/{en,hi}/marketplace.json:17`; `apps/mobile/components/offer-shelf/WithdrawInterest.tsx:3`; `apps/mobile/tests/unit/offer-copy.test.ts:52`; `apps/api/src/modules/modules-shelf/handlers.ts:8`; `packages/domain/src/member-geo/index.ts:67`] (auditor C1 F5, C2 F2 / F9, C3 F6 / F7; blind C3)
- [x] [Review][Patch] P13 — Tests that claim more than they prove. LOW-MEDIUM. (1) AC7 "a concurrent second withdraw → 200" has no two-connection leg and the `ConsentStateError` arm (`interests.ts:184-186`) is never entered — the sequential repeat takes the already-revoked branch, so deleting the try/catch leaves every test green (checklist 2). (2) AC4 / QE25 no-name-on-record → 404 on the form and the submit: no leg calls `checkMemberMayUseOffer` with an unnamed member on a `trust_sends` offer and the API spec's `member()` always inserts a KYC row — swapping the predicate at `shelf.ts:462` stays green because the null read answers 404 anyway. (3) TR34: `partner-offer-interests.spec.ts` runs a hand-copied query (no `consent_records` join, no ordering) under `twt_service`, not the export's own read — call the real one under the role. (4) The test titled "every route … answers `private, no-store`" asserts the header on `GET /offers` only; all seven handlers set it and the interest-form response carries the decrypted name and mobile. (5) AC4's 503 leg and "key released" are unpinned; most refusal legs lack the TR22 control write (`details_changed`, `offer_route_mismatch`, the language 400s, `interest_already_shown`); "a refusal writes no audit line" on withdraw is not asserted. (6) `deriveLeadId` has no golden vector — the tests compute the expected ids with it, so a change of namespace, separator or casing passes and breaks replay of an in-flight key. (7) The contract test "language null only with a required choice" parses one valid object and cannot fail; the digest key-order test passes by construction; the NFC/NFD test is titled Devanagari and uses `Café`. (8) Mobile legs for P1, P3 and P8, and a second page of the shelf and of the interests list fetched end to end. [`packages/domain/tests/integration/marketplace/interests.spec.ts:226`; `apps/api/tests/integration/member-offers.spec.ts:211, 227`; `packages/domain/tests/integration/data-export/partner-offer-interests.spec.ts:70`; `apps/api/tests/unit/modules-shelf.test.ts`; `packages/contracts/tests/member-offers.test.ts`; `packages/domain/tests/marketplace/lead-form-digest.test.ts`] (auditor C1 F1-F4, C2 F2 / F4-F8 / F12; blind C1 / C2 / C3)
- [x] [Review][Patch] P14 — The partner-named button label may be cut on a long Hindi name. LOW. `OfferCard.tsx` renders `shelf.card.openPartnerPage` with the partner's name as bare Tamagui `Button` children; the house knows a Button label is one line and cut on native (`noTextWrap` plus its own `Text`, as in `BigButton.tsx`), so the action words after a long name can go. The device pass used a six-character name. Fix: the house recipe, and a look on the device with a long Hindi name. [`apps/mobile/components/offer-shelf/OfferCard.tsx:49`] (auditor C3 F8, edge C3)
- [x] [Review][Patch] P15 — (from D1) The staff list names every delivered lead whose consent is revoked, not only one revoked after `delivered_at`. MEDIUM. Order: FIRST an author-commit Decision entry (BigDev's answer to D1) that varies QE16 A's words "after the delivery" — dated, quoting QE16 A as answered in `-538`, naming the in-flight window as the reason; then code. Drop `AND c.revoked_at > h.delivered_at` (a `delivered` row with a revoked consent was, by the sweep's P1 check, revoked in flight or after); keep `status = 'delivered'`. Tests: flip the "withdrawn BEFORE it was delivered" leg of `interests.spec` to expect the lead listed, add a leg for a lead revoked while `attempting` and settled after, keep a leg showing a lead cancelled before the send is NOT listed. Staff copy: the section note says "after the details were sent" — make it say a withdrawal made while the details were being sent is listed too (`apps/admin/src/modules/marketplace/i18n-en.ts`); AC7's wording gets a dated annotation, not a rewrite. [`packages/domain/src/marketplace/interests.ts:252`; `apps/admin/src/modules/marketplace/i18n-en.ts`; `packages/domain/tests/integration/marketplace/interests.spec.ts`] (blind + edge C1)
- [x] [Review][Patch] P16 — (from D3) Key the details digest. MEDIUM. Order: FIRST an author-commit Decision entry that supersedes QE8's "SHA-256" (dated, quoting QE8 as answered in `-538`, naming the offline-guess reason). Then `leadDetailsDigest` becomes an HMAC through the KMS HMAC key the repo already uses for identifier hashes, with the member and the module bound into the input; the form carries it, the submit recomputes it, and the consent payload stores it (a hex string, so the contract does not change); one HMAC call on each form load and each submit (read the audit-per-HMAC lock note before wiring it). Tests: the digest is deterministic and differs per member and per module; the key-order test calls the real canonicaliser (today it passes by construction); the stored payload carries no plain SHA-256 of the four details. [`packages/domain/src/marketplace/lead-form.ts` `leadDetailsDigest`; `apps/api/src/modules/modules-shelf/handlers.ts:217, 256, 268`; `packages/domain/tests/marketplace/lead-form-digest.test.ts`] (blind C1, auditor C2 F11)
- [x] [Review][Patch] P17 — (from D4) Announce the recorded interest when the form closes. LOW-MEDIUM. When `mutateAsync` resolves, speak the line the card already shows — `interests.shownOn` with the response's `shown_at` (approved by `-537` Q2 A; no new words) — through `apps/mobile/lib/announce.ts` (TalkBack drops an identical repeat; use the helper, not a bare live region), then `router.back()`. A leg that the announce fires once with the date and none on a failure. A device look with TalkBack is owed and belongs to roster Row 62 (d). [`apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx:84-87`] (auditor + edge C3)
- [x] [Review][Patch] P18 — (second pass) The form's Back hold applies to a TIMEOUT only. MEDIUM. P1 as first applied treated every non-`ApiError` as an unknown outcome that holds Back. A 2xx whose body is not JSON (a captive portal) or does not fit the schema (`schema.parse` in the api-client's `call`) throws a `SyntaxError` / `ZodError` every time, so "Check again" came back the same way and the member could not leave the form — before P1 they were told "no longer available" and were free to go. `interestFailure` now carries `holdBack`, true only for `CallTimeoutError`, the one unknown outcome the rule names ([[feedback_timeout_is_unknown_outcome_not_failure]]); a dropped connection, an unreadable 2xx and a 409 `idempotency_in_progress` still keep the key and still offer "Check again", with Back free. Legs: the failures table gained the `held` column and a `SyntaxError` row; a mutant (every non-ApiError holds again) turns two legs red. [`apps/mobile/components/offer-shelf/useOfferQueries.ts` `interestFailure`; `apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx` `locked`] (second-pass reviewer)
- [x] [Review][Patch] P19 — (second pass) The work after a recorded interest is outside the `try`. LOW. The announce and `router.back()` ran inside the same `try` as `mutateAsync`, so a throw from either (a speech service gone) reached the catch, was mapped to "unknown" and locked Back after the interest was recorded. The success path now runs after the `try`; the announce is wrapped on its own (a courtesy — the interest IS recorded and the member must still leave). A leg with a throwing announce; a mutant turns it red. [`interest.tsx` `run`] (second-pass reviewer)
- [x] [Review][Patch] P20 — (second pass) A kept key belongs to ONE request. LOW. `busy` keeps the key (a 5xx may have committed) but the language radios stay live, so a member could switch `preferred_language` and press again with the SAME key — the server replays the FIRST attempt and records the first language while the screen says "recorded". The key is now minted per (key, language chosen): the same choice reuses it, another choice mints a new one (a new key on a committed first attempt ends in `interest_already_shown`, which is the truth). A leg; a mutant turns it red. [`interest.tsx` `run`] (second-pass reviewer)
- [x] [Review][Patch] P21 — (second pass) A reopened withdraw confirmation starts clean. LOW-MEDIUM. Opening the confirmation never reset the outcome, so after a 500 or a 404 and "Keep it", the next Withdraw showed the old "busy" / "no longer available" line (and spoke it again on mount) with no request made. Opening the confirmation now sets the outcome to null (the line kept UNDER the button after "Keep it" stays until then). A leg; a mutant turns it red. [`apps/mobile/components/offer-shelf/WithdrawInterest.tsx`] (second-pass reviewer)
- [x] [Review][Patch] P22 — (second pass) Two test-fidelity gaps. LOW. The failures table's route-mismatch row used a 404; the server answers 409 (`routeMismatch` is a `ConflictError`) — the row now says 409 and carries a comment that `interestFailure` matches on the CODE. The API spec's P2 test was titled "outlives the 300 s claim and replays" but asserts the stored expiry is pushed past the claim (the discriminator) and then replays inside the 300 s window; its title now says what it checks. [`apps/mobile/tests/unit/offer-shelf-render.test.ts`; `apps/api/tests/integration/member-offers.spec.ts`] (second-pass reviewer)
- [x] [Review][Defer] W7 — (second pass) The consent record names the WORDS the server rendered, not the words the app showed: the client sends no copy version, so an older installed build that shows older words is recorded as the current ones [`apps/api/src/modules/modules-shelf/handlers.ts` `INTEREST_CONSENT_COPY_VERSION`, the `consentPayload`] — deferred (nothing is released; the app and the server move together today; trigger: the FIRST change to the consent words after a release — send the app's copy version in the submit body and compare it to the server's; a hostile client can only choose between the two languages, so this is no worse than `agreed: true` being client-asserted)
- [x] [Review][Defer] W8 — (re-run) A NEW-key press after a lost-response commit on a last-place offer answers 404 "no longer available" for an interest that IS recorded [`packages/domain/src/marketplace/commands.ts` `decideLead`] — deferred (12.5's decision order puts `slots_exhausted` BEFORE `already_submitted`; the same-key retry replays first, so only a member who LEAVES the form after an unanswered press and re-enters mints a new key — P23 closes the in-form path; trigger: the first capacity-limited offer; fix: in 12.5's order, or the app reading `has_interests` first)
- [x] [Review][Defer] W9 — (re-run) A cold deep link, or a shelf not in the cache, shows the partner step as "no longer available" for an offer that is live [`apps/mobile/app/(offers)/offer/[moduleId]/partner-page.tsx` `known`] — deferred (P4 as specified: the step takes the Panel's sentence's name from the shelf cache only, and a name it cannot verify is ⛔ rendered; the line is existing copy; a truthful "loading" or "open it from the shelf" line is NEW member words — the Panel's; trigger: the first deep link to the step)
- [x] [Review][Patch] P23 — (re-run) While a key is KEPT the language is FROZEN. MEDIUM. P18 let a dropped connection, a 409 `idempotency_in_progress` and a 5xx keep the key with Back free, and P20 minted a new key when the language changed — so after an unanswered press a member could switch language and press again: a SECOND key racing the first request. The server answers it `interest_already_shown` (the first request's language stays, the member's switch is lost silently) or, on a last-place offer, 404 "no longer available" for an interest that is recorded. The language radios are now disabled — DOM and the a11y state — while a key is kept (`keyKept`, set from `interestFailure(...).keepKey`); a refusal that drops the key unfreezes them. P20's per-language key logic is removed (it can no longer trigger). Found by the Blind Hunter and the Edge Case Hunter independently. The old P20 test is replaced; a mutant (radios not frozen) turns the new one red. [`apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx`]
- [x] [Review][Patch] P24 — (re-run) The form's submit is ONE flight. LOW-MEDIUM. P8 gave the partner step an in-flight ref and the form got none; Tamagui's `disabled` lags on Fabric, so two presses can land in one tick. `submit.isPending` follows only the LATEST mutation, so the second request's 409 `idempotency_in_progress` unlocked Back, the radios and "Check again" while the first request was still running — and a member who left then had the first request's continuation run `announce` and `router.back()` from an unmounted screen. `run()` now returns while one is in flight. A leg with two presses in one tick (one request); a mutant turns it red. [`interest.tsx` `run`] (Edge Case Hunter)
- [x] [Review][Patch] P25 — (re-run) After "details changed" Submit waits for the reload, and a reload that fails is said. LOW. A 409 `details_changed` reloads the form; a FAILED reload keeps the old data (TanStack Query v5), so the screen showed the old details, "details changed" and an enabled Submit carrying the OLD digest — each press 409'd again, or the 404 was learned a press later. Submit is now off while the reload is fetching or has failed, and a failed reload says why (the same by-code line the first read uses: "already shown" / "no longer available" / "could not load"). Legs: the reload in flight, a reload that lands re-enables Submit with the NEW digest, a reload that fails; two mutants. The server enforces the digest either way — this removes the loop. Flagged twice before (first-review BH3-9, ECH3-7) and dismissed as self-correcting; four layers have now raised it. [`interest.tsx`] (Edge Case Hunter)
- [x] [Review][Patch] P26 — (re-run) The admin P11 test proves what its title says, and the refetch failure is an alert. LOW. The test was titled "a hung GET ⛔ holds Save" but used a rejected GET, which `invalidateQueries` swallows — so the old `return qc.invalidateQueries(...)` would have passed it. Split in two: a refetch that NEVER answers must not hold "saved" (the old shape hangs `mutateAsync`), and a refetch that fails is said beside the old position. The failure line is now `role="alert"` (a screen-reader admin hears "saved", then that the position shown is stale). [`apps/admin/tests/module-detail.test.tsx`; `ModuleShelfSection.tsx`] (Blind Hunter, Acceptance Auditor)
- [x] [Review][Patch] P27 — (re-run) Tests and wording that claimed more than they proved. LOW. (1) The KNOWN-GAP export leg asserted only SQLSTATE 42501; it now asserts `permission denied for table consent_records`, and the `readPartnerOfferInterests` JSDoc no longer says a spec runs it "under that login" (it runs under `twt_app` + `twt_service`, with the `twt_service`-only refusal pinned). (2) P2: a DIRECT leg moves the stored expiry back 301 s and the retry still replays (a mutant without the extension fails it). (3) P16: a call-site pin — another OFFER's digest and another MEMBER's digest (identical name and mobile) are 409 `details_changed` at the live route; each one's own is recorded; mutants dropping the member id or the module id from the digest input fail it. (4) P6(c) gained its own-world control write. (5) The contract's "SHA-256" wording on `MemberOfferDetailsDigest` is now the HMAC. (6) `interestFailure` matches the contract's `MEMBER_OFFERS_ERROR_CODES`, ⛔ bare literals (the in-progress code could drift unseen). (7) A live concurrent-withdraw leg (five keys: 200 ×5, revoked once). ⚠ A mutant that removes the `ConsentStateError` catch SURVIVES that live leg — the race rarely reaches the arm; `withdraw-concurrent-revoke.test.ts` is what pins it, and the leg's title says so. [`partner-offer-interests.spec.ts`; `assemble.ts`; `member-offers.spec.ts`; `dto.ts`; `useOfferQueries.ts`] (Blind Hunter, Acceptance Auditor)
- [x] [Review][Patch] P28 — (re-run) Decision `-539`'s Status line said "committed ALONE" while nothing was committed. LOW (process). It now says it was written BEFORE the code it governs and is to be committed ALONE as the first commit of the patch round, and that the line is corrected at the commit if the order changes ([[feedback_record_unattested_no_backfill]]). [`.decision-log.md`] (Acceptance Auditor)
- [x] [Review][Defer] W1 — The shelf's batch cap: the cursor names an offer the member is not in the audience for, and an empty page with a cursor renders as "no shelf" [`packages/domain/src/marketplace/shelf.ts:381-383`; `apps/mobile/components/offer-shelf/OfferShelf.tsx:37`] — deferred (not reachable at first-partner scale; owner this story's follow-up; trigger and fix in `deferred-work.md`)
- [x] [Review][Defer] W2 — A member whose stored name is 121–200 characters can never submit (the seal caps `full_name` at 120, signup at 200; a 500 every try) [`packages/domain/src/marketplace/lead-member-fields.ts:53`] — deferred (12.5's seal schema is the owner; this story is its first caller)
- [x] [Review][Defer] W3 — A district-scoped offer matches on the district's NAME, so "Bilaspur" in two states reaches both [`packages/domain/src/marketplace/shelf.ts` `inScope`] — deferred (the ratified byte-identical scope model from 12.1, TR4; trigger: the first district-scoped offer)
- [x] [Review][Defer] W4 — A repeat withdraw writes a new `module.lead_interest_withdrawn` audit pair though nothing was revoked [`apps/api/src/modules/modules-shelf/handlers.ts:427-453`] — deferred (the repeat answering 200 is QE17; ledger noise only)
- [x] [Review][Defer] W5 — (from D2) A frozen member cannot record a withdrawal for details a partner already holds until the freeze lifts; a departed member's withdrawal or erasure reaches a partner only through the staff path of `-484` Q6 A [`packages/domain/src/marketplace/interests.ts:164-165, 192-195`; `apps/api/src/modules/modules-shelf/handlers.ts:429`] — deferred (BigDev, 2026-12-01, "Narrow and carry": settled at the first partner agreement as already planned, with KC-7 / K-13; no Panel note, no code change; QE6's "loses nothing" holds only before delivery — recorded in `deferred-work.md`)
- [x] [Review][Defer] W6 — The data export reads tables the production jobs login may not hold: `twt_service` has no SELECT on `members` or `consent_records`, and 0227's header says the login "inherits ONLY `twt_service`" [`packages/domain/migrations/0227_marketplace-member-offers.sql:5`; `packages/domain/src/data-export/assemble.ts` `readPartnerOfferInterests`] — deferred (found while fixing P13 (3): the first TR34 leg ran a hand-copied query without the `consent_records` join; roster Row 26 (a) is the open owner; a pointer line is under Row 26 and the spec pins the known gap)

**The patch round (2026-12-01, committed in `250409af` / `934b9584` / `8ce67c88` after Decision `-539` in `0b682d8a`; ⛔ pushed) — what was done and how it was checked.** BigDev chose "Apply every patch". Decision [`2026-12-01-539`](../../.decision-log.md#decision-2026-12-01-539) was written FIRST (it varies QE16 A and supersedes QE8's "SHA-256"). The server, domain, contracts and admin patches were applied in this session; the nine mobile patches by a background agent confined to `apps/mobile`, whose report was then re-checked here. Every new test was run against a MUTANT of its fix and went red (four server mutants, two admin, the withdraw race arm, four second-pass mobile mutants; the mobile agent's own proofs for P1, P3, P4, P5, P6, P8, P14, P17), and each file was restored byte-identical. A fresh read-only pass over the patch diff (the second pass) found P18–P22 and W7; it found the server, the keyed digest, P15, P7, P5, P8 and P4 sound. **Results at the end:** mobile 147 files / 3012 tests, `tsc` and eslint clean; admin 117 / 2663; API `member-offers.spec` 22/22, `marketplace-admin.spec` 52/52, unit 16/16, live on the story's container (`twt-12-3-pg`, :5448); domain unit 4549 and the live marketplace / data-export / member-geo directories 345; jobs 90; contracts 22, api-client 2, i18n 130; typecheck of contracts, domain, api-client, i18n, api, admin, jobs and mobile; eslint on every changed source file; the gates access-wrapper, domain-invariants, partner-boundary, governance-boundary, marketplace-module-state, microcopy, friction, pii-scrape and i18n-parity. **Honest limits:** (1) a FULL `ci:local` was ⛔ run on the new tip — owed, on a fresh container; (2) the TalkBack device pass is ⛔ re-run on the changed screens (P1, P3, P4, P5, P8, P9, P14, P17) and nothing was looked at on iOS — roster Row 62 (d) says so; (3) P10's two `return false` arms are unreachable while the zod parse and the types hold, so they have ⛔ a unit leg *(corrected 2026-12-01, third pass P34: unreachable in production but CONSTRUCTIBLE in a test by stubbing the schema's parse. `shelf-audience.test.ts` now has both legs, each red against the `return _exhaustive` revert)*; (4) P13 is partly met: the AC7 race arm is proven by a mocked unit test, ⛔ a two-connection live leg; the AC4 503 `offer_busy` leg is still a unit mapping of a hand-built error (the key RELEASE is now pinned live); not every refusal leg got a control write (added for `details_changed`, `offer_route_mismatch` and the language 400; `interest_already_shown` already had one); (5) the first TR34 leg could not be kept as written — see W6.

**The re-run (2026-12-01; its fixes are in the same three code commits) — a three-layer pass over the patch round (38 files, +1,570 −339; one chunk).** BigDev chose "re-run code review" and, of the three options, the whole patch round in one pass: Blind Hunter on the diff alone, Edge Case Hunter and Acceptance Auditor with the worktree, the Auditor checking each of P1–P22, Decision `-539` and the checklist. **No HIGH.** The Auditor found every P1–P22 implemented as the story says and `-539` matching the code on both items; no W-item built; no member-visible word changed. The real finding was MINE: P20's language-keyed key interacting with P18's narrowed Back hold (P23) — found by two layers independently — plus the missing in-flight guard on the form (P24) and four smaller (P25–P28). 11 findings dismissed (listed below). **Results after the fixes:** mobile 147 files / 3015 tests; API `member-offers.spec` 24/24 + `marketplace-admin.spec` 52/52 + unit 16/16 live on the story's container; domain live (export + marketplace + unit dirs) 996; contracts 1915 and api-client 56; admin 117 / 2664; typecheck of contracts, domain, api-client, api, admin and mobile; eslint on every changed source file; the gates microcopy, friction, access-wrapper, domain-invariants, partner-boundary, governance-boundary, pii-scrape, i18n-parity. Each new test was run against a mutant of its fix: P23, P24, P25 (two mutants), the P2 direct leg, the P16 call-site pin (member id, then module id) all go red; ⚠ the live concurrent-withdraw leg does NOT catch a removed `ConsentStateError` catch (disclosed in P27). The honest limits of the first round stand (a full `ci:local`, the TalkBack device pass on the changed screens, nothing on iOS).

Dismissed (39). The ones a layer rated MEDIUM or higher, so they can be overruled: the microcopy globs (escaped, above); "`agreed` is never read" (the route schema is `z.literal(true)`, `dto.ts:125`); "draft / scheduled offers pass the re-check" (it skips the offerable rule on purpose, TR29, and the form and the submit also run `checkModuleLeadAllowed`, which refuses `not_active`, `outside_window` and `slots_exhausted`); "the partner URL has no shape check" (`https` and canonical form are enforced at write, `filters.ts:518`); "table-wide `twt_service` SELECT on the handoffs table" (QE18, the 0217 precedent); "a vacuous `toHaveTextContent('')`" (jest-dom fails it when the text is non-empty); "`showDate` on a timestamp" (`MemberOfferDate` is a strict `YYYY-MM-DD` regex); "withdrawn shown for any revocation" (nothing else revokes these consents); geo QE26 "does not fire" (ratified, `-538`); "Back is locked in the unknown-outcome state" (the ratified rule — a timeout is an unknown outcome); "`language_choice_required` against the stored language" (the server derives both from one field); the `localhost` API fallback (the same line in four sibling files); "a retry after the offer ended gets 404" (QE4 before the store, by design); "the 500 log carries `err.name` only" (QE13); "the position cannot be cleared" (no DELETE grant, by design). The rest were low and ratified design, handled elsewhere, or already covered by a patch above. **Dismissed in the re-run (11):** `ConsentStateError` "for other reasons" (it has ONE meaning — both throw sites in `revokeConsent` say "consent is already revoked"); the staff list "relying on an invariant it cannot check" (a delivered lead withdrawn long BEFORE its delivery would show a withdrawn date before its sent date — that is the list DETECTING a sweep bug, not a defect in it); the 24 h replay "moves the cliff" (a retry after a day on a key held in a screen's ref is not a path — recorded in the P2 comment); Back held for a timeout that recurs on a blackholed network (the ratified rule, dismissed in the first review); withdraw not getting P1's mapping (a non-404 is "busy" with a NEW key, and a repeat withdraw is a 200 with `revoked: 0`); Continue disabled for good once the browser opened (P8 (c) as specified); "SPOKEN before the form leaves" overstated (announce-then-pop is a device look, owed and disclosed); the admin 200 limit duplicated (a constant tied to the server's maximum would need a contracts home — a first-partner-scale list); a required `locale` with no transition (nothing is released); the foreground refetch counting cards nobody saw (`card_shown` is "rendered", QE12 A); a duplicate of W7.

**The third pass (2026-12-01; `bmad-code-review 12.3 on worktree`; BigDev: "Patch round") — Blind Hunter + Edge Case Hunter + Acceptance Auditor (with the load-bearing-invariant lens) over the patch round's code at `f3fc72fc`, `2df8d25b..f3fc72fc` (38 files, +1,722 −351; one chunk). This is the first review to read P23–P28. 1 decision-needed (D5, resolved → P35), 7 patch (P29–P35), 3 defer (W10–W12), 6 dismissed. Every finding was re-read at HEAD before it was rated, and the layers' own severities were discarded. The Auditor found every P1–P28 implemented as stated and no AC regressed; its checklist verdicts were covered except family 10 (closure honesty), which gave P32–P34. Not yet applied; nothing pushed.**

- [x] [Review][Decision] D5 — RESOLVED 2026-12-01 by BigDev: "Widen now" (option A) → P35, governed by a new author-commit Decision `2026-12-01-540` (varies `-539` item 1), committed ALONE before the code. The staff list leaves out a withdrawn lead whose details MAY have reached the partner but which never reached `delivered`. MEDIUM. `packages/domain/src/marketplace/interests.ts:255` keys on `h.status = 'delivered'`. Trigger: an attempt ends without a known answer (a timeout, a dropped connection or a lapsed lease are released back to `due`; a lapse on the last attempt is `failed_delivery:outcome_unknown`), so the partner may hold the four details. The member then withdraws, and the sweep cancels the row (`consent_revoked`), or it stays `failed_delivery`. `-539` item 1's own reason ("the partner holds the details either way") reaches this case, but its rule does not, so staff are never prompted. This is not the Panel's question: the list is an internal staff signal, QE16 and `-539` are author-commit, and who tells the partner stays `-484` "not covered". Options: (A) widen now: `status = 'delivered' OR attempt_count > 0`, with a "may have been sent" mark on the row and a sentence in the section note (staff chrome; a new author-commit decision varying `-539` item 1); (B) defer, with the trigger "before roster Row 62 `module-shelf-live` is met"; (C) dismiss. ⚠ Dated 2026-12-01: option A's rule (`attempt_count > 0`) rested on a false premise; superseded by `-541` → back to delivered-only, the case deferred as `12.3-W13` (see P35).
- [x] [Review][Patch] P29 — After "details changed", a reload that FAILS leaves Submit disabled for good, with no way to retry in place (Blind + Edge). MEDIUM. `stale` stays true on `isRefetchError`; the form query is re-read on neither focus nor foreground; `run()` returns early. Fix: beside `offer-form-stale`, a "Check again" button (`offers.checkAgain`, existing words) that calls `form.refetch()`, disabled while fetching, with its state passed explicitly; add a leg (reload fails → press → reload lands → Submit enabled). [apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx:97]
- [x] [Review][Patch] P30 — Withdraw has no single-flight guard (the P24 cause: Tamagui's `disabled` lags on Fabric). Two presses in one tick send the same key twice, and the second's 409 `idempotency_in_progress`, if it arrives after the first's 200, turns "done" into "busy". LOW. Fix: a `flight` ref, as P24 does; a two-presses-in-one-tick leg. [apps/mobile/components/offer-shelf/WithdrawInterest.tsx:31]
- [x] [Review][Patch] P31 — Withdraw drops its key on an answer that never came (any non-`ApiError`) and on 409 `idempotency_in_progress`, so the next press mints a new key. This does not match P1's mapping on the form. LOW (the server's withdraw is idempotent by offer, so the data is unharmed). Fix: KEEP the key in both cases, and still show the busy line: no new words (W10 covers the unknown line's words). Add a leg per case. [apps/mobile/components/offer-shelf/WithdrawInterest.tsx:44]
- [x] [Review][Patch] P32 — The interest form's header comment still says Back and the button lock for EVERY unknown outcome. P18 narrowed that to a timeout, and the comment at `:50` already says so (Auditor). LOW. [apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx:7]
- [x] [Review][Patch] P33 — AC9's last clause ("a leg runs the export's read under `SET LOCAL ROLE twt_service`") is now provably unmet: the KNOWN-GAP leg pins `42501` on `consent_records`, deferred as W6 / Row 26. Yet AC9 and Task 6 `[x]` carry no dated line, while AC7 and QE8 each got one (Auditor). LOW. Fix: a dated "Not met; deferred as W6" line under AC9 and Task 6. [_bmad-output/implementation-artifacts/12-3-member-module-shelf-eligibility-filter-scope-filter.md:913]
- [x] [Review][Patch] P34 — P10's fail-closed arms have no test, and the records call them "unreachable … so ⛔ a unit leg". They are unreachable in production but constructible by a cast, which is exactly what P10's finding described, so a revert to `return _exhaustive` stays green (Auditor). LOW. Fix: two legs in `shelf-audience.test.ts` (an unknown clause kind and an unknown scope, each built `as never`, each → false; each run against the revert mutant), and correct the records' limit (3). [packages/domain/src/marketplace/shelf.ts:137]
- [x] [Review][Patch] P35 — (from D5) Widen the staff list to every withdrawn lead whose details MAY have reached the partner: `h.status = 'delivered' OR h.attempt_count > 0`, the consent withdrawn. Each row gets a "may have been sent" mark (delivered ⇒ sent; otherwise ⇒ may have been sent, with no "sent on" date), the section note gets one sentence, and the contract, the admin client and the copy are updated. Add domain + API + admin legs (an attempted-then-cancelled lead and a `failed_delivery` lead are listed and marked; a never-attempted cancelled lead is not), each run against a mutant. Governed by Decision `2026-12-01-540`, written first. [packages/domain/src/marketplace/interests.ts:255] ⚠ **SUPERSEDED 2026-12-01 by Decision `2026-12-01-541` (BigDev: "Back to delivered-only") — REVERTED before any push.** A fresh review of this patch round found -540's premise FALSE: `attempt_count` rises at the CLAIM and is kept by exits that send nothing (the member-side cancel, module cancels, W8 refusals, `address_refused`), so the usual withdraw-while-queued lead (claimed, then cancelled `consent_revoked`) would have shown as "may have been sent". The code is back to -539's rule; the domain leg is now a REGRESSION leg (red against the -540 predicate). The case is carried as `12.3-W13`.
- [x] [Review][Patch] P36 — (re-review of the third patch round) "Check again" was offered beside a SETTLED reload answer ("no longer available" for a 404 / route mismatch, "already shown"): the same read gives the same answer. LOW. Now offered only for a reload that may succeed next time; the P25 404 leg asserts no button (red against the mutant that always shows it). [apps/mobile/app/(offers)/offer/[moduleId]/interest.tsx:97]
- [x] [Review][Patch] P37 — (re-review) One assertion in the P30 leg could never fail (`offer-withdraw-busy` is absent whenever the outcome is done — that branch renders only the done line); removed. The leg still fails without the flight guard (`toHaveBeenCalledTimes(1)`). LOW. [apps/mobile/tests/unit/offer-shelf-render.test.ts]
- [x] [Review][Defer] W13 — (from -541) A withdrawn lead whose request MAY have reached the partner (timeout, dropped connection, a non-2xx answer) but which was never recorded as delivered is NOT on the staff list, so staff are not prompted [packages/domain/src/marketplace/interests.ts] — deferred by `-541`; evidence route: the dispatcher's `module.lead_handoff_attempted` audit line (needs an index on `audit_log_entries.resource_locator` for a list read)
- [x] [Review][Defer] W10 — Withdraw's unknown outcome says "Your interest may or may not have been recorded", which is the interest form's timeout line (approved by `-537` Q3 A for THAT act), shown after a WITHDRAW press [apps/mobile/components/offer-shelf/WithdrawInterest.tsx:55] — deferred, pre-existing (in the code at `2df8d25b`); a withdraw-specific line is new member-facing copy, so it is a wording question, not a patch
- [x] [Review][Defer] W11 — The shelf's foreground / focus re-read JOINS a running `fetchNextPage` (`cancelRefetch: false`), so page 1 is not re-read; and "Show more" during a re-read cancels it [apps/mobile/components/offer-shelf/useOfferQueries.ts:100] — deferred; narrow timing, and the next focus or foreground re-reads
- [x] [Review][Defer] W12 — The partner's-page step flips to "no longer available" when the home shelf re-reads under it after the member returns from the partner's page: the offer ended, or a higher-placed offer pushed it past the loaded pages [apps/mobile/app/(offers)/offer/[moduleId]/partner-page.tsx:36] — deferred; the same cache-only gate as W9, and the page has already opened


**Re-review of the third pass's patch round, and its correction (2026-12-01, before any push; BigDev: "complete owed stuff then open pr", then "Back to delivered-only").** One fresh read-only reviewer (edge-case method) over the patch round's 579-line code diff found ONE real MEDIUM: -540's premise was false (P35 above), plus LOWs: the copy "(no answer from the partner)" was false for answered sends (moot after the revert), a stale handler doc (accurate again after the revert), P36 and P37. Decision `2026-12-01-541` was committed ALONE (`dae38e80`); then P35 was reverted file by file to `f3fc72fc` (the admin, contract and API files are byte-identical to it again) and P36 / P37 were applied. **The admin real-browser check owed for P35 is MOOT:** this round leaves no admin change. ⚠ The `ci:local` started on `d6e8b5e9` was STOPPED mid-run (it was testing the superseded code) and its container was removed.

**The third pass's patch round (2026-12-01; BigDev: "Widen now" on D5, then "Apply every patch").** Decision `2026-12-01-540` was written FIRST and committed ALONE (`dacf79a3`); then the code, then these records. P35: the domain query lists `status = 'delivered' OR attempt_count > 0` (consent withdrawn); `delivered_on` is nullable in the contract; the admin cell says "May have been sent (no answer from the partner)", and the note and caption say so. AC7 has a second dated line. P29: "Check again" beside the stale line reloads the form in place. P30 / P31: withdraw is one flight, and keeps its key on a non-`ApiError` and on 409 `idempotency_in_progress`. P32: header comment. P33: dated "not met" lines under AC9 and Task 6. P34: two fail-closed legs (the schema parse stubbed), and records limit (3) corrected. **Checked:** every new leg was run against a mutant of its fix and went red. The mutants were the admin cell reverted to the bare `delivered_on`; the predicate back to `status = 'delivered'` and widened to `attempt_count >= 0`; the contract not nullable (the API's response schema refuses the row); `return _exhaustive` restored; the reload button inert; the flight guard removed; and the key always dropped. Results: mobile 147 files / 3,019 tests, admin 117 / 2,665, API unit 1,220, contracts member-offers 23, domain marketplace unit 673, live on `twt-12-3-pg` (:5448) API `marketplace-admin` + `member-offers` 76/76 and domain marketplace + export 317/317; `turbo typecheck` 19/19, ESLint clean on every changed file, microcopy gate green. **Honest limits:** (1) a FULL `ci:local` was NOT run on the new tip; it is owed on a fresh container. (2) The TalkBack device pass is NOT re-run on the changed screens (the form's reload button, withdraw), and nothing was looked at on iOS: roster Row 62 (d). (3) The admin "may have been sent" cell was NOT seen in a browser. (4) No review layer has read THIS patch round.

Dismissed (6): the claim that `offer-copy.test.ts` asserts 18 keys while `APPROVED` holds 20 is FALSE (`APPROVED` holds 18); the staff list counting a revocation that is not a withdrawal (the only path that revokes a lead's consent is the withdraw; the WhatsApp, Telegram and claims revokers touch their own consents); the KMS HMAC per form load and submit (the cost `-539` item 2 accepted; it runs after the scope tx commits at both call sites); two spoken lines colliding after a failed reload (the stale line mounts only when the reload fails, seconds after the outcome line); repeated timeouts holding Back (BigDev's rule that a timeout holds Back until answered; "Check again" stays offered); iOS inactive→active blips re-reading the shelf (cost only; a second call joins the running fetch).

## Dev Notes

### Current state (what this story changes, what must be preserved)

- **`packages/domain/src/marketplace/`** — the built primitive (12.1 / 12.2 / 12.5 / 12.5b). **Changes:** three NEW files and
  barrel exports. **Preserve:** `lead-handoff.ts` UNTOUCHED (fence (c)); no `withCompensatingAudit` in the domain; `project.ts`
  the only projected-column writer; the admin read shapes unchanged (the shelf adds its own field-picked read).
- **`apps/api/src/modules/marketplace/`** — admin routes. **Changes:** the position route (+ QE16's read). **Preserve:** the
  `module.manage` guard chain, the tone gate, step-up on publish, every 12.2 / 12.5b refusal.
- **`app/(tabs)/index.tsx`** — **Changes:** one mount between `<RenewalStatusWidget />` and `<LifeEventsEntry />` (QE22) — still
  below My Pool. **Preserve:** the My Pool card topmost (Story 8.2), every other entry and its order, the tab title pin, and
  `<RenewalStatusWidget />` appearing exactly once in the file, comments included (`joining-fee-home-card.test.ts`).
- **`lib/session-context.tsx`** — **Changes:** `clearOffersCache` at the FOUR sites (terminated-during-refresh, rejected refresh,
  `signIn`, `signOut` — where `clearNomineeLinksCache` sits). **Preserve:** each site's existing clears.
- **`apps/mobile/tests/unit/app-link-route-map.test.ts`** — **Changes:** also refuse a multi-segment URL that starts with a root
  dynamic segment. **Preserve:** its two listed root dynamic routes.
- **`packages/domain/src/member-geo/index.ts`** — **Changes:** one dated bullet (QE26). **Preserve:** the 6.17 / 10.15 bullets
  and 10.4 as the sole standing trigger.
- **`data-export/assemble.ts`** — **Changes:** one `profile.json` key. **Preserve:** direct schema imports (NOT the barrel — init
  cycle), every existing section.
- **`marketplace.json` (en/hi)** — **Changes:** new keys. **Preserve:** `partnerForm.notice` and its `$comment` byte for byte.

### Traps (TR)

- **TR1** — `getCurrentMemberState` defaults to `pending-kyc` for an empty stream: run `memberExists` first, or a non-member
  passes an eligibility clause naming `pending-kyc` (G5).
- **TR2** — `readMemberStandingP2toP5` needs `memberExists` first and takes `{ fieldsGone }`: read its JSDoc and the sweep's call
  for what `fieldsGone` means on a path with no sealed envelope; do NOT guess `true`.
- **TR3** — `listAccountFrozenMemberIds` reads the GUC `app.pariwar_id` without `missing_ok`: call it only inside a scoped
  transaction, or it throws.
- **TR4** — Byte identity: no trim, no case fold, no Unicode normalisation on either side of the scope compare (12.2 TR7).
- **TR5** — The window is half-open: `valid_until` itself is NOT offerable. Compare in SQL with the DB's `now()`, never JS `Date`
  ([[project_ist_vs_utc_test_date_window]], [[project_db_clock_ordering_tests_tie]]).
- **TR6** — The seal must run with NO transaction open and never on the caller's client (12.5b TR28); a KMS round trip inside the
  scope transaction would hold the module row lock.
- **TR7** — On `{ replayed: true }` write nothing more — recording the consent first mints a second consent row on every replay
  (12.5 QE18).
- **TR8** — `actor` must be `'member'` and `actorId` the SESSION member; never a member id from the request (C13 / I11 of 12.1).
- **TR9** — `revokeOpenConsentsOfType` revokes every lead of the member: use the per-artifact list + `revokeConsent` (G12).
- **TR10** — `listConsentsForArtifact` compares lower-case and includes revoked rows; branded ids are lower-case already
  ([[project_branded_ids_lowercase]]); count OPEN rows for the 404 rule.
- **TR11** — `checkModuleLeadAllowed` needs a `leadId`; for the form read (no lead yet) pass a throw-away random id and map
  every refusal as QE5's table says (`already_submitted` → 409, the form is NOT served) — or add a thin domain wrapper; do NOT
  change its order (12.5b TR27). On the SUBMIT pass the derived id (QE5), so a replay is seen before `not_active` /
  `slots_exhausted`.
- **TR12** — A cast-induced 22P02 aborts the transaction: validate UUIDs in JS before SQL (12.2 TR19).
- **TR13** — The compensating wrapper writes its intent on its OWN transaction; nesting two wrappers writes two intents and, on a
  throw, two `_rolled_back` lines — assert both in the failure leg. The domain never calls the wrapper.
- **TR14** — Fastify answers 400 to an empty JSON body: the app sends `{}` on bodyless POSTs
  ([[project_fastify_empty_json_body_400]]); rate-limit keyed per member must be on `preHandler`
  ([[project_rate_limit_prehandler_hook_order]]).
- **TR15** — `t()` throws on a missing key or param; tokens are SINGLE braces (`{partner}` — 12.5b variance 1). Stubs call the
  real `t()` ([[feedback_stub_must_call_not_transcribe]]).
- **TR16** — Hindi: escapes and typed characters can land raw; scan added lines with `python3 -I`, never bare perl
  ([[project_unicode_escapes_written_raw]]).
- **TR17** — `useMarketplaceT()` returns a fresh closure — it defeats `memo` ([[project_uset_fresh_closure_memo_trap]]).
- **TR18** — No FlatList inside the home `ScrollView`; render loading / empty / error OUTSIDE any list
  ([[project_fabric_flatlist_empty_populated_crash]]).
- **TR19** — `gcTime: 0` in a hook beats a keeping client; removal tests must assert in the press tick
  ([[project_query_gctime_blinds_removal_tests]]); TanStack `onSettled` runs before `onSuccess` callbacks of `mutate()`
  ([[project_tanstack_onsettled_before_success]]).
- **TR20** — TalkBack drops an identical announcement: use `announce()` from `lib/announce.ts`, and `AnnouncedText` /
  `useAnnounceOnChange` from `components/peer-request/announce.tsx` ([[project_talkback_drops_identical_announcement]]).
- **TR21** — Contracts tests are outside tsc: run them ([[project_contracts_tests_outside_tsc]]).
- **TR22** — Markdown in JSDoc: `**cl.3**` contains `**/` ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR23** — Prettier is not enforced: hand-format ([[project_prettier_not_enforced]]).
- **TR24** — The microcopy gate fails "report" in admin code, test ids AND comments ([[project_microcopy_gate_scans_admin_code]]).
- **TR25** — Superuser CI hides grants: the position table's privileges are proven by the catalog test, not by green specs.
- **TR26** — Known live-DB flakes: push from a FRESH container; a domain red hides 8 packages — re-run the whole job
  ([[project_known_livedb_test_failures]]).
- **TR27** — `card_shown` must not count per re-render: once per card per shelf load, gated in component state.
- **TR28** — A `vitest -t` filter with parentheses matches nothing and exits 0 ([[project_vitest_t_filter_regex_false_green]]).
- **TR29** — Do NOT apply the offerable rule before the idempotency replay (QE4): a retry of a submit that took the last place,
  or landed just before `valid_until`, must still answer 201.
- **TR30** — A client-chosen lead id is a cross-tenant collision oracle on the GLOBAL `module_lead_id_uq` (G8b); derive it.
- **TR31** — A log assertion on a test server without `buildServer(deps, { logStream })` passes vacuously; prove the capture with a
  positive control first (G15).
- **TR32** — `recordConsent` takes a `Db` — pass `scopeTx.tx`; `submitModuleLead` / `recordLeadHandoff` take `scopeTx.client`; all
  three then share ONE transaction. Read the stored details in a short scoped transaction and decrypt AFTER its commit.
- **TR33** — The MODULE must be in the derived lead id AND in both idempotency store keys: `createKeyedStore` does no
  fingerprinting, and the lead-id index is GLOBAL (G8, G8b).
- **TR34** — The export reads as `twt_service` in production; superuser CI hides a missing grant. Pin the grant in the catalog
  test and run one leg under `SET LOCAL ROLE twt_service` (G18, QE18).
- **TR35** — A `(group)/[x]` route is `/:x` — use the `offer/` segment (G19b); the route-map test's regex is blind to
  multi-segment URLs until extended.
- **TR36** — The microcopy gate fails ANY colour literal in a `code_globs` file, comments included (`#363` is a hex); use tokens
  (G23).
- **TR37** — `NULLS LAST` breaks a row-value keyset compare; the cursor carries `valid_from::text`, never a JS `Date` (QE2).
- **TR38** — A JSX comment quoting `<RenewalStatusWidget />` fails `joining-fee-home-card.test.ts` (G19).
- **TR39** — `$comment` lines in `marketplace.json` are scanned for banned words ("death report", "user") and must be mirrored in
  the Hindi file (G23).

### Carried to sibling stories (KC) — record in `deferred-work.md` "Deferred from: story 12-3-…" at Task 0.4

- **KC-1 → Story 12.4** — the client's structural absence: the shelf, its link, its queries and its interests link must not
  mount, call, cache or render for a frozen / death-reported member. 12.3's server returns the empty page and uniform 404s (QE6),
  which is NOT (a)–(e). Nothing on the client knows "frozen" today (G21) — 12.4 owns the signal. The interests screen is part
  of the surface.
- **KC-2 → Story 12.3 Task 0.1 / roster QE23 (c)** — the production log sink's retention for the routes' `warn` / error lines
  (KB-2).
- **KC-3 → Story 12.6** — an offer past `valid_until` is filtered by the shelf (QE2) but stays `active` until 12.6 archives it.
- **KC-4 → no owner — the partner logo** (`-433` QE8). Trigger: a partner supplies a logo for a live offer.
- **KC-5 → the Panel (PQ1–PQ3)** — ✅ DISCHARGED 2026-12-01 by `-537` (Q1 A, Q2 A, Q3 A): the built sides stand unchanged. Counsel's
  half (KC-6) stays open; if counsel requires a member to know who holds their details, Q2 returns to the Panel.
- **KC-6 → counsel / Row 54 (b)** — whether the member's right to know who holds their data requires the download to say the
  details were sent to the partner (QE18 builds without it; PQ2 (iii)); with the counsel question already written for 12.5.
- **KC-7 → K-13 (12.5)** — who on staff tells the partner, and the agreement's words (QE16); and K-13's other signal, an erasure
  after delivery, which this story does not build.
- **KC-8 → no owner — `trust_sends` counts** stays KB-8; its trigger fired at this create-story and it stays NOT built.
- **KC-9 → no owner — the admin wizard's reach facts** (`-433`) do not say that a `trust_sends` offer whose audience admits
  `pending-kyc` now loses members with no name on record (QE25). Trigger: the first `trust_sends` offer published with a
  `pending-kyc` clause or a `members-all` audience.

### Testing standards

- Domain: pure specs under `packages/domain/tests/marketplace/`; live-DB specs under `packages/domain/tests/integration/marketplace/` using `_fixtures.ts`
  (v2 manifests, both routes) and `_lead-handoff-fixtures.ts`; geo fixtures from the banners audience specs. The story's OWN
  container (DB `twt_dev`).
- API: integration specs per route (known-people specs are the template), the partner-boundary spec, `login-wall.spec.ts`, a log
  capture for AC8, the KMS fake recording calls and the pool-idle probe for the seal.
- Jobs: the existing tick test extended with "withdraw → cancelled `consent_revoked`"; the export test.
- Admin: vitest component tests ([[project_jsdom_disabled_button_keeps_focus]] for focus legs).
- Mobile: vitest + jsdom render tests (`home-prompt-cards-render.test.ts` template), real-`t()` copy tests
  (`marketplace-notice-copy.test.ts`), source fences, the per-site cache-clear pin (`known-people-session.test.ts`), the
  home-mount pin (`joining-fee-home-card.test.ts`) ([[project_mobile_vitest_and_expo_install_traps]]).
- Every refusal test asserts the reason AND a control write afterwards; prove each new guard RED by reverting it once.

### Project Structure Notes

- Domain stays in `packages/domain/src/marketplace/` (NOT `packages/marketplace` — the 12.1 precedent); three new files.
- API: new `apps/api/src/modules/modules-shelf/` (architecture's `modules-shelf`); the member URL vocabulary is `offers`.
- Contracts: new `packages/contracts/src/member-offers/` (`modules/index.ts` says the member shape does NOT belong there).
- Mobile: architecture names `modules/` for the member view; the house pattern is `components/<feature>/` + an `app/(group)/` —
  follow the house pattern (`components/offer-shelf/`, `app/(offers)/`). No new package ([[feedback_no_premature_package]]).
- **Variance — placement:** FR-65 and the epic put the shelf below My Pool on home; the UX spec's bottom-bar line makes it a tab.
  Built per FR-65 (QE22), recorded in the author-commit.

### References

- `_bmad-output/planning-artifacts/epics.md` — Epic 12 header, Story 12.3 (AC + the 12.1 / 12.2 / 12.5 / K-12 notes), 12.4, 12.5b.
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` — FR-64–FR-67, UJ-10, SM-C3, OQ-4.
- `_bmad-output/planning-artifacts/architecture.md` — §3.2 pagination, §3.7 (+ its `-483` / `-485` annotations), §4.5, §4.15.
- `_bmad-output/planning-artifacts/ux-design-specification.md` — Module Shelf partner brand integration; Pattern 7; tone lines.
- `_bmad-output/planning-artifacts/sprint-change-proposal-2026-11-21-k12-partner-form-route.md` (+ 2026-11-22 addendum).
- `trustee-panel-routing-note-2026-11-21-12-5-partner-lead-data.md` (Q2's and Told 8's promises) ·
  `trustee-panel-routing-note-2026-11-21-12-5b-partner-form-route.md` · `trustee-panel-routing-note-TEMPLATE.md`.
- `.decision-log.md` — `-103` (D1, the geo re-trigger), `-427`, `-429`, `-433`, `-483`, `-484`, `-485`, `-486`, `-487`, `-488`,
  `-489`, `-519`.
- `deferred-work.md` — 12.1 C1, C5, C6, C8 (a)/(b), C9, C12, C13 (the first), `commission_terms`, the external-URL CTA, RVD1,
  RVD2; 12.2 RD5, the commission-disclosure question + build items; 12.5 K-1, K-13; 12.5b KB-1–KB-3, KB-8, R2W2; `-519`'s T2 item.
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 54 (b), (d), (e), (g), (i), 55, 26.
- Counsel file for 12.5 (Q6, Q10 — "WRITTEN, NOT yet sent", Row 54 (b)).
- `packages/domain/src/member-geo/index.ts` (re-trigger header) · `apps/jobs/src/data-export.ts` · `packages/domain/migrations/
  0215_marketplace-lead-handoffs.sql`, `0195_…`, `0217_…` (the `twt_service` grant precedent).
- Mobile tests: `app-link-route-map.test.ts`, `joining-fee-home-card.test.ts`, `partner-form-link.test.ts`,
  `marketplace-notice-copy.test.ts`, `known-people-session.test.ts`.
- Story files `12-1-…`, `12-2-…`, `12-5-…`, `12-5b-…` · `docs/tone-review-checklist.md` · `friction-budget.md` (repo root;
  12.5b disposition).
- `packages/domain/migrations/0193_marketplace-modules.sql` (`module_lead_id_uq` note) · `schema/consent_records.ts`
  (`ConsentPayload`) · `apps/api/src/middleware/error-mapping/index.ts` · `apps/api/tests/integration/forced-pagination.spec.ts`.
- Code: `packages/domain/src/marketplace/{filters,commands,read,lead-handoff,lead-member-fields,partner-form}.ts`,
  `banners/audience.ts`, `member-geo/resolve.ts`, `member/{read,overlay}.ts`, `claim/death-report.ts`, `consent/{write,read}.ts`,
  `apps/api/src/modules/known-people/`, `apps/mobile/app/(tabs)/index.tsx`, `components/nominee-links/`,
  `lib/partner-form-link.ts`, `lib/marketplace-i18n.ts`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story` ("12.3 on worktree, rebase first"), 2026-12-01.

### Debug Log References

- **2026-12-01 — the rebase (before any code).** `git fetch origin`: `origin/main` had moved `49c79179` → `1aa4c4ae` (21 commits —
  Story 6.39b landed). Backup branch `backup/12-3-pre-rebase-2026-12-01` + LOCAL annotated tag `archive/12-3-pre-rebase-2026-12-01`
  (`4f447fc1`, the pre-rebase tip; not pushed). Conflicts only in the two newest-first ledgers: `sprint-status.yaml` (branch entries
  on top) and `.decision-log.md` (`-537` above `-536`; the shared `---` separator restored by hand — the known trap). Verified: per
  file, the sorted `-U0` changed-line set vs `origin/main` equals the pre-rebase set vs `49c79179`; `-537` and `-538` byte-identical to
  the backup; YAML parses, 332 rows. ⚠ `baseline_commit: 49c79179` in the front matter is no longer the branch point (now
  `1aa4c4ae`); kept as written. Old commit ids cited in records (`.decision-log.md` `-537` / `-538`, the routing note, the ledger)
  now resolve only through the tag:

  | old | new | what | patch-id |
  |---|---|---|---|
  | `a0c5c537` | `6b5df10a` | story v1.2 (created + validated) | differs (ledger context; same lines) |
  | `c9853458` | `0f1ccea2` | the Panel routing note | identical |
  | `7002c1d9` | `485de394` | Decision `2026-12-01-537` | differs (decision-log context; same lines) |
  | `5fb8f92f` | `74bd0fff` | story v1.3 | identical |
  | `f01c1060` | `77179423` | Decision `2026-12-01-538` | identical |
  | `4f447fc1` | `d9a30ec1` | story v1.4 | identical |

- **2026-12-01 — ledger letters.** 6.39b (landed first) holds `2026-12-01a`–`h`, `j`, `k`; this branch had taken `d`, `h`, `i`.
  Whichever lands second relabels ⇒ 12.3's `d` → `l` and `h` → `m` ("RELABELLED from" in each line); `i` was free on every ref and
  stays. Dev-start entry `2026-12-01n`.
- **2026-12-01 — Task 0.1 results.** `git diff --name-only 49c79179..origin/main -- packages apps scripts`: only 6.39b's claims files
  (claims API / admin / contracts / domain `claim/*`, migrations `0224`–`0226`, `events/registry.ts`, `claim.json` copy,
  `tests/integration/_helpers.ts`). Nothing under `marketplace/`, `member-geo/`, `member/`, `consent/`, `data-export/`,
  `known-people/`, `apps/mobile/app/(tabs)/index.tsx`, `lib/session-context.tsx` or the fences ⇒ G1–G27 stand as derived.
  NUMBERS re-grepped on every ref: migrations highest `0226` ⇒ this story takes **`0227`** (journal `when` above `1797999360000`);
  decisions — this branch's `-537` / `-538` are the newest; roster highest Row 61 ⇒ **Row 62**; `PERMISSION_CATALOG_VERSION` 67;
  ADR highest `ADR-0047`. **KC-2:** `apps/api/src/server.ts` builds Fastify's DEFAULT pino logger (`{ level: LOG_LEVEL ?? 'info' }`
  — no `redact`, no custom serializers), so an `info` request line carries `req.url` and the error mapper logs the whole `err`;
  no production log sink or retention period is recorded anywhere in the repo (`nightly-integrity.yml`: the live sink is the
  Category-5 graduation) ⇒ QE13's route `logLevel: 'warn'` + id-free error logs are load-bearing; the retention half is Row 62 (c).
- **2026-12-01 — Task 0.4 deviation (recorded, not hidden).** The task asks for *"a dated pointer under Story 3.14 in `epics.md`"*
  for RD5, but `epics.md` has NO Story 3.14 section (row `3-14-lock-in-expiry-producer` exists only in `sprint-status.yaml`). The
  pointer is a dated comment beside that row instead, and RD5's own dated line says so.
- **2026-12-01 — Task 9 device pass (Pixel_9 AVD, Android dev client, Metro from this worktree, the local API on a story container;
  app language हिन्दी; a seeded joined member with NO stored language, KYC name "रीना कुमारी सिंह", district Patna; offers seeded
  through the real `authorModule` / `activateModule` by an untracked `apps/api/device-seed-12-3.local.ts`, deleted after).**
  Per screen:
  - **Home shelf** — "सदस्यों के लिए ऑफ़र" below the fee card; each card shows the partner (Hindi name), the offer, the description and
    one action; a `trust_sends` card after a submit shows "आपने 01-12-2026 को रुचि दिखाई।" + "मेरी रुचि वापस लें"; a withdrawn one
    "आपने 01-12-2026 को अपनी रुचि वापस ली।" with no button; the link "जिन ऑफ़र में आपने रुचि दिखाई" below the cards. `card_shown`
    rose by one per card per shelf LOAD (13 → 15 across a relaunch and the refetch after a submit; TR27 — not per re-render).
  - **Interest form** — title "इस ऑफ़र में रुचि दिखाएँ"; the lead line, the four details (the name WHOLE, `+919811122233`, Patna),
    the language question naming the partner, the partner's-terms line, the consent sentence, ONE button "सहमत हूँ, भेजें". The
    button is OFF until a language is picked (dump: `offer-submit enabled=false` → `true` after हिन्दी — after fix 3 below). The
    stored consent: locale `hi`, `copyVersion` `interestForm.consent@2026-12-01-537`, the Hindi text.
  - **Submit** — returns to home and the card flips to "रुचि दिखाई" (after fixes 1–2); one lead per press (DB count +1 each time).
  - **Withdraw** — "मेरी रुचि वापस लें" → "क्या आप इस ऑफ़र से अपनी रुचि वापस लेना चाहते हैं?" with "वापस लें" / "रहने दें" →
    "वापस लें" → the card reads "…अपनी रुचि वापस ली।"; the DB: the lead's consent `revoked_at` set, reason
    `member_withdrew_interest` (the lead row stays `due` for the dispatcher's `consent_revoked` tick, as designed).
  - **Interests screen** — title from the group layout; newest first; the withdrawn interest shows both dates and no button; the
    others keep "मेरी रुचि वापस लें".
  - **Partner's-page step (LIC, `partner_form`)** — the notice ALONE ("आपको एलआईसी के पेज पर भेजा जा रहा है, …") with "आगे बढ़ें" /
    "वापस जाएँ"; "वापस जाएँ" returns home and counts nothing more; "आगे बढ़ें" opened Chrome (`went_to_partner` +1) and Back to the
    app counted `came_back` +1 (`card_opened` +1 on each open of the step).
  - **TalkBack (TTS off, focus walked with TAB, speech read from logcat `SpeechControllerImpl`)** — home: "सदस्यता शुल्क. Heading",
    every offer button by its Hindi text + "Button", the interests link; the form: "checked. हिन्दी. Button" / "not checked. English.
    Button" / "सहमत हूँ, भेजें. Button" (before fix 3 it said "… Button. disabled" on a working button). A submit with TalkBack ON
    returned home with no crash. **Second TalkBack round (fresh container, a re-signed-in member, after `cc19d637`):** the
    withdraw press said NOTHING (the pressed button vanished, focus fell to the top, the question had no announcement) and the
    partner's-page step said only "Navigate up. Button" (empty header title; TAB skips the notice) — fixes 4–5 below; after them
    TalkBack logged *"क्या आप इस ऑफ़र से अपनी रुचि वापस लेना चाहते हैं?"* on the press AND on a repeated press (sent distinct by
    `announce()`), *"आपकी रुचि वापस ले ली गई है।"* after "वापस लें" (the done line's own live region — it was already spoken before
    the fix), and *"आपको एलआईसी के पेज पर भेजा जा रहा है, जहाँ एलआईसी आपसे संपर्क की जानकारी माँग सकता है।"* on opening the LIC
    step; Continue → Chrome → Back with TalkBack on counted `went_to_partner` and `came_back` once each. Observations, ⛔ changed
    (each needs new member-facing words, so approval first): the card buttons are spoken without the offer's name when reached by
    TAB (swipe navigation reads the card's header text first); TAB reached the interests link before the card buttons; "रहने दें"
    closes the confirmation silently (focus to the top). One launch, right after a `ci:local` run, died with a native SIGSEGV on the
    JS thread (`mqt_v_js`) before any screen; the next launch was clean and it did ⛔ recur in the three launches after it — recorded, cause
    unproven.
  **Three defects found and fixed (`cc19d637`):** (1) after a recorded interest the form STAYED — `usePreventRemove` reads the
  last render, so the `router.back()` in the resolving tick was swallowed; (2) with that fixed, the pop CRASHED react-native-screens
  on Fabric (*"ScreenStackFragment added into a non-stack container"*, a red box; the lead was recorded) — native-stack maps the
  prevent flag and in-screen header options to native header props updated during the pop: static options did not help; Back is now
  held by a `beforeRemove` listener on a ref (cleared before `router.back()`), the titles moved to `(offers)/_layout.tsx`, and no
  screen sets options; (3) TalkBack said "disabled" and `uiautomator` read `enabled=false` on a submit button that WORKED (the press
  recorded a lead) — Tamagui's `disabled` left the native accessibility state at its mount value; every offer button that can be
  disabled now passes `accessibilityState={{ disabled }}` explicitly, as `(signup)/tc.tsx` and the other forms do. Each has a test
  that fails on the old code (mutant: drop the submit's explicit state ⇒ the render leg and the sources pin RED). **Two more
  (`fd213953`, TR20 — the story's own trap, missed in Task 8):** (4) the withdraw confirmation is announced through
  `useAnnounceOnChange` when it appears; (5) the partner's-page notice is announced when the step opens. Both reuse approved words
  (`interests.withdrawConfirm`, `partnerForm.notice`); each render leg was RED before its fix.

- **2026-12-02 — owed checks before the PR, on `977bf834`.**
  - **`ci:local` on a FRESH container:** `postgres:16.16-alpine`, :5449, migrated by the run itself. **PASSED, 41/41 jobs** (API 3,730 tests).
  - **Device pass:** Pixel_9 AVD; the installed dev client served by Metro from this worktree, and the bundle grepped for `offer-form-reload` / `reloadable` / `mayBeRecorded` first. The dev API ran on the story container (:5448), behind a throwaway fault proxy on :3000 that logged each request's `Idempotency-Key`. The member was seeded by the recovered, untracked `device-seed-12-3.local.ts` (deleted after); app language हिन्दी.
    - **P29, TalkBack OFF.** Form open, then the district changed in the DB, and the proxy answering the form's READ with a 429. Submit got 409 `details_changed`; the reload got the injected 429. The screen showed "आपकी जानकारी बदल गई है…", "यह पेज नहीं खुला। कृपया फिर से कोशिश करें।" and "फिर से जाँचें" (`enabled=true`), with Submit `enabled=false` and the OLD district (Patna) still shown. Rule cleared, "फिर से जाँचें" pressed: the read got 200, the new district (Gaya) showed, the stale line and the button went, and Submit was `enabled=true`. The submit then got 201 under a NEW key (the 409 had dropped the old one), and the card read "आपने 02-12-2026 को रुचि दिखाई।".
    - **P31, TalkBack OFF.** The proxy RESET the withdraw request, and the busy line "अभी यह सहेजा नहीं जा सका…" showed inside the confirmation. Observation: that one press made SIX POSTs, all with the SAME key; this is the Android HTTP stack retrying a reset connection, not the app, and harmless because of the key. Rule cleared, "वापस लें" pressed again: the SAME key (`9c68801c…`) got 200, the card read "आपने 02-12-2026 को अपनी रुचि वापस ली।", and the DB showed the consent revoked (`member_withdrew_interest`).
    - **TalkBack ON (TTS off; speech read from logcat; focus moved by TAB or touch, activated by an injected double tap).** After the details-changed press TalkBack spoke "आपकी जानकारी बदल गई है। सहमति देने से पहले कृपया इसे फिर से देखें।" and then "यह पेज नहीं खुला। कृपया फिर से कोशिश करें।". By TAB: "सहमत हूँ, भेजें. Button. disabled" and "फिर से जाँचें. Button". After the reload: "सहमत हूँ, भेजें. Button" (no "disabled"). On a recorded interest, P17's line "आपने 02-12-2026 को रुचि दिखाई।" was spoken.
    - **Open question, owed.** After a recorded interest with TalkBack on, the form was STILL on screen in 2 of 4 runs (SBI, Canara), with no new read of the form. In the other two the form left: PNB (a fresh form for the NEXT card then opened, which needed a new read) and Axis (TalkBack spoke "My Pool. Heading", then a stray activation opened the claim screen from home's "हाँ, मैं परिवार से हूँ"). With TalkBack OFF the form left 4 of 4 times. Temporary logging in `beforeRemove` / `router.back()` (removed after; its lines did not reach Metro's log or logcat) settled nothing. Reading: the injected double tap leaves a stray activation after the pop. When it lands on the same card's "रुचि दिखाएँ" before the shelf refetch, it re-pushes the same route and the pop is undone. The Axis run shows the stray activation itself. ⚠ This is consistent with the evidence, NOT proven. A HAND-driven TalkBack submit (a real double tap) is owed before Row 62 (d) can be met.
    - **Not done:** P30 (two presses in one tick cannot be injected reliably; unit leg only), P36 on the device (unit leg only), nothing on iOS. TalkBack and TTS were restored to their arrival state (TalkBack off, Google TTS enabled).
  - **The admin browser check owed for P35 is MOOT:** P35 was reverted by `-541`, so this round leaves no admin change.

- **2026-12-02 — REBASED onto `origin/main` `137f825f`** (BigDev: "rebase and open pr"). `main` had gained one records-only commit (Story 6.39b's landing record) after `git fetch origin`.
  - **Backup:** branch `backup/12-3-pre-rebase-2026-12-02` plus a local annotated tag `archive/12-3-pre-rebase-2026-12-02`, both at `f5cd5a70`.
  - **Conflicts:** only in `sprint-status.yaml`'s newest-first ledger, resolved branch entries first and then main's. The resolver refused any hunk with a non-ledger line.
  - **Verified:**
    - For all 83 files, the sorted `-U0` changed-line set against `137f825f` equals the pre-rebase set against `1aa4c4ae`.
    - Decisions `-537` to `-541` are byte-identical to the backup.
    - The YAML parses (332 rows).
    - The migration journal has 227 entries with unique idx.
    - 33 of 34 commits are patch-id identical.
  - **The `ci:local` evidence carries over.** `977bf834` → `9bc3a559` differ only by `main`'s records commit; no file under `apps/` `packages/` `scripts/` changes.
  - **Ledger letter:** 12.3's `2026-12-01o` collided with 6.39b's landing record on main, so it is RELABELLED `2026-12-01s`.
  - **SHA map** (pre-rebase → post-rebase; every SHA cited above is pre-rebase):

  | pre-rebase | post-rebase | patch | subject |
  |---|---|---|---|
  | `6b5df10a` | `87f375dc` | ledger context only | story(12.3): v1.2 - created and validated (member module she |
  | `0f1ccea2` | `94b5879f` | identical | governance(12.3): Trustee Panel routing note 2026-12-01 - me |
  | `485de394` | `8f9fb128` | identical | governance(12.3): Decision 2026-12-01-537 (Trustee-ratified, |
  | `74bd0fff` | `3b938220` | identical | story(12.3): v1.3 - PQ1-PQ3 RULED by -537 (Q1 A, Q2 A, Q3 A) |
  | `77179423` | `1c665fdb` | identical | governance(12.3): Decision 2026-12-01-538 (author-commit) -  |
  | `d9a30ec1` | `7a40708b` | identical | story(12.3): v1.4 - Task 0.3b, amended to Decision 2026-12-0 |
  | `97924918` | `caba19a8` | identical | story(12.3): Task 0.1 + 0.4 records - dev started after the  |
  | `d7524c3c` | `e33d77bd` | identical | feat(12.3): Task 1 - migration 0227: twt_service SELECT on m |
  | `07188365` | `b1be1ae6` | identical | feat(12.3): Task 2 - the shelf domain (marketplace/shelf.ts) |
  | `387c8807` | `87514843` | identical | feat(12.3): Task 3 - the four details (read on the scoped tx |
  | `e52ac7e1` | `9e133848` | identical | feat(12.3): Task 4 - contracts member-offers (shelf item = t |
  | `0cf91046` | `3c6e4318` | identical | feat(12.3): Task 5 - the API: modules-shelf (seven member ro |
  | `980ecb95` | `68c6a88a` | identical | feat(12.3): Task 6 - the data export's partnerOfferInterests |
  | `87375716` | `781ac12f` | identical | feat(12.3): Task 7 - admin: the place on the members' offer  |
  | `af727211` | `76091f6f` | identical | feat(12.3): Task 8 - the member app: the offer shelf below t |
  | `2737775a` | `3f1a18ec` | identical | story(12.3): Task 9 records (part 1) - friction-budget: thre |
  | `cc19d637` | `bb6eff80` | identical | fix(12.3): device pass - three defects found on the emulator |
  | `fd213953` | `ed3668ef` | identical | fix(12.3): device pass (TalkBack) - the withdraw confirmatio |
  | `2df8d25b` | `e96546c4` | identical | story(12.3): v1.6 - dev complete: Task 9 done (device pass i |
  | `0b682d8a` | `bbecebb2` | identical | governance(12.3): Decision 2026-12-01-539 (author-commit) -  |
  | `250409af` | `676a1eae` | identical | fix(12.3): code review - server, domain and contracts: repla |
  | `934b9584` | `33196998` | identical | fix(12.3): code review - admin: the staff section of interes |
  | `8ce67c88` | `108016b1` | identical | fix(12.3): code review - mobile: the interest form says what |
  | `f3fc72fc` | `bb652e64` | identical | story(12.3): v1.7 / v1.8 - code review (bmad-code-review 12. |
  | `dacf79a3` | `379ad955` | identical | governance(12.3): Decision 2026-12-01-540 (author-commit) -  |
  | `be11f731` | `4f36cd02` | identical | fix(12.3): third review pass - domain, contracts, API: the s |
  | `dc738ff7` | `c74a4523` | identical | fix(12.3): third review pass - admin: a withdrawn lead never |
  | `a717367d` | `266fe3c5` | identical | fix(12.3): third review pass - mobile: a failed reload after |
  | `d6e8b5e9` | `3a4397a0` | identical | story(12.3): v1.9 - code review third pass (patch round 2df8 |
  | `dae38e80` | `9e58a0bb` | identical | governance(12.3): Decision 2026-12-01-541 (author-commit) -  |
  | `3aed5ec7` | `9ad22880` | identical | fix(12.3): revert P35 per Decision -541 - the staff list is  |
  | `d4ffc916` | `b5411cc6` | identical | fix(12.3): re-review of the third patch round - mobile: no " |
  | `977bf834` | `9bc3a559` | identical | story(12.3): v1.10 - re-review of the third patch round: -54 |
  | `f5cd5a70` | `017b5518` | identical | story(12.3): v1.11 - owed checks run on 977bf834: ci:local 4 |

- **2026-12-02 — LANDED** (BigDev: "land it once CI is green"): PR #365 fast-forwarded to `main`, `137f825f..b3c85cc2`, 35 commits, SHAs unchanged (`scripts/land.sh 365`, every check passed). `ci.yml` 41 / 41 on the PR tip (run `46800791331`) and on `main` (run `46804091327`, first attempt). Roster Row 62 (a) MET with `b3c85cc2` (dated line); (d) stays OPEN on the hand-driven TalkBack submit.

### Completion Notes List

- **Task 1 (2026-12-01)** — migration `0227` (journal idx 227, `when` 1797999420000, above 6.39b's `0226`): `twt_service` SELECT on
  `marketplace_lead_handoffs` + `marketplace_partners` (QE18) and the table `marketplace_module_shelf_positions` (QE3 A — PK
  `module_id`, composite FK, CHECK 1–9999, INSERT narrowed to exclude `updated_at`, UPDATE on the four mutable columns, ⛔ DELETE,
  FORCE RLS + three per-command policies). Applied to a FRESH `postgres:16.16-alpine` container (`twt-12-3-pg`, :5448, 227 migrations).
  `member-offers-schema.spec.ts` 7/7; three committed mutants (revoke the partners grant, FORCE off, DELETE granted) turned 4 legs RED,
  restored → green. `db:check` fine; tsc + eslint clean. Row 26 and Row 54 (g) dated lines in the same commit.
- **Task 2 (2026-12-01)** — `marketplace/shelf.ts`: `loadMemberAudienceContext` (P0 → the shared standing reader → replayed state →
  geo at the DB clock → QE25's EXISTS), the pure `isMemberInModuleAudience` + `isOfferForMember` (QE25), `OFFERABLE_MODULE_SQL`, the
  strict `encode/decodeShelfCursor` (reusing read.ts's timestamptz check), `listShelfModulesForMember` (keyset on `COALESCE(position,
  10000), valid_from, module_id`, fill loop 50 × 10 batches, the member's own interest dates in IST from SQL, `hasInterests`),
  `checkMemberMayUseOffer` (any state — TR29), `filterCountableOffers`, `set/getModuleShelfPosition`. Pure spec 47/47 (4 mutants RED);
  live spec 16/16 in a fresh Pariwar per test (6 mutants RED: window end, one-batch cut, keyset `>=`, standing skipped, counts without
  the offerable rule, position on another Pariwar). Live marketplace + member-geo suites 325/325; the domain-accessor, access-wrapper,
  marketplace-module-state, partner-boundary, governance-boundary and schema-diff gates pass. QE26 bullet added in `member-geo/index.ts`.
  Deviation: `setModuleShelfPosition` / `getModuleShelfPosition` take `(client, …)` — they call no standing reader, so no `Db` is needed.
- **Task 3 (2026-12-01)** — `lead-form.ts`: `readStoredLeadFormDetails` (ciphertexts + newest-posting district + stored language, on
  the scoped tx) → `openLeadFormDetails` (decrypt AFTER the commit — TR32) → `leadDetailsDigest` (SHA-256 over canonical JSON).
  `interests.ts`: `listMemberLeadInterests` (newest first, keyset on `(created_at, module_id)` via the 12.2 module cursor — no lead id
  leaves; IST dates from SQL; standing stop → empty page), `readMemberLeadShownAt`, `withdrawLeadInterest` (per artifact, reason
  `member_withdrew_interest`, `ConsentStateError` tolerated, `no_interest`), `listInterestsWithdrawnAfterDelivery` (QE16 A — delivered
  and revoked AFTER `delivered_at`; lead id + two dates). Pure 8/8, live 7/7, jobs leg (a real withdraw → one tick → `consent_revoked`,
  the member's other offer and a control sent) 82/82 for the file. 6 mutants RED. Deviation from the story's names: the story's
  single `readLeadFormDetails(db, enc, …)` is split into read + open, because TR32 requires the decrypt after the commit.
- **Task 4 (2026-12-01)** — `@twt/contracts` `member-offers/` (snake_case, `.strict()`): the shelf query / item / page (I1 key set
  pinned; no `has_more`), the form response, the interest request (`agreed: true`, the digest, optional language; ⛔ lead id),
  partner page, counts (module id a bounded string — skipped, not refused), interests, withdraw, `MEMBER_OFFERS_ERROR_CODES`; the admin
  `SetModuleShelfPositionRequest` / `ModuleShelfPositionResponse` / `ModuleWithdrawnAfterDelivery*` in `modules/dto.ts`. Every by-value
  twin drift-guarded against `@twt/domain` (routes, languages, kinds, page sizes, cursor bound, counts bound, position range, staff
  bound). `createMemberOffersClient` (7 calls; the key header on the two writes only; counts 204). Contracts 22/22 (suite 1915/1915),
  api-client 2/2 (suite 56/56); OpenAPI not emitted for member routes (optional — the determinism check passes, `v1.yaml` unchanged).
- **Task 5 (2026-12-01)** — `apps/api/src/modules/modules-shelf/`: seven member routes (`logLevel: 'warn'`, per-member rate limits,
  `private, no-store`), the server-derived lead id (`lead-id.ts`, UUIDv5 of pariwar:member:module:key), QE5's submit in order (QE4 before
  the store; claim keyed with the module; domain pre-check + stored details in one short tx; open after commit; digest; seal with no tx;
  two nested `withCompensatingAudit`; standing re-read, `submitModuleLead` first, consent with the real-`t()` text + `copyVersion`
  `interestForm.consent@2026-12-01-537`, handoff with the module just written; `shown_at` after commit), the partner page, counts (one
  check, one bump per tx, fixed order), interests, withdraw (stop + lead pre-checks BEFORE the claim and the audit wrapper); `guarded`
  maps every error and logs only `{ route, error: <class name> }`. Admin: `GET/PUT …/shelf-position` (audited
  `module.shelf_position_set`), `GET …/withdrawn-after-delivery`. `MODULES_SHELF_ROOTS` added (a planted direct `writeAuditEntry` is
  caught). The marketplace catalog gains the 18 `-537`-approved keys and 15 chrome keys + five `$comment`s (parity + microcopy pass).
  Tests: member spec 17/17 (incl. the seal with no client checked out and a death report filed DURING the seal — 404, nothing written,
  both `_rolled_back` lines; the forced 500 via a KMS error carrying both ids — the line is written with neither); admin legs 3/3;
  login-wall / partner-boundary (now asserting `/partner-page` is seen guarded) / forced-pagination 14/14; unit 15/15 + the API unit
  suite 1219/1219; 6 handler mutants RED. **Interpretation recorded:** the consent text is rendered in the member's display language =
  `members.preferred_locale`, Hindi until they pick one (Story 6.35's rule) — the API has no request-locale mechanism. **Not built as a
  live leg:** a stream drift past 3 attempts → 503 (the namespace export cannot be stubbed in ESM) — proven by the unit mapping test only.
- **Task 6 (2026-12-01)** — `profile.json` gains `partnerOfferInterests` (offer and partner names, `interestShownAt` /
  `withdrawnAt` as IST `YYYY-MM-DD` from SQL — the same dates the app shows; ⛔ sent / status / lead id) with
  `ProfileSection.partnerOfferInterests` in the same change. Domain spec 2/2 (delivered + withdrawn + due ⇒ three entries; none ⇒ `[]`;
  the read on a `BYPASSRLS IN ROLE twt_service` login succeeds on 0227's grants and is 42501 with the grant revoked in-transaction);
  the jobs build leg 8/8 for the file (the strict parse passes; dropping the contract field turns it RED).
- **Task 7 (2026-12-01)** — the admin console: `get/setModuleShelfPosition` (PUT, a new Idempotency-Key per Save) and
  `listModuleWithdrawnAfterDelivery` in `client.ts`, three hooks in `hooks.ts`, and `ModuleShelfSection` on `ModuleDetailPage`: the
  position (whole number 1–9999, Save disabled with the reason otherwise, the result in an always-mounted live region, a refusal as an
  alert with the page's guidance, focus back to the heading) and — for a `trust_sends` offer only — the staff list (interest id, sent
  on, withdrawn on; ⛔ member name; the note that who tells the partner is not decided). Copy in `i18n-en.ts` (⛔ "report"). Tests:
  module-detail +3 legs (64/64 for the two files), the admin suite 2659/2659, the microcopy gate passes; a `0`-accepting mutant RED.
  Left as is (not this story's to change): the 12.2 line "Members cannot see offers yet…" — still true until roster Row 62 closes.
- **Task 8 (2026-12-01)** — the member app: `OfferShelf` mounted between the renewal widget and the Life Events entry (nothing on
  load / error / empty-with-no-interest), `OfferCard` (partner name as the brand, the member's own dates DD-MM-YYYY, ⛔ delivery word),
  `WithdrawInterest` (one button + one confirmation, unknown outcome ⇒ "Check again" with the same key), the interest form screen
  (the four details, the partners-terms line, the consent, a required हिन्दी / English choice when none is stored, Back locked while a
  write is pending or unknown), the partner-page step (`partnerForm.notice` alone; `card_opened` on open; the AppState listener before
  `openPartnerForm`, `came_back` once after background → active), the interests screen; queries `gcTime: 0` / `meta.persist: false`,
  `clearOffersCache` at the four sites; the `(offers)` group with a real `offer/` segment. Tests: sources 21 (four sites, home mount,
  group, opener / brand / status / colour fence, listener order, never-persisted via the app's dehydrate filter), copy 58 (the `-537`
  words byte-equal in en + hi, every key through the real `t()`), render 8; the route-map test now refuses a multi-segment URL starting
  with a root dynamic segment (a planted `(offers)/[moduleId]/interest.tsx` turns it RED). Mobile suite 2956/2956; `tsc` both with and
  without `.expo/types`; microcopy gate covers the new files (a planted `#363` caught). Mutants RED: per-load count set, a fresh key on
  "Check again", the listener after the open. **Not done here:** the device pass (Task 9).
- **Task 9 (2026-12-01).** Friction rows (three) + the Story 12.3 disposition in the root `friction-budget.md`; roster dated lines
  Row 26, Row 54 (g), Row 54 (d) *"withdraw act built by 12.3 — copy approval is PQ3"*, Row 55 (pointer to Row 62) and Row 62 (a) /
  (d) (built / run on the branch, ⛔ MET until landed); Row 54 (i) is left for `done`. **The device pass** (Debug Log, per screen) found
  FIVE defects, all fixed with RED-first tests: the form stayed after a recorded interest, the pop then crashed react-native-screens,
  TalkBack said "disabled" on a working submit (`cc19d637`), and the withdraw confirmation and the partner's-page notice were silent
  — TR20 had named the helper and Task 8 had not used it (`fd213953`). Three observations need new member-facing words and are ⛔
  changed. **Gates:** `ci:local` at `fd213953` on a freshly recreated postgres:16.16 container (DB `twt_dev`): **41/41 green**. Two
  earlier full runs were red on ONE test each in packages this story does not touch, each recorded rather than hidden: at the Task 8
  tip `platform-adapters` (a GCS test timeout; 3/3 green alone), and at `cc19d637` `validity-service`
  `measured-validation-fr12a.spec.ts` (p95 2409 ms vs a 2000 ms budget — the AVD was running on the same Mac; green at `fd213953`
  with the AVD off). Mobile suite 147 files / 2960 tests. The local seed file and the copied `.env` files were never committed.

- 2026-12-01 — story created by `bmad-create-story 12.3` (Claude Opus 5.5): context from five read-only research passes
  (governance, prior stories, domain/API, mobile, planning docs). Ultimate context engine analysis completed — comprehensive
  developer guide created. Task 0 is next: BigDev answers QE3 / QE12 / QE16 / QE21, reads the Hindi, and the Panel note
  (PQ1–PQ3) is written before the author-commit.

### File List

- `packages/domain/migrations/0227_marketplace-member-offers.sql` (new) · `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/schema/marketplace_module_shelf_positions.ts` (new) · `packages/domain/src/schema/index.ts`
- `packages/domain/src/policies/marketplace-module-shelf-positions-rls.ts` (new) · `packages/domain/src/policies/index.ts`
- `packages/domain/tests/integration/marketplace/member-offers-schema.spec.ts` (new)
- `packages/domain/src/marketplace/shelf.ts` (new) · `packages/domain/src/marketplace/index.ts` · `packages/domain/src/marketplace/read.ts`
  (`isPgTimestamptzText` exported) · `packages/domain/src/member-geo/index.ts` (QE26 bullet)
- `packages/domain/tests/marketplace/shelf-audience.test.ts` (new) · `packages/domain/tests/integration/marketplace/shelf.spec.ts` (new)
- `packages/domain/src/marketplace/lead-form.ts` (new) · `packages/domain/src/marketplace/interests.ts` (new)
- `packages/domain/tests/marketplace/lead-form-digest.test.ts` (new) · `packages/domain/tests/integration/marketplace/interests.spec.ts` (new)
- `apps/jobs/tests/module-lead-handoff.test.ts` (the withdraw-then-sweep leg)
- `packages/contracts/src/member-offers/{dto,index}.ts` (new) · `packages/contracts/src/index.ts` · `packages/contracts/src/modules/{dto,index}.ts`
  (the admin position + staff-list DTOs) · `packages/contracts/tests/member-offers.test.ts` (new)
- `packages/api-client/src/index.ts` (`createMemberOffersClient`) · `packages/api-client/tests/member-offers-client.test.ts` (new)
- `apps/api/src/modules/modules-shelf/{routes,handlers,errors,lead-id,index}.ts` (new) · `apps/api/src/server.ts`
- `apps/api/src/modules/marketplace/{handlers,routes,errors}.ts` (the position + staff-list routes)
- `scripts/access-wrapper-invariants/check.ts` (`MODULES_SHELF_ROOTS`)
- `packages/i18n/locales/{en,hi}/marketplace.json` (the PQ3 keys approved by `-537` + the chrome keys; `partnerForm.notice` unchanged)
- `packages/domain/src/marketplace/interests.ts` (`readMemberOfferStop`, `hasMemberLeadOnModule`)
- `apps/api/tests/integration/member-offers.spec.ts` (new) · `apps/api/tests/integration/marketplace-admin.spec.ts` ·
  `apps/api/tests/integration/partner-boundary.spec.ts` · `apps/api/tests/unit/modules-shelf.test.ts` (new)
- `packages/domain/src/data-export/assemble.ts` · `packages/contracts/src/data-export/data-export.ts` (`ProfileSection.partnerOfferInterests`)
- `packages/domain/tests/integration/data-export/partner-offer-interests.spec.ts` (new) · `apps/jobs/tests/data-export.test.ts`
- `apps/admin/src/api/{client,hooks}.ts` · `apps/admin/src/modules/marketplace/ModuleShelfSection.tsx` (new) ·
  `apps/admin/src/modules/marketplace/{ModuleDetailPage,i18n-en}.ts(x)` · `apps/admin/tests/{module-detail,module-partner-form}.test.tsx`
- `apps/mobile/lib/offers-api.ts` (new) · `apps/mobile/components/offer-shelf/{OfferShelf,OfferCard,WithdrawInterest}.tsx` (new) ·
  `apps/mobile/components/offer-shelf/{useOfferQueries,offers-cache,offers}.ts` (new)
- `apps/mobile/app/(offers)/{_layout,offer-interests}.tsx` (new) · `apps/mobile/app/(offers)/offer/[moduleId]/{interest,partner-page}.tsx` (new)
- `apps/mobile/app/(tabs)/index.tsx` · `apps/mobile/app/_layout.tsx` · `apps/mobile/lib/session-context.tsx` · `microcopy.yaml`
- `apps/mobile/tests/unit/{offer-shelf-sources,offer-copy,offer-shelf-render}.test.ts` (new) · `apps/mobile/tests/unit/app-link-route-map.test.ts`
- Records: `_bmad-output/implementation-artifacts/12-3-member-module-shelf-eligibility-filter-scope-filter.md`,
  `_bmad-output/implementation-artifacts/sprint-status.yaml`, `_bmad-output/implementation-artifacts/deferred-work.md`,
  `_bmad-output/planning-artifacts/epics.md`, `docs/launch-gate-inventory/inventory-roster.md`, `friction-budget.md`
- Device-pass fixes (Task 9): `apps/mobile/app/(offers)/{_layout,offer-interests}.tsx`,
  `apps/mobile/app/(offers)/offer/[moduleId]/{interest,partner-page}.tsx`, `apps/mobile/components/offer-shelf/{OfferShelf,WithdrawInterest}.tsx`,
  `apps/mobile/tests/unit/{offer-shelf-render,offer-shelf-sources}.test.ts` (no new files)

### Change Log

- 2026-12-01 — v1.0 created (ready-for-dev).
- 2026-12-01 — v1.1 validated (independent read-only pass; checklist + footguns + code + verbatim quotes). MUST-FIX applied:
  (1) the lead id is derived on the server, never client-chosen (0193's collision note; G8b, QE5, TR30); (2) the offerable rule
  no longer runs before the replay — a retry after taking the last place answers 201 (QE4, TR29, AC4); (3) whether the details
  were SENT is no longer the author's to put in the data download — moved into PQ2 (iii), the download builds the narrow side
  (QE18, AC9); (4) PQ1's deciding fact and the Policy-meaning legal line no longer paste private deed text and now state both
  drafts. SHOULD-FIX applied: four cache-clear sites (signOut); placement below the Trust's own requests and widgets (QE22);
  standing rule + pagination for interests / withdraw / counts (QE6, QE12, G15b); `-427` Consequence 3 quoted in full and the
  withdrawal's cost put to the Panel (PQ2 (iv)), `withdrawn_at` on the card; `checkboxTextShown` / `copyVersion` in the consent
  payload (QE8); a log test that can fail + error logs without ids (QE13, AC8, TR31); no-name members (QE25 — a new narrowing
  conjunct, in the Policy-meaning sentence); missing copy keys; the fill loop instead of a 200 cut (QE2); the language is the
  member's choice, not a default (QE9); carried items' dated lines (Task 0.4); friction rows for all three forced steps; a story
  amendment step (Task 0.3b). MINOR: test path, TR cite, plain-word negations in Tasks / Dev Notes, counts re-check, a new
  `MODULES_SHELF_ROOTS` constant, the seam's argument shapes (TR32).
- 2026-12-01 — v1.2 re-validated against v1.1's own output (three read-only verifiers: domain/API, mobile/copy, governance;
  critical findings re-checked by hand; BigDev: "all"). CRITICAL: (1) migration floor ≥ `0227` (6-39b COMMITTED `0224`–`0226`;
  v1.1's "untracked `0224`" was stale when written); (2) `-484` Q1 C carries option A's told cost — the partner's-terms line
  (`interestForm.partnerTerms`) added to the form, the consent payload, PQ3 and AC4, with counsel Q6 / Q10 cited; (3) the export
  runs as `twt_service` — SELECT grants on `marketplace_lead_handoffs` / `marketplace_partners` in this story's migration (now
  needed under either QE3 arm), catalog pin, Row 26 line; (4) the module is in the derived lead id and both idempotency keys
  (a reused key on a second offer returned the first offer's answer or a real `duplicate_lead`); (5) mobile routes get a real
  `offer/` segment (`(offers)/[moduleId]` was a third root dynamic route the route-map test cannot see); (6) `shown_at` has a
  source (consent `grantedAt` on a first write; a new single-lead read for a replay). SHOULD-FIX: v1.1's propagation misses
  (four cache-clear sites in Task 8 / Dev Notes; the mount neighbours in Dev Notes; QE11's "offerable"; I1's "a date"; QE25
  counted); QE5's replay path no longer records an unclaimed key; the form's `already_submitted` answer; `(db, client)`
  signatures; the geo re-trigger evaluated (QE26, G27); AC1's unbuildable AND leg; the keyset sentinel and cursor precision;
  the RLS policies file; the local `uuidV5`; the export shows the lead id and the withdraw reason; forced-pagination scope; the
  colour-literal gate (G23 was wrong); flat keys + mirrored `$comment`; the opener fence's reach; the home-tab exactly-once
  test; admin `client.ts` / `hooks.ts`; QE25 amends `-427` QE9 / `-429` by name (KC-9); the lost place is the author's and
  TOLD, not PQ2 (iv) — PQ2 split, option D dropped (`-484` Q7 C, `-519` T2); PQ3's reason corrected; `-519` is
  Trustee-ratified; Task 0.4's missed dated lines (`commission_terms`, 12.2 commission question, KB-8, external-URL CTA, RVD1,
  C8 (a), `-519` T2 item, the first C13); PQ2's built-side keys moved out of chrome; §3.2 / §4.5 variances; the
  `pariwar_admin` curation variance. MINOR: the 12.5 note's sending is inferred; K-1 quoted from `deferred-work.md`; the `-429`
  summary marked as ours and Q1 C's "as put" attributed; RD5 handed to `3-14` by name; G12 cites `-487` / `-488`; the "Show more"
  precedent; `AnnouncedText`'s home; `module.*` error codes; DD-MM-YYYY dates; mobile query house details; `came_back` /
  `card_shown` defined; the contracts barrel and optional OpenAPI; friction-budget rows under AC13; the scarcity regex's reach;
  the flag `count` bump; the death-race "nothing written" corrected.
- 2026-12-01 — v1.2, same day: the v1.2 rewrite was itself re-checked by an independent read-only pass (footgun #22) and 15
  defects in it were corrected before hand-off: QE5 had put the key-store replay BEFORE the standing check (a frozen member got
  an old 201 — the known-people R6 bug) and left `already_claimed` unhandled — now QE4 → claim → domain check, AC3/AC4 legs;
  the TOLD line now covers the WITHDRAWAL only — a failed / stopped lead stays `-519` T2's promise, and `-427` Consequence 3 is
  AMENDED by name, never re-read; Task 0.4 no longer writes Row 26 / Row 54 (g) / C8 (b) ahead of their evidence, and Row 54 (d)
  / Row 55 got a Task; `shown_at` has one source and one type (an IST date read in SQL); the detail labels and the
  details-changed line moved into PQ3; KC-9 counted; `(db, client)` on the interest functions; AC4's consent text = both lines;
  G8 / G11 / G12 / Task 7 facts corrected and the header's blanket "re-derived" claim withdrawn; QE26 addresses the routing
  limb; the `-484` Q1 C wording; RD5 to row `3-14-lock-in-expiry-producer` with an `epics.md` pointer; counts skip an ended
  offer; the `came_back` listener order.
- 2026-12-01 — v1.3: the Panel RULED the routing note — Decision `2026-12-01-537` (Trustee-ratified, DR + KB; relayed: *"by DR
  and KB / Q1 A, Q2 A, Q3 A"*). Each answer is the side v1.2 already builds, so no AC / Task / Invariant changes in substance:
  PQ1–PQ3 marked RULED; the PQ2 / PQ3 keys' `$comment` cite `-537` Q3 A instead of DRAFT; `copyVersion` →
  `interestForm.consent@2026-12-01-537`; I8 now names the download; KC-5 DISCHARGED; QE23 (a) ruled, built-half open. Numbering:
  `-536` appeared on `story/6-39b-…`, the ruling took `-537`, so this story's author-commit is ≥ `-538`.
- 2026-12-01 — v1.4 (Task 0.3b): amended to Decision `2026-12-01-538` (BigDev: *"QE3 A, QE12 A, QE16 A , QE21 A, QE26 agree"*).
  Every QE3 / QE12 / QE16 / QE21 conditional removed: the positions table is built (AC10, Task 1, Task 7), app-reported counts
  (AC6), the staff list of interests withdrawn after sending (AC7, Tasks 3 / 5 / 7; who acts NOT routed — that half was not
  answered, the recommendation recorded), no feature flag; QE26 does not fire (bullet lands with Task 2). Tasks 0.2 / 0.3 / 0.3b
  checked; 0.1 and 0.4 remain.
- 2026-12-01 — v1.5 (dev started, `bmad-dev-story`): rebased onto `1aa4c4ae` (SHA map in the Debug Log); ledger `d` / `h` relabelled
  `l` / `m`; Task 0.1 (G1–G27 unaffected by 6.39b; numbers `0227`, Row 62; KC-2 checked) and Task 0.4 (deferred-work KC section +
  25 dated lines, roster Row 62, `epics.md` R5 note, the RD5 pointer beside row `3-14`) done; row ready-for-dev → in-progress.
- 2026-12-01 — v1.6 (dev complete): Tasks 1–9 done. The device pass (Hindi, TalkBack) found five defects, all fixed (`cc19d637`,
  `fd213953`); `ci:local` 41/41 at `fd213953` on a fresh container; Row 62 (a) / (d) dated (⛔ MET until landed). Status → review;
  row in-progress → review; ledger `2026-12-01o` (relabelled `2026-12-01s` at the 2026-12-02 rebase onto `137f825f`).
- 2026-12-01 — v1.7 (code review): `bmad-code-review 12.3 om worktree` — 72 code / test / config files in three chunks (nine layers) and a second pass over the patch round. Decisions resolved by BigDev: D1 "Widen the list" → P15; D2 "Narrow and carry" (after a trace correction) → W5; D3 "Key it" → P16; D4 "Announce the approved line" → P17. 22 patches applied, 7 deferred (`deferred-work.md`), 39 dismissed. Decision `2026-12-01-539` (QE16 A varied, QE8's digest superseded); roster Row 26 pointer and Row 62 dated line; ledger `2026-12-01p`; committed (`0b682d8a` (Decision `-539`), `250409af` (server, domain, contracts), `934b9584` (admin), `8ce67c88` (mobile), then the records commit), ⛔ pushed. Row review → done (review complete, ⛔ landed: a fresh `ci:local` and the TalkBack device pass on the new tip are owed — Row 62 (a) / (d)).
- 2026-12-01 — v1.8 (code review re-run): a three-layer pass over the patch round (one chunk, 38 files). No HIGH; P1–P22 all as specified, `-539` matches the code. Findings fixed: P23 (the language is FROZEN while a key is kept — P20 × P18 interaction, found twice), P24 (the form's submit is one flight), P25 (Submit waits for the "details changed" reload), P26 (admin test proves its title; the refetch failure is an alert), P27 (test and wording fidelity, incl. the keyed digest's call-site pin and a direct P2 leg), P28 (`-539` Status honest); W8, W9 deferred; 11 dismissed. Totals: 4 decisions, 28 patches, 9 deferred. Story stays `done` (review complete, ⛔ landed); ledger `2026-12-01p` updated in place; committed with the three code commits above, ⛔ pushed.
- 2026-12-01 — v1.9 (code review, third pass): a three-layer pass over the patch round (`2df8d25b..f3fc72fc`, 38 files; the first to read P23–P28). No HIGH; the Auditor found P1–P28 as specified. D5 (the staff list missed a withdrawn lead whose send got no answer) was resolved "Widen now" → Decision `-540` (committed alone, `dacf79a3`) → P35. Also P29 (reload in place after a failed details-changed reload), P30 / P31 (withdraw: one flight; keep the key on an unknown answer), P32–P34 (comment, AC9 / Task 6 dated lines, fail-closed legs). W10–W12 deferred; 6 dismissed (one MEDIUM Blind Hunter claim was FALSE: `APPROVED` holds 18 keys). Row stays `done` (review complete, NOT landed).
- 2026-12-01 — v1.10 (owed checks before the PR): a fresh review of the third patch round found -540's premise false → Decision `-541` (BigDev: "Back to delivered-only") → P35 reverted (staff list back to delivered-only; a regression leg pins the claimed-then-cancelled lead OFF the list), `12.3-W13` deferred; P36 (no "Check again" beside a settled answer) and P37 (a vacuous assertion removed). Row stays `done`.
- 2026-12-02 — v1.11 (owed checks run): `ci:local` 41/41 on a fresh container at `977bf834`. Device pass in Hindi: P29 and P31 seen working end to end with TalkBack off, through a fault proxy (same key on the withdraw retry). With TalkBack on: the stale line, the reload button, Submit's enabled state and P17's line were all spoken. OPEN: in 2 of 4 TalkBack runs the form was on screen after a recorded interest. This is consistent with a stray activation from the injected double tap, not proven; a hand-driven TalkBack submit is owed (Debug Log). Records only.
- 2026-12-02 — v1.12 (landed): rebased onto `137f825f` (SHA map in the Debug Log; ledger `o` relabelled `s`), then PR #365 fast-forwarded to `main` at `b3c85cc2` once `ci.yml` was 41/41 on the PR tip; `main`'s run 41/41 too. Row 62 (a) MET; (d) OPEN. Row `12-3` stays `done`. Records only.
