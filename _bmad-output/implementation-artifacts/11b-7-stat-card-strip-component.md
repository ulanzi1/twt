---
baseline_commit: 377c57bf
---

<!--
⭐ BASELINE: `377c57bf` — `records(14.7a): LANDED on main by fast-forward`. `git fetch origin` run on
2026-12-19; `origin/main` equals it. Two facts, kept separate:
  - the pin is an ancestor of HEAD (durable);
  - every code claim below was read at `377c57bf` (perishable). Task 0 re-diffs `packages apps scripts`.
⚠ No `file:NNN` pointer in this file points into `.decision-log.md`, `deferred-work.md` or
`sprint-status.yaml` (all newest-first prepend). Those are cited by decision id / clause / item title /
row key only.
⚠ The UX spec and deferred-work cite C-3 as `epics.md:4799` and the strip as `:1788`. Both are STALE:
Epic 11b's C-3 row is at `epics.md:6882` and this story's section at `epics.md:7397` (at `377c57bf`).
-->

# Story 11b.7: StatCardStrip — the Pariwar's Sahyog Totals, Built First Where Trustees Already Work `[PRODUCER + PRIMITIVE + ADMIN SURFACE]`

Status: ready-for-dev

## ⭐ GLYPH REGISTER — read this before any clause below

⭐ = an action to take · ⚠ = a hazard · **⛔ marks a negation and must be followed by an explicit
negator** (`not` / `no` / `never` / `nothing` / `neither`, or a prohibition verb). A ⛔ placed before a
positive clause is an **inversion**, not emphasis.

## ✅ PREFLIGHT — **STARTABLE.** No Panel question blocks it.

⭐ **What changed since the epic text was written.** The epic AC (`epics.md:7403-7410`) asks for a
`packages/ui` component showing *pools spawned · contributors (confirmed) · amount raised (confirmed) ·
active pools* on *"Sahyog Drive / Sahyog Vivran / member dashboard"* surfaces. At `377c57bf` that is
⛔ not buildable as written, for three recorded reasons:

1. **C-3 — no producer, no owner.** None of the four figures is computed anywhere at Pariwar or global
   scope (code survey, 2026-12-19: only per-pool figures exist — see Dev Notes "What exists today").
   `2026-08-23-154` cl.6: *"⛔ A settled **shape** is ⛔ not a settled **source**"*; cl.8 and its open
   follow-ups leave C-3 *"⛔ **unowned** — ⛔ deliberately outside this session's fence"*. Every sibling
   record orders *"⛔ do not stub it"* (UX spec `:1183`, `:1394`, `:1915`;
   `apps/public/src/lib/sahyog-vivran-render.ts:33-40`; `apps/public/src/pages/sahyog-vivran/[driveToken].astro:30-34`).
2. **The public host is fenced.** `2026-09-16-219` cl.5 (**Trustee-ratified**) declined ordering
   `@twt/ui` into `apps/public` and kept the in-code fence at `apps/public/src/pages/sahyog.astro:916-921`,
   which names this story as a consumer.
3. **No ruling permits trust-wide totals on a public page.** `-189` / `-190` rule **per-drive** figures
   only; `-190` **cl.8** rejected a published pitch of the shape *"in 2026 that put ₹X in the hands of Y
   families"*. Whether a Pariwar-wide or trust-wide total may be shown publicly is *what the Trust
   discloses* — **the Panel's question** under the routing template's §0, ⛔ not this story's.

⭐ **BigDev's scoping ruling (2026-12-19, this session): "Admin-first producer."** This story builds the
missing **producer** (a per-Pariwar aggregate read over canonical confirmed state), an
**operator-only admin route**, the **headless `@twt/ui` presenter**, and its **first render, in
`apps/admin`**. ⭐ This matches UX-DR20's own scope — *"Aggregate-stats strip across **admin + nominee**
surfaces"* (`epics.md:420`). Public and member placements are **out of scope**, each left to a later
ruling (Task 9 records them so they are ⛔ not rediscovered as defects).

⭐ **The routing template's §0 gate, applied.** Stripped of citations, the open questions are: *where do
the totals come from; which permission lets a staff member see them; what page shows them; what do the
labels say.* ⛔ None changes what the Trust **discloses to the public or to members** (trustees and
finance staff already see every per-pool figure these totals sum), ⛔ none changes what anyone is
**owed**, ⛔ none sets a legal basis, and ⛔ no ratified clause is superseded or narrowed. ⇒ **all are
the author's.** They are written below as **DL1–DL8 with defaults**; Task 1 records them as ONE
author-commit decision entry **before any code** ([[feedback_governance_commits_precede_implementation]]).
The next free id at `377c57bf` is **`2026-12-19-614`** (HEAD's newest is `-612`; `-613` is held by Story 3.14b on its unpushed branch) — ⚠ re-check at Task 1.

⚠ **What the Panel HAS ruled, and this story must satisfy** (constraints, ⛔ none reopened): Story 9.5
canonical financial truth (confirmed-only; reversal-aware); Story 11b.1's *"remembrance, not analytics"*
invariant — **(d)** ⛔ no *"most supportive district"* / scoreboards, and *"⛔ no comparison-to-target
framing in any aggregate"* (`epics.md:6938-6944`); `-190` **cl.7** (⛔ the target is not displayed) and
**cl.8** (figures **shown, ⛔ never asserted** — no claim, no promise, no projection); Niyamavali §4.5
(the no-shortfall-framing discipline); UX-DR73 / amendment-A2 (Latin numerals for every
operational count and amount).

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
nominee or family sees any of its output. The one predicate it introduces — *"a contribution counts
toward these totals iff its `contribution.confirmed` has not been reversed as of the read"* — is the
Story 9.5 rule re-applied to a **display total**, and it gates ⛔ nothing a member receives.

⭐ **One sentence, in the reader's terms:** *"a trustee sees how many drives the Pariwar has had and how
much confirmed money members have given through them — and a contribution the bank match later
reversed is never in that total."*
**Checked against the Niyamavali** (`docs/legal/niyamavali.md`, grepped `total|aggregate|statistic|transparen`):
§4.4 *Transparency* (members can see what each pool takes in and pays out; showing anyone's personal
information publicly needs their consent) and §4.5 *No shortfall-framing* are the only relevant clauses; the strip shows **actuals
only**, renders ⛔ no personal information and ⛔ no comparison to any figure ⇒ **consistent with both**.
⚠ That file is the **local, git-untracked** copy of the private legal corpus
([[project_legal_corpus_private_repo_split]]); the check is reproducible only where the corpus is
present. The Niyamavali is a rulebook, ⛔ not a spec ([[feedback_niyamavali_rulebook_not_spec]]).

---

## ⚖️ Decisions (the author's; each passed §0; Task 1 records them as `-614`)

### DL1 — The source: the confirmation LEDGER, gated by its coverage row ⭐ (default A)

- **A (default).** Read `member_contribution_ledger` (`packages/domain/src/schema/member_contribution_ledger.ts`,
  migration `0093`): one row per `contribution.confirmed`, PK = the confirmation's `event_id`, with a
  **time-bearing `reversed_at`** folded in by the `events_log` AFTER-INSERT trigger when a
  `reconciliation.confirmation-reversed` lands (`0093_contribution-fact-projection.sql:152-162`). It is
  event-derived state in the Story 9.5 sense, tenant-RLS'd for `twt_app` (`:66-71`), and indexed with
  `pariwar_id` leading (`member_contribution_ledger_member_idx`, `…_member_pool_idx`).
  ⭐⭐ **It is honest only where the backfill ran.** `contribution_projection_coverage` (migration `0094`)
  holds ONE row per Pariwar whose EXISTENCE means *"this Pariwar's history has been projected"* — ratified
  by BigDev 2026-08-05: *"Unknown projection state must never fabricate a clean member."* ⇒ ⛔ **no
  coverage row ⇒ the two contribution figures are `unavailable`, ⛔ never `0`** (AC3).
  **Cost:** the strip depends on the backfill having run per Pariwar; a fresh dev/test DB shows
  "not counted yet" until it does. Parity with the public per-pool count must be **proven**, ⛔ assumed (AC4).
- **B.** A new set-based `events_log` fragment grouping `contribution.confirmed` by `payload ->> 'poolId'`
  minus reversals. **Cost:** no coverage dependency, but it scans the Pariwar's whole event log through
  `events_log_pariwar_occurred_at_idx` (there is ⛔ no `event_type` index), and `public-read.ts:270-284`
  orders *"A consumer needing different semantics needs its OWN fragment"* — a third hand-written copy of
  the reversal rule to keep equivalent.
- ⛔ **Rejected outright:** reusing `CONFIRMED_CONTRIBUTION_COUNT` (`packages/domain/src/pool/public-read.ts:298-313`)
  per pool and summing. It is a correlated subquery with literal `"pools"` qualifiers ⇒ N pools × a scan
  of the Pariwar's events; and its header forbids widening it.

### DL2 — The four figures, and exactly what each counts

| Card | Definition (as of one `asOf` instant captured once per read) | Needs coverage? |
|---|---|---|
| **Drives** | `count(*)` of `pools` in the Pariwar, **every** lifecycle state (`spawned`, `live`, `closed`, `settled` — `schema/pools.ts:78`) | ⛔ no |
| **Live now** | `count(*)` of `pools` with `current_state = 'live'` | ⛔ no |
| **Members with a confirmed contribution** | `count(DISTINCT member_id)` of ledger rows with `confirmed_at <= asOf` and (`reversed_at IS NULL` or `reversed_at > asOf`) | ⭐ yes |
| **Confirmed amount** | Σ over pools of `poolDeliveredTotalInr(confirmedCount_pool, pools.fixed_amount)` — the per-pool count from the same ledger predicate, grouped by `pool_id` | ⭐ yes |

- ⚠ **"Members" counts PEOPLE, ⛔ not contributions.** A member who gave to 12 drives counts once. ⛔ Do
  ⛔ not add a fifth card for the confirmation count — 11b.22 exists because one page used one wording
  for two different counts. If a confirmation count is ever wanted, it gets its own story and its own words.
- ⚠ **An erased or deceased member still counts** (their confirmed contribution happened). This mirrors
  `-169` cl.6's D3-aggregate (*the event count keeps counting an erased contributor*). The ledger keeps
  `member_id` (a UUID, ⛔ no personal data), so nothing personal is read.
- ⚠ `pools.current_state` is a projector-written **cache** (`schema/pools.ts:16-25`); reading it for a
  display count is the same read every pool list makes. ⛔ Do ⛔ not replay pool streams.
- ⚠ `settled` has ⛔ no production producer (`schema/pools.ts:65-67`); settled rows in a test DB are fixtures.

### DL3 — The amount is multiplied in ONE domain helper ⭐ (extract, ⛔ duplicate)

`public-read.ts:1133-1148` already computes `deliveredTotal = Math.max(0, confirmedContributionCount * r.fixedAmount)`
and its comment says *"⛔⛔ **A SECOND `× fixedAmount` ANYWHERE WOULD BE THE DEFECT**"*
([[project_amount_raised_canonical_producer]]; Story 9.12 Decision 3). ⇒ **extract it** to an exported
pure helper `poolDeliveredTotalInr(confirmedCount: number, fixedAmount: number): number` in
`packages/domain/src/pool/delivered-total.ts`, make `public-read.ts` call it (behaviour byte-identical,
including the clamp at 0 for a non-positive `fixed_amount`), and make the new read call it per pool.
⛔ No SQL `sum(count * fixed_amount)`; ⛔ no multiplication in `apps/api`, `apps/admin` or `packages/ui`.
The presenter receives the **finished total** and has ⛔ no `fixedAmount` operand (AC6).

### DL4 — The permission: REUSE `reconciliation.review` ⭐ (default A)

- **A (default).** Reuse `reconciliation.review` at the `pariwar` dimension. Precedent: Story 10.7 reused
  it for the `contribution_rate_by_district` template (`packages/domain/src/rbac/permissions.ts:332-334`,
  *"no umbrella `reports.generate` key"*). Holders: `pariwar_admin`, `finance_officer`, `super_admin`.
  ⭐ The host page (DL5) is gated by the **same key**, so the strip can ⛔ never be on a page its viewer
  may open but its data 403s. **Cost:** ⚠ RBAC is asymmetric (`packages/domain/src/rbac/scope.ts:293`):
  a district-scoped grant fails a pariwar-dimension check, so district admins do ⛔ not see the strip —
  acceptable, since these are Pariwar totals.
- **B.** Mint `pariwar.view_sahyog_totals`. **Cost:** a catalog bump (72 → 73) with a changelog note,
  `roles.ts` bundle edits, the pinned `toBe(72)` / `toHaveLength(107)` tests in
  `packages/domain/tests/rbac/permissions.test.ts`, and a decision entry (minting is an author-commit
  governance act — the `-228` cl.1 / `-421` QE6 precedent); the catalog header (`permissions.ts:19-21`)
  says *"do NOT manufacture keys for resources whose endpoints don't exist"*. Worth it only when a second
  audience (e.g. a nominee console) needs the strip without reconciliation authority.

### DL5 — The host: the top of the Reconciliation review page ⭐ (default A)

- **A (default).** Mount the strip at the top of `/p/$pariwarId/reconciliation-review`
  (`apps/admin/src/routes/ReconciliationReviewRoute.tsx:331`, registered `apps/admin/src/router.tsx:501-504`),
  above the queue. Same key (DL4), same audience (Story 9.8's *"trustee ADJUDICATION surface"*), already
  reached by cross-links from the Trustee worklist (`apps/admin/src/modules/trustee-lite/crossLinks.ts:60`)
  and the helpdesk (`apps/admin/src/modules/helpdesk/crossLinks.ts:32`) — ⚠ ⛔ not from the `RootLayout`
  nav. UX-DR20 lists *"Trustee dashboard"*; ⛔ no
  per-Pariwar dashboard or hub exists (`apps/admin/src/routes/DriveTargetRoute.tsx:20-22`; `/` redirects to
  `/audit/integrity`, `router.tsx:84-90`).
- **B.** A new unlinked route `/p/$pariwarId/sahyog-totals` (the drive-target precedent). **Cost:** a page
  nobody navigates to; ⛔ a weaker first consumer.

### DL6 — Copy and numerals: admin English via the module's own `resolveEn`; Latin numerals via `@twt/i18n`

- ⭐ **The epic's *"Hindi-first numeral formatting"* is reconciled, ⛔ not obeyed literally.** UX-DR73
  (`epics.md:509`) and `packages/i18n/src/number.ts:7-13` require **Latin numerals for every operational
  count, amount and stat-strip value**, Hindi or not; *"Hindi-first"* (Story 2.1) is a **label-locale**
  rule for member-visible surfaces. ⇒ numbers are Latin with Indian grouping everywhere; admin labels are
  English-only by the admin convention (`apps/admin/src/modules/drive-target/i18n-en.ts:1-6`: *"admin copy
  is staff-facing and carries ⛔ no en/hi parity obligation"*).
- ⭐ Format with `@twt/i18n`'s `formatCount` (`packages/i18n/src/currency.ts:202` — Latin, exact, throws on
  a non-integer or negative) and `formatCurrency(amount, 'en')` (`currency.ts:36`). ⛔ Never
  `toLocaleString` (`apps/mobile/lib/format-count.ts` is a mobile-only copy; ⛔ do ⛔ not import it).
- ⭐ The presenter emits **label keys** (string ids it owns in `i18n-keys.ts`), ⛔ never copy; the admin
  module resolves them through its own `i18n-en.ts`. ⛔ These keys are ⛔ not added to
  `packages/i18n/locales/*` (no member surface renders them yet) — so the `@twt/i18n` parity gate does ⛔
  not apply, and AC8's resolution leg is what proves every key has words.
- **Default English labels** (BigDev may change them at Task 1):
  `Sahyog drives` · `Live now` · `Members with a confirmed contribution` · `Confirmed amount`; strip
  heading `Sahyog totals for this Pariwar`; unavailable value `Not counted yet`, with the one-line note
  `Contribution history has not been loaded for this Pariwar yet.`; timestamp `As of {time}`.
  ⛔ Banned in every admin source line including comments and test ids: `report`, `receipt`, `invoice`,
  `passbook` (`microcopy.yaml:29-37`; whole-word, case-insensitive, `scripts/microcopy/lib.ts:331`).
  ⛔ No `target`, `%`, `of N`, `short`, `goal` anywhere in the strip's copy.

### DL7 — No audit line on the read

The drive-target GET emits none; these are non-personal counts. ⛔ No audit row, ⛔ no `events_log`
append. (If DL4 B is chosen instead, revisit.)

### DL8 — Freshness: a live query per request, ⛔ no cache or projection

`deferred-work.md`'s 11a.5 item **(b)** names the counting question — *"live query vs projection vs
cached epoch is a **read-model design decision**"*. ⭐ Answered here **for the admin consumer only**:
four small indexed queries per request (Dev Notes "The read"), ⛔ no new table, ⛔ no cache. The response
carries `asOf` so the strip says when it was counted. ⚠ A public consumer (edge-cached, every visitor)
re-opens this question; it is ⛔ not pre-decided.

---

## Acceptance Criteria

### AC0 — Governance before code

**Given** DL1–DL8 above **When** Task 1 runs **Then** ONE author-commit decision entry (`2026-12-19-614`
or the next free id) is prepended to `.decision-log.md` recording BigDev's 2026-12-19 scoping ruling and
each DL's chosen option with its cost, and a dated annotation is appended under `### Story 11b.7` in
`epics.md` (⛔ no existing word edited — [[feedback_supersede_never_reinterpret]]); **And** both land in a
`governance(11b.7)` commit **before** the first code commit.

### AC1 — The domain read

**Given** a Pariwar with pools and ledger rows **When** `readPariwarSahyogTotals(tx, pariwarId, asOf)` runs
**Then** it returns `{ asOf, drives, liveDrives, contributions: { kind: 'counted', membersWithConfirmed, confirmedAmountInr } | { kind: 'unavailable' } }`
with each figure exactly as DL2 defines; **And** every query filters `pariwar_id` explicitly (RLS is a
second fence, ⛔ not the only one); **And** every `count` arriving as a string is coerced **at the
source** ([[project_contribution_fact_projection_substrate]] gotcha 1); **And** the module is
death-agnostic (`scripts/pool-support-category-invariant/check.ts:37` scans all of
`packages/domain/src/pool`, comments included, for the word).

### AC2 — Reversal and as-of correctness

**Given** a confirmation, and a later `reconciliation.confirmation-reversed` naming it **When** the read
runs with `asOf` **before** the reversal **Then** it is counted; **and when** `asOf` is **after** it **Then**
it is not — in both the member count and the amount. **And** a member whose only confirmation is
reversed drops out of the member count; one with another live confirmation stays.

### AC3 — Unknown is never zero

**Given** a Pariwar with ⛔ no `contribution_projection_coverage` row **When** the read runs **Then**
`contributions.kind === 'unavailable'` (⛔ never `0`), while `drives` and `liveDrives` are still counted;
**And** the admin strip renders `Not counted yet` with its note for those two cards, ⛔ never `0` or `₹0`.
**And** a covered Pariwar with no confirmations returns `counted` with `0` / `0` (a real zero).

### AC4 — Parity with the public per-pool count (proven, ⛔ assumed)

**Given** a live-DB fixture with ≥3 pools, confirmations, one reversal and one non-positive `fixed_amount`
pool **When** both run at the same `asOf` **Then** for every pool of the Pariwar (all four states), the ledger-derived per-pool count equals a
**direct select** of `CONFIRMED_CONTRIBUTION_COUNT(asOf)` over `pools`, and `confirmedAmountInr` equals
Σ `poolDeliveredTotalInr(thatCount, fixed_amount)` over the same pools. ⚠ ⛔ Do ⛔ not compare against
`listPublicSahyogDrivePools`' output: it lists only `live/closed/settled` pools that pass the
publication gates (T&C basis, kill switch), so it omits pools the admin total rightly includes.
⭐ Change one, check the other.

### AC5 — One multiplication (DL3)

**Given** the extraction **When** the diff is grepped **Then** `poolDeliveredTotalInr` is the ONLY site in
`packages/` and `apps/` that multiplies a confirmed count by a fixed amount, other than
`packages/ui/src/pool-progress/presenter.ts:69` (9.12 D3's canonical presenter, untouched); **And** every
existing `packages/domain/tests/**` and `apps/api/tests/**` suite touching `public-read.ts` passes
unchanged (⛔ no fixture or assertion edited to make it pass); **And** `scripts/sahyog-vivran-financial-truth`
stays green.

### AC6 — The headless presenter

**Given** `packages/ui/src/stat-card-strip/` **When** `deriveStatCardStripViewModel(input)` runs **Then** it
returns `{ headingKey, cards: [{ id, labelKey, value: { kind: 'count', n } | { kind: 'inr', amount } | { kind: 'unavailable', noteKey } }], asOf }`
with **2–6 cards** (UX spec `:1975`; it throws outside that range); **And** the input type has ⛔ no
`fixedAmount`, `rosterSize`, `target`, `percentage`, `attested*`, `pending*`, `yellow*` or `projected*`
field — pinned by an anti-widening test (the `pool-progress` Task-3b precedent); **And** it throws on a
negative or non-integer count/amount; **And** it formats ⛔ nothing (raw integers out, the
`pool-progress/presenter.ts:1-7` rule); **And** `packages/ui/package.json` dependencies stay exactly
`{ '@twt/contracts': 'workspace:*' }` (`packages/ui/tests/package-boundary.test.ts:39-41`); **And** an
import scan like `tests/contribution-list/forbidden-imports.test.ts` is added for the new module (that
one is scoped to `src/contribution-list` only).

### AC7 — The admin route

**Given** `GET /api/v1/p/:pariwarId/admin/sahyog-totals` behind
`[requireAdminSession, scopeResolutionHook, requirePermissionHook(deps, 'reconciliation.review', { dimension: 'pariwar' })]`
**Then** 200 returns the `.strict()` `PariwarSahyogTotalsResponse` (camelCase, `asOf` as ISO-8601,
`contributions` a discriminated union on `kind`); 401 with no session; 404 with no grant in the
Pariwar; 403 for a role in the tenant lacking the key; and a grant in Pariwar A ⛔ never reads Pariwar B.
**And** the route is registered in `packages/contracts/scripts/emit-openapi.ts` (component + path with
200/401/403/404), `openapi/v1.yaml` is regenerated and committed, and
`contracts:check-openapi-determinism` passes.

### AC8 — The admin strip

**Given** the reconciliation review page **When** it loads **Then** `<SahyogTotalsStrip>` renders above the
queue: **loading** → skeleton values (⛔ no `0`); **counted** → each card as a `<dt>` label / `<dd>` value
pair in a `<dl>` with the heading as its accessible name, values formatted per DL6; **refreshing**
(`isFetching` with data) → the last values stay with a polite *updating* hint; **unavailable** → AC3's
copy; **error** → one line *"Totals could not be loaded."* ⛔ and no numbers; **403** → the strip renders
nothing. **And** the `As of {time}` line renders `asOf`. **And** a test proves **every** label key the
presenter can emit resolves to non-empty English through the admin `i18n-en.ts` (a real `resolveEn`
call, ⛔ a transcribed string — [[feedback_stub_must_call_not_transcribe]]). **And** the layout is a
horizontal row of equal-width cards with hairline separators, wrapping to a 2-column grid when narrow
(UX spec `:1974-1975`), styled from `@twt/tokens` the way the page's existing styles are.

### AC9 — The forbidden shapes stay absent

**Given** the shipped strip **Then** it shows ⛔ no target, ⛔ no percentage, ⛔ no *"of N"*, ⛔ no
per-district or per-member breakdown, ⛔ no ranking, ⛔ no projection (11b.1 (a)–(e); `-190` cl.7/cl.8;
Niyamavali §4.5) — pinned by a render test that asserts the rendered text contains ⛔ none of `%`,
`target`, `goal`, `short`, ` of `; **And** the microcopy gate passes on `apps/admin/src/**`.

### AC10 — The records say what is and is ⛔ not closed

**Given** the story lands **Then** (a) the sibling "do not stub" comments in `apps/public` are amended
with a **dated pointer** (⛔ no word deleted) saying a Pariwar-scoped producer now exists for the
admin console and that a public placement is still **unruled** — ⭐ the *do-not-stub* order **stands**;
(b) the `friction-budget.md` disposition for those comment-only `apps/public` edits is recorded (the
`684ff9ee` precedent); (c) the deferred-work items are annotated with precise closure language
([[feedback_closure_language_precision]]) — see Task 9; (d) the sprint row moves only on green.

---

## Tasks / Subtasks

- [ ] **Task 0 — Re-verify the baseline (AC0)**
  - [ ] `git fetch origin`; confirm `377c57bf` is an ancestor of HEAD; `git diff --stat 377c57bf..HEAD -- packages apps scripts`.
        If any file cited in this story moved, re-read it before relying on the cite.
  - [ ] Confirm the next free decision id (`grep -m3 '^### Decision' .decision-log.md`).
  - [ ] Work on `story/11b-7-stat-card-strip-component` ([[feedback_commit_on_story_branch]]); run
        `ListAgents` before any branch switch in the shared tree ([[feedback_shared_tree_branch_switch]]).
- [ ] **Task 1 — Governance commit (AC0)**
  - [ ] Prepend the `-614` author-commit entry: BigDev's admin-first scoping ruling + DL1–DL8 (option chosen, cost).
  - [ ] Append the dated annotation under `### Story 11b.7` in `epics.md`: scope narrowed to the admin
        producer; C-3's **producer** now owned for Pariwar scope; public/member placements unruled. ⭐ Also
        correct, by dated note (⛔ edit), the reconciliation block's two stale claims: `format-count.ts`
        *"no PRODUCTION call site"* (false since 13.3b's field-worker screens —
        `apps/mobile/app/(field-worker)/field-worker/index.tsx:49`) and *"reversing a prior story's
        deliberate declination"* (`-154` cl.6: *"Verified: there was no declination"*).
  - [ ] Commit `governance(11b.7): …` before any code.
- [ ] **Task 2 — Extract the one multiplication (AC5, DL3)**
  - [ ] `packages/domain/src/pool/delivered-total.ts`: `poolDeliveredTotalInr` with the clamp and its comment
        carried over; export from the pool barrel.
  - [ ] Replace the inline product at `public-read.ts:1148` with the call; keep the 11b.14 comment, add a
        dated line pointing at the helper.
  - [ ] Unit test: 0, positive, negative and zero `fixed_amount`, and a non-integer input (decide: throw or
        clamp — match whatever `public-read`'s inputs can actually be; `fixed_amount` is `integer`).
  - [ ] Run the existing public-read unit + live-DB suites: green with ⛔ no edits.
- [ ] **Task 3 — The domain read (AC1–AC4, DL1/DL2/DL8)**
  - [ ] `packages/domain/src/pool/sahyog-totals.ts`: `readPariwarSahyogTotals(tx, pariwarId, asOf)` — four
        queries (Dev Notes "The read"); a `PariwarSahyogTotals` type with the `counted | unavailable` union.
  - [ ] Live-DB suite `packages/domain/tests/integration/pool/sahyog-totals.spec.ts`, seeded like
        `sahyog-drive-public-read.spec.ts` (`setupLiveDb`, `getTx`, `enterAppScope`, `seedPool`;
        `seedConfirmed` inserts `contribution.confirmed` with `payload: { poolId, memberId }` at `:144-162`
        — the ledger fills via the trigger). ⚠ Seed a `contribution_projection_coverage` row for the
        "counted" legs and **omit** it for AC3. Legs: every DL2 figure; AC2 both sides of a reversal; AC3;
        AC4 parity; a second Pariwar's rows never counted; all-four-states pool count.
  - [ ] Read `today`/instants from the DB where a leg compares against "now" ([[project_ist_vs_utc_test_date_window]]).
- [ ] **Task 4 — Contract + OpenAPI (AC7)**
  - [ ] `packages/contracts/src/sahyog-totals/{sahyog-totals.ts,index.ts}`; re-export from `src/index.ts`.
        `.strict()`; non-negative integers; `asOf` via the shared ISO-8601 type.
  - [ ] Register in `emit-openapi.ts`; regenerate and commit `openapi/v1.yaml`; compare with YAML anchors
        resolved ([[project_openapi_yaml_anchor_renumbering]]).
- [ ] **Task 5 — The admin route (AC7, DL4, DL7)**
  - [ ] `apps/api/src/modules/sahyog-totals/{index,routes,handlers}.ts`, copying `modules/drive-target/`
        (`routes.ts:56-85`, `handlers.ts:166-173`); wire in `server.ts`. Use the `scopeCtx(request).tx`.
  - [ ] Integration spec `apps/api/tests/integration/sahyog-totals/admin.spec.ts` copying
        `drive-target/admin.spec.ts` (`authenticate`, `grantRole`, `freshPariwar`): 200 / 401 / 403 / 404 /
        cross-Pariwar; a `finance_officer` reads; a `district_admin` gets 403 (DL4 cost, pinned).
- [ ] **Task 6 — The presenter (AC6)**
  - [ ] `packages/ui/src/stat-card-strip/{view-model,presenter,i18n-keys,index}.ts`; export from `src/index.ts`.
        Generic (cards in, view-model out) — ⛔ no knowledge of "Sahyog" in the presenter; the admin
        module builds the four-card input from the DTO.
  - [ ] Tests `packages/ui/tests/stat-card-strip/{presenter,anti-widening,forbidden-imports}.test.ts`.
- [ ] **Task 7 — The admin strip (AC8, AC9, DL5, DL6)**
  - [ ] `apps/admin/src/api/client.ts`: `sahyogTotalsBase(pariwarId)` + `getSahyogTotals` via `apiFetch`
        with the contract schema (the `:1319-1325` pattern). `hooks.ts`: key `['sahyog-totals', pariwarId]`
        + `useSahyogTotals` (the `:676`/`:715-720` pattern). ⚠ `retry: false` is app-wide.
  - [ ] `apps/admin/src/modules/sahyog-totals/{SahyogTotalsStrip.tsx,i18n-en.ts}`; mount at the top of
        `ReconciliationReviewRoute`.
  - [ ] Tests `apps/admin/tests/sahyog-totals-strip.test.tsx` (mock `../src/api/client.js` with spread
        actuals; `renderWithClient` from `tests/_helpers.tsx`): every AC8 state, the key-resolution leg,
        the AC9 text assertions, and that the existing reconciliation-review tests still pass.
- [ ] **Task 8 — Gates**
  - [ ] `pnpm -w typecheck`, `lint`, unit + live-DB suites for `domain`, `ui`, `contracts`, `api`, `admin`;
        microcopy; `sahyog-vivran-financial-truth`; `pool-support-category-invariant`; OpenAPI determinism;
        friction budget (AC10 b).
- [ ] **Task 9 — Records (AC10)**
  - [ ] `apps/public/src/lib/sahyog-vivran-render.ts:33-40`, `apps/public/src/pages/sahyog-vivran/[driveToken].astro:30-34`,
        `apps/public/src/pages/sahyog.astro:916-921`: dated pointer lines only (Pariwar producer exists at
        `readPariwarSahyogTotals`, admin-only; a public placement needs a Panel ruling on disclosing
        aggregate totals and re-opens DL8; the `@twt/ui` fence **stands**; ⛔ do not stub).
  - [ ] `friction-budget.md` disposition for those three files: comment-only, ⛔ no member-facing change.
  - [ ] `deferred-work.md`: annotate (⛔ rewrite) the 11b.2 item (iv) and the 11b.3 StatCardStrip item —
        *"producer **built** for the admin console by 11b.7; the public strip remains **deferred** — trigger:
        a Panel ruling on publishing aggregate totals"*; annotate 11a.5 item **(b)** — *"**not addressed**:
        11b.7's read counts drives and confirmed contributors, ⛔ not members / districts / closings this
        month; its live-query answer to the counting question is recorded at `-614` DL8 for reuse"*.
  - [ ] ⛔ Leave `packages/ui/src/noticeboard/presenter.ts:172-173` and its pinning test unchanged — the
        noticeboard's stat line is a **different** set of figures and still has no producer.
  - [ ] Story Change Log, Dev Agent Record, File List; ledger block + row `review` via the safe prepend
        ([[project_sprint_status_safe_prepend]]).

---

## Dev Notes

### What exists today (at `377c57bf`) — and why none of it is the producer

| Existing | Computes | Scope | Why it is ⛔ not this story's figure |
|---|---|---|---|
| `CONFIRMED_CONTRIBUTION_COUNT` (`pool/public-read.ts:298-313`) | live confirmations minus reversals | per pool | correlated subquery; header forbids widening |
| `amountRaisedInr` / `deliveredTotal` (`public-read.ts:1148`) | `max(0, n × fixed_amount)` | per pool | per row; DL3 extracts it |
| `countPublicSahyogDrivePools` (`public-read.ts:1261-1276`) | pools in `live/closed/settled` under page filters | per Pariwar | pagination total; excludes `spawned`; filter-dependent |
| `@twt/ui` `pool-progress` (`packages/ui/src/pool-progress/presenter.ts:47,69`) | meter + `amountRaisedInr` | the member's own pool | per pool, member-facing |
| `contribution_rate_by_district` report template | members per district | per Pariwar | numerator is an honest `'n/a'` |

⇒ a UI-side sum over paged API rows would be the *"inferred total"* the epic forbids, and incomplete.

### The read (four queries, one `asOf`)

1. `SELECT 1 FROM contribution_projection_coverage WHERE pariwar_id = $p` → covered?
2. `SELECT count(*) AS drives, count(*) FILTER (WHERE current_state = 'live') AS live FROM pools WHERE pariwar_id = $p`.
3. *(covered only)* `SELECT l.pool_id, p.fixed_amount, count(*) AS n FROM member_contribution_ledger l JOIN pools p ON p.pool_id = l.pool_id AND p.pariwar_id = l.pariwar_id WHERE l.pariwar_id = $p AND l.confirmed_at <= $asOf AND (l.reversed_at IS NULL OR l.reversed_at > $asOf) GROUP BY l.pool_id, p.fixed_amount` → reduce in JS with `poolDeliveredTotalInr`.
4. *(covered only)* `SELECT count(DISTINCT member_id) FROM member_contribution_ledger WHERE pariwar_id = $p AND <same predicate>`.

Write them in Drizzle against the schema objects (⛔ raw table names in `sql` where a mapped column
exists — [[project_epic6_drizzle_correlated_subquery_bug]]). ⚠ `count(*)` comes back as a string; coerce
with `Number()` and assert `Number.isSafeInteger`. The `twt_app` role holds SELECT on all three tables
under tenant-isolation policies (`0093:64-71`, `0094:56-62`); the API's scope tx runs as `twt_app`
(`apps/api/src/multi-tenant/scope-tx.ts:34-47`) — so an unscoped read returns **zero rows silently**,
which AC3's "unknown ≠ zero" leg would misreport as *unavailable*. ⇒ the integration spec must include a
**covered Pariwar with confirmations read through the real route**, ⛔ only through the domain helper.

### Load-bearing invariants to self-check before review

- Story 9.5: only `contribution.confirmed` counts; a reversal backs it out (AC2). ⛔ No yellow/attested input exists anywhere in the chain.
- `-169` cl.6 analog: an erased member's confirmation still counts (DL2).
- 11b.1 (a)–(e), `-190` cl.7/cl.8, Niyamavali §4.5: ⛔ no target, %, ranking, breakdown, projection (AC9).
- 9.12 D3 / 11b.14: one multiplication (AC5).
- `-219` cl.5: ⛔ no `@twt/ui` in `apps/public`; ⛔ no stub anywhere public.
- UX-DR73: Latin numerals only.

### Testing standards

- Domain live-DB: `packages/domain/tests/integration/**` (`describe.skipIf(!hasDatabase)`); API integration:
  `apps/api/tests/integration/**/*.spec.ts`; admin: vitest + jsdom + Testing Library (`apps/admin/vitest.config.ts:14-20`).
- ⚠ `vitest -t` takes a regex — a `(` in a test name filters to nothing and exits 0
  ([[project_vitest_t_filter_regex_false_green]]).
- ⚠ jsdom keeps focus on a disabled button ([[project_jsdom_disabled_button_keeps_focus]]); not expected to bite here.
- Say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### Previous-story intelligence

- **11b.14** hoisted `deliveredTotal` and warned against a second multiplication; DL3 completes that hoist.
- **11b.22** split one wording that covered two counts; DL2 keeps "members" and "confirmations" apart.
- **11b.13** built `/admin/drive-target`, the module this story's route copies; its target schedule is
  *"RETAINED but UNCONSUMED"* — ⛔ do ⛔ not read it into the strip (that would be comparison-to-target).
- **10.7** reused `reconciliation.review` for a Pariwar aggregate (DL4 precedent).
- **14.7a** landed with a friction-budget disposition for `apps/public` files (`684ff9ee`) — AC10(b)'s precedent.

### Out of scope (stated so it is ⛔ not rediscovered as a defect)

- Any **public** strip (`/sahyog` header, Sahyog Vivran) — needs a Panel ruling on publishing aggregate
  totals, then re-opens DL8 (edge cache) and the `-219` fence.
- Any **member** strip (Panchayat Noticeboard top, member home) — a different figure set (11a.5 (b)).
- A **nominee console** placement (UX-DR20's "nominee console pool progress") — per-pool, already served
  by `pool-progress`; a Pariwar total there would need DL4 B.
- Trust-wide (cross-Pariwar) totals — every route is `/p/:pariwarId/…`; ⛔ no global read is built.
- The stale header in `apps/mobile/lib/format-count.ts:14-18` (*"no call site"*) — recorded, ⛔ fixed here
  (it would pull `apps/mobile` into the friction budget for a comment).

### Project Structure Notes

New: `packages/domain/src/pool/{delivered-total,sahyog-totals}.ts` · `packages/contracts/src/sahyog-totals/` ·
`apps/api/src/modules/sahyog-totals/` · `packages/ui/src/stat-card-strip/` ·
`apps/admin/src/modules/sahyog-totals/`. Modified: `packages/domain/src/pool/public-read.ts` (one line +
comment), pool barrel, `packages/contracts/src/index.ts`, `packages/contracts/scripts/emit-openapi.ts`,
`openapi/v1.yaml`, `apps/api/src/server.ts`, `packages/ui/src/index.ts`, `apps/admin/src/api/{client,hooks}.ts`,
`apps/admin/src/routes/ReconciliationReviewRoute.tsx`, three `apps/public` comment blocks, `friction-budget.md`.
⚠ The component is named `StatCardStrip` in `@twt/ui` (UX-DR20's name); the admin wrapper is
`SahyogTotalsStrip`. ⛔ Avoid the word `report` in every new identifier, path and comment.

### References

- `_bmad-output/planning-artifacts/epics.md:420` (UX-DR20), `:509` (UX-DR73), `:6882` (C-3), `:6938-6944` (11b.1 invariant), `:7397-7419` (this story)
- `_bmad-output/planning-artifacts/ux-design-specification.md:1971-1978` (component spec), `:1144-1150`, `:1408-1409` (numerals)
- `.decision-log.md` — `2026-08-23-154` cl.6/cl.8; `2026-09-04-189` cl.2; `2026-09-04-190` cl.6/cl.7/cl.8; `2026-09-16-219` cl.5; `2026-10-29-420` MV3
- `deferred-work.md` — 11a.5 item (b); 11b.2 item (iv); 11b.3 StatCardStrip item
- Code cites inline above, all at `377c57bf`.

### ❓ Questions for BigDev (do ⛔ not block the story; each DL is written with a default)

1. DL4: reuse `reconciliation.review` (A), or mint a dedicated read key now (B)?
2. DL5: top of the reconciliation review page (A), or its own unlinked page (B)?
3. DL6: are the four English labels right? (*"Members with a confirmed contribution"* is long on purpose:
   it says it counts people, and only confirmed ones.)

---

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-19 | Story created by `bmad-create-story` (BigDev asked for 11b.17, which is `done`; chose 11b.7). Scoped by BigDev's **admin-first producer** ruling. Status `ready-for-dev`. |
