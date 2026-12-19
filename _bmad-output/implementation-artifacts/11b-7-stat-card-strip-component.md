---
baseline_commit: 377c57bf
---

<!--
⭐ BASELINE: `377c57bf` — `records(14.7a): LANDED on main by fast-forward`. `git fetch origin` run on
2026-12-19; `origin/main` equals it. Two facts, kept separate:
  - the pin is an ancestor of HEAD (durable);
  - every code claim below was read at `377c57bf` (perishable). Task 0 re-diffs `packages apps scripts`.
⭐ v1.1 (2026-12-19): validated by `bmad-create-story validate` — four independent verifiers (domain/DB,
API/RBAC, admin UI, governance), every critical claim re-checked in code. See the Change Log.
⚠ No `file:NNN` pointer in this file points into `.decision-log.md`, `deferred-work.md` or
`sprint-status.yaml` (all newest-first prepend). Those are cited by decision id / clause / item title /
row key only.
⚠ The UX spec and deferred-work cite C-3 as `epics.md:4799` and the strip as `:1788`. Both are STALE:
Epic 11b's C-3 row is at `epics.md:6882` and this story's section at `epics.md:7397-7417` (at `377c57bf`).
⚠ `docs/legal/` is a private, git-ignored corpus and this repo is PUBLIC: cite its sections by number and
paraphrase — ⛔ never paste its text into this file or any tracked file.
-->

# Story 11b.7: StatCardStrip — the Pariwar's Sahyog Totals, Built First Where Trustees Already Work `[PRODUCER + PRIMITIVE + ADMIN SURFACE]`

Status: done

## ⭐ GLYPH REGISTER — read this before any clause below

⭐ = an action to take · ⚠ = a hazard · **⛔ marks a negation and must be followed by an explicit
negator** (`not` / `no` / `never` / `nothing` / `neither`, or a prohibition verb). A ⛔ placed before a
positive clause is an **inversion**, not emphasis.

## ✅ PREFLIGHT — **STARTABLE.** No Panel question blocks it.

⭐ **What changed since the epic text was written.** The epic AC (`epics.md:7403-7410`) asks for a
`packages/ui` component showing *pools spawned · contributors (confirmed) · amount raised (confirmed) ·
active pools* on *"Sahyog Drive / Sahyog Vivran / member dashboard"* surfaces, and says *"aggregate counts
may be public"* (`:7409`). At `377c57bf` the public and member halves are ⛔ not built here, for three
recorded reasons:

1. **C-3 — no producer, no owner.** None of the four figures is computed anywhere at Pariwar or global
   scope (code survey, 2026-12-19: only per-pool figures exist — see Dev Notes "What exists today").
   `2026-08-23-154` cl.6: *"⛔ A settled **shape** is ⛔ not a settled **source**"*; its Open follow-ups
   leave C-3 *"⛔ **unowned** — ⛔ deliberately outside this session's fence"* and cl.8 lists it among the
   items still open. C-3 was ⛔ never routed to the Panel (`-155`/`-156` list it as merely "open"), so
   owning its **producer** by author-commit is allowed. Every sibling record orders *"⛔ do not stub it"*
   (UX spec `:1183`, `:1394`, `:1915`; `apps/public/src/lib/sahyog-vivran-render.ts:33-40`;
   `apps/public/src/pages/sahyog-vivran/[driveToken].astro:30-34`).
2. **The public half is DEFERRED by BigDev's scoping ruling — ⛔ not barred by a fence.** `-154` cl.6
   (author-commit) planned 11b.7 as *presenters + Astro render layers*, with `apps/public` adding
   `@twt/ui`. **Trustee-ratified** `2026-09-16-219` cl.5 declined *ordering* that dependency (for the
   amount gate) and kept the in-code fence comment at `apps/public/src/pages/sahyog.astro:917-921` —
   which names **11b.7 as the consumer that would add `@twt/ui`**. ⇒ ⛔ Do ⛔ not describe the fence as
   barring this story. This story defers the Astro half (recorded at Task 1 as **deferred, ⛔ not
   superseded**).
3. **A public total needs trustee attestation.** `packages/contracts/public-pages/public-vs-private-matrix.yaml:32-37`:
   *"Raising any field toward `public` requires trustee attestation"* (a decision-log entry). `-189`
   Open follow-up **(iii)** — *"Is the headline **per-drive** or **trust-wide cumulative**?"* — is still
   open and delegated to BigDev under cl.2(e). `-190` **cl.8** rejects a **written pitch** and rules that
   *"the arithmetic is SHOWN, ⛔ never ASSERTED — real figures, ⛔ no claim, ⛔ no promise, ⛔ no
   projection"* — it leans toward showing real figures, ⛔ not against totals. ⇒ a public placement needs
   its own entry; ⛔ not this story's.

⭐ **BigDev's scoping ruling (2026-12-19, this session): "Admin-first producer."** This story builds the
missing **producer** (a per-Pariwar aggregate read over canonical confirmed state), an
**operator-only admin route**, the **headless `@twt/ui` presenter**, and its **first render, in
`apps/admin`**. ⭐ This matches UX-DR20's own scope — *"Aggregate-stats strip across **admin + nominee**
surfaces"* (`epics.md:420`). Public and member placements are **out of scope**, each left to a later
ruling (Task 9 records them so they are ⛔ not rediscovered as defects).

⭐ **The routing template's §0 gate, applied.** Stripped of citations, the open questions are: *where do
the totals come from; which permission lets a staff member see them; what page shows them; what do the
labels say.* ⛔ None changes what the Trust **discloses to the public or to members** — the strip shows
**non-personal aggregates** only to staff who already hold reconciliation authority over every
confirmation these totals count (⚠ ⛔ not because they already see per-pool totals: `apps/admin` shows
⛔ none today); ⛔ none changes what anyone is **owed**, ⛔ none sets a legal basis, and ⛔ no ratified
clause is superseded or narrowed (the `-154` cl.6 Astro half is author-commit and is **deferred**). ⇒
**all are the author's.** They are written below as **DL1–DL8 with defaults**; Task 1 records them as ONE
author-commit decision entry **before any code** ([[feedback_governance_commits_precede_implementation]]).
The next free id is **`2026-12-19-614`** — `-613` is held by Story 3.14b on its unpushed branch
`story/3-14b-removed-member-receives-no-messages-or-asks` (HEAD's newest is `-612`). ⚠ Re-check at
Task 0 across **every branch and worktree**, ⛔ not only this branch's log.

⚠ **What the Panel HAS ruled, and this story must satisfy** (constraints, ⛔ none reopened): Story 9.5
canonical financial truth (confirmed-only; reversal-aware); Story 11b.1's *"remembrance, not analytics"*
invariant — **(d)** ⛔ no *social-performance metrics (most "supportive" district, public scoreboards)*,
and *"⛔ no comparison-to-target framing in any aggregate"* (`epics.md:6938-6944`); `-190` **cl.7(b)/(c)**
(the target's visibility on member and public surfaces), **standing per `-204` cl.3** (cl.7(a) was
superseded by `-204` cl.2); `-190` **cl.8** (figures **shown, ⛔ never asserted**); Niyamavali §4.5 (the
no-shortfall-framing discipline); UX-DR73 / amendment-A2 (Latin numerals for every operational count and
amount).

---

## Story

As **a Pariwar Admin or Finance Officer reviewing a Pariwar's reconciliation**,
I want **one strip at the top of the page showing how many Sahyog drives the Pariwar has had, how many
are live now, how many members have a confirmed contribution, and the confirmed amount those
contributions came to**,
so that **I see the Pariwar's real totals, counted only from confirmed and un-reversed contributions,
without adding up pool pages by hand — and the trust finally has ONE place that computes these figures
before any public or member surface is asked to show them.**

## 📜 Policy meaning (AI-10-1, CONFIRMED BigDev 2026-08-18)

⭐ **No predicate that gates a member's access to a benefit is introduced or changed.** The story reads
`member_contribution_ledger`, `contribution_projection_coverage` and `pools`; it writes nothing; it reads
⛔ no `is_valid`, `is_assignable`, `members.state`, validity cache or moderation overlay; and no member,
nominee or family sees any of its output. The one predicate it uses — *"a contribution counts toward
these totals iff its `contribution.confirmed` has not been reversed as of the read"* — is the Story 9.5
rule, through the ledger's existing spelling (DL1), applied to a **display total**; it gates ⛔ nothing a
member receives.

⭐ **One sentence, in the reader's terms:** *"a trustee sees how many drives the Pariwar has had and how
much confirmed money members have given through them — and a contribution the bank match later
reversed is never in that total."*
**Checked against the Niyamavali** (local copy, grepped `total|aggregate|statistic|transparen`): §4.4
*Transparency* (members can see what each pool takes in and pays out; showing anyone's personal
information publicly needs their consent) and §4.5 (the no-shortfall-framing discipline) are the only
relevant clauses; the strip shows **actuals only**, renders ⛔ no personal information and ⛔ no
comparison to any figure ⇒ **consistent with both**. ⚠ The corpus is local and git-untracked
([[project_legal_corpus_private_repo_split]]); the check is reproducible only where it is present. The
Niyamavali is a rulebook, ⛔ not a spec ([[feedback_niyamavali_rulebook_not_spec]]).

---

## ⚖️ Decisions (the author's; each passed §0; Task 1 records them as `-614`)

### DL1 — The source: the confirmation LEDGER, gated by its coverage watermark ⭐ (default A, re-ranked at v1.1)

- **A (default).** Read `member_contribution_ledger` (`packages/domain/src/schema/member_contribution_ledger.ts`,
  migration `0093`): one row per `contribution.confirmed` (PK `confirmed_event_id`), with
  `confirmed_at` = the event's **`occurred_at`** (⛔ not the payload's `confirmedAt`; `0093:141`) and a
  **time-bearing `reversed_at`** (= the reversal's `occurred_at`) folded in by the `events_log`
  AFTER-INSERT trigger (`0093:146-165`). Event-derived state in the Story 9.5 sense, tenant-RLS'd for
  `twt_app` (`0093:64-71`), indexed `pariwar_id`-leading. ⭐ **Reuse — ⛔ never re-spell:** the coverage gate is
  `contribution.readContributionProjectionContext(tx, pariwarId, asOf)` (`contribution/facts.ts:163`;
  `coveredFromSql` at `:132`); the live-at-instant predicate is `liveAtInstant` (`facts.ts:222`,
  module-private today — Task 3 exports it). `readContributionFactInputsForPariwar` (`facts.ts:867-882`)
  is the shipped Pariwar-level ledger aggregate this read mirrors.
  ⭐⭐ **Coverage is existence AND a lower bound.** `0094:24-31` and the validity producer
  (`validity-service/src/producer.ts:508-509`) agree: ⛔ no row ⇒ unknown; `asOf < covered_from` ⇒
  unknown; otherwise derivable. Ratified by BigDev 2026-08-05: *"Unknown projection state must never
  fabricate a clean member."* ⇒ **unknown ⇒ the two contribution figures are `unavailable`, ⛔ never
  `0`** (AC3).
  **Cost (stated in full):** the coverage row has exactly ONE production writer,
  `recordContributionProjectionCoverage` (`contribution/projection-write.ts:276-292`), reached only from
  the **manual** CLI `pnpm --filter @twt/jobs contribution:backfill -- --all`
  (`apps/jobs/src/contribution-projection-backfill.ts:74`). ⛔ No scheduler, migration or onboarding
  hook (deferred-work *"Deploy note — the projection-coverage backfill has NO automatic trigger"*). ⇒ in
  **every** environment, production included, the two contribution cards read *"Not available yet"* for a
  Pariwar until an operator runs it, and a Pariwar provisioned later stays so until it is re-run. ⭐
  Accepted because the same backfill is already a go-live precondition for the validity producer, and
  the trigger keeps the ledger current after it runs (it inserts regardless of coverage, `0093:121-175`).
- **B.** A set-based `events_log` aggregate grouping `contribution.confirmed` by the generated column
  `contribution_pool_id`, served by migration `0185`'s partial indexes
  (`contribution_acted_pool_member_idx`, `contribution_reversed_pool_reference_idx`; ⚠ the first also
  covers `contribution.utr-attested`, so the query must filter `event_type = 'contribution.confirmed'`).
  **Cost:** ⛔ no coverage dependency (a real advantage given A's cost) — but another hand-written
  spelling of the reversal rule to pin by a parity test, and it bypasses the projection Story 10.24
  built for exactly this read. ⚠ v1.0 rejected B on *"there is no `event_type` index"* — ⛔ not true
  (`0185:8-22`); B loses on the grounds above, ⛔ not on that one.
- ⛔ **Rejected outright:** reusing `CONFIRMED_CONTRIBUTION_COUNT` (`packages/domain/src/pool/public-read.ts:298-313`)
  per pool and summing. It is a correlated subquery with literal `"pools"` qualifiers ⇒ one events
  scan per pool, and `public-read.ts:283-284` orders *"A consumer needing different semantics needs its
  OWN fragment"*.

### DL2 — The four figures, and exactly what each counts

| Card | Definition | As-of? | Needs coverage? |
|---|---|---|---|
| **Drives** | `count(*)` of `pools` in the Pariwar, **every** lifecycle state (`spawned`, `live`, `closed`, `settled` — `schema/pools.ts:78`) | ⛔ no — read-time, from the state cache | ⛔ no |
| **Live now** | `count(*)` of `pools` with `current_state = 'live'` | ⛔ no — read-time | ⛔ no |
| **Members with a confirmed contribution** | `count(DISTINCT member_id)` over the **live set** (below) | ⭐ yes, at `asOf` | ⭐ yes |
| **Confirmed amount** | Σ over pools of `poolDeliveredTotalInr(n_pool, pools.fixed_amount)`, `n_pool` = the live set's rows per `pool_id` | ⭐ yes, at `asOf` | ⭐ yes |

The **live set** = ledger rows with `pariwar_id = $p`, `liveAtInstant(asOf)`, **inner-joined to `pools`
on `pool_id` + `pariwar_id`**. ⭐ Both contribution figures come from **ONE statement over that one
set** (Dev Notes "The read") — ⛔ never one figure with the join and one without, ⛔ never two
statements (under READ COMMITTED a confirmation committing between them would show in one figure only).

- ⚠ **"Members" counts PEOPLE, ⛔ not contributions.** A member who gave to 12 drives counts once. ⛔ Do
  ⛔ not add a fifth card for the confirmation count — 11b.22 exists because one page used one wording
  for two different counts (`-225` D1). A confirmation count, if ever wanted, gets its own story and words.
- ⚠ **An erased or deceased member still counts — the AUTHOR'S CHOICE.** `-169` cl.6 binds *aggregate
  measures whose semantics represent confirmed historical transactions* (an EVENT count); `-219`'s third
  follow-up notes *"the EVENT count keeps counting an erased member while the SET SIZE need not."* This
  card is a set size ⇒ counting erased members is **permitted, ⛔ not required**; chosen here so the
  member count and the amount describe the same confirmations. The ledger keeps `member_id` (a UUID,
  ⛔ no personal data), so nothing personal is read.
- ⚠ `pools.current_state` is a projector-written **cache** (`schema/pools.ts:16-25`); reading it for a
  display count is the same read every pool list makes. ⛔ Do ⛔ not replay pool streams.
- ⚠ `settled` has ⛔ no production producer (`schema/pools.ts:67-68`); settled rows in a test DB are fixtures.

### DL3 — The amount is multiplied through ONE domain helper ⭐ (extract; ⛔ no new multiplication)

`public-read.ts:1133-1148` computes `deliveredTotal = Math.max(0, confirmedContributionCount * r.fixedAmount)`
under the comment *"⛔⛔ **A SECOND `× fixedAmount` ANYWHERE WOULD BE THE DEFECT**"*
([[project_amount_raised_canonical_producer]]; Story 9.12 Decision 3; that comment names
`pool-progress` as the canonical producer). ⇒ **extract it** to an exported pure helper
`poolDeliveredTotalInr(confirmedCount: number, fixedAmount: number): number` in
`packages/domain/src/pool/delivered-total.ts` — the canonical **domain** site beside the UI presenter
(`packages/ui/src/pool-progress/presenter.ts:69`) — make `public-read.ts` call it (behaviour
byte-identical: a pure `Math.max(0, n * f)`), and make the new read call it per pool.
⚠ **Three older sites already multiply the same product** and are ⛔ **not migrated here** (each has its
own clamp/log behaviour, so a migration is not byte-identical and would reach into 11b.15 / 11b.17 /
11b.3 surfaces): `pool/member-drive-list.ts:342` and `pool/member-drive-detail.ts:385` (warn-log, then
clamp) and `pool/sahyog-vivran-read.ts:626` (finite check, `Math.trunc`, warn-log, clamp, `:639-641`).
Task 9 records them in `deferred-work.md` as *"one product, three clamp variants"*.
⛔ No SQL `sum(count * fixed_amount)`; ⛔ no multiplication in `apps/api`, `apps/admin` or `packages/ui`.
The presenter receives the **finished total** and has ⛔ no `fixedAmount` operand (AC6).

### DL4 — The permission: REUSE `reconciliation.review` ⭐ (default A)

- **A (default).** Reuse `reconciliation.review` at the `pariwar` dimension. Holders: `pariwar_admin`
  (`rbac/roles.ts:519`), `finance_officer` (`:767`), `super_admin` (derived). ⭐ **Why this is ⛔ not
  *"one key meaning two unrelated things"*** (`-183` cl.1, the ground of `-228` cl.1): the key governs
  the Pariwar's confirmed-contribution truth — the queue read plus the confirm/reject/recover/reverse
  writes that move exactly the rows these totals count — and Story 10.7 Decision 6 already reused it for
  the Pariwar-level `contribution_rate_by_district` aggregate (`packages/domain/src/rbac/permissions.ts:333-334`,
  *"no umbrella `reports.generate` key"*). Same governed act, read in aggregate. ⭐ The host page's data
  (DL5) is gated by the **same key** (`reconciliation-review/routes.ts:45,63`), so the strip's data
  never 403s where the queue loads. ⭐ Task 5 adds a dated comment-only line to the key's catalog
  comments (`permissions.ts:267-270` / `:1393-1400`, the 10.7 precedent at `:333-334` / `:1433`) — ⛔ no
  version bump.
  **Cost:** district admins do ⛔ not see the strip — `district_admin` does ⛔ not hold the key
  (`roles.ts:629ff`), so `requirePermissionHook` answers 403 (`rbac/check.ts:175,180`). The RBAC
  asymmetry (`rbac/scope.ts:293`) is a second, latent reason that would bite only if the key were ever
  granted to a district-ceiling role. Acceptable: these are Pariwar totals.
- **B.** Mint `pariwar.view_sahyog_totals`. **Cost:** a catalog bump (72 → 73) with a changelog note,
  `roles.ts` bundle edits, the pinned `toBe(72)` / `toHaveLength(107)` tests
  (`packages/domain/tests/rbac/permissions.test.ts:286,288`), and a decision entry (an author-commit
  mint — the `-228` cl.1 / `-421` QE6 precedent); the catalog header (`permissions.ts:19-21`) says *"do
  NOT manufacture keys for resources whose endpoints don't exist"*. Worth it only when a second audience
  (e.g. a nominee console) needs the strip without reconciliation authority.

### DL5 — The host: the top of the Reconciliation review page ⭐ (default A)

- **A (default).** Mount the strip at the top of `/p/$pariwarId/reconciliation-review`
  (`apps/admin/src/routes/ReconciliationReviewRoute.tsx:331`, registered `apps/admin/src/router.tsx:501-505`).
  Same key (DL4), same audience (Story 9.8's *"trustee ADJUDICATION surface"*), reached by cross-links
  from the Trustee worklist (`apps/admin/src/modules/trustee-lite/crossLinks.ts:60`) and the helpdesk
  (`apps/admin/src/modules/helpdesk/crossLinks.ts:32`) — ⚠ ⛔ not from the `RootLayout` nav. UX-DR20
  lists *"Trustee dashboard"*; ⛔ no per-Pariwar dashboard or hub exists
  (`apps/admin/src/routes/DriveTargetRoute.tsx:20-22`; `/` redirects to `/audit/integrity`, `router.tsx:84-90`).
  ⚠ **Insertion point:** `<main className="flex gap-6 p-4">` (`:345`) is a two-column flex ROW (queue
  `w-96` + case detail `flex-1`); a strip placed inside it becomes a third column. ⇒ change `<main>` to
  `flex flex-col gap-4 p-4`, render `<SahyogTotalsStrip pariwarId={pariwarId} />` first, and wrap the
  two existing `<section>`s in `<div className="flex gap-6">`. ⛔ No other markup of the route changes.
  ⚠ The page has ⛔ no client-side permission check (`ReconciliationReviewGateView`, `:66-76`, checks
  the session only) — a non-holder can open it; the queue then errors and the strip renders nothing (AC8).
- **B.** A new unlinked route `/p/$pariwarId/sahyog-totals` (the drive-target precedent). **Cost:** a page
  nobody navigates to; ⛔ no stronger first consumer than A.

### DL6 — Copy, keys and numerals

- ⭐ **The epic's *"Hindi-first numeral formatting"* is reconciled, ⛔ not obeyed literally.** UX-DR73
  (`epics.md:509`) and `packages/i18n/src/number.ts:7-13` require **Latin numerals for every operational
  count, amount and stat-strip value**, Hindi or not; *"Hindi-first"* (Story 2.1) is a **label-locale**
  rule for member-visible surfaces. ⇒ numbers are Latin with Indian grouping; admin labels are
  English-only by the admin convention (`apps/admin/src/modules/drive-target/i18n-en.ts:1-6`: *"admin
  copy is staff-facing and carries ⛔ no en/hi parity obligation"*).
- ⭐ **Formatting** happens in the admin component only (the presenter formats ⛔ nothing): counts via
  `@twt/i18n` `formatCount` (`packages/i18n/src/currency.ts:202` — Latin, exact, throws on a non-integer
  or negative); the amount via `formatCurrency(amount, 'en')` (`currency.ts:36` — emits `₹ 19,45,000`,
  with a **space**). *(2026-12-19 second review: superseded by the first review's patch — the amount is `₹ ` + `formatCount`, same output, exact through `Number.MAX_SAFE_INTEGER`; `formatCurrency` throws from 90 trillion. The key list below also gained two surface-owned keys, `offline` and `offlineWithData`, in `keys.ts`.)* ⚠ ⛔ Not `formatSahyogContributedAmount` (`currency.ts:263`): its short form is
  ratified for live drives only; a Pariwar total is exact. This story is the first admin consumer of
  these two (`DriveTargetPage.tsx:121-122` uses `Intl.NumberFormat`; `ReconciliationReviewRoute.tsx:312`
  formats paise by hand) — ⛔ do ⛔ not copy either. ⛔ Never `toLocaleString` **for counts or amounts**;
  `apps/mobile/lib/format-count.ts` is a mobile-only copy — ⛔ do ⛔ not import it. ⭐ The timestamp
  renders through `formatIst` (`apps/admin/src/modules/correction-chase/ist.ts:19`, IST, deterministic
  in tests) — that `toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })` is the sanctioned exception.
- ⭐ **Key ownership (one owner per key):**
  - `packages/ui/src/stat-card-strip/i18n-keys.ts` owns **only the four generic keys**, exported as one
    constant: the presenter emits two in the view-model (`unavailableValueKey`, `timestampKey`); the admin
    component reads the other two (updating hint, error line) from the same export, because only it
    knows the query state.
  - `headingKey`, each `cards[].labelKey` and each unavailable `noteKey` are **inputs** the admin module
    supplies from its own exported constant `SAHYOG_TOTALS_KEYS` (`apps/admin/src/modules/sahyog-totals/keys.ts`).
  - The admin `i18n-en.ts` resolves **both** sets. ⛔ None of these keys is added to
    `packages/i18n/locales/*` (no member surface renders them), so the `@twt/i18n` parity gate does ⛔
    not apply — AC8's resolution leg is what proves every key has words.
- **Default English labels** (BigDev may change them at Task 1): `Sahyog drives` · `Live now` ·
  `Members with a confirmed contribution` · `Confirmed amount`; heading `Sahyog totals for this
  Pariwar`; unavailable value `Not available yet`, note `Contribution history has not been loaded for this
  Pariwar yet.`; timestamp `Counted at {time}`; updating hint `Updating…`; error `Totals could not be
  loaded.` ⭐ Each is clean against every AC9 token **and** all six microcopy tone rules, so neither scan
  needs an exception. (The UX
  `<LastUpdatedTimestamp>` primitive, `ux-design-specification.md:2273-2280`, has an *"Inline (within stat
  cards)"* variant; this story renders one plain line and does ⛔ not build that primitive.)
- ⛔ **Banned in every `apps/admin/src` line, comments and test ids included:** the vocabulary words
  `report`, `receipt`, `invoice`, `passbook` (`microcopy.yaml:29-37`; whole-word, case-insensitive,
  `scripts/microcopy/lib.ts:331`) **and** the tone patterns `scripts/microcopy/check.ts:123-128` runs
  over `apps/admin/src/**` (e.g. `shortfall`, `fell short`, `leaderboard`, `completion percentage`,
  `N% of the target` — read the list in `microcopy.yaml`). ⇒ describe the forbidden shapes in comments
  **by reference** (*"11b.1 (a)–(e)"*), ⛔ never by quoting them. ⛔ No `target`, `%`, `of N`, `short`,
  `goal` anywhere in the strip's copy. ⛔ No *"not counted"*, *"does not count"* / *"doesn't count"*, *"by
  mistake"*, *"action required"* anywhere in `apps/admin/src`, comments included (the out-of-band-blame
  rule, `microcopy.yaml:85`/`:146`, and moderation-advice) — v1.0's *"Not counted yet"* failed it.
- ⚠ New code beside the drive-target functions in `client.ts` (`:1231-1371`) and `hooks.ts`
  (`:592-811`) falls inside `apps/admin/tests/directory-publication-terminology.test.ts`'s scanned slice:
  ⛔ no *"immediately"*, *"instantly"*, *"right away"* there.

### DL7 — No handler-level audit line on the read

The handler writes ⛔ no audit line of its own and ⛔ no `events_log` append (the drive-target GET
precedent, `drive-target/handlers.ts:292-296`). ⚠ The route **chain's** inherited lines are kept, as on
every scoped admin route: `scopeResolutionHook` writes `scope.change` on every scoped request
(`middleware/scope-resolution/index.ts:80`, persisted via `audit/audit-log-sink.ts:133-146`) and a 403
adds `authz.denied` (`modules/rbac/index.ts:87`). ⇒ ⛔ no test may assert *"no audit line at all"*.
⚠ This differs from the host page's queue and case GETs, which are audited reads
(`admin_reconciliation.read`, `reconciliation-review/handlers.ts:105-121`): those expose per-member case
detail; these are non-personal counts. (If DL4 B is chosen instead, revisit.)

### DL8 — Freshness: a live query per request, ⛔ no cache or projection

`deferred-work.md`'s 11a.5 item **(b)** says: *"the counting question (live query vs projection vs cached
epoch) is a **read-model design decision**, ⛔ not a noticeboard decision."* Its trigger — *"the first
story that needs a Pariwar-wide aggregate count on any surface"* — **fires at this story**. ⭐ Answered
here **for the admin consumer only**: three statements per request (Dev Notes "The read"), ⛔ no new
table, ⛔ no cache. ⭐ `asOf` is captured **once**, from the **database clock**, by the handler:
`const asOf = await poolDomain.readDbNow(tx)` (`pool/fixed-amount.ts:208`, *"⛔ Never a JS `new
Date()`"*; precedent `apps/api/src/modules/pool-fixed-amount/handlers.ts:213`) — confirmations are
stamped by DB `now()` (`schema/events_log.ts:80-82`), so an app-clock `asOf` that lags it would drop a
just-committed confirmation. The response carries `asOf` so the strip says when it was counted. ⚠ A
public consumer (edge-cached, every visitor) re-opens this question; it is ⛔ not pre-decided.

---

## Acceptance Criteria

### AC0 — Governance before code

**Given** DL1–DL8 above **When** Task 1 runs **Then** ONE author-commit decision entry (`2026-12-19-614`
or the next id free across **every** branch and worktree) is prepended to `.decision-log.md` recording
BigDev's 2026-12-19 scoping ruling, each DL's chosen option with its cost, that `-154` cl.6's Astro half
for 11b.7 is **deferred (⛔ not superseded)**, and that C-3's **producer** is owned at Pariwar scope for
the admin consumer only (C-3 stays **open** for public surfaces, as `-154` cl.8 lists it); **And** a
dated pointer line is appended at the end of `-154` (the `-420` precedent there); **And** a dated
annotation is appended under `### Story 11b.7` in `epics.md` (⛔ no existing word edited —
[[feedback_supersede_never_reinterpret]]); **And** all land in a `governance(11b.7)` commit **before**
the first code commit.

### AC1 — The domain read

**Given** a Pariwar with pools and ledger rows **When** `readPariwarSahyogTotals(tx, pariwarId, asOf)` runs
**Then** it returns `{ asOf, drives, liveDrives, contributions: { kind: 'counted', membersWithConfirmed, confirmedAmountInr } | { kind: 'unavailable' } }`
with each figure exactly as DL2 defines; **And** coverage is read through
`contribution.readContributionProjectionContext` (`counted` iff `coveredFrom !== null && asOf >= coveredFrom`;
⛔ no new `SELECT … FROM contribution_projection_coverage`); **And** the live predicate is the exported
`liveAtInstant` (⛔ never hand-written); **And** every query filters `pariwar_id` explicitly (RLS is a second
fence, ⛔ not the only one); **And** every count is cast in SQL (`count(*)::int`, the `facts.ts:875`
pattern; `count(*)` is otherwise a bigint STRING — `public-read.ts:1272-1275`) and asserted
`Number.isSafeInteger`; **And** the module never contains the token `death` in code or comments
(`scripts/pool-support-category-invariant/check.ts:37` scans all of `packages/domain/src/pool`;
`lib.ts:9-17,29`: `/death/i`, substring, comments included — *"deceased"* does ⛔ not match).

### AC2 — Reversal and as-of correctness

**Given** a covered Pariwar (coverage recorded after seeding, so `covered_from` is the earliest seeded
event — Dev Notes "Seeding"), a confirmation, and a later
`reconciliation.confirmation-reversed` naming it **When** the read runs with `asOf` **before** the
reversal **Then** it is counted; **and when** `asOf` is **after** it **Then** it is not — in both the
member count and the amount. **And** a member whose only confirmation is reversed drops out of the
member count; one with another live confirmation stays.

### AC3 — Unknown is never zero

**Given** a Pariwar with ⛔ no `contribution_projection_coverage` row, **or** one whose `covered_from` is
later than `asOf`, **When** the read runs **Then** `contributions.kind === 'unavailable'` (⛔ never `0`),
while `drives` and `liveDrives` are still counted; **And** in the admin strip each of those two cards'
`<dd>` text is **exactly** `Not available yet` and its note is present. **And** a covered Pariwar with no
confirmations returns `counted` with `0` / `0` (a real zero), rendered `0` and `₹ 0`.

### AC4 — Parity with the public per-pool count (proven, ⛔ not assumed)

**Given** a live-DB fixture on a **fresh** Pariwar with ≥3 pools, confirmations, one reversal, one
non-positive `fixed_amount` pool and one pool with ⛔ no confirmations **When** both run at the same
`asOf` **Then** for **every** pool of the Pariwar (all four states; a pool absent from the ledger
grouping counts as `0`), the live set's per-pool count equals a **direct select** of
`CONFIRMED_CONTRIBUTION_COUNT(asOf)` over `pools` (coerced with `Number`), and `confirmedAmountInr` equals
Σ `poolDeliveredTotalInr(thatCount, fixed_amount)` over the same pools. ⚠ ⛔ Do ⛔ not compare against
`listPublicSahyogDrivePools`' output (it lists only `live/closed/settled` pools that pass the publication
gates). ⚠ Known divergences, none reachable in production — a red parity run is **one of these or a
real defect**, ⛔ never "flaky": a confirmation without a UUID `memberId` (counted publicly, skipped by
the ledger trigger `0093:133-145`; the payload schema requires it, `contribution/events.ts:73,149-150`);
two reversals of one confirmation (the ledger keeps the first, `0093:162`); a reversal inserted before
its confirmation (converges only after the backfill, `0093:151-155`); an upper-case `poolId` (the
fragment compares text). ⭐ Change one, check the other.

### AC5 — No new multiplication (DL3)

**Given** the extraction **When** the **diff** is grepped **Then** `public-read.ts` and `sahyog-totals.ts`
multiply a confirmed count by a fixed amount **only** through `poolDeliveredTotalInr`, and the diff adds
⛔ no other such product anywhere in `packages/` or `apps/`; **And** the three pre-existing sites
(`member-drive-list.ts:342`, `member-drive-detail.ts:385`, `sahyog-vivran-read.ts:626`) and
`packages/ui/src/pool-progress/presenter.ts:69` (9.12 D3's canonical presenter) are **unchanged**;
**And** every existing `packages/domain/tests/**` and `apps/api/tests/**` suite touching `public-read.ts`
passes unchanged (⛔ no fixture or assertion edited to make it pass); **And**
`scripts/sahyog-vivran-financial-truth` stays green.

### AC6 — The headless presenter

**Given** `packages/ui/src/stat-card-strip/` **When** `deriveStatCardStripViewModel(input)` runs **Then** it
returns `{ headingKey, cards: [{ id, labelKey, value: { kind: 'count', n } | { kind: 'inr', amount } | { kind: 'unavailable', noteKey } }], asOf, unavailableValueKey, timestampKey }`
with **2–6 cards** (UX spec `:1976`; it throws outside that range); **And** `headingKey`, `labelKey` and
`noteKey` are passed through from the input, while the generic keys come from the module's own
`i18n-keys.ts` (DL6); **And** the input type has ⛔ no `fixedAmount`, `rosterSize`, `target`,
`percentage`, `attested*`, `pending*`, `yellow*` or `projected*` field — pinned by an anti-widening block
(the `packages/ui/tests/pool-progress/presenter.test.ts:151-157` `Record<keyof …Input, true>` precedent);
**And** it throws on a negative or non-integer count/amount; **And** it formats ⛔ nothing (raw integers
out, the `pool-progress/presenter.ts:1-7` rule); **And** `packages/ui/package.json` dependencies stay
exactly `{ '@twt/contracts': 'workspace:*' }` (`packages/ui/tests/package-boundary.test.ts:39-41`);
**And** an import scan copying `tests/contribution-list/forbidden-imports.test.ts` is added for the new
module, keeping both its teeth (a `moduleFiles.length` floor and *"imports ONLY relative intra-module
paths"*).

### AC7 — The admin route

**Given** `GET /api/v1/p/:pariwarId/admin/sahyog-totals` behind
`[requireAdminSession(deps), scopeResolutionHook(deps), requirePermissionHook(deps, 'reconciliation.review', { dimension: 'pariwar' })]`
(the `reconciliation-review/routes.ts:63` chain) **Then** 200 returns the `.strict()`
`PariwarSahyogTotalsResponse` (**camelCase** — the 11b-era admin DTO convention of drive-target; ⛔ do ⛔
not match the host page's older snake_case queue DTO), `asOf` as `Iso8601Datetime`
(`packages/contracts/src/_common/primitives.ts:11`), `contributions` a discriminated union on `kind`;
401 with no session; 404 with no grant in the Pariwar; 403 for a role in the tenant lacking the key; and
a grant in Pariwar A ⛔ never reads Pariwar B. **And** `asOf` comes from `readDbNow` (DL8). **And** the
route is registered in `packages/contracts/scripts/emit-openapi.ts` (import + component + path with
200/401/403/404), the repo-root `openapi/v1.yaml` is regenerated and committed, and
`contracts:check-openapi-determinism` passes.

### AC8 — The admin strip

**Given** the reconciliation review page **When** it loads **Then** `<SahyogTotalsStrip>` renders first
(before `recon-queue` in DOM order), as `<section aria-labelledby={headingId}>` (role `region`) holding
an `<h2 id={headingId}>` and a `<dl>` of `<dt>` label / `<dd>` value pairs. ⭐ **State precedence**
(first match wins): (1) an `ApiError` with status **403 or 404** → render **nothing** (both are denials, ⛔ not load
failures — `DriveTargetPage.tsx:174-182`; that page shows a not-yours line for 404, but here the host
queue already reports the failure, so the strip stays silent); (2) `isError` → the one line
`Totals could not be loaded.` and ⛔ no numbers (⛔ no stale values, even if data is cached); (3)
`isPending` → skeleton values (⛔ no `0`); (4) data with `isFetching` → the last values plus `Updating…`
inside an **always-mounted** `role="status" aria-live="polite"` element that is empty in every other
state (the `apps/admin/src/modules/marketplace/ModuleDetailPage.tsx:538-542` precedent: a region inserted
together with its text is usually not announced); (5) data →
values per DL6; `unavailable` → AC3's copy. **And** the `Counted at {time}` line renders `asOf` through
`formatIst`. **And** a test proves **every** key the strip can render — `Object.values(SAHYOG_TOTALS_KEYS)`
plus the `@twt/ui` generic key export — resolves through the admin `resolveEn` to text that is non-empty
**and** `!== key` (`resolveEn` returns the raw key on a miss; the
`apps/admin/tests/member-status-headline-copy.test.ts:11-16` precedent) — a real call, ⛔ never a transcribed
string ([[feedback_stub_must_call_not_transcribe]]); `resolveEn(key, params?)` interpolates `{time}`
(the `member-status/i18n-en.ts:214,233` precedent, ⛔ not drive-target's parameterless one). **And** a
confirm/reject/recover/reverse `onSuccess` also invalidates the totals key, so the strip refetches.
**And** the layout uses the page's **Tailwind** convention (`ReconciliationReviewRoute.tsx:345-380`;
tokens arrive through `@twt/tokens/theme.css`, `apps/admin/src/styles.css:10-11`): a responsive
`grid grid-cols-2 md:grid-cols-4` with `md:divide-x divide-rule-hairline` separators (⚠ an unprefixed
`divide-x` puts a hairline at the start of the wrapped second row), labels `uppercase
text-xs`, values `font-numeric-tabular tabular-nums` (UX `:1974`); ⛔ no inline style, ⛔ no hex
literal. ⚠ Admin vitest runs `css: false` (`apps/admin/vitest.config.ts:17`) — the narrow-width wrap is
verified in the browser pass, ⛔ not in jsdom.

**2026-12-19 review-patch annotation (BigDev: apply both):** the status region also names a paused
connection, distinguishing the initial wait from earlier cached totals, and clears after a successful
reconnection. The whole-rupee amount uses `₹ ` plus the shared `formatCount` grouping so every safe
integer accepted by the presenter can render exactly; this replaces the `formatCurrency` call named
above without changing the Latin-numeral, Indian-grouping format. The shared fractional formatter's
precision guard stays intact. These are engineering corrections to AC8, with no disclosure change.

### AC9 — The forbidden shapes stay absent

**Given** the shipped strip **Then** it shows ⛔ no target, ⛔ no percentage, ⛔ no *"of N"*, ⛔ no
per-district or per-member breakdown, ⛔ no ranking, ⛔ no projection (11b.1 (a)–(e); `-190` cl.7(b)/(c)
and cl.8; Niyamavali §4.5) — pinned by a render test, run on **each** AC8 state that shows text, asserting
the rendered text (case-insensitive) contains ⛔ none of `%`, `target`, `goal`, `short`, ` of `; the
timestamp copy is chosen so this scan needs ⛔ no exception — ⛔ do ⛔ not exempt any line from it.
**And** the microcopy gate (vocabulary **and** tone rules) passes on `apps/admin/src/**`.

### AC10 — The records say what is and is ⛔ not closed

**Given** the story lands **Then** (a) the sibling "do not stub" comments in `apps/public` are amended with
a **dated pointer** (⛔ no word deleted) saying a Pariwar-scoped producer now exists for the admin console
and that a public placement is still **unruled** — ⭐ the *do-not-stub* order **stands**; (b) the
`friction-budget.md` disposition for those comment-only `apps/public` edits is recorded (a
`**Story 11b.7 disposition …**` block, `scripts/friction-budget/lib.ts:589-600`, the `684ff9ee`
precedent; AC-4 covers only `apps/mobile/` and `apps/public/`, `lib.ts:453`); (c) every record site
listed in Task 9 is annotated with precise closure language ([[feedback_closure_language_precision]]);
(d) the sprint row moves only on green.

---

## Tasks / Subtasks

- [x] **Task 0 — Re-verify the baseline (AC0)**
  - [x] `git fetch origin`; confirm `377c57bf` is an ancestor of HEAD; `git diff --stat 377c57bf..HEAD -- packages apps scripts`.
        If any file cited in this story moved, re-read it before relying on the cite.
  - [x] Confirm the next free decision id and ledger letter across **every** branch and worktree:
        `git worktree list`; `git branch -a`; for each, `git show <branch>:.decision-log.md | grep -m1 '^### Decision'`
        and the newest `# last_updated:` letter in its `sprint-status.yaml` (3.14b holds `-613` and `2026-12-19a`–`d`).
  - [x] Work on `story/11b-7-stat-card-strip-component` ([[feedback_commit_on_story_branch]]); run
        `ListAgents` before any branch switch in the shared tree ([[feedback_shared_tree_branch_switch]]).
- [x] **Task 1 — Governance commit (AC0)**
  - [x] Prepend the `-614` author-commit entry: BigDev's admin-first scoping ruling + DL1–DL8 (option
        chosen, cost — DL1's full backfill cost, DL4's `-183` cl.1 answer), `-154` cl.6's Astro half
        **deferred (⛔ not superseded)**, C-3's producer owned for the admin consumer only.
  - [x] Append a dated pointer at the end of `-154` (after the `-420` pointer): *"11b.7's Astro half
        deferred; producer built admin-only at `-614`; C-3 stays open for public surfaces."*
  - [x] Append the dated annotation under `### Story 11b.7` in `epics.md`: scope narrowed to the admin
        producer; the epic AC's *"aggregate counts may be public"* (`:7409`) is deferred to a trustee-attested
        entry (the matrix rule); public/member placements unruled. ⭐ Also by dated note (⛔ never an edit): the
        `format-count.ts` *"no PRODUCTION call site"* claim is false at **both** `:6882` (C-3 row) and
        `:7414` — called from `apps/mobile/app/(field-worker)/field-worker/index.tsx:204,208,241` (13.3b);
        the *"deliberate declination"* claim (`:7416`) was **already corrected at `:6900`** — add a pointer
        to it, ⛔ not a second correction.
  - [x] Commit `governance(11b.7): …` before any code.
- [x] **Task 2 — Extract the one multiplication (AC5, DL3)**
  - [x] `packages/domain/src/pool/delivered-total.ts`: `poolDeliveredTotalInr` = `Math.max(0, n * f)`,
        its comment carried over; export from `pool/index.ts`.
  - [x] Replace the inline product at `public-read.ts:1148` with the call; keep the 11b.14 comment, add a
        dated line pointing at the helper.
  - [x] Unit test: 0, positive, negative and zero `fixed_amount`; inputs are integers by schema
        (`fixed_amount` is `integer NOT NULL`), so a non-integer is ⛔ not specially handled — say so in the doc.
  - [x] Run the existing public-read unit + live-DB suites: green with ⛔ no edits.
- [x] **Task 3 — The domain read (AC1–AC4, DL1/DL2/DL8)**
  - [x] Export `liveAtInstant` from `contribution/facts.ts` (`export function`; name, doc and the `:667` /
        `:880` callers unchanged *(2026-12-19 second review: the name and callers are unchanged; the doc comment was EXTENDED with the reuse note and keeps its original sentence)*). ⛔ No import cycle: `facts.ts` imports nothing from `pool/`.
  - [x] `packages/domain/src/pool/sahyog-totals.ts`: `readPariwarSahyogTotals(tx, pariwarId, asOf)` — the
        statements in Dev Notes "The read"; a `PariwarSahyogTotals` type with the `counted | unavailable` union.
  - [x] Live-DB suite `packages/domain/tests/integration/pool/sahyog-totals.spec.ts` (Dev Notes "Seeding").
        Legs: every DL2 figure; AC2 both sides of a reversal; AC3 (no row **and** `asOf < covered_from`);
        AC3's real zero; AC4 parity; all-four-states pool count; a second Pariwar's rows never counted —
        run that leg **as superuser** (⛔ not under `enterAppScope`), so it proves the explicit `pariwar_id`
        filter and ⛔ not RLS.
  - [x] Read instants from the DB (`readDbNow`) where a leg compares against "now" ([[project_ist_vs_utc_test_date_window]]).
- [x] **Task 4 — Contract + OpenAPI (AC7)**
  - [x] `packages/contracts/src/sahyog-totals/{sahyog-totals.ts,index.ts}`; `export * from './sahyog-totals/index.js'`
        in `src/index.ts` (precedent `:141`). `.strict()`; camelCase; non-negative integers; `asOf: Iso8601Datetime`
        imported from `'../_common/primitives.js'` (precedent `drive-target.ts:43`).
  - [x] `emit-openapi.ts`: the dynamic import (`:246-254` pattern), the components registration
        (`:645-657`), `registry.registerPath` with 200/401/403/404 (`:2752-2800`); regenerate and commit the
        repo-root `openapi/v1.yaml`; compare with YAML anchors resolved ([[project_openapi_yaml_anchor_renumbering]]).
- [x] **Task 5 — The admin route (AC7, DL4, DL7, DL8)**
  - [x] `apps/api/src/modules/sahyog-totals/{index,routes,handlers}.ts`, copying `modules/drive-target/`
        (`routes.ts:56-85`; re-declare its module-local `scopeCtx`, `handlers.ts:166-173`; ⛔ no
        `idempotencyStore` — GET only). Call `registerSahyogTotalsModule(app, deps)` in `server.ts`
        (precedent `registerDriveTargetModule`, `:55` / `:336`). Handler: `asOf = await poolDomain.readDbNow(tx)`,
        then `readPariwarSahyogTotals(tx, pariwarId, asOf)`, `asOf.toISOString()` on the wire.
  - [x] Dated comment-only line on `reconciliation.review` in `permissions.ts` (DL4).
  - [x] Integration spec `apps/api/tests/integration/sahyog-totals/admin.spec.ts`, copying
        `drive-target/admin.spec.ts`'s closures (`authenticate`, `grantRole`, `freshPariwar` are local to its
        `describe` — copy, ⛔ do not import) and `public-pages/sahyog-drive.spec.ts:118-147`'s pool seeding (with the
        writer GUCs). Legs: 200 (a covered Pariwar with confirmations, through the real route) / 401 / 403 /
        404 / cross-Pariwar; a `finance_officer` reads; a `district_admin` gets 403 — extend `grantRole` to
        `scope_dimension='district'` and label the leg *"role lacks key"*.
- [x] **Task 6 — The presenter (AC6)**
  - [x] `packages/ui/src/stat-card-strip/{view-model,presenter,i18n-keys,index}.ts`; `export * from './stat-card-strip/index.js'`
        in `src/index.ts`. Generic (cards in, view-model out) — ⛔ no knowledge of "Sahyog".
  - [x] Tests `packages/ui/tests/stat-card-strip/{presenter,forbidden-imports}.test.ts` (the anti-widening
        block lives in `presenter.test.ts`, as in `pool-progress`).
- [x] **Task 7 — The admin strip (AC3, AC8, AC9, DL5, DL6)**
  - [x] `apps/admin/src/api/client.ts`: `sahyogTotalsBase(pariwarId)` + `getSahyogTotals` via the
        module-private `apiFetch` with the contract schema (the `:1319-1325` pattern). `hooks.ts`:
        `sahyogTotalsKey(pariwarId)` + `useSahyogTotals` (the `:676` / `:715-720` pattern). ⚠ `retry: false`,
        `staleTime: 0` are app-wide (`hooks.ts:43-49`). ⭐ In `useReconciliationActions`' `invalidate`
        (`hooks.ts:1726-1754`) also invalidate `sahyogTotalsKey(pariwarId)`.
  - [x] `apps/admin/src/modules/sahyog-totals/{SahyogTotalsStrip.tsx,keys.ts,i18n-en.ts}`. The strip gets its
        data **only** through `useSahyogTotals` from `../../api/hooks.js` (⛔ no direct `useQuery`). Mount per
        DL5's insertion point.
  - [x] ⭐ `apps/admin/tests/reconciliation-review.test.tsx` mocks `../src/api/hooks.js` with a closed factory
        (`:39-60`) — without an entry, all four route legs throw. Add
        `useSahyogTotals: () => ({ isPending: true, isFetching: true, isError: false, data: undefined, error: null })`
        to that factory, plus ONE new `it` asserting the strip's region precedes `recon-queue` in DOM order;
        every existing assertion is unchanged.
  - [x] Tests `apps/admin/tests/sahyog-totals-strip.test.tsx` (mock `../src/api/client.js` spreading the
        actual module; `renderWithClient` from `tests/_helpers.tsx`): every AC8 state in precedence order,
        the key-resolution leg, AC3's exact text, AC9's scan, and the invalidation leg
        (hold the refetch promise open to observe the updating hint with the previous values).
- [x] **Task 8 — Gates (AC5, AC7, AC9, AC10)**
  - [x] `pnpm -w typecheck`, `lint`, unit + live-DB suites for `domain`, `ui`, `contracts`, `api`, `admin`;
        microcopy; `sahyog-vivran-financial-truth`; `pool-support-category-invariant`; OpenAPI determinism;
        friction budget (AC10 b).
  - [x] Browser pass: run `contribution:backfill` for the seeded Pariwar first (DL1 cost), then check the
        counted, unavailable and narrow-width layouts.
- [x] **Task 9 — Records (AC10)**
  - [x] `apps/public/src/lib/sahyog-vivran-render.ts:33-40`, `apps/public/src/pages/sahyog-vivran/[driveToken].astro:30-34`,
        `apps/public/src/pages/sahyog.astro:917-921`: dated pointer lines only — *"a Pariwar producer exists
        at `readPariwarSahyogTotals`, admin-only (`-614`); a public placement needs a trustee-attested entry
        (the public-vs-private matrix rule) and re-opens DL8; ⛔ do not stub."* ⛔ Do ⛔ not write that the
        `@twt/ui` fence bars 11b.7 (it names 11b.7 as the consumer that would add it).
  - [x] `friction-budget.md` disposition for those three files: comment-only, ⛔ no member-facing change.
  - [x] `deferred-work.md` — annotate (⛔ never rewrite) **every** site: the 11b.2 item **(iv)**; the 11b.3
        StatCardStrip bullet **and** that item's closing *"⛔ no owner to route to"* sentence; the 11b.1
        **(f) UX-spec Sahyog List column inventory** item's *"`<StatCardStrip>` stays unowned"* bullet — each
        with *"producer **built** for the admin console by 11b.7 (`-614`); the public strip remains
        **deferred** — trigger: a trustee-attested entry on publishing aggregate totals"*; 11a.5 item **(b)**
        — *"trigger **fired** at 11b.7; the counting question is answered **for the admin consumer** at
        `-614` DL8; the noticeboard figure set (members / districts / closings) is **not addressed**"* —
        plus a dated line that its *"no call site today"* about `format-count.ts` is stale (13.3b); the
        *"Deploy note — the projection-coverage backfill has NO automatic trigger"* — *"11b.7 is a second
        consumer of this precondition"*; and a **new** item *"One product, three clamp variants"* for
        `member-drive-list.ts:342`, `member-drive-detail.ts:385`, `sahyog-vivran-read.ts:626` (DL3).
  - [x] `epics.md` dated pointers at `:6882` (*"No owner"*), `:6905` (*"C-3 IS NOT [ruled]"*) and `:7031`
        (11b.2 block (4)) — *"producer owned admin-only at `-614`; public still unowned"*.
  - [x] UX spec `:1183`, `:1394`, `:1915`: dated pointer lines, same wording.
  - [x] ⛔ Leave `packages/ui/src/noticeboard/presenter.ts:172-173` and its pinning test unchanged — the
        noticeboard's stat line is a **different** set of figures and still has no producer.
  - [x] ⛔ Leave `apps/mobile/lib/format-count.ts:14-18`'s stale header unchanged (it would pull `apps/mobile`
        into the friction budget for a comment) — the Task 1 / Task 9 records name it.
  - [x] Story Change Log, Dev Agent Record, File List; ledger block + row `review` via the safe prepend
        ([[project_sprint_status_safe_prepend]]).

---

### Review Findings

Full `bmad-code-review`, 2026-12-19, baseline `377c57bf` → `5c10f6f7`; Blind Hunter, Edge Case
Hunter and Acceptance Auditor completed. **0 decision-needed, 2 patch, 0 defer, 1 dismissed.**
Both patches are engineering decisions; neither needs Panel routing. Public/member placements and
the manual coverage-backfill precondition remain intentional, as recorded above.

- [x] [Review][Patch][Medium] Surface paused/offline totals reads [apps/admin/src/modules/sahyog-totals/SahyogTotalsStrip.tsx:92] — With the existing default `networkMode: 'online'`, invalidating a loaded query while offline produces `status: 'success'`, `fetchStatus: 'paused'`, `isFetching: false` and retained data. The strip renders the old financial figures and clears its only freshness hint, although the requested refresh has not run. An initial offline read similarly remains an unexplained skeleton. Handle the paused state explicitly with an announced connection/waiting message; test both initial and retained-data cases using the real query client and `onlineManager`.
- [x] [Review][Patch][Medium] Handle the currency formatter's narrower supported range [apps/admin/src/modules/sahyog-totals/SahyogTotalsStrip.tsx:66] — The contract, domain and presenter accept safe-integer whole-rupee totals, but `formatCurrency(amount, 'en')` throws at `amount >= 90_000_000_000_000`. A valid aggregate at that boundary therefore passes the API contract and presenter and throws during the host page's render. This requires an unusually large aggregate; ordinary totals are unaffected. Format accepted whole-rupee totals exactly across the supported range, or contain an explicit range failure locally; add a boundary regression. Do not clamp the money figure or remove the shared formatter's precision guard.

Review verification: **84 existing tests passed across eight files**, including all 15 live-DB domain/API
integration tests against local PostgreSQL, plus OpenAPI determinism. Independent runtime probes
confirmed the real TanStack paused-query state and the contract/presenter/formatter range mismatch.
The initial-loading accessibility candidate was dismissed after re-checking `aria-busy` and the
native semantics; no actual assistive-technology announcement defect was established. No production
code changed during the initial review; no browser/assistive-technology pass or full CI rerun was
performed. At that checkpoint the story remained `review` pending the patch disposition.

**Patch disposition (2026-12-19): BigDev chose 1 — apply both. Both fixed; no unresolved findings.**

- Paused initial reads and paused refetches now have distinct connection copy in the existing
  always-mounted polite status region. Regression tests use the real query client / `onlineManager`,
  verify that requests pause, retain earlier values with a warning, resume on reconnect, announce an
  in-flight refresh and clear the hint after the new values arrive. The two surface-owned keys pass
  the real `resolveEn` and forbidden-shape checks; generic `@twt/ui` keys are unchanged.
- Whole-rupee figures use `₹ ` plus the shared `formatCount` grouping, with no paise scaling or amount
  clamp. Four exact render regressions cover just below / at / just above `90_000_000_000_000` and
  `Number.MAX_SAFE_INTEGER`. The shared currency formatter and its precision guard are unchanged.
- Both defects were reproduced before the implementation. The offline tests initially failed on
  the missing status text, and the large amount threw during the real component render. Mock resets
  now also clear unused one-shot responses so early failures cannot contaminate the next test.
- After patches: **38/38 admin tests** across the strip and host-route suites; admin `typecheck` and
  `lint`; the full microcopy gate; and `git diff --check` passed. Earlier backend / contract / presenter
  checks are recorded above and were not repeated for these admin-only changes. No new browser pass,
  full CI, commit, push or PR. Story and sprint row updated to `done` per the review workflow; this
  records review completion, not a merge or deployment.

### Review Findings — second pass

Full `bmad-code-review` run again on BigDev's request (scope B), 2026-12-19, baseline `377c57bf` →
`07cc4a82` (code paths only, 2,989 diff lines): Blind Hunter, Edge Case Hunter and Acceptance Auditor
completed, no failed layer. **1 decision-needed, 4 patch, 1 defer, 19 dismissed.** The Acceptance
Auditor found no AC0–AC10 violation and no contradiction between a spec constraint and the code; it
confirmed both earlier patches correct. Nothing here needs Panel routing: the one decision concerns
the admin strip's own announcement behaviour, not what the Trust discloses or owes anyone.

- [x] [Review][Decision] Loading / initial-offline / refetch-complete states are reflected, not announced (checklist family 13(d)) — AC8(3) orders skeleton values and says the status region is "empty in every other state", so the code is spec-compliant, and the first review dismissed the initial-loading candidate. Family 13(d) asks that a reachable state be announced, not only reflected in a prop. Three gaps: (a) pending renders `aria-busy` on a non-live `<dl>`, so a screen-reader user hears four labels with empty values; (b) a strip that mounts while already offline creates its status region together with its text, which the component's own comment says is usually not announced; (c) "Updating…" is announced but its completion is not. Options: **A** — add a short loading line and a completion/“updated” line in the existing status region, amend AC8 (the "empty in every other state" sentence) with a dated annotation and add legs (cost: AC8 wording changes and the polite region now speaks on every load and refetch); **B** — leave as built, record the three gaps as the 11b.8 assistive-technology audit's inputs (cost: 13(d) stays an open REAL GAP until that audit). No assistive-technology pass has been run either way. [apps/admin/src/modules/sahyog-totals/SahyogTotalsStrip.tsx:70-130]
- [x] [Review][Patch] The forbidden-import scan's regex can swallow a dynamic or bare import that follows an `export` statement — the lazy `[\s\S]*?` in `IMPORT_RE` starts at any `export` and runs to the next `from '…'`, so `import('react')` placed between an `export const` and a later `export … from` is skipped and the test stays green. Anchor the first alternative to a statement start and try the dynamic / bare alternatives first. The precedent test it was copied from carries the same shape; fixing this copy does not touch it. [packages/ui/tests/stat-card-strip/forbidden-imports.test.ts:35]
- [x] [Review][Patch] The anti-widening pin does not reach the nested card value — the `Record<keyof …, true>` blocks cover the top-level keys, but `keyof StatCardValue` yields only `kind`, so adding `fixedAmount` or a target to the `inr` arm breaks no test (AC6 orders "no `fixedAmount` … pinned"). Pin each arm's keys (`Extract<StatCardValue, { kind: … }>`) and assert them in the runtime half. [packages/ui/tests/stat-card-strip/presenter.test.ts:~2903-2962 of the diff; packages/ui/src/stat-card-strip/view-model.ts:12]
- [x] [Review][Patch] A test comment states a false rationale — "`Math.max(0, -0)` is +0 in JS only by argument order"; `Math.max` returns +0 for `(+0, -0)` in either order. The assertion is right, the reason is not; someone could "fix" the helper to the other order believing it matters. Reword to say what is pinned (the result is never `-0`). [packages/domain/tests/pool/delivered-total.test.ts:26]
- [x] [Review][Patch] Stale spec text after the first review's patches — DL6 and the Completion Notes still name `formatCurrency(…,'en')` (the amount now renders as `₹ ` + `formatCount`); DL6's key list predates the two offline keys; the Completion Notes' "grep finds no other product" is true of production code only (test oracles spell `2 * 500 + 1 * 300`); Task 3 says the `liveAtInstant` doc is "unchanged" while it was extended. Annotate each, dated, without rewriting history. (The AC8 "empty in every other state" sentence is left as written — decision B.) [_bmad-output/implementation-artifacts/11b-7-stat-card-strip-component.md]
- [x] [Review][Defer] A pool with a zero or negative `fixed_amount` still counts its members in `membersWithConfirmed` while its amount clamps to 0, so the two figures can disagree with no signal — `pools.fixed_amount` has no positivity CHECK (the 2026-09-08 finding, carried over); AC4 pins the member count deliberately [packages/domain/src/pool/sahyog-totals.ts:140-150, packages/domain/src/pool/delivered-total.ts] — deferred, pre-existing

**Disposition (2026-12-19): BigDev chose decision 1 → B and "apply every patch".**

- Decision **B** — AC8 is unchanged; the three announcement gaps (a silent loading state, a status region
  created together with its text when the strip mounts offline, an unannounced refetch completion) are
  recorded as inputs for the 11b.8 assistive-technology audit. Checklist family 13(d) stays an OPEN gap
  until that audit runs; no assistive-technology pass has been done on this strip.
  *⭐ **2026-12-19 — Story 11b.8 (`-615`, DL8): ROW-LEG** — Row 74 (e)/(g); BigDev (Q6): *"Record it, add nothing"* — ⛔ announcement added until a cadence is chosen — its dated line in `deferred-work.md` and the register in `_bmad-output/research/epic-11b-validation-gates.md` §7.*
- Patches applied (test-only plus records; ⛔ no production code changed): the import scan now anchors
  the `from` forms to a statement start and has a hostile-input leg (the old regex saw `./a.js`,
  `./b.js`, `./x.js` and missed `react` and `@twt/domain` on the same input); the anti-widening block
  pins each `StatCardValue` arm (an optional `fixedAmount` on the `inr` arm turned `tsc` red on the
  new pin alone; then reverted); the `delivered-total` comment states the true rationale; the stale
  spec text carries dated annotations. `@twt/ui` stat-card-strip tests 33/33 and `tsc` green.

**Dismissed (19), with the reason each fell** — read at the call site, not rated from the diff:
`asOf` is the transaction-start `now()` (the figures are as of that instant and the page says so; a
sub-millisecond truncation can drop a row confirmed in the same millisecond, cleared by the next fetch) ·
the coverage read also runs the R7(A) scalar (deliberate reuse, spec: "never a second SELECT"; the SQL
guards a malformed payload) · three statements, no shared snapshot (DL8 accepts it; the two figures that
must agree share one statement) · live-set scan on every refetch (DL8: no cache, no projection; the
ledger is indexed on `pariwar_id`-first) · a refetch error blanks the figures (AC8(2) orders exactly this) ·
`.strict()` response schema (the admin and API ship together; the same pattern as every admin DTO) · test
rows left in the live DB (events_log is append-only; fresh Pariwar ids are the repo pattern) · the DL8 API
test is weak (the bracket test beside it carries the clock claim) · invalidation comment says "reject"
(an extra cheap refetch) · no `Cache-Control` (the response carries no `Last-Modified`/`ETag`, so there is
no heuristic caching) · public-surface comment blocks (AC10 ordered them) · invalidation only on
`onSuccess` (the queue's own invalidation has the same shape) · no `enabled` guard (`pariwarId` is a route
param, never empty) · the presenter can throw on a non-safe integer (the server's `safeCount` makes it
unreachable) · the amount overflowing into a 500 (the sum of non-negative terms past 2^53 is still not a
safe integer, so the guard is sound; reach is remote) · a 401 shows the generic error (as every admin
query) · the 403 leg cannot tell a missing key from the geo asymmetry (the spec ordered this leg) · the
"probabilistic" product guard (it is not) · `liveAtInstant` newly exported (Task 3 ordered it).

### Landing, and the second browser pass

**LANDED on `main` 2026-12-19 by fast-forward** — PR #405, `377c57bf..4dee3dfc`, 14 commits, SHAs unchanged
(`scripts/land.sh`). `ci.yml` on the PR tip: run `50459247408`, 43/43; on the push to `main`: run
`50461865848`, 43/43 at `4dee3dfc`. `code-escrow-mirror` is red on this push as on the three before it
(`MIRROR_DESTINATION_URL` / `MIRROR_PUSH_CREDENTIAL` unset — Story 0.3 Task 8), a known pre-existing red,
not this story's. **Merge is not go-live:** nothing is deployed by this, and every environment reads
*Not available yet* until the manual `contribution:backfill` has run.

**Second browser pass (2026-12-19, real Chrome on this Mac, throwaway Postgres on :5513, seeded API +
Vite; ⛔ nothing committed from it).** Counted — 3 drives, 1 live, 3 members, ₹ 1,600, `Counted at`
12:57 pm IST, strip above the queue (real). Refetch — `Updating…` in the polite status region with the old
figures kept, cleared on arrival, `Counted at` advanced (window focus SIMULATED). Offline with earlier
totals — the earlier-totals line, no request, `Updating…` and one request on reconnect (offline / online
events SIMULATED). Mounted while offline — four skeletons, `aria-busy`, the waiting line, no request, loaded
on reconnect (SIMULATED). 403 (`district_admin`) and 404 (no grant) — the strip rendered nothing and the
queue showed the real error text (real). Server error on a refetch — the one error line, `role="alert"`, no
figures, recovered on the next refetch (a 500 INJECTED in the page's `fetch`).
**Not shown:** a real network failure reaches the strip's own error state — killing the API sends the whole
shell to *Redirecting to sign in…* because the shell's session read fails first; so the strip's error state
is observed under the injected 500 only. Also not run: an assistive-technology pass, a narrow-width pass
again, a production build, the refetch after a reconciliation action (no open case was seeded).
**Seen directly:** on mount while online, the status region stays empty while the four skeletons show — the
loading-announcement gap of decision 1 (option B), still open for the 11b.8 audit.
*⭐ **2026-12-19 — Story 11b.8 (`-615`, DL8): ROW-LEG** — as above (Q6) — its dated line in `deferred-work.md` and the register in `_bmad-output/research/epic-11b-validation-gates.md` §7.*

## Dev Notes

### What exists today (at `377c57bf`) — and why none of it is the producer

| Existing | Computes | Scope | Why it is ⛔ not this story's figure |
|---|---|---|---|
| `CONFIRMED_CONTRIBUTION_COUNT` (`pool/public-read.ts:298-313`) | live confirmations minus reversals | per pool | correlated subquery; *"needs its OWN fragment"* |
| `deliveredTotal` (`public-read.ts:1148`) | `max(0, n × fixed_amount)` | per pool | per row; DL3 extracts it |
| `rawDeliveredTotal` (`member-drive-list.ts:342`, `member-drive-detail.ts:385`, `sahyog-vivran-read.ts:626`) | the same product, each with its own clamp/log | per pool | member/public surfaces; ⛔ not migrated here (DL3) |
| `countPublicSahyogDrivePools` (`public-read.ts:1261-1276`) | pools in `live/closed/settled` under page filters | per Pariwar | pagination total; excludes `spawned`; filter-dependent |
| `@twt/ui` `pool-progress` (`packages/ui/src/pool-progress/presenter.ts:47,69`) | meter + `amountRaisedInr` | the member's own pool | per pool, member-facing |
| `readContributionFactInputsForPariwar` (`contribution/facts.ts:867-882`) | per-member live counts | per Pariwar | per member, for validity — ⭐ the pattern this read mirrors |
| `contribution_rate_by_district` report template | members per district | per Pariwar | numerator is an honest `'n/a'` |

⇒ a UI-side sum over paged API rows would be the *"inferred total"* the epic forbids, and incomplete.
⛔ No existing admin endpoint returns Pariwar-level contribution totals, and `member_contribution_ledger`
has ⛔ no `apps/api` consumer yet.

### The read (three statements, one `asOf`)

1. `contribution.readContributionProjectionContext(tx, pariwarId, asOf)` → `coveredFrom`; covered iff
   `coveredFrom !== null && asOf >= coveredFrom` (its extra R7(A) scalar is harmless).
2. `SELECT count(*)::int AS drives, (count(*) FILTER (WHERE current_state = 'live'))::int AS live FROM pools WHERE pariwar_id = $p`
   (FILTER precedent: `attribution-code/brought-in.ts:207-211`).
3. *(covered only)* ONE statement over the live set:
   ```sql
   WITH live AS (
     SELECT "member_contribution_ledger"."member_id", "member_contribution_ledger"."pool_id", "pools"."fixed_amount"
       FROM "member_contribution_ledger"
       JOIN "pools" ON "pools"."pool_id" = "member_contribution_ledger"."pool_id"
                   AND "pools"."pariwar_id" = "member_contribution_ledger"."pariwar_id"
      WHERE "member_contribution_ledger"."pariwar_id" = $p AND <liveAtInstant(asOf)>
   )
   SELECT (SELECT count(DISTINCT member_id)::int FROM live) AS members,
          pool_id, fixed_amount, count(*)::int AS n
     FROM live GROUP BY pool_id, fixed_amount
   ```
   (shape only — write every table and column as a schema-object interpolation (`${memberContributionLedger}`,
   `${memberContributionLedger.memberId}`, `${pools.fixedAmount}`) and ⛔ do not alias either table:
   `liveAtInstant` renders `"member_contribution_ledger"."confirmed_at"`, and Postgres rejects a
   base-table reference once the table is aliased. A Pariwar with ⛔ no live rows returns ⛔ no row —
   read that as `members = 0`, amount `0`.) Reduce in JS: `Σ poolDeliveredTotalInr(n, fixed_amount)`.
   `count(DISTINCT …)` precedent: `claim/shepherd-assign-persist.ts:208`.

⛔ Never use raw table names in `sql` where a mapped column exists — a known trap
([[project_epic6_drizzle_correlated_subquery_bug]]). ⚠ Neither ledger index has `pool_id` second, so
statement 3 walks the Pariwar's ledger rows via `member_contribution_ledger_member_idx` — fine at this
scale; ⛔ do not call it "small indexed".

⚠ **An unscoped or mis-scoped call fabricates zeros.** `pools` (`0071:79-80`), the ledger and the
coverage table are all RLS'd for `twt_app`; the API's scope tx runs as `twt_app`
(`apps/api/src/modules/multi-tenant/scope-tx.ts:35-53`, `SET LOCAL ROLE twt_app` at `:39`) ⇒ a read
outside the right scope returns `drives: 0, liveDrives: 0` **and** `unavailable`. The route path is
protected (`openScopeTx` asserts the scope is set); the integration spec's 200 leg (a covered Pariwar
with confirmations read **through the real route**) is what proves it end to end.

### Seeding (domain live-DB and API integration)

- **Fresh Pariwar for every exact-count leg** — `PARIWAR_A` is shared (`sahyog-drive-public-read.spec.ts:12-13`:
  *"assert MEMBERSHIP, ⛔ never exact counts"*); use `randomUUID()` (pools and the ledger carry no Pariwar FK).
- `setupLiveDb` / `getTx` from `src/test-utils/integration-setup.js`; `enterAppScope` / `seedPool` (with
  `fixedAmount`, `currentState`) from `tests/integration/_helpers.ts`. Seeds run as superuser before
  `enterAppScope`; the ledger fills by trigger at insert.
- **Confirmations:** `sahyog-drive-public-read.spec.ts:144-162`'s `seedConfirmed` is file-local and generates
  a random `memberId` ⇒ copy it **with a `memberId` parameter** (the `acted-member-ids.spec.ts:33` shape).
  ⚠ Every seeded `contribution.confirmed` carries `{ poolId, memberId }`, both UUIDs — the API precedent's
  confirmations (`sahyog-drive.spec.ts:858-867`) carry ⛔ no `memberId`, and the trigger skips such rows
  with only a `RAISE WARNING`, so a copied leg reads `0/0` and passes vacuously.
- **Reversals:** `seedEvent(tx, pariwarId, { eventType: 'reconciliation.confirmation-reversed', occurredAt,
  payload: { poolId, reversedConfirmedEventId } })` (the `sahyog-drive-public-read.spec.ts:357-366` pattern)
  with an **explicit `occurredAt` later than its confirmation's** — ⚠ the default `occurred_at` is the tx's
  `now()` for both, which makes the AC2 "before the reversal" leg impossible. Give confirmations explicit
  `occurredAt` values too.
- **Coverage:** through the real writer, `contribution.recordContributionProjectionCoverage(tx, pariwarId)`
  — ⛔ never a transcribed insert ([[feedback_stub_must_call_not_transcribe]]). ⚠ It takes ⛔ no
  `covered_from`: it stamps the Pariwar's earliest `events_log.occurred_at` (or `now()` if it has none) and
  can only lower it on re-call (`projection-write.ts:276-292`). ⇒ call it **after** seeding the leg's
  events, so `covered_from` ≤ every `asOf` the leg uses. AC3 "no row": ⛔ do not call it. AC3 "`asOf <
  covered_from`": call it, then read with an `asOf` earlier than the earliest seeded `occurred_at`. AC3's
  real zero (no events): `covered_from` = the tx's `now()`, so read `asOf` from `readDbNow(tx)` in the same
  tx (equal ⇒ counted), ⛔ never a JS `new Date()`.

### Load-bearing invariants to self-check before review

- Story 9.5: only `contribution.confirmed` counts; a reversal backs it out (AC2). ⛔ No yellow/attested input exists anywhere in the chain.
- DL2's erased-member choice is the author's (`-169` cl.6 / `-219` follow-up), ⛔ not a ruling.
- 11b.1 (a)–(e), `-190` cl.7(b)/(c) and cl.8, Niyamavali §4.5: ⛔ no target, %, ranking, breakdown, projection (AC9).
- 9.12 D3 / 11b.14: ⛔ no new multiplication (AC5).
- `-219` cl.5 declined ordering `@twt/ui` into `apps/public`; ⛔ no stub anywhere public.
- UX-DR73: Latin numerals only.

### Testing standards

- Domain live-DB: `packages/domain/tests/integration/**` (`describe.skipIf(!hasDatabase)`); API integration:
  `apps/api/tests/integration/**/*.spec.ts`; admin: vitest + jsdom + Testing Library (`apps/admin/vitest.config.ts:14-20`).
- ⚠ `vitest -t` takes a regex — a `(` in a test name filters to nothing and exits 0
  ([[project_vitest_t_filter_regex_false_green]]).
- ⚠ An instantly-resolving mock hides the refetch state — hold the promise open for the AC8 (4) leg.
- Say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### Previous-story intelligence

- **11b.14** hoisted `deliveredTotal` and warned against a second multiplication; DL3 completes that hoist for `public-read`.
- **11b.22** split one wording that covered two counts (`-225` D1); DL2 keeps "members" and "confirmations" apart.
- **11b.13** built `/admin/drive-target`, the module this story's route copies; its target schedule is
  *"UNCONSUMED — RETAINED, NOT DELETED"* (`-204` cl.10) — ⛔ do ⛔ not read it into the strip (that would be
  comparison-to-target).
- **10.7** reused `reconciliation.review` for a Pariwar aggregate (DL4 precedent).
- **14.7a** landed with a friction-budget disposition for `apps/public` files (`684ff9ee`) — AC10(b)'s precedent.

### Out of scope (stated so it is ⛔ not rediscovered as a defect)

- Any **public** strip (`/sahyog` header, Sahyog Vivran) — needs a trustee-attested entry on publishing
  aggregate totals (the matrix rule) and BigDev's `-189` (iii) answer, then re-opens DL8 (edge cache)
  and the `@twt/ui` dependency question.
- Any **member** strip (Panchayat Noticeboard top, member home) — a different figure set (11a.5 (b)).
- A **nominee console** placement (UX-DR20's "nominee console pool progress") — per-pool, already served
  by `pool-progress`; a Pariwar total there would need DL4 B.
- Trust-wide (cross-Pariwar) totals — every route is `/p/:pariwarId/…`; ⛔ no global read is built.
- Migrating the three older multiplication sites (DL3) — recorded at Task 9.
- The stale header in `apps/mobile/lib/format-count.ts:14-18` (*"no call site"*) — recorded, ⛔ not fixed here.

### Project Structure Notes

New: `packages/domain/src/pool/{delivered-total,sahyog-totals}.ts` · `packages/contracts/src/sahyog-totals/` ·
`apps/api/src/modules/sahyog-totals/` · `packages/ui/src/stat-card-strip/` ·
`apps/admin/src/modules/sahyog-totals/`. Modified: `packages/domain/src/pool/public-read.ts` (one line +
comment), `pool/index.ts`, `packages/domain/src/contribution/facts.ts` (export `liveAtInstant`),
`packages/domain/src/rbac/permissions.ts` (comment only), `packages/contracts/src/index.ts`,
`packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml`, `apps/api/src/server.ts`,
`packages/ui/src/index.ts`, `apps/admin/src/api/{client,hooks}.ts`,
`apps/admin/src/routes/ReconciliationReviewRoute.tsx`, `apps/admin/tests/reconciliation-review.test.tsx`
(one mock entry), three `apps/public` comment blocks, `friction-budget.md`, and the Task 1 / Task 9 records.
⚠ The component is named `StatCardStrip` in `@twt/ui` (UX-DR20's name); the admin wrapper is
`SahyogTotalsStrip`. ⛔ Avoid the word `report` in every new identifier, path and comment.

### References

- `_bmad-output/planning-artifacts/epics.md:420` (UX-DR20), `:509` (UX-DR73), `:6882` (C-3), `:6900`, `:6905`, `:6938-6944` (11b.1 invariant), `:7031`, `:7397-7417` (this story)
- `_bmad-output/planning-artifacts/ux-design-specification.md:1971-1978` (component spec), `:2273-2280` (`<LastUpdatedTimestamp>`), `:1144-1150`, `:1408-1409` (numerals)
- `packages/contracts/public-pages/public-vs-private-matrix.yaml:32-37` (raising a field toward public)
- `.decision-log.md` — `2026-08-23-154` cl.6/cl.8 + Open follow-ups; `2026-09-04-189` cl.2 + follow-up (iii); `2026-09-04-190` cl.7(b)/(c), cl.8; `2026-09-07-204` cl.2/cl.3/cl.10; `2026-09-16-219` cl.5; `-169` cl.6; `-183` cl.1; `-225` D1; `2026-10-29-420` MV3
- `deferred-work.md` — 11a.5 item (b); 11b.2 item (iv); 11b.3 StatCardStrip bullet; 11b.1 item (f); "Deploy note — the projection-coverage backfill has NO automatic trigger"
- Code cites inline above, all at `377c57bf`.

### ❓ Questions for BigDev (do ⛔ not block the story; each DL is written with a default — answer at Task 1)

1. DL4: reuse `reconciliation.review` (A), or mint a dedicated read key now (B)?
2. DL5: top of the reconciliation review page (A), or its own unlinked page (B)?
3. DL6: are the English labels right? (*"Members with a confirmed contribution"* is long on purpose: it
   says it counts people, and only confirmed ones; *"Counted at {time}"* names when the figures were read;
   *"Not available yet"* is the unavailable value — ⚠ ⛔ never *"not counted"*, which the out-of-band-blame
   tone rule rejects.)

---

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story`, 2026-12-19, main checkout on `story/11b-7-stat-card-strip-component`.

### Debug Log References

- Task 0: `git fetch origin` — `origin/main` = `377c57bf` (unmoved); `git diff --stat 377c57bf..HEAD -- packages apps scripts` empty. Newest decision on every ref `-612`; `-613` on 3.14b's branch ⇒ `-614` free; ledger letters through `2026-12-19f` used ⇒ `19g`. `ListAgents`: no other session.
- Task 1: BigDev answered the three questions with the defaults — DL4 A, DL5 A, DL6 as written. `-614` inserted above the newest `### Decision` (additive 33/0 incl. the `-154` pointer), committed alone as `fa5ee62c`, before any code.
- Live-DB runs on a FRESH container `twt-11b7-pg` (`postgres:16.16-alpine`, :5511, migrated with `db:migrate`), ⛔ not the shared :5433.
- Mutation checks (each turned a leg red, then restored byte-identical): domain — dropping the ledger `pariwar_id` filter, dropping the `pools` filter, forcing `covered = true`, replacing `liveAtInstant` with `TRUE`, removing `DISTINCT`; API — dropping `requirePermissionHook` (the 403 leg); admin — removing the totals-key invalidation, letting cached data win over an error, treating only 403 as a denial, mounting the status region with its text. ⛔ Not mutated: the `@twt/ui` import scan and anti-widening block (copied from precedents, not claimed "proven RED").
- Browser pass launcher (uncommitted spec, deleted afterwards) failed twice on its own `role_grants` insert (one `$2` typed both uuid and text) before seeding; fixed in the launcher only.
- The backfill CLI run `pnpm --filter @twt/jobs contribution:backfill -- <id>` reported `attempted 2, failed 1`: pnpm passes the literal `--` through as a Pariwar id. The real Pariwar succeeded (coverage row written; the strip read `counted`).

### Completion Notes List

- ✅ **Governance first (AC0):** `2026-12-19-614` (author-commit) records BigDev's admin-first scoping ruling and DL1–DL8 with costs; `-154` cl.6's Astro half for 11b.7 **deferred, not superseded**; C-3's producer owned admin-only, C-3 open for public surfaces. Dated pointer at the end of `-154`; dated note under `### Story 11b.7` in `epics.md` (also recording the stale `format-count.ts` *"no call site"* claim and pointing at the existing *"deliberate declination"* correction). Commit `fa5ee62c` precedes the first code commit.
- ✅ **DL3 / AC5:** `poolDeliveredTotalInr` (`pool/delivered-total.ts`) is the one `max(0, n × fixed_amount)`; `public-read.ts` calls it (existing public-read unit + live-DB suites green with no edits); the diff adds ⛔ no other product (grep over `git diff 377c57bf..HEAD` *— production code only; 2026-12-19 second review: the test oracles spell their expected values as literal arithmetic, e.g. `2 * 500 + 1 * 300`, independent of the helper by design*); the three older sites and the `pool-progress` presenter are unchanged.
- ✅ **AC1–AC4:** `readPariwarSahyogTotals` — coverage via `readContributionProjectionContext`, `liveAtInstant` exported and reused, explicit `pariwar_id` filters, `::int` casts asserted safe, ONE statement over the live set (`readPariwarSahyogLiveSet`, exported for the parity suite). Live-DB spec: 7 legs (DL2 figures across all four states; reversal before/after in both figures; no coverage row and `asOf < covered_from` ⇒ `unavailable`; the real zero; per-pool parity with a direct `CONFIRMED_CONTRIBUTION_COUNT` select incl. a reversal, a negative `fixed_amount` and a pool with no confirmations; cross-Pariwar as superuser).
- ✅ **AC7:** `GET /api/v1/p/:pariwarId/admin/sahyog-totals` behind the `reconciliation.review` (pariwar) chain; `asOf` from `readDbNow`; ⛔ no handler audit line. `.strict()` camelCase contract with a discriminated `contributions` union; OpenAPI registered (200/401/403/404), `openapi/v1.yaml` regenerated (+84/−0, no anchor renumbering), determinism check green. Integration spec 8 legs: exact 200 body through the real route (with a reversal; `asOf` between two DB-clock reads), uncovered ⇒ `unavailable`, `finance_officer` reads, `district_admin` 403 (*role lacks key*), 404, 401, cross-Pariwar, wire = domain read. Dated comment-only lines on `reconciliation.review` (⛔ no key, ⛔ no version bump).
- ✅ **AC6:** `@twt/ui` `stat-card-strip` — generic presenter, 2–6 cards, throws on a corrupt figure, formats nothing, generic keys owned by its `i18n-keys.ts`; anti-widening `Record<keyof …, true>` block + a forbidden-import scan (file-count floor, relative-only imports, and a "names no consuming surface" raw-text leg); `@twt/ui` dependencies unchanged.
- ✅ **AC3 / AC8 / AC9:** `SahyogTotalsStrip` first on Reconciliation review (`<main>` → column; the two sections wrapped in the old row); state precedence 403/404 → nothing, error → one line and no numbers (even with cached data), pending → skeletons, refetch → last values + `Updating…` in an always-mounted `role="status"`; unavailable → exactly `Not available yet` + note; `formatCount` / `formatCurrency(…,'en')` *(2026-12-19: now `₹ ` + `formatCount`, see the first review's patch disposition)* / `formatIst`; every surface + generic key resolves through the real `resolveEn` (≠ key); AC9 scan on every text state; reconciliation actions invalidate the totals key (refetch observed with the promise held open). `reconciliation-review.test.tsx`: one mock entry + one DOM-order leg, ⛔ no existing assertion changed.
- ✅ **Browser pass (Task 8), real Chrome on this Mac** (BigDev connected it when the only listed browser could not reach localhost): seeded API on :3000 + admin Vite on :3001, sign-in through the real passkey routes via a cookie helper; the backfill CLI run for the covered Pariwar first (DL1 cost). Observed: **counted** — 5 · 2 · 389 · `₹ 19,50,000`, `Counted at 19 Dec 2026, 12:09 pm`, hairline separators, strip above the queue; **unavailable** (no backfill) — 2 · 1 and `Not available yet` + note in both contribution cards; **narrow width** — the window would not resize (full-screen), so the page was loaded in a 400 px iframe (its own viewport, `md` false): 2 columns, ⛔ no hairline on the wrapped row. AC9 text scan on both live strips: clean. ⚠ One defect found and fixed: the unavailable phrase inherited the large monospace numeral style and wrapped to three lines ⇒ body text (`ae8989d6`). Not shown in the browser: the error / 403 / 404 / refetch states (covered in jsdom), a production build. The page's horizontal overflow at 400 px comes from the existing root nav, ⛔ not the strip.
- ✅ **AC10:** dated pointers in the three `apps/public` comment blocks (⛔ no word deleted; the *do not stub* order stands; the `@twt/ui` fence is ⛔ not described as barring 11b.7); `friction-budget.md` `Story 11b.7 disposition` block — `friction:check` green; `deferred-work.md` annotated at every listed site + a new 11b.7 section (D1 *one product, three clamp variants*; D2 public/member strips deferred); `epics.md` pointers at the C-3 row, *"C-3 IS NOT"* and 11b.2 (4); UX spec pointers at the three no-producer lines. ⛔ Left unchanged as ordered: `packages/ui/src/noticeboard/presenter.ts` and `apps/mobile/lib/format-count.ts`.
- **Gates:** turbo `typecheck` + `lint` for domain / ui / contracts / api / admin (38/38 tasks); domain full suite on the live DB 643 files, 10,101 passed (1 skipped); API full suite on the live DB — 318 files, 4,382 passed (1 skipped); ui 317/317; contracts 2028/2028; admin 2894/2894 (+ the strip test); microcopy, pool-support-category, sahyog-vivran-financial-truth, friction-budget checks + their own tests green; OpenAPI determinism green.
- **Not done here (by design):** any public or member strip; trust-wide totals; migrating the three older multiplication sites; a push / PR (not asked).

### File List

New:
- `packages/domain/src/pool/delivered-total.ts`
- `packages/domain/src/pool/sahyog-totals.ts`
- `packages/domain/tests/pool/delivered-total.test.ts`
- `packages/domain/tests/integration/pool/sahyog-totals.spec.ts`
- `packages/contracts/src/sahyog-totals/sahyog-totals.ts`
- `packages/contracts/src/sahyog-totals/index.ts`
- `packages/contracts/tests/sahyog-totals.test.ts`
- `apps/api/src/modules/sahyog-totals/index.ts`
- `apps/api/src/modules/sahyog-totals/routes.ts`
- `apps/api/src/modules/sahyog-totals/handlers.ts`
- `apps/api/tests/integration/sahyog-totals/admin.spec.ts`
- `packages/ui/src/stat-card-strip/i18n-keys.ts`
- `packages/ui/src/stat-card-strip/view-model.ts`
- `packages/ui/src/stat-card-strip/presenter.ts`
- `packages/ui/src/stat-card-strip/index.ts`
- `packages/ui/tests/stat-card-strip/presenter.test.ts`
- `packages/ui/tests/stat-card-strip/forbidden-imports.test.ts`
- `apps/admin/src/modules/sahyog-totals/SahyogTotalsStrip.tsx`
- `apps/admin/src/modules/sahyog-totals/keys.ts`
- `apps/admin/src/modules/sahyog-totals/i18n-en.ts`
- `apps/admin/tests/sahyog-totals-strip.test.tsx`

Modified:
- `.decision-log.md` (`-614` + the `-154` pointer)
- `packages/domain/src/pool/public-read.ts` (one line + comment, the import)
- `packages/domain/src/pool/index.ts`
- `packages/domain/src/contribution/facts.ts` (`liveAtInstant` exported)
- `packages/domain/src/rbac/permissions.ts` (comment only)
- `packages/contracts/src/index.ts`
- `packages/contracts/scripts/emit-openapi.ts`
- `openapi/v1.yaml`
- `apps/api/src/server.ts`
- `packages/ui/src/index.ts`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/routes/ReconciliationReviewRoute.tsx`
- `apps/admin/tests/reconciliation-review.test.tsx` (one mock entry + one leg)
- `apps/public/src/lib/sahyog-vivran-render.ts` (comment only)
- `apps/public/src/pages/sahyog-vivran/[driveToken].astro` (comment only)
- `apps/public/src/pages/sahyog.astro` (comment only)
- `friction-budget.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/ux-design-specification.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/implementation-artifacts/11b-7-stat-card-strip-component.md`

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-19 | Story created by `bmad-create-story` (BigDev asked for 11b.17, which is `done`; chose 11b.7). Scoped by BigDev's **admin-first producer** ruling. Status `ready-for-dev`. (The creation commit was amended before any push to remove two Niyamavali phrases pasted from the private corpus and to move the decision id `-613` → `-614` and the ledger letter `19a` → `19e`: both were held by Story 3.14b's unpushed branch.) |
| 1.1 | 2026-12-19 | `bmad-create-story validate` (BigDev typed `11b.17`; validated 11b.7) — four verifiers, every critical claim re-checked in code; BigDev: "all". **Critical:** AC9's ` of ` ban vs the mandated `As of {time}` → `Counted at {time}`; AC5's "only site" false (three older `rawDeliveredTotal` sites) → narrowed to *no new multiplication*, sites recorded; DL1 B's *"no `event_type` index"* false (`0185`) → re-ranked, A kept on stated grounds; preflight reason 2 misread `-219` cl.5 as barring 11b.7 → restated (Astro half deferred, ⛔ not barred); `reconciliation-review.test.tsx`'s closed hooks mock would crash → one mock entry ordered. **Should-fix:** coverage via `readContributionProjectionContext` incl. `covered_from`; `liveAtInstant` exported and reused; one statement for both contribution figures; `asOf` from `readDbNow`; DL2 as-of scope; DL1's true backfill cost; seeding (memberId, reversal order, real coverage writer, fresh Pariwar); AC4 zero-pool and divergence list; unscoped-read note and path; DL7 chain audit lines; DL4 403 mechanism + `-183` cl.1; AC8 precedence, region, Tailwind, insertion point, invalidation, key ownership, `!== key`, exact `Not available yet`; microcopy tone rules; reason 3 grounded on the matrix rule with `-189` (iii) and `-190` cl.8 in full; §0 support sentence corrected; `-154` cl.6 deferral recorded; record sweep widened (epics `:6882/:6905/:7031/:7414`, deferred-work (f) and the 11b.3 sentence, UX `:1183/:1394/:1915`, the backfill deploy note); `-169` cl.6 and `-190` cl.7 cited precisely; stale cites corrected. **Then a review of this rewrite (5th verifier) found 13 of the pass's own defects, all applied:** `Not counted yet` fails the out-of-band-blame tone rule → `Not available yet`; two names for one predicate (`ledgerLiveAtSql` never existed) → `liveAtInstant` unchanged; the CTE aliased a table its interpolated predicate names → un-aliased; the coverage writer takes no `covered_from` → seeding order and explicit `occurredAt`; generic-key ownership vs the view-model; the 404 precedent; an always-mounted status region; the DOM-order leg moved to the route test; a bare `⛔` glyph; Task 8's AC tags; a 5-word private-text run in the §4.4 paraphrase (also re-amended out of the creation commit); `md:divide-x`. |
| 1.2 | 2026-12-19 | `bmad-dev-story`: implemented. Governance `-614` first (`fa5ee62c`; BigDev: DL4 A, DL5 A, DL6 as written), then domain (`9f7dcebc`), contract + route (`0b260ccd`), `@twt/ui` presenter (`a0077747`), admin strip (`9d75fbbf`), `apps/public` pointers + friction disposition (`f3f8c4ac`), record annotations (`1814a877`), and the browser-pass fix (`ae8989d6`: the unavailable phrase as body text). All tasks checked; Status `review`. |
| 1.3 | 2026-12-19 | Full `bmad-code-review`: three layers, 2 patch findings, 0 decisions/deferred, 1 dismissed. BigDev chose apply both. Paused reads name connection state and earlier values, with reconnect regressions; whole-rupee totals render exactly through the safe-integer ceiling, with four boundary cases. 38 admin tests, admin typecheck/lint and microcopy green. Review findings checked off; story/sprint `done` (review complete, not merged/deployed). |
