---
baseline_commit: c08077c6
---

<!--
⭐ BASELINE: `c08077c6` — `records(11b.7): LANDED on main by fast-forward`. `git fetch origin` run on
2026-12-19; `origin/main` equals it. Two facts, kept separate:
  - the pin is an ancestor of HEAD (durable);
  - every code claim below was read at `c08077c6` (perishable). Task 0 re-diffs `packages apps scripts .github`.
⭐ Created in a WORKTREE (`.claude/worktrees/11b-8-real-data-test-gate`, branch
`story/11b-8-real-data-test-gate-accessibility-audit-gate`) because a peer session (twt-4a) was live in the
main checkout ([[feedback_shared_tree_branch_switch]]). Work from the worktree; ⛔ never `cd` to the main checkout.
⚠ No `file:NNN` pointer in this file points into `.decision-log.md`, `deferred-work.md`,
`sprint-status.yaml` or `docs/launch-gate-inventory/inventory-roster.md` (all prepend/append-shifted).
Those are cited by decision id / item title / row key only. A `deferred-work.md` item below is named by its
id or title and was found by `grep -n "11b\.8\|11b-8\|accessibility audit" deferred-work.md` at `c08077c6`.
⚠ UX-spec line cites rot (deferred-work.md says so of itself): the UX spec is cited by SECTION TITLE.
⚠ `docs/legal/` is a private, git-ignored corpus and this repo is PUBLIC — ⛔ never paste any of it here.
-->

# Story 11b.8: The Real Data Test and the Accessibility Audit — Built as Instruments, Run Where a Machine Can Run Them, and Carried as Two Launch-Gate Rows Where Only People Can `[GOVERNANCE + GATE + AUDIT]`

Status: done

## ⭐ GLYPH REGISTER — read this before any clause below

⭐ = an action to take · ⚠ = a hazard · **⛔ marks a negation and must be followed by an explicit
negator** (`not` / `no` / `never` / `nothing` / `neither`, or a prohibition verb). A ⛔ placed before a
positive clause is an **inversion**, not emphasis.

## ✅ PREFLIGHT — **STARTABLE.** One Panel question exists; it gates only the PARTICIPANT legs of the two rows, ⛔ never this story's `done`.

⭐ **What the epic asks** (`epics.md` Story 11b.8, `:7426-7439` at `c08077c6`): a **Real Data Test** (UX-DR69 —
300+ records on 360px under throttled cellular + slow CPU, behavioural criteria checked by Sushil-class and
Reena-class users) and an **Accessibility Audit** (UX-DR70 — Story 0.10 P0-2c findings + design-system rules,
screen readers, ARIA landmarks, keyboard-only, VI member-class participants), results in
`_bmad-output/research/epic-11b-validation-gates.md`, *"gates failing → remediation required before Epic 11b
publishes"*, and both gates in the Story 0.15 launch-gate inventory *"with named owners + closure criteria +
target dates"*.

⭐ **What is true at `c08077c6` that the epic text did not know** (each verified in the tree):

1. **Neither gate has ever run.** No Real Data Test result exists anywhere in `_bmad-output/research/` or
   `docs/`. `_bmad-output/research/epic-11b-validation-gates.md` does ⛔ not exist.
2. **The P0-2c findings the audit is to be "per" do ⛔ not exist yet.** `_bmad-output/research/p0-2c-vi-validation.md`
   is the unfilled scaffold (*"Substantive findings will be authored at Task 9 _AWAITING EXTERNAL ACTION_"*);
   `p0-2c-vi-validation-protocol/recruitment-log.md` shows `VI-Member-1` `pending-recruitment`. Story 0.10 is
   `done` for its **framework** only; launch-gate **Row 5** `p0-2-member-class-validation` is `open`.
   ⚠ Row 5 and `closure-criteria-rubric.md` cite `p0-2c-vi-low-vision-accessibility.md`, which does ⛔ not
   exist — the real file is `p0-2c-vi-validation.md`. Row 5 also cites `p0-2a-teacher-empathy.md` (real:
   `p0-2a-teacher-interviews.md`), and its notes still call Stories 0.10 / 0.11 `review` (both are `done`).
   Observed only — Task 1 records the whole class and ⛔ never edits Row 5 or the rubric.
3. **No "canonical device" configuration exists.** The UX spec (§ *Responsive Design & Accessibility* →
   device reference) names `_bmad-output/planning-artifacts/canonical-validation-device.md` "created at Phase-0
   P0-5" — it was ⛔ never created. No CPU-throttle multiplier and no 360px viewport is defined anywhere in
   code. The nearest definitions are `architecture.md:34` (*"Cold start <3s on 3GB Android"*), P0-5 Device 1
   `device-mid-range-snapdragon-4-series-android` and Device 2 `device-entry-level-2gb-android-11`
   (`_bmad-output/research/p0-5-native-stack-validation.md` §3), and `contribution-loop-90s-validation.md` §2
   (*"Throttled cellular (representative 4G, not office Wi-Fi)"*). ⇒ DL4.
4. **No accessibility tooling exists.** ⛔ No `axe-core`, `@axe-core/playwright`, `jest-axe`, `pa11y`,
   `lighthouse`, `eslint-plugin-jsx-a11y` in any `package.json`. `scripts/` has 28 gate directories and
   `.github/workflows/ci.yml` 43 jobs — ⛔ none is accessibility. What exists: hand-written source scans
   (`apps/public/tests/sahyog-vivran-a11y.test.ts`, `apps/public/tests/sahyog-drive-link-a11y.test.ts`,
   `apps/mobile/tests/unit/memorial-a11y-scan.test.ts`) and checklist **family 13**
   (`_bmad/custom/load-bearing-invariant-checklist.md`, AI-11a-3), which reads *"— revisit mechanization at
   11b.8. ⚠ This family is un-mechanized BY RULING"*. ⇒ DL3.
5. **UX-DR70 already orders the CI gate in ratified planning text:** *"axe-core on every page in CI (failures
   block PR merge)"*. `2026-12-09-568` says of it (the stop glyph inside this quote is the log's own emphasis, ⛔ not
   this file's negator): *"⛔ axe-core "failures block PR merge" is untouched (it is a CI check, not a TalkBack
   pass)."*
   `2026-09-01-171`: *"An accessibility CI gate for family 13 is ⛔ not minted by Story 11b.2b — that is Story
   11b.8's call, by ruling."* ⇒ minting it here is the call those records hand this story (DL3).
6. **No seed exists at 300+ scale** for drives, contributors or claims. Test-only helpers exist (Dev Notes →
   *Seeding*). ⇒ DL5.
7. **The disambiguation scenarios the UX spec wrote cannot run as written.** UX spec § *Real Data Test*
   (the §8 version) rests on `Member ID` + `HRMS lookup`; the 2026-08-30 annotation in that section
   (`-168` cl.3) says those columns have ⛔ no substrate, *"the gate is ⛔ not weakened … what is amended is the
   means"*; `deferred-work.md` (Story 11b.1 section (f)) repeats it. ⇒ DL6 re-poses them against fields that
   DO exist, at the **PUBLIC** name form (FULL NAME, `-174`/`-175`) — ⛔ never the member's shielded form
   (`11b-3b-…md` Dev Notes warn a fixture on the shielded form "would measure the wrong surface").
8. **Two of the surfaces the epic names do ⛔ not exist.** In Memoriam (Story **11b.6**) and the member-app
   memorial (Story **11b.5c**) are `backlog`. The public matrix declares no In Memoriam route. ⇒ DL2.
9. **About fifty `deferred-work.md` items are routed to "11b.8's accessibility audit"**, and `-568` item 3 routes
   every future TalkBack defect to *"the pre-launch audit (UX-DR70)"*. ⚠ That audit is APP-WIDE; the epic
   scopes 11b.8 to the Epic 11b surfaces. ⇒ 11b.8 is ⛔ not the whole of UX-DR70's audit, and non-11b items
   whose only named owner is 11b.8 are escalated as UNOWNED (DL8), ⛔ never silently absorbed. ⇒ DL8 (the register).
10. **The ratified participant consent form does ⛔ not cover these surfaces.**
    `p0-2c-vi-validation-protocol/informed-consent-template-english.md` (a): *"…on signup flow + My Pool card +
    Yogdaan Bahi prototype surfaces"*. The P0-2c study needed both trustees' pre-recruitment, in-principle
    approval (`2026-06-05-026` Q10.1, Trustee-ratified) — the precedent for a new study. ⇒ DL7 and the one Panel
    question (Q-P1).
11. **UX-DR69's FIRST trigger has already passed without the test.** UX-DR69: *"Gate before final palette +
    spacing values commit and before Phase-1 launch"*; the UX spec §8 records *"Spacing scale specific values:
    committed for v1"*. ⇒ recorded as an observation (Task 1, evidence file §11) — ⛔ never backfilled.
12. **`CR-11b.2a-COMBINED-W3` — the RTBF device-cache residual (`-172`), ⛔ not an accessibility item — has a
    trigger that FIRES at this story** (*"whichever comes FIRST — (i) Story 11b.8's real-data + accessibility
    audit"*). ⇒ DL8 disposition TRIGGER FIRED; Q5.

⭐ **What "done" means here (DL1).** This story **builds the instruments, runs every leg a machine or the
author can run, fixes the bounded defects it owns, and mints two launch-gate rows** whose remaining legs need
people (participants, trustees, real devices). The rows stay **`open`** at `done`. ⛔ Nothing in this story
may say a gate or leg is *passed*, *closed* or *met* without recorded evidence ([[feedback_record_unattested_no_backfill]],
[[feedback_closure_language_precision]]). Precedent: Story 0.10 (framework done, Row 5 open), Story 8.12
(`contribution-loop-90s-validation.md` scaffolded, Row 16 open), Story 7.9 (harness built, 4L run carried
UN-ATTESTED).

⭐ **Merge ≠ go-live** ([[project_not_in_production_merge_is_not_golive]]). The two rows gate **go-live of Epic
11b's public surfaces**; they ⛔ never block a merge — except the new axe CI job, which blocks merges by design (UX-DR70).

## Story

As **the Solo Builder and the Trustee Panel** demonstrating that Epic 11b's remembrance surfaces are ready to
be shown to the public,
I want **a repeatable Real Data Test and accessibility audit — automated where a machine can judge, recorded
honestly where only people can — and both carried as launch-gate rows with named owners, closure legs and
target dates**,
so that **the Sahyog Drive, Sahyog Vivran and family memorial pages pass measured validation rather than
aspiration, and nothing about them goes live while a blocking leg is open.**

## 📜 Policy meaning (AI-10-1, CONFIRMED BigDev 2026-08-18)

⭐ **This story introduces ⛔ no predicate and changes ⛔ no predicate that gates a member's access to a
benefit.** It adds a CI check, measurement harnesses, records and markup-level accessibility fixes. ⚠ If a
fix under DL8 would change **what** a surface shows or **to whom** (a field, a row, a filter, a gate) — stop:
that is ⛔ not an accessibility fix; record it as a finding and route it (DL6 (d)). Niyamavali check: ⛔ not
applicable (no predicate); stated so the question is visibly asked.

## ⚖️ Decisions (the author's; each passed the routing template's §0; Task 1 records them as ONE author-commit entry)

> ⚠ The next free decision id at `c08077c6` is **`-615`** (`main` and `origin/main` end at `-614`; the 3.14b
> worktree branch holds `-613`). ⭐ **Re-check at Task 1 on EVERY local branch, worktree and remote-tracking
> branch** (footgun #88(a)) — the number belongs to the first commit.

### DL1 — Story `done` ≠ gate closed ⭐

**Ruled (author):** the story is `done` when AC0–AC12 hold. Each leg of the two launch-gate rows (DL7) is
marked MET only with recorded evidence (a Decision or a dated line in the row); a row flips to `closed` only by
≥2-trustee ratification (inventory README §4 inv. 13/14). The story file, the evidence file and the ledger
⛔ never use *passed / closed / met / validated* of a leg without recorded evidence. Leg states are exactly: **MET** (evidence linked) · **RUN — FAILED** (evidence linked, remediation
owner named) · **⏳ OPEN** (not run; owner named) · **NOT RUN** (with the reason).

### DL2 — Which surfaces, in which postures ⭐

**In scope — every Epic 11b surface BUILT at `c08077c6`** (full table in Dev Notes → *The surfaces*):

| Stack | Surfaces | Tier for UX-DR70 / NFR-20 |
|---|---|---|
| Public (`apps/public`) | `/sahyog` (Live / Closed / Verified sections + filters) · `/sahyog-vivran/[driveToken]` (incl. the contributor list, the message block, the family memorial block `FamilyMemorial.astro` / `PortraitFrame.astro` / `KinshipLattice.astro`) | **Tier-1** — NFR-20 names *"public-site … Sahyog pages"* |
| Member app (`apps/mobile`) | drive list (fourth tab) · drive detail · live contributor list · `SahyogVivranEntry` · memorial authorship (`app/(memorial)/*`) | **Tier-1** member surfaces |
| Admin (`apps/admin`) | memorial review `/p/$pariwarId/memorial-reviews[/$submissionId]` · memorial take-down + kinship removal `/p/$pariwarId/memorial-takedowns[/$poolId]` (`KinshipRemovalSection.tsx`) · Sahyog totals strip (a strip on `/p/$pariwarId/reconciliation-review`, ⛔ not a route) · drive target `/p/$pariwarId/drive-target` · nominee-bank masking `/p/$pariwarId/nominee-bank-masking` | operator surfaces — blocking unless trustee-only (below) |

⭐ **Admin legs are RUN, and an admin defect HOLDS Row 74 open — except on a screen NFR-20's carve-out covers
in its own words.** NFR-20: *"Acceptable v1 gaps … admin-UI **trustee-only** screens"*. Holders at `c08077c6`
(`packages/domain/src/rbac/roles.ts`):

| Screen | Permission key → holders | Trustee-only? | A defect there |
|---|---|---|---|
| memorial review | `memorial.review` → `trustee_panel` | yes | recorded with an owner; ⛔ not blocking (NFR-20 carve-out) |
| take-down + kinship removal | `memorial.takedown` → `helpline_operator` | no | holds Row 74 open |
| Sahyog totals strip | `reconciliation.review` → `pariwar_admin` + `finance_officer` | no | holds Row 74 open |
| drive target | `pariwar.manage_drive_target` → `pariwar_admin` | no | holds Row 74 open |
| nominee-bank masking | `pariwar.manage_nominee_bank_masking` → `super_admin` only (catalog auto-derive; `roles.ts` ~`:320-326`) | ⛔ not a trustee role by name | holds Row 74 open |

`super_admin` holds EVERY catalog key by auto-derive; "trustee-only" reads past it (it is the Trust's own break-glass
holder, ⛔ not an operator cohort).

The UX spec § *Testing Strategy → Accessibility Audit* (⛔ not UX-DR70) tests *"each Tier-1 member surface and
each operator surface"* and *"complete each operator journey with no mouse"*. ⛔ Never read NFR-20's carve-out
wider than its words (all admin): that would NARROW a ratified text — the Panel's under the routing template's §0,
⛔ not an author default. If BigDev wants that wider carve-out, it is a second Panel question (Q-P2), drafted only
on BigDev's word (Q2).

**Postures run (public):** (i) **as shipped today** — deceased names unnamed (11b.9 fail-closed: no
`SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID` row), ⚠ nominee account-holder names SHOWN (that field carries ⛔ no clause
gate — decrypted in both postures), memorial switch `MEMORIAL_AUTHORSHIP_ENABLED` off; (ii) **as it will look
once named** — deceased names present, memorial block present. ⚠ The switch is per API process (`config.ts`)
and the clause row is per Pariwar, while the public server binds ONE Pariwar at boot (`PUBLIC_PARIWAR_ID`,
`apps/public/src/lib/pariwar.server.ts`) ⇒ the two postures are **two seeded Pariwars and two API + public
boots** (DL5). Posture (ii) is produced only in a test database (a throwaway local database behind the local
API counts as one) or a stub API — ⛔ never in a real environment ([[feedback_record_unattested_no_backfill]];
`packages/domain/src/pool/public-read.ts:251-255`, beside the `SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID` constant,
forbids a placeholder clause row in a real environment).

**Out of scope (⛔ not built), and how they are caught later:** In Memoriam (11b.6) and the member-app memorial (11b.5c)
are not built. ⇒ each row carries a leg *"re-run over every later Epic 11b surface before that surface goes
live"*, and Task 9 writes a dated pointer into the dated-note area under `epics.md` **Story 11b.5** (where
`11b-5c` is named — ⚠ `epics.md` has ⛔ no Story 11b.5c block), the **Story 11b.6** block, both stories'
sprint-status rows' comments, and roster **Row 41** `family-memorial-authorship-live` (the memorial switch row;
its leg (r) waits on `11b-5c`)
([[feedback_spec_edits_must_propagate_to_tasks]]). Also out of the AUDIT legs: `/members` (Epic 11a) — ⚠ but it
IS in the CI axe scan (DL3). Out entirely: the **Yogdaan Bahi** half of UX-DR69 (an Epic 8 member surface;
UX-DR69 names it, Epic 11b's AC does ⛔ not). ⇒ Task 9 records the Yogdaan Bahi half as **⏳ OPEN with ⛔ no
owning story** in the evidence file and Row 73's `notes` — ⛔ not silently dropped.

### DL3 — The axe CI gate: minted, over EVERY rendered `apps/public` page, failures block merge ⭐ (UX-DR70; the AI-11a-3 revisit)

**Ruled (author):** a new CI job **`a11y-axe`** (the 44th job) runs `@axe-core/playwright` in headless Chromium
over **every route in `packages/contracts/public-pages/public-vs-private-matrix.yaml` with `renders: true`**
(11 at `c08077c6`: `/`, `/niyamavali`, `/terms`, `/blog`, `/blog/[postId]`, `/404`, `/peer-request`, `/500`,
`/members`, `/sahyog`, `/sahyog-vivran/[driveToken]`) — UX-DR70 says *"every page"*, and a gate over only the
11b pages would leave the rest of the public site un-gated for no saving. ⚠ Admin is ⛔ not in the job yet (below) —
DEFERRED to Row 74 (m) so UX-DR70's *"every page"* is ⛔ never narrowed; Q1.

- **Precedent (runs in CI today):** `apps/public/tests/integration/public-pages/family-memorial-render.spec.ts`
  (`integration-tests --filter=@twt/public`; `ci-local.sh` *"Story 11b.4a — @twt/public joins"*). Copy its
  traps: programmatic `build({ root, outDir })` into `node_modules/.cache/…` (an outDir under the OS temp dir
  cannot resolve dependencies), `NODE_ENV: 'production'`, a readiness probe that backs off on 5xx, fail loudly
  with the server's stderr, a mutable `memorialState`-style stub state. `apps/public/scripts/dynamic-html-weight.mjs`
  (⛔ not run in CI — it says so at `:49-51`) is cited only for *"honour `limit`"* and *"stub not consumed"*.
- **How it runs:** the REAL built standalone server (`dist/server/entry.mjs` — Astro 6 + `@astrojs/node`
  standalone) with `PUBLIC_API_ORIGIN` at a local **stub API** and `DATABASE_URL` (`getDb()` throws without
  it) on a `postgres:16-alpine` service + `pnpm db:migrate`, as `integration-tests` does. ⭐ Before the spec:
  `pnpm --filter @twt/public exec playwright install --with-deps chromium` — ⛔ no workflow installs a browser
  today, and Playwright 1.60 needs Chromium revision **1223**. The job sets `timeout-minutes` (it builds
  `@twt/public` independently of the `build` job).
- **Data sources per route (traced at `c08077c6`):**
  - **API-backed — the stub serves them:** `/members`, `/sahyog`, `/sahyog-vivran/[driveToken]` (incl. its
    `memorial-photo` proxy — the stub serves real JPEG bytes, as the precedent does).
  - **DB-backed — the stub cannot serve them:** `/niyamavali` and `/terms` (clauses, T&C), `/blog` and
    `/blog/[postId]` (news). The job scans their EMPTY states first, then seeds — through `@twt/domain`'s
    exported writers, under the Bihar id `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`, synthetic only — `pnpm seed:tc`
    (idempotent: one placeholder clause + a pending T&C) and ONE published public news post (two seeded
    `users`; `createDraft` → submit → `approve`, where author ≠ approver → publish; its id is the
    `/blog/[postId]` case parameter), and scans the populated states. ⚠ Unseeded, `/blog/[postId]` returns an
    empty-body 404 — axe would scan nothing. ⛔ Never import `packages/domain/tests/**` (the relative-import lint
    rule `packages/eslint-config-twt/index.js` bans it, tests included).
  - **No data:** `/404`, `/500` (requestable directly — Astro special-cases them), `/peer-request` (reads
    `APP_STORE_URL_ANDROID` / `APP_STORE_URL_IOS` / `APP_DISPLAY_NAME` from `process.env` ⇒ its with-buttons
    state needs a SECOND server boot).
  - **`/` is `cache_policy: redirect`** (a 302 to `/niyamavali`, no body): its case asserts the 302 and its
    `Location` and runs ⛔ no axe scan (following it would scan `/niyamavali` twice under two keys).
  - **No passport is seeded** — `getPariwarPassportCached` returns `null` and the pages fall back to the
    design-system token colours. ⚠ Per-Pariwar brand colours (`PublicShell.astro` `--brand-primary` /
    `--brand-accent`, used as TEXT colours) are ⛔ not contrast-gated by this job ⇒ a new `deferred-work.md` item
    (owner BigDev, trigger: the first passport carrying brand colours).
- **States are ENUMERATED FROM EACH PAGE'S RENDER BRANCHES** (`{… && (` blocks and `Astro.response.status`
  sets), ⛔ never from a generic list. At `c08077c6` they include: populated; empty; filtered-empty; API outage
  (503); the 400 *rejected* view (`/sahyog`, `/members`: bad `page`/`limit` or an API 4xx); the past-end page;
  unnamed and named rows; memorial present / absent; the message block; a 200-character name; first and last
  page; `/niyamavali?clause=` (the version history). Vivran *not found* is an empty-body 404 — excluded by name.
- **State selection:** the stub, the built server(s) and the second `/peer-request` boot are started IN THE
  SPEC's `beforeAll` (`workers: 1`, `fullyParallel: false`), as the precedent does — ⛔ never as separate CI
  steps — so state is set in-process. Vivran's state is encoded in the drive token; `/members` and `/sahyog`
  use a mutable stub state set per case (the precedent's `memorialState`) — ⚠ encoding state in filters would
  flip `/sahyog` into its filtered-empty copy, and `/members` forwards only `page`/`limit`. Stub bodies are
  typed from `@twt/contracts` (so the stub is a `.ts` module, ⛔ not `.mjs` — `allowJs` is set without
  `checkJs`) and must pass `isSahyogDriveResponse` (`sahyog.server.ts`), `isSahyogVivranResponse`
  (`sahyog-vivran.server.ts`) and `isDirectoryResponse` (`directory.server.ts`) — else the page renders its
  outage state. Vivran forwards `limit`
  only when the visitor supplied one ⇒ the stub defaults to 50, as the API does.
- **Each case asserts it reached the state it names BEFORE running axe** — through markup that already ships:
  the HTTP status, state heading ids (e.g. `#sahyog-past-end-title`), `data-field="…"` (`MatrixField.astro:50`),
  structural selectors (`ul > li:last-child` inside the contributor section). ⛔ Never add `data-testid` or any
  per-row / per-state attribute to an `apps/public` page: `apps/public/src` has 0 test ids; `-219` item 4(c) bars
  any *"copy, marker, attribute or row key"* disclosing which cause made a row unnamed (the pin at
  `sahyog-vivran-a11y.test.ts:83`, titled cl.3, bars any distinguishing marker — *"⛔ not by a data-* hook"*);
  "no test ids anywhere in `apps/public`" is the author's rule, extending it.
- **Route list is DERIVED, ⛔ never hand-typed:** cases come from `parsePublicVsPrivateMatrix(fs.readFileSync(…))`
  (exported by `@twt/contracts`, already an `apps/public` dependency; ⛔ not `matrix.server.ts`, whose Vite
  `?raw` import does not load under Playwright) filtered to `renders === true`. The job FAILS if a rendered
  matrix route has no case, or a case names a route ⛔ not in the matrix — a new public page cannot ship
  un-scanned, and a declared-but-unbuilt route (`renders: false`) demands nothing.
- **Rules:** tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`. Viewports **360×800** (mobile, `isMobile`,
  `hasTouch`) and **1280×800**. Every `violations[]` entry fails the job unless it matches an exemption (below);
  `incomplete` (needs-review) results are written to the job's report and do ⛔ not fail it.
- **Exemptions:** `apps/public/tests/a11y/axe-exemptions.json` — each entry `{ rule, route, state, viewport
  ("360" | "1280" | "both"), selector, deferredWorkId, reason }`. Staleness is computed over the WHOLE run inside the
  ONE test that loops every case (⛔ never a `globalTeardown` — it runs in another process and cannot see the
  results), with `retries: 0`. The id form is STORY-QUALIFIED — `<story-key>-<ID>` or a `CR-…` id, by a regex
  fixed in the spec; a bare `RD6` / `W1` is rejected as ambiguous (bare ids repeat across `deferred-work.md`
  sections). An entry whose `deferredWorkId` is missing or ⛔ not of that form, or one matching ⛔ no live violation (STALE), fails the job.
  ⚠ The job checks the id's FORM only and ⛔ never reads `deferred-work.md`: the docs-only CI filter skips
  `_bmad-output/**` at three lockstep sites (`ci.yml` paths, `.githooks/pre-push` `GATE_INPUTS`, `scripts/land.sh`
  `GATE_INPUTS_RE`). ⭐ Start with the file EMPTY; add an entry only for a violation whose fix is ⛔ not a markup
  fix (e.g. one that would change what the page discloses — routed to the Panel, ⛔ not built here) — the
  #86(e) "keep the root, add NAMED, pinned exemptions" rule.
- **FIX-HERE follows the gate's scope:** a violation the job finds on ANY public page is FIX-HERE when the fix
  is markup-only (the Policy meaning still binds); otherwise it is an owned exemption. ⇒ `/terms`, `/blog*`,
  `/members`, `/404`, `/500`, `/peer-request`, `/niyamavali` are in scope for axe fixes although they are out of
  the audit legs.
- **⛔ Not in CI:** admin (needs the passkey session harness) and mobile (React Native — axe does ⛔ not apply).
  Admin is axe-scanned ONCE in the audit run (Task 6) and recorded; adding the admin pages to the job is Row 74
  leg (m) (⏳ OPEN, owner BigDev, trigger: the admin launcher becoming a committed harness) plus a
  `deferred-work.md` item carrying the same trigger.
- **Mobile mechanization (the AI-11a-3 revisit):** move the walker out of
  `apps/mobile/tests/unit/memorial-a11y-scan.test.ts` (TypeScript compiler API; `labelledElements` /
  `unannounced` / `enclosingTags` are module-local today) into a shared `apps/mobile/tests/unit/_a11y-walker.ts`
  and repoint the memorial scan BEHAVIOUR-NEUTRAL (its describes — two top-level, two nested PLANTED — and floors unchanged). Add a sibling
  `apps/mobile/tests/unit/family13-11b-scan.test.ts` that applies ONLY:
  - 13 **(a)** — a labelled container is `accessible={true}` (including the walker's nested-text rules);
  - 13 **(b)** — `accessibilityRole` OR `role` ∈ {`progressbar`, `adjustable`, `slider`} supplies
    `accessibilityValue` OR `aria-valuenow` / `aria-valuetext` — written from scratch (the memorial scan has
    ⛔ no role logic).
  ⛔ Do not apply the memorial live-region-literal rule to the new files (it would flag 8 `"polite"` sites in
  the 11b dirs on day one), nor its memorial-tuned vacuity floors — give the sibling its own. **Files:** the
  flat dirs `components/drive-list`, `components/drive-detail`, `components/contributor-list`,
  `components/sahyog-vivran`, `components/panchayat` (the walk is non-recursive) + the route files
  `app/(tabs)/sahyog.tsx`, `app/(contribution)/drive/[driveToken].tsx`, `app/(contribution)/contributors.tsx`
  BY NAME. At `c08077c6` the 11b dirs and route files carry ZERO (a)/(b) hits; `components/panchayat` carries
  three (a) and one (b) (DL8) ⇒ red until those land. (b) has ⛔ no live target in the 11b dirs — its
  non-vacuity comes from panchayat plus a planted case ([[feedback_gate_scope_semantic_coverage]]). App-wide
  is ⛔ not mechanized here: known app-wide violations are owned elsewhere (W9 Spinner ×13, 3.13a-R2-W1, the
  `(fee)` screen; 13(b) at `ActiveContributionCard.tsx:257`, `BankStatementUpload.tsx:214`,
  `SelfVerifySurface.tsx:233`) and an app-wide gate would be red on day one. Family 13 **(c)** (a real handler)
  and **(d)** (a reachable state is ANNOUNCED) stay human-checked — **(d) cannot be judged from source**; the
  evidence file says so in terms.
- ⭐ **Record the revisit's outcome** in the evidence file and the Task 1 entry: *what is now mechanized (web:
  axe over every rendered public page; mobile: 13(a)(b) over the 11b files + panchayat), what is ⛔ not and
  why* — and the disposition of `CR-11b.2a-2P-W2` (`deferred-work.md`: *"…the 11b.8 mechanization review — this is the
  shape an AST gate handles and a regex does not"*; `-170`: *"Story 11b.8's mechanization review"*): mechanized here, or RE-OWNED with the reason. This discharges
  the named 11b.8 revisit of AI-11a-3 — family 13 itself stays a checklist family (⛔ not retired). ⚠ axe
  covers the web half of family 13 (a)/(b) only; it does ⛔ not discharge the Astro sweep
  `sahyog-drive-link-a11y.test.ts`'s header names — say which part it covers at that site (DL8).
- The governance capability bar (`governance_boundary.yaml`) covers feature **flags** only; a CI job is ⛔ not
  a bar entry (checked at `c08077c6`).
- ⚠ **Friction budget:** `scripts/friction-budget/lib.ts:453` `MEMBER_FACING_PREFIXES = ['apps/mobile/',
  'apps/public/']` — any change under them fails the friction-budget job unless `friction-budget.md` carries a
  `**Story 11b.8 disposition (…)**` block (11b.7's block is the precedent) or a new row if a fix adds a step a
  visitor pays (Task 9.6; [[project_friction_budget_baseline_ratchet]]).

### DL4 — The measurement profile: Lighthouse's mobile DevTools-throttling preset, called an EMULATED STAND-IN, ⛔ never "the canonical device" ⭐

No canonical device configuration exists (PREFLIGHT 3). **Ruled (author):** the harness uses Lighthouse's
published mobile *DevTools throttling* preset, applied over CDP, and records it as **versioned evidence**:

| Setting | Value | Applied by |
|---|---|---|
| Network | HTTP RTT **562.5 ms**, down **1,474.56 Kbps**, up **675 Kbps** (Lighthouse "Slow 4G", DevTools method) | `Network.emulateNetworkConditions` |
| CPU | **4×** slowdown | `Emulation.setCPUThrottlingRate { rate: 4 }` |
| Mobile viewport | **360×800**, DPR 2, `isMobile`, `hasTouch` | Playwright context |
| Desktop viewport | **1280×800**, DPR 1 — same network + CPU throttle (UX-DR69: *"desktop 1280px AND mobile 360px … throttled cellular + slow CPU"*) | Playwright context |
| Cache | cold (new context per run) | — |

Source of the figures: Lighthouse `docs/throttling.md` (*"Live CDP Slow 4G (562.5 ms HTTP RTT, 1,474.56 Kbps
down, 675 Kbps up) · Active 4x CDP slowdown"*), checked 2026-12-19. ⭐ The evidence file states: *"an emulated
stand-in on a developer machine; ⛔ not the canonical validation device"*, and Row 73 carries a separate
**real-device** leg. ⛔ Do not create `canonical-validation-device.md` here — it is P0-5's artefact; the evidence file
records its absence as an observation. The evidence file also states, in terms: the throttle covers the
browser ↔ SSR hop only (SSR → API is local and unthrottled); a 4× slowdown on an Apple-silicon Mac is still far
faster than a Snapdragon 4-series; the name decrypt runs on the in-process fake KMS (DL5).

⚠ **What the ratified texts set — ⛔ none of them is a public page-load budget:**
- PRD §8 Performance (NFR-1..3) — member app only (*"App cold start < 3 s … My Pool render < 500 ms p95 … UPI
  Intent launch < 1 s p95"*).
- UX spec § *Performance Contracts for Virtualized Lists* — *"`<ContributionListTable>` (Sahyog List + Personal
  Contribution History) | 10k rows | 50k rows | Bihar mid-range Android (Snapdragon 4-series); 3G throttled"*,
  and *"The Real Data Test scenario (300+ records …) is the floor; full-scale validation is at this 10k/50k
  contract."* (`-168`'s annotation adds *"A public surface tops out at 10,000 rows by construction."*)
- UX spec § *Real Data Test* — *"Speed (locating a specific contribution in under 10 seconds on mobile) remains
  guidance — useful for sizing the surface but not the only test."*
- ⇒ Slow 4G is a **departure** from the spec's *"3G throttled"* (recorded; Q4). The 10k/50k contract is
  ⏳ OPEN — recorded in the evidence file, ⛔ not run here. The 10-second guidance is Row 73 (c)'s yardstick,
  ⛔ not a pass rule.

**Pass rule for the automated half (per page, per viewport, per posture, 5 cold runs, median):**
1. **Time to list** — navigation start → the page's last rendered record row present (a structural selector —
   DL3: ⛔ no test ids) — **≤ 4.0 s**: the AUTHOR's threshold, borrowing the Core Web Vitals LCP "poor" boundary
   (⛔ not a ratified figure; time-to-list is ⛔ not LCP). ⚠ 2.5–4.0 s is recorded as AMBER, ⛔ not a fail. LCP
   itself is recorded alongside.
2. **No horizontal page scroll** at 360 (`document.documentElement.scrollWidth <= 360`) — the 200-character
   name case included (`deferred-work.md` item under the code review of `11b-20` — the message-block table's holder name
   overflowing on a phone).
3. **Every record reachable** — walking every page's *next* link yields exactly the seeder's EXPECTED SEQUENCE
   (DL5 manifest), with ⛔ no row lost or repeated at a page seam. Row identity: on `/sahyog` the drive link's
   token; on Vivran the position in the expected order (earliest live confirmation `event_version`, ties by
   `memberId` — `packages/domain/src/contribution/read.ts:235-237`) — the DOM alone cannot tell duplicate
   names or placeholder rows apart.
4. Transfer bytes and long-task total are **recorded**, ⛔ not budgeted (the friction-budget gate owns weight).

**Records** ([[project_measured_validation_framework]] convention 1: *a bare number is un-attestable*): each
page × viewport × posture is one record from `buildRecord` / `recordEvidence`
(`packages/measured-validation/src/evidence.ts`). The real shape is camelCase — `{ schemaVersion, metric,
config: { n, m, concurrency, iterations, warmup, cryptoAdapter, env, dbVersion }, gitCommit, results: { p50,
p95, p99, count }, budgetMs, pass, recordedAt }`. Fill it as: `results.p50` = the median of the 5 runs,
`budgetMs: 4000`, `cryptoAdapter: 'dev-fake-kms'`, viewport + posture + page in `metric`, the throttle profile
and boot (DL5) in `config.env`. ⚠ The record's own `pass` is hard-coded `p95 < budgetMs` — with 5 runs that is
≈ the slowest run, strict `<`, no AMBER — so it is ⛔ not DL4's verdict. The DL4 verdict (median ≤ 4.0 s; AMBER;
rules 2–3, which are booleans `buildRecord` cannot hold) is computed separately and written beside each
record in the evidence file. ⛔ Do not extend the package (that bumps `EVIDENCE_SCHEMA_VERSION` and needs its
own note). ⚠ Records are compared only at matching `schemaVersion` + config.

### DL5 — The data: SYNTHETIC only, through the REAL stack ⭐

**Ruled (author):** the Real Data Test runs on a **seeded local stack** — real API (`apps/api`), real Postgres,
the in-process fake KMS (`KMS_TEST_MODE=fake`, `apps/api/src/deps.ts`; the per-row name decrypt at
`DIRECTORY_DECRYPT_CONCURRENCY = 8` is on the measured path, a Cloud KMS round-trip is ⛔ not), real built
`apps/public` — seeded with **synthetic** records. ⚠ **State the boot:** test deps (`buildTestDeps`) install
⛔ no KMS audit hook; the real `createDeps` writes one audit row per `decryptDek` (fire-and-forget, under the
global advisory lock) — up to 2 × 25 per `/sahyog` page and 50 per Vivran page. The evidence file records which
boot ran and whether the hook was present. Real member data is ⛔ never used; none exists outside production and there
is no production ([[project_not_in_production_merge_is_not_golive]]). UX-DR69 says *"real records"*; the epic AC
says *"real or representative synthetic"* — synthetic is the only lawful choice on a pre-launch system, and it
is what participants see too (DL7).

**The world** (env-gated, `REAL_DATA_TEST=1`; ⛔ not in the per-PR suite):
- **Two Pariwars, two boots.** Pariwar (i): ⛔ no clause row; API booted with `env: { MEMORIAL_AUTHORSHIP_ENABLED:
  '0' }` — ⚠ `apps/api/tests/integration/_setup.ts:125` sets it `'1'` for the whole suite; override as
  `sahyog-vivran-memorial.spec.ts:215` does and assert `deps.config.memorialAuthorshipEnabled === false` as
  `memorial-gates.spec.ts:38` does. Pariwar (ii): the clause, its pin and the acceptances; switch `'1'`. The
  public server is started with each `PUBLIC_PARIWAR_ID` in turn; every record names the boot that produced it.
- **≥ 320 drives per Pariwar** for `/sahyog` and the member drive list — the Live, Closed and Verified sections
  all populated (Verified = pool state `settled`, which has ⛔ no production producer — `public-read.ts:98-99`;
  seed it and say so in the evidence file). Each drive has its own `closedAt`, spread over months, with the
  district posting back-dated BEFORE that close (the district is frozen as of the close — a close older than
  the posting renders "Not recorded"); `poolIndex` runs per cycle (A, B, C …), ⛔ not one counter across the world;
  every drive has a `claim_nominee_bank_accounts` holder name — the same nominee name on some same-named
  deceased and different ones on others (S1/S2); districts spread; deliberate same-name deceased members (DL6).
- **One LIVE drive PER PARIWAR with ≥ 320 confirmed contributors** (pool `live`, alert `live` with its freeze committed)
  for the Sahyog Vivran contributor list AND the member contributor list. Each contributor is a real `members`
  row + a `member_kyc_profiles` row (`encryptKycField(name)`), with the SAME `memberId` in its
  `contribution.confirmed` payload `{ poolId, memberId }` (`packages/domain/src/contribution/read.ts:66-71`).
  A stated, small number are deliberately unnamed (no KYC row), so the placeholder is exercised on purpose;
  deliberate duplicate full names (S4). ⚠ `member-drive-detail.spec.ts`'s `seedDrive` uses `memberId:
  randomUUID()` with ⛔ no member or KYC row ⇒ every row unnamed — ⛔ never reuse it for contributors.
  Confirmations are raw `contribution.confirmed` event inserts, as the existing specs do (the real writers —
  the reconciliation matcher and self-verify — need statements and UTRs); the evidence file states that.
- **The emulator member (AC8)** is `active`, has a mobile identity + blind index (a valid Indian mobile, ⛔ not
  `91…`/`0…` prefixed), and is in the live drive's roster (`member_pool_assignments`); assigned count ≥
  confirmed count, so the meter is realistic. ⚠ `resolveMemberLivePool` returns `null` for anything else
  (`member-pool/handlers.ts`; the caller answers `{ assigned: false }`) and the screen suppresses itself.
- **Memorial (posture ii only):** a SECOND member's world — a `closed` pool, an approved claim, an approved
  memorial incl. kinship and a photo; and one memorial taken down (the 11b.4 device-run recipe; `seedMemorialWorld`
  with `intoPariwar`).
- **Names: Latin script.** Every name writer takes `EnglishScriptName` (`^[A-Za-z][A-Za-z.'…\- ]*$`, max 200 —
  `packages/contracts/src/_common/primitives.ts`) ⇒ realistic Indian full names in Latin letters, lengths up to
  200, ⛔ never `aaa`. Devanagari appears only where a writer accepts it (memorial body, kinship) and in UI chrome
  via `?lang=hi`.
- **Rate limits:** the real `SEARCH_RATE_MAX` is 60/min per IP (`apps/api/src/config.ts:455`) and an API 4xx
  renders `/sahyog`'s REJECTION view, ⛔ not rows. Pin the ceilings for the run (the test env sets 100000 —
  `_setup.ts:116-122`) or pace requests; record the values used. `evaluateDirectoryAbuse` counters
  (`rapid_pagination`, `deep_crawl`) will fire on the walks — record them. Each measured page asserts it
  reached its rows state before timing counts.
- **Handoff:** the seeder writes a manifest JSON (the Pariwar per posture, drive tokens for S1–S6, the expected
  row sequences, the boot config) that the Playwright harness reads. It starts the API with `app.listen`, sets its own
  vitest `timeout` (the `apps/api` default `testTimeout` is 20000), writes the manifest, waits for a done-file
  the harness writes, then closes — one posture per invocation (`REAL_DATA_POSTURE=i|ii`). This is the first
  COMMITTED launcher (the admin-launcher recipe is memory-only, never committed —
  [[project_admin_browser_pass_launcher]]).
- Built by a chunked seeder (`apps/jobs/tests/pool-cohort-seed.ts` is the bulk-insert model, 500 per insert)
  following the existing helpers (Dev Notes → *Seeding*); **seed through the real writers** where one exists,
  and read each writer's arguments first (footgun #88(e)).

⚠ Paging: `/sahyog` serves **25 by default, 50 max**, out-of-range → 400, unknown params → 400; **Vivran's
default IS the cap, 50** (API `query.limit ?? PUBLIC_SURFACE_PAGE_SIZE_CAP`), out-of-range → 404, unknown params
ignored ⇒ 320 contributors are 7 default pages; the member drive list pages at 20 (cap 50); the member
contributor list is **unpaginated** (FlashList over the pool roster). ⇒ "300+ records render" means **300+
reachable through the surface's own paging**, measured per page — ⛔ not a claim that 300 rows sit in one DOM.

### DL6 — The disambiguation scenarios, re-posed against fields that EXIST ⭐

`Member ID` and `HRMS` have ⛔ no substrate (PREFLIGHT 7). What each surface DOES show at `c08077c6` is the
*Fields shown* column of Dev Notes → *The surfaces* (one table — read it there). Two facts decide the scenarios:
a `/sahyog` row shows the nominee account-holder name in BOTH postures, and it carries ⛔ no per-row stage word —
the stage is the SECTION heading (*Live drives / Closed drives / Verified drives*). The `/sahyog` filters are
GET params: `district` (free text, exact after case/whitespace folding), `closedFrom` / `closedTo` (IST day
bounds), `poolCode` (canonical id OR letter code).

**Scenarios** (seeded in DL5's world; each run by the harness for **reachability** and by participants for
**behaviour**):
- **S1** — two drives for deceased members with the **same full name**, different districts → can the person
  tell which is which? (In posture (i) the deceased name is absent; the nominee name and district remain.)
- **S2** — same name, **same district**, different closed dates / pool codes.
- **S3** — the person looks for a drive by the deceased's name in posture (i), where that name is unnamed →
  do they understand why, and find it by district / closed-date filters or the nominee name?
- **S4** — *"is my contribution listed?"* on a drive where **two contributors share my full name**.
- **S5** — a wrong drive opened from the list → can they get back to the list with their filters kept
  (mismatch recovery)? Run BOTH back paths: browser Back (keeps the filters — they are GET params) and the
  in-page back link — **(e) below**.
- **S6** — status at a glance: the section a row sits in (Live / Closed / Verified).

**(d) ⚠ A FORESEEABLE FINDING, stated so it is measured, ⛔ not assumed:** S4 may be **unanswerable by design** —
a contributor row carries a name and nothing else, so two same-named contributors are indistinguishable. If
the run shows that, it is recorded as **RUN — FAILED (behavioural criterion 1 — *Identify the correct record*)** with the remedy **routed** — adding any
field to a public contributor row is a **disclosure** change, the Panel's (template §0: *what the Trust
DISCLOSES about a person*). This story adds ⛔ no field, adds ⛔ no exemption for it, and ⛔ never words it as
"accepted". It goes into the register as a finding with a routing line; Row 73's leg for it stays ⏳ OPEN until
ruled.

**(e) ⚠ A SECOND FORESEEABLE FINDING:** the Vivran back link is a bare `<a href="/sahyog">`
(`apps/public/src/pages/sahyog-vivran/[driveToken].astro:473`) — it drops every filter AND `?lang=hi`, so a
Hindi reader returns in the default language. If the run shows it, it is recorded **RUN — FAILED** with an
owner and dispositioned **RE-OWNED** (DL8): carrying the filters and language into the link is a behaviour
change, ⛔ not a markup fix — built here only if BigDev says so.

### DL7 — Two new launch-gate rows (author-commit), and the human legs ⭐

**Ruled (author):** append **Row 73** `ux-dr69-real-data-test-epic-11b` and **Row 74**
`ux-dr70-accessibility-audit-epic-11b` to `docs/launch-gate-inventory/inventory-roster.md` under the Task 1
entry — the decision-authored row shape of Rows 69–72: header `## Row N — Story 11b.8: … (decision-authored,
\`-NNN\`)`, a `> **Appended …**` blockquote, a `### Row N — \`gate_id\`` sub-header that carries `gate_id`, then the eleven bullet fields
`gate_name`, `architecture_source_line`, `owner`, `support`, `closure_criteria`,
`target_date`, `current_status`, `closure_evidence_link`, `missed_target_escalation_log`,
`cross_story_discharge_path`, `notes`; lettered legs written `**(a)** ⏳ OPEN — …`, each marked MET by a
Decision or a dated line. Rows 71/72 were minted by author-commit (`-599`, `-603`) — the precedent for
minting without a Panel sitting. ⭐ Re-grep the highest row on every branch/worktree at Task 1 (Row 69's header
practice: *"the number belongs to the first COMMIT"*). ⛔ Neither row is a per-surface roster (C-5's ruling
declined that); each is ONE gate over all 11b surfaces, with a re-run leg for later ones.

- **owner:** BigDev (Solo Builder — engineering legs, participant coordination: the `-026` item 5 precedent,
  *"Solo Builder coordinates with NAB Bihar … for participant identification"*).
- **support:** the Trustee Panel — Dhiraj Rahul + Kalpana Bharti — as reviewers of record (`-026` Q10.3
  precedent) and study approvers (`-026` Q10.1 precedent: a one-time, pre-recruitment, in-principle approval).
- **target_date:** *before the first Epic 11b public surface goes live, and in any case before Phase-1
  launch (relative-to-fact).* ⚠ The sources name four triggers — UX-DR69 *"before final palette + spacing
  values commit"* (already passed — PREFLIGHT 11), UX-DR69/70 *"before Phase-1 launch"*, NFR-22 / PRD §8
  *"gates Phase 2"*, the epic title *"Phase 4"* (the UX build-phase sense, UX spec § *Phase 4 — Public Website
  + Memorial*). ⭐ The EARLIEST still-future one governs; the row's `notes` records all four texts and the
  spacing observation.
- **Row 73 legs:** (a) the harness run (DL4 rules 1–3) at 360 AND 1280 in both postures — evidence linked;
  (b) one run on a **real** Android phone of P0-5 Device 1 or Device 2 class in Chrome on a throttled
  cellular network; (c) **≥ 2 Sushil-class AND ≥ 2 Reena-class** participants complete S1–S6 (Q3 asks BigDev
  to confirm the count; the UX spec's 10-second guidance is the yardstick, ⛔ not a pass rule); (d) the Panel's
  approval of those sessions (Q-P1); (e) every DL6 finding dispositioned — fixed, Panel-ruled, or
  `accepted-risk` with ≥2-trustee acknowledgement (the rubric's §5 rule) — a RE-OWNED finding (DL6 (e)) holds
  (e) ⏳ OPEN until its owner's fix lands; (f) re-run over every later Epic 11b
  surface before it goes live.
  **Row 73 `notes` (⛔ not legs):** the Yogdaan Bahi half of UX-DR69 — ⏳ OPEN, **⛔ no owning story**; Row 73
  closes without it and the half stays open in the evidence file (Row 69's *"owned by other rows, ⛔ legs
  here"* shape). The UX spec's 10k / 50k list contract — ⏳ OPEN, ⛔ not run by this story. The departure from
  the spec's *"3G throttled"* (DL4).
- **Row 74 legs:** (a) `a11y-axe` green on every rendered public route with every exemption owned; (b)
  keyboard-only completion of every Tier-1 11b web journey AND every non-trustee-only 11b operator journey
  (DL2); (c) 150% zoom, deuteranopia and protanopia recorded per public 11b page AND per non-trustee-only 11b
  operator screen (AC7 (c)); (d) the 11b mobile family-13
  (a)(b) scan green; (e) **TalkBack with a Hindi voice** read per Tier-1 11b member surface on a **real**
  Android phone of P0-5 Device 1 or Device 2 class (73 (b)'s definition — ⛔ not *"the canonical validation
  device"*, which does not exist, PREFLIGHT 3; ⚠ the UX spec / UX-DR68 say *"on the canonical validation
  device"*, so this substitute is a recorded DEPARTURE, like Slow 4G — Q4). Per `-568` item 4 the leg quotes its ratified source by name —
  UX-DR70: *"manual TalkBack-Hindi + NVDA + VoiceOver per Tier-1 surface"*. ⚠ An emulator read counts only if
  BigDev accepts it for this leg BY NAME — [[user_bigdev_emulator_counts_as_device]] is per row; (f) **NVDA**
  (English, Windows) per 11b public page AND per non-trustee-only 11b operator screen (UX spec: *"each Tier-1
  member surface and each operator surface"*); (g) **VoiceOver on iOS** per Tier-1 11b member surface and public
  page; (h) **≥ 1 VI or low-vision member-class participant** (UX spec § *Users* VI clause: *"at minimum one
  Hindi-using visually-impaired or low-vision member"*) completes the 11b journeys, Panel-approved (Q-P1);
  (i) every register item (DL8) dispositioned; (j) re-run over every later Epic 11b surface; (k) the P0-2c
  synthesis (Story 0.10 Task 9) consumed — every finding in it that names an 11b surface has a disposition
  (`deferred-work.md` Story 0.10 item: *"Story 11b.8 … consumes Story 0.10 synthesis + accessibility-debt
  tracker as authoritative input"*) — ⏳ OPEN while the synthesis is a scaffold; (l) UX-DR70's **equivalence
  test** — a reduced-motion and a high-contrast / forced-colours user reach the same outcome on each 11b web
  page (AC7 (e)) and member surface (on device); (m) ⏳ OPEN — the admin 11b pages added to `a11y-axe` (UX-DR70
  *"axe-core on every page in CI"*), owner BigDev, trigger: the admin launcher committed as a harness.
  **Row 74 `notes`:** the UNOWNED register items (DL8) — UX-DR70's app-wide pre-launch audit has ⛔ no owning
  story beyond Epic 11b; recorded, ⛔ not a leg here.
- **⚠ `-568` and this row:** `-568` made a **story's own** TalkBack pass non-blocking, and in terms left
  UX-DR70's manual TalkBack-Hindi read untouched (*"the manual TalkBack-Hindi read is a PRE-LAUNCH audit gate;
  this entry does not move it, shorten it or satisfy it"*) and did ⛔ not schedule it. ⇒ leg (e) **is** that
  audit read and **is** a closure leg of Row 74; it does ⛔ not block this story's `done` (DL1). `-568` item 6:
  the device-pass task carries TalkBack as a SEPARATE, NON-BLOCKING line citing `-568` (Task 7.3). ⭐ Quote both
  halves wherever either is cited ([[feedback_panel_gate_read_ratified_verbatim]]).

**The human legs need a Panel answer — Q-P1 (template §0: a CONSENT BASIS for handling someone's data; a
ratified approval extended to a new study).** The ratified consent form covers *"signup flow + My Pool card +
Yogdaan Bahi prototype surfaces"*; these sessions show remembrance pages (synthetic names, but grief-adjacent
content) to member-class and VI participants. Task 2 **drafts** a routing note from the template (Hindi drafts
shown to BigDev first — [[user_bigdev_reads_hindi_member_copy]]), with a **draft** 11b consent form (Hindi +
English mirror) modelled on the P0-2c pair. The story does ⛔ not send it: BigDev sends it; only then is it
"shown to the Panel" ([[feedback_shown_to_panel_means_sent]]). Rows 73 (c)(d) and 74 (h) stay ⏳ OPEN until the
Panel rules AND the sessions run.

### DL8 — The routed-items register: EVERY item, a disposition at EVERY reference site ⭐

**Ruled (author):** the evidence file carries a register of every `deferred-work.md` item (and sprint-status /
story-file item) that names 11b.8, *"the accessibility audit"*, *"UX-DR70"* or *"the pre-launch audit"* as its
owner or trigger — the table in Dev Notes → *The register seed* is the start, ⛔ not the bound: re-grep at Task 0.
Each gets ONE disposition:

- **FIX-HERE** — a markup / attribute / layout / announcement-wiring defect on a **built 11b surface**, on any
  public page the axe job flags (DL3), or the 11a.6 noticeboard defects (below), that can be fixed without
  changing what is shown or to whom. Fixed with a failing-first test (AC9). ⚠ **FIX-HERE WITH COPY APPROVAL**
  when the fix needs new words (a non-empty `alt`, an `accessibilityValue.text`, RD6's row labels, RU11's
  message): BigDev approves English + Hindi (Hindi shown first — [[user_bigdev_reads_hindi_member_copy]]),
  i18n parity, a real-`t()` test leg ([[feedback_stub_must_call_not_transcribe]]); ⛔ no copy invented (`-420`
  Not covered: *"⛔ no copy invented"*). Without approval the item stays open with that reason.
- **ROW-LEG** — needs assistive technology, a device or a person (e.g. *"no screen reader heard …"*) on an
  **11b surface**. It becomes evidence owed under Row 74 (e)–(h); the item is ⛔ not closed.
- **RE-OWNED** — a FUNCTIONAL defect (⛔ not accessibility markup, ⛔ not a disclosure) on a built 11b surface
  whose trigger is 11b.8 (RD5, RD11, RD16, RD19, RT11, the 11b.2b `isError` item, DL6 (e)'s back link). A new
  `deferred-work.md` item with a named owner, or — only on BigDev's word — a bounded fix here.
- **RETURNED** — ⛔ not an 11b surface, and the item HAS another owner (e.g. V1 → Story 3.15a; the item itself
  says 11b.8 is ⛔ not its owner; field-worker items R13.3a-10/-11). The owner is restated, with the item's
  status as read at 11b.8; ⛔ never reassigned to this story.
- **UNOWNED — ESCALATED** — ⛔ not an 11b surface, and ⛔ no owning story or row is named (owner NONE YET /
  unhomed, or 11b.8 alone), whatever other triggers it lists (e.g. the
  helpline radiogroup, 6.39's role=alert/status lines, `WaCodeEntry.tsx`). Observe and escalate, ⛔ never
  plan ([[feedback_gap_analysis_observational]]): a dated line at every site, and the evidence file §7 +
  Row 74 `notes` record that UX-DR70's app-wide pre-launch audit has ⛔ no owning story beyond Epic 11b.
- **TRIGGER FIRED** — an item whose trigger is 11b.8 but which is ⛔ not an accessibility item
  (`CR-11b.2a-COMBINED-W3`, the RTBF device-cache residual, `-172`). A dated line: trigger (i) fired at 11b.8;
  what `-224` D6 closed (`gcTime: 0` on the member contributor surface); what stays open (the shared-device /
  sign-out half, the repo-wide posture — un-ruled); trigger (ii) restated as the counsel route. BigDev decides
  the shared-device half (Q5). It ⛔ never enters Row 74.
- **ROUTED** — the fix changes what a surface discloses (DL6 (d)) → a Panel question, recorded, ⛔ not built.

⭐ **The disposition is written at EVERY place the item is cited** (its `deferred-work.md` entry, the story
file it came from if that file carries an open line for it, sprint-status comments) as an **appended dated
line** — ⛔ never an in-place rewrite ([[feedback_supersede_never_reinterpret]]; footgun #14: an item closed at one
of three reference sites).

**The 11a.6 noticeboard defects** are **FIX-HERE**. The routing, verbatim: `deferred-work.md` 11a.5 CR item 5
— *"Trigger: an accessibility audit pass over the mobile app's newer screens."*; the 11a.6 (d) block — *"⇒
Disposition: NOT ADDRESSED … ⭐ The audit pass that picks this up should start there."*; checklist family 13 —
*"revisit mechanization at 11b.8"*. 11b.8 IS that audit pass. `PanchayatNoticeboard.tsx` carries **three**
13 (a) hits and **one** 13 (b) hit at `c08077c6` (records cite `:167-176` / `:201-203` — stale; re-locate by
content):

| Site (`c08077c6`) | Defect | Fix |
|---|---|---|
| `:268-277` — the Masthead seal `<View … accessibilityLabel={t('seal_a11y')}>` | 13 (a) | `accessible={true}` (`PinnedItem.tsx:107`'s worked example) |
| `:304` — `PinnedSkeleton` `<YStack accessibilityLabel={label} accessibilityRole="progressbar">` | 13 (a) AND 13 (b) | `accessible={true}` + `accessibilityValue={{ text: … }}` — the load is INDETERMINATE: ⛔ never an invented `now`. A new `text` copy key ⇒ FIX-HERE WITH COPY APPROVAL. Changing the role instead is a design choice — record it |
| `:235` — `<YStack accessibilityRole="list" accessibilityLabel={t('pinned_list_a11y')}>` | 13 (a) | ⛔ NEVER `accessible={true}` — it wraps the `PinnedItem` rows and their dismiss `Button`s, and grouping would hide them from focus (why `PinnedItem.tsx` keeps its Button outside the group). Drop the container label and name the list on its section heading (the `MemberDriveDetail` bank-heading idiom), or record a new owned item |

⚠ No in-repo `accessibilityValue` example exists (0 hits in `apps/mobile/app` and `components`); `PinnedItem.tsx`
covers 13 (a) only. React Native's `accessibilityValue` takes `{ min, max, now, text }`. The noticeboard is in
the AC4 scan (DL3), so each fix has a failing-first test. Dispositions are appended at BOTH `deferred-work.md`
sites and in the checklist's family-13 text (footgun #14).

### DL9 — The governance record ⭐

Task 1 writes ONE author-commit entry (`-615` or the re-checked next id) recording DL1–DL8, Rows 73/74, the
AI-11a-3 revisit outcome (DL3), the admin reading (DL2: NFR-20's carve-out read in its own words — trustee-only
screens only), the observations (PREFLIGHT 2's Row 5 stale cites — the whole class; PREFLIGHT 3's missing
device file; PREFLIGHT 11's spacing commit without the test; PREFLIGHT 12's fired W3 trigger), and *"Q-P1
drafted, ⛔ not sent"*. It commits FIRST, on the story branch, before any code
([[feedback_governance_commits_precede_implementation]]): `governance: Story 11b.8 gates — Rows 73/74,
axe CI gate, measurement profile (Decision 2026-12-NN-NNN)`.

## Acceptance Criteria

### AC0 — Governance before code
The Task 1 entry, Rows 73 and 74 and the drafted routing note + draft consent pair are committed **before** any
code or test file, in a `governance:` commit on `story/11b-8-real-data-test-gate-accessibility-audit-gate`.
The entry id and row numbers were re-checked on every branch, worktree and remote-tracking branch at commit time.

### AC1 — The evidence file
`_bmad-output/research/epic-11b-validation-gates.md` exists with: §1 header + gate statements (verbatim UX-DR69,
UX-DR70, NFR-20, NFR-22, the epic AC, the UX spec § *Testing Strategy → Accessibility Audit* operator-surface
text, the UX spec § *Real Data Test* incl. its 10-second guidance, and DL4's ratified performance texts); §2
the measurement profile (DL4) with *"emulated stand-in, ⛔ not the canonical device"*, the departure from
*"3G throttled"*, the unthrottled SSR → API hop and the fake-KMS boot in terms; §3 the surfaces and postures
(DL2, incl. the admin trustee-only table); §4 the scenarios (DL6); §5 Real Data Test results (versioned
records + the DL4 verdict beside each); §6 accessibility audit results per leg, each state marked real or
simulated; §7 the register (DL8) with its count reconciliation; §8 human legs (⏳ OPEN, owners, Q-P1 status);
§9 the AI-11a-3 revisit outcome; §10 verdict per row — leg states ONLY from DL1's four; §11 observations
(PREFLIGHT 2, 3, 11, 12; Verified unreachable at launch; the 10k/50k contract open). Evidence artefacts
(screenshots, JSON records, axe output, recordings) live under
`_bmad-output/research/epic-11b-validation-gates-evidence/`.

### AC2 — The axe CI job
- `.github/workflows/ci.yml` gains job `a11y-axe` (`timeout-minutes`; Postgres service + `pnpm db:migrate`;
  `playwright install --with-deps chromium`; build `@twt/public`; run the Playwright spec, which starts the stub
  API + built server(s) in `beforeAll`, scans the DB-backed routes' EMPTY states, then seeds (`pnpm seed:tc` +
  `seed-db.ts`) from inside the run, then scans the populated states). The DB-backed boot uses a fresh random
  `PUBLIC_PARIWAR_ID` per run (`seed:tc` honours it), so the empty states hold on any database. `scripts/ci-local.sh` mirrors it in its DATABASE_URL
  section (advisory since ADR-0047; seeds idempotent — it shares the `:5433` database; annotate any divergence
  at its line, and correct its stale header job counts).
- It scans every rendered matrix route × every state that route's render branches produce (DL3) × both
  viewports, with DL3's tags; each case first asserts it reached its state through shipped markup (⛔ no test
  ids); `/` asserts its 302 and is ⛔ not scanned.
- **Proven RED by mutation** (and recorded as such only for the legs actually mutated —
  [[feedback_say_proven_red_only_for_legs_actually_mutated]]): (i) remove an `alt` / `aria-label` the page
  needs → red; (ii) add a rendered matrix route with no scan case → red; (iii) add an exemption matching no
  violation → red; (iv) an exemption without a well-formed `deferredWorkId` → red.
- Green at the tip on GitHub CI — all 44 jobs, the friction-budget job included (DL3's disposition block) —
  ⛔ not only locally.

### AC3 — Exemptions are owned, pinned and stale-checked
`axe-exemptions.json` is empty at the start; every entry added carries `viewport` and a well-formed,
story-qualified `deferred-work.md` item id that exists in that file when the entry is written; staleness is computed over the
whole run (`retries: 0`) and a stale entry fails the job; the evidence file lists every exemption with its owner.

### AC4 — 11b mobile family 13 (a)(b) mechanized
The walker lives in a shared module and the memorial scan is unchanged in behaviour; the sibling
`family13-11b-scan.test.ts` applies ONLY 13 (a) and 13 (b) (DL3's definition, `role` / `aria-value*` forms
included) over DL3's file list incl. `components/panchayat` and the three route files, with its own vacuity
floors; green after the noticeboard fixes; proven RED by (i) removing an `accessible={true}` from a labelled
container in an 11b file (e.g. `MemberDriveList.tsx`, `MemberDriveDetail.tsx`, `PoolContributorList.tsx`) and
(ii) a planted `progressbar` without a value. The scan's header names what it does ⛔ not check (13 (c),
13 (d), the memorial live-region rule, app-wide files).

### AC5 — The Real Data Test harness and its run
- An env-gated seeder (`apps/api/tests/real-data-test/*.test.ts`, `describe.skipIf(process.env.REAL_DATA_TEST
  !== '1')`) builds DL5's world — two Pariwars, two boots, the manifest — through the real writers where they
  exist, and states where it inserts raw events instead.
- A Playwright harness applies DL4's profile, runs 5 cold runs per page per viewport per posture over every
  page of `/sahyog` plus each filter (sections are seen within pages — there is ⛔ no section parameter) and
  every contributor page of `/sahyog-vivran/[driveToken]` (7 at the default 50), writes `measured-validation`
  records as DL4 fills them, and evaluates DL4 rules 1–3 against the manifest; the rate ceilings used are
  recorded.
- The run is executed **by the dev agent** and its records are committed under the evidence folder. Results
  are recorded as they came out: a breach is **RUN — FAILED** with an owner — ⛔ never re-run until green without a fix.
- The harness is ⛔ not part of per-PR CI.

### AC6 — The scenarios, run for reachability
For S1–S6 the harness proves each target record is **reachable** (the right row present, the filters that
separate S1/S2 work, S5's browser Back keeps the filters). S4's result is recorded per DL6 (d) and S5's
in-page link per DL6 (e). The **behavioural** half of S1–S6 is Row 73 (c), ⏳ OPEN.

### AC7 — Web audit legs the agent can run
For each public 11b page (both postures) and each admin 11b route (DL2's list — memorial reviews, memorial
take-downs incl. kinship removal, `/reconciliation-review`'s totals strip, `/drive-target`,
`/nominee-bank-masking`): (a) a keyboard-only walk (Tab / Shift-Tab / Enter / Space / Escape) reaching every
interactive element with a visible focus indicator, recorded as the ordered focus list; (b) a landmark + heading
outline (`locator.ariaSnapshot()` of `body`) checked for one `main`, a `navigation` where there is navigation,
headings in order, no region downgraded by `role="group"`; (c) screenshots at 150% zoom (viewport ÷ 1.5,
DPR × 1.5) and under `Emulation.setEmulatedVisionDeficiency` `deuteranopia` and `protanopia`, with a DOM check
that every status shown by colour also carries text (UX-DR67 *"status always paired with text label"*); (d) the
admin routes axe-scanned once (DL3); (e) UX-DR70's **equivalence test** on the public 11b pages —
`page.emulateMedia({ reducedMotion: 'reduce' })` and `({ forcedColors: 'active' })` reach the same content
and the same completed journey as the default. Every defect found → its DL8 disposition (a FIX-HERE fix per
AC9, or a new owned `deferred-work.md` item); an admin defect holds Row 74 open unless the screen is
trustee-only (DL2).

### AC8 — Member-app device legs
On the Android emulator (run it yourself — [[feedback_run_emulator_pass_without_asking]]) at 360dp —
`adb shell wm density 480` on the `Pixel_9` AVD (1080 px ÷ 3), `wm density reset` after — with DL5's world
served by the local API (`EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`, or `adb reverse tcp:3000 tcp:3000`),
one sign-in per role (the live-pool member; the memorial member — `pm clear` between), for each Tier-1 11b
member surface: the 300+ drive list scrolled to its end and the 300+ contributor list scrolled to its end with
frame data recorded (`adb shell dumpsys gfxinfo org.teacherswelfaretrust.p0prototype` — recorded as
EMULATOR-ONLY, ⛔ never a frame-rate verdict); `font_scale` 2.0 (reset to 1.0 before `adb emu kill`); the app
language Hindi (the in-app default for a member who never chose — the device locale is irrelevant, 6.35) and
English via the in-app switch; network shaped at runtime with `adb emu network speed|delay` (outages via
`svc wifi/data disable`), recorded as used. Each state is recorded as real or simulated. If the emulator cannot
be brought up, record *"NOT RUN"* and why.
**TalkBack-Hindi read (a separate, NON-BLOCKING line — `-568` item 6):** run per surface and recorded as what
the screen reader SAID and its focus ORDER (`-568` item 1's evidence kinds). It is evidence toward Row 74 (e),
which stays ⏳ OPEN unless BigDev accepts the emulator for that leg by name (ask with a short checklist on the
live screen — [[user_bigdev_emulator_counts_as_device]]). It does ⛔ not block this story's `done`.

### AC9 — FIX-HERE defects fixed, each with a test
Every FIX-HERE item is fixed and each fix has a test that fails without it (source scan, render test or the
axe job). ⛔ No fix changes what a surface shows or to whom (Policy meaning). The fixes touch only markup,
attributes, CSS layout and announcement wiring (`lib/announce.ts` on mobile; ⛔ never a raw
`AccessibilityInfo.announceForAccessibility` — the ESLint rule forbids it). A fix needing new words lands
only with BigDev's approval of the English + Hindi, i18n parity and a real-`t()` test leg; without it the item
stays open with that reason.

### AC10 — The register is complete and written at every reference site
Rows 73/74 carry a dated line per leg this story produced evidence for, in DL1's four states (Task 9.4). Every
item found by Task 0's re-grep (docs AND code) is in §7 with one of DL8's seven dispositions; each
disposition is appended as a dated line at every place the item is cited — `deferred-work.md`, story files,
sprint-status comments, code comments (Dev Notes → *The register seed*, code sites). A count reconciles:
items found = items dispositioned.

### AC11 — Later surfaces are told
The dated-note area under `epics.md` Story 11b.5 (where `11b-5c` is named — there is ⛔ no 11b.5c block), the
Story 11b.6 block, both stories' sprint-status rows' comments, and roster Row 41 `family-memorial-authorship-live` (its leg (r)
waits on `11b-5c`) carry a
dated pointer: *"before this surface goes live: re-run Rows 73 (f) and 74 (j) — the harness, the axe scan (add
the route to the matrix with `renders: true` ⇒ the job demands a case), the keyboard / zoom / colour /
equivalence legs and the AT legs."*

### AC12 — The forbidden shapes stay absent
- ⛔ No real member, contributor or nominee data in any fixture, screenshot, recording or record.
- ⛔ No `SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID` clause row and no memorial switch flip outside a test database /
  stub ([[feedback_record_unattested_no_backfill]]).
- ⛔ No new field on any public or member wire shape; ⛔ no new feature flag.
- ⛔ No use of the words *passed / closed / met / validated* for a leg without evidence, anywhere this story writes.
- ⛔ No routing note marked sent that BigDev did not send.

## Tasks / Subtasks

- [x] **Task 0 — Re-baseline (AC0, AC10)**
  - [x] 0.1 `git fetch origin`; `git diff c08077c6..origin/main --stat -- packages apps scripts .github docs/launch-gate-inventory`; note anything touching the surfaces in DL2 or the files DL3 / DL5 cite.
  - [x] 0.2 Highest decision id and highest roster row on EVERY local branch, worktree and `origin/*` (`git show <ref>:.decision-log.md`, `…:docs/launch-gate-inventory/inventory-roster.md`).
  - [x] 0.3 Re-grep the register: `grep -n "11b\.8\|11b-8\|accessibility audit\|UX-DR70\|pre-launch audit" _bmad-output/implementation-artifacts/deferred-work.md _bmad-output/implementation-artifacts/sprint-status.yaml _bmad-output/implementation-artifacts/*.md`; grep the CODE for `11b.8` / `11b-8` across `packages apps scripts .github` too (footgun #9) — at `c08077c6` `git grep "11b\.8\|11b-8"` finds three files (`apps/mobile/app/(claim)/consent.tsx:86`, `[driveToken].astro:508`, `sahyog-drive-link-a11y.test.ts:6,9`); the fourth code site (`sahyog-vivran-a11y.test.ts:16-17`) names no story — reach it with `grep -rin "NO a11y CI gate" apps/public`. An unescaped dot adds false positives (`packages/domain/src/index.ts`, `pool-spawn-saga.spec.ts`, `assign.test.ts`). Add the 11a.6 noticeboard items by their trigger text (they name the audit pass, ⛔ not 11b.8 by name).
  - [x] 0.4 Re-read `-568`, `-026`, `-170`, `-171`, `-172`, `-224`, `-420` whole; grep newer entries for any ruling on UX-DR69/70 since `c08077c6` ([[feedback_check_later_rulings_before_calling_unruled]]).
- [x] **Task 1 — Governance (AC0; DL7, DL9)**
  - [x] 1.1 Decision entry (author-commit) at the top of `.decision-log.md`: DL1–DL8, Rows 73/74, the AI-11a-3 revisit outcome, the admin reading (DL2), the four observations (PREFLIGHT 2, 3, 11, 12), *"Q-P1 drafted, ⛔ not sent"*.
  - [x] 1.2 Append Rows 73 and 74 (DL7's shape, fields, legs and `notes` — the four phase texts, the spacing observation, the Row 5 stale-cite class, the Yogdaan Bahi half, the 10k/50k contract, the UNOWNED register items).
  - [x] 1.3 Commit `governance:` (with Task 2's drafts) before any code.
- [x] **Task 2 — Q-P1 drafts (DL7)**
  - [x] 2.1 `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-NN-11b-8-participant-sessions.md` from the TEMPLATE, in its order: the question in plain words (may we run sessions showing the Sahyog and memorial pages, with made-up names, to member-class and VI participants, under this consent form?), THE ONE FACT (the ratified consent form names only signup / My Pool / Yogdaan Bahi), options with an honest cost each (approve as drafted · approve with changes · decline — the participant legs then stay open and the pages cannot go live), evidence last.
  - [x] 2.2 Draft consent pair `_bmad-output/research/epic-11b-validation-gates-protocol/informed-consent-11b-{hindi,english}.md`, modelled on P0-2c's (same retention, withdrawal, recording choices, trustee contact), purpose naming the 11b surfaces and *"names on screen are made up"*.
  - [x] 2.3 Show BigDev the Hindi drafts; ⛔ nothing is sent.
  - [x] 2.4 Only if BigDev asks for the wider admin carve-out (Q2): draft Q-P2 the same way; ⛔ never by default.
- [x] **Task 3 — The axe CI job (AC2, AC3; DL3)**
  - [x] 3.1 Add `@axe-core/playwright` (4.14.1 current on 2026-12-19; peer `playwright-core`) and `@playwright/test` 1.60.0 (already in the lockfile, today only via `apps/mobile`) to `apps/public` devDependencies. Locally: `pnpm --filter @twt/public exec playwright install chromium` once (1.60 needs revision 1223; the cached 1208 is an older Playwright's).
  - [x] 3.2 `apps/public/playwright.a11y.config.ts` (`testDir: 'tests/a11y'`, `workers: 1`, `fullyParallel: false`, `retries: 0`; ⛔ no `console` — it sits outside the console carve-outs); `apps/public/tests/a11y/stub-api.ts` (started in the spec's `beforeAll`; API-backed routes only; states per DL3; honour `page`/`limit`, default Vivran to 50; serve JPEG bytes for the memorial photo; bodies typed from `@twt/contracts`); `apps/public/tests/a11y/seed-db.ts` (DL3's DB-backed seeds via `@twt/domain` exports); `apps/public/tests/a11y/routes.ts` (cases from `parsePublicVsPrivateMatrix` filtered to `renders === true`; the derived-route check; `/` as a redirect case); `apps/public/tests/a11y/axe.pw.ts` (one loop over every case, whole-run staleness inside that test); `axe-exemptions.json` (empty).
  - [x] 3.3 `pnpm --filter @twt/public test:a11y` script. Playwright files are named `*.pw.ts` with `testMatch: /\.pw\.ts$/` — `apps/public/vitest.config.ts` includes only `tests/**/*.test.ts` and `tests/integration/**/*.spec.ts`, so `*.pw.ts` stays out of `vitest run` (⛔ never name one `*.test.ts`). ⚠ `testDir` keeps `test:a11y` from collecting the Real Data harness (Task 5.3 has its own config). ⚠ `apps/public/tsconfig.json` includes `tests/**/*`, so `astro check` (the `typecheck` script) typechecks them.
  - [x] 3.4 Before writing the stub: re-trace each route's data sources and render branches at the tip (DL3's lists are the `c08077c6` reading). Each case asserts its state through shipped markup before axe runs (⛔ no test ids — DL3).
  - [x] 3.5 `ci.yml` job + `ci-local.sh` mirror; prove RED per AC2 (record which mutants you ran).
- [x] **Task 4 — 11b mobile family-13 scan (AC4; DL3)**
  - [x] 4.1 Move the walker to `apps/mobile/tests/unit/_a11y-walker.ts`; repoint `memorial-a11y-scan.test.ts` behaviour-neutral (its suite unchanged, run it before and after).
  - [x] 4.2 `apps/mobile/tests/unit/family13-11b-scan.test.ts` — 13 (a) + 13 (b) only, DL3's file list incl. `components/panchayat` and the three route files, own floors, a planted (b) case.
  - [x] 4.3 Prove RED per AC4.
- [x] **Task 5 — Real Data Test world + harness (AC5, AC6; DL4–DL6)**
  - [x] 5.1 Extract `seedDrives` / `setMode` / `setPublicationEnabled` from `sahyog-drive.spec.ts` into a shared fixture beside it (the `memorial/_fixture.ts` shape), taking `pariwarId`, a per-drive `closedAt` (posting back-dated before it), a per-cycle `poolIndex` and a nominee holder name; repoint the spec behaviour-neutral (its suite unchanged).
  - [x] 5.2 Seeder `apps/api/tests/real-data-test/real-data-world.test.ts` (`describe.skipIf(process.env.REAL_DATA_TEST !== '1')`) building DL5's world — two Pariwars, the live 320-contributor drive with real member + KYC rows, the two device members, the memorial world — writing the manifest, booting the API per posture (`MEMORIAL_AUTHORSHIP_ENABLED` per DL5, asserted), and `listen`ing for the browser run with the done-file handshake of DL5, one posture per invocation (ask BigDev for a `db:migrate` permission rule first if the classifier refuses it).
  - [x] 5.3 Harness `apps/public/tests/real-data-test/real-data.pw.ts` under its own `apps/public/playwright.real-data.config.ts` (`testDir: 'tests/real-data-test'`) and script (Playwright, CDP throttle, DL4 rules against the manifest; records via `@twt/measured-validation` — add it to `apps/public` devDependencies and deep-import `src/evidence.ts` + `src/provenance.ts`, since the index re-exports `replay.ts`, which loads `@twt/domain` at runtime; it has ⛔ no `exports` field at `c08077c6`, so deep imports resolve).
  - [x] 5.4 Run it, both postures, both viewports; commit the records to the evidence folder; write §5 and the S1–S6 reachability results (§4/§5) with DL4's verdict beside each record.
- [x] **Task 6 — Web audit legs (AC7)**
  - [x] 6.1 Keyboard walk, landmark/heading outline, 150% zoom, two vision deficiencies, the equivalence test — public 11b pages, both postures.
  - [x] 6.2 Admin 11b routes (DL2's list): same legs + one axe scan. Admin via the launcher recipe (`FakeWebAuthnProvider`, an `app.inject` passkey sign-in capturing `twt_admin_sid`, `app.listen` — [[project_admin_browser_pass_launcher]]; memory-only, ⛔ never committed) and Playwright `context.addCookies` with the captured sid; `pnpm --filter @twt/admin dev` (its `vite.config` pins port 3001 with an `/api` proxy). Step-up for take-down / kinship lapses after about 10 minutes — re-read the code through the launcher.
  - [x] 6.3 Record each leg in §6 (real or simulated per state); every defect → its DL8 disposition; an admin defect is marked blocking or carved out per DL2's table.
- [x] **Task 7 — Member-app device legs (AC8)**
  - [x] 7.1 Prepare: `pnpm install` in the worktree; copy main's git-ignored `apps/mobile/.env` and `apps/api/.env`; `adb install -r -d …/app-debug.apk` (the AVD does not keep it between boots; JS-only fixes need no Gradle rebuild); sign in with the dev OTP (`"devCode"` in the API stdout). ⚠ Never restart the API mid-pass — tokens are per process.
  - [x] 7.2 The AC8 legs per Tier-1 11b surface, one sign-in per role; record each state real or simulated.
  - [x] 7.3 **TalkBack-Hindi read — a SEPARATE, NON-BLOCKING line (`-568` items 1 and 6):** needs Google TTS Hindi voice data on the AVD (may need a download). Capture speech with TTS off (`pm disable-user com.google.android.tts`), TalkBack on, `KEYCODE_TAB` to walk focus, `logcat SpeechControllerImpl`; ⛔ never `uiautomator dump` while TalkBack is on (it switches TalkBack off). A speech-ON listen needs BigDev's ears. ⚠ Home renders `ActiveContributionCard` (13 (a)+(b) at `:257`) before `SahyogVivranEntry` — record what TalkBack says there under RETURNED.
  - [x] 7.4 Set the emulator on one surface with a short checklist and ASK BigDev whether the emulator counts for Row 74 (e); record their words verbatim.
- [x] **Task 8 — FIX-HERE fixes (AC9; DL8)**
  - [x] 8.1 The FIX-HERE rows of Dev Notes → *The register seed* + whatever Tasks 3–7 found. ⚠ Except the RD6 and RD16 FOCUS halves: built, REVERTED at the device pass (`e142b2ce`), re-owned as `11b.8-D4` (code review 2026-12-19 — the tick said "all").
  - [x] 8.2 The three noticeboard sites (DL8's table) — `:235` is ⛔ never `accessible={true}`.
  - [x] 8.3 Each with a failing-first test; copy-needing fixes only after BigDev's approval (Hindi shown first).
- [x] **Task 9 — Records (AC1, AC10, AC11)**
  - [x] 9.1 Finish the evidence file §1–§11.
  - [x] 9.2 Register dispositions appended at every reference site (docs AND code comments, AC10); reconcile the count.
  - [x] 9.3 AC11's pointers (11b.5 dated-note area, 11b.6 block, both sprint rows' comments, Row 41).
  - [x] 9.4 Row 73/74 dated lines for every leg this story produced evidence for (MET / RUN — FAILED / NOT RUN — ⛔ never "closed").
  - [x] 9.5 New `deferred-work.md` items: the admin CI axe job; brand-colour contrast (DL3); every RE-OWNED item; every new defect from Tasks 3–7 not fixed here.
  - [x] 9.6 `friction-budget.md`: append `**Story 11b.8 disposition (…)**` (11b.7's block is the shape), or a row if a fix adds a step a visitor pays; re-check the page-weight ceilings if any CSS changed.
  - [x] 9.7 Prepend a sprint-status ledger line (safe-prepend recipe — [[project_sprint_status_safe_prepend]]); row → `review`.
- [x] **Task 10 — Gates (AC2, AC12)**
  - [x] 10.1 `pnpm -r typecheck`, `pnpm -r lint`, `pnpm -r test` (apps/public, apps/mobile, apps/admin at least); the microcopy gate — `scope.code_globs` covers `apps/admin/src/**` (code, comments, test ids: "receipt" / "report" / "invoice" / "passbook", the six tone regexes, FM-14 colour literals — use tokens) and every `app/(memorial)/*.tsx` + `components/memorial-authorship/*` file; any new key in `memorial.json` / `member-drive-*.json` / `sahyog-*.json` is scanned with the full register ([[project_microcopy_gate_scans_admin_code]]); i18n parity if any copy key is added.
  - [x] 10.2 AC12 sweep: grep everything this story writes (evidence file, rows, entry, routing note, consent drafts, ledger) for *passed / closed / met / validated* used of a leg without recorded evidence; check every fixture, screenshot and record for real data; confirm ⛔ no clause row, ⛔ no switch flip and ⛔ no new flag outside a test database.
  - [x] 10.3 Push; GitHub CI 44/44 at the tip (judge by CI — [[project_code_escrow_mirror_red_on_every_push]]).

## Dev Notes

### The surfaces (at `c08077c6`) — the ONE table for paging, gates and fields

| Surface | Path | Paging | Gating today | Fields shown (DL6) |
|---|---|---|---|---|
| `/sahyog` | `apps/public/src/pages/sahyog.astro`; `src/lib/sahyog-render.ts`, `sahyog.server.ts` | offset; 25 default / 50 cap / 200-page horizon; out-of-range and unknown params **rejected** (400), ⛔ not clamped (`src/lib/pagination.ts`); ⛔ no section parameter (`splitSections` partitions each page; order live first, then `closedAt DESC`, `poolId DESC`) | per-Pariwar kill switch (`resolveDirectoryPublicationEnabled`, default true; off ⇒ same shape as empty); 11b.9 fail-closed deceased names; `public, max-age=60, s-maxage=300`; API outage ⇒ 503 + `Retry-After: 60` + `no-store`; an API 4xx ⇒ the rejection view | section headings *Live drives / Closed drives / Verified drives* (⛔ no per-row stage word); deceased name (unnamed in posture i); **nominee account-holder name (both postures — no clause gate)**; district; pool letter code; canonical identifier; confirmed count; the index-line sentence (nominee + deceased + district); outcome framing; live rows: meter / participation line, no closed date; closed rows: closed date |
| `/sahyog-vivran/[driveToken]` | `…/pages/sahyog-vivran/[driveToken].astro`; `src/lib/sahyog-vivran-{render,paging,message-block}.ts`, `.server.ts` | contributors: **default = cap 50** (the page forwards `limit` only if the visitor gave one), 200 horizon; out-of-range ⇒ **404**; unknown params ignored | same kill switch (off ⇒ 404); same fail-closed deceased name; back link is a bare `/sahyog` (`:473`) | contributor row: `name` only (`PublicSahyogVivranContributor` — FULL NAME per `-174`, or the unnamed label when there is no KYC row, a decrypt failure, the erasure sentinel or an empty resolved name) |
| Family memorial (inside Vivran) | `src/components/{FamilyMemorial,PortraitFrame,KinshipLattice}.astro`; photo route `[driveToken]/memorial-photo.ts` | — | `MEMORIAL_AUTHORSHIP_ENABLED=1` (API, **off** by default in production, **on** in the test suite) + approved version, no take-down, no erasure; ⛔ not clause-gated | from `drive.familyMemorial` in the API body |
| Member drive list | `apps/mobile/app/(tabs)/sahyog.tsx` → `components/drive-list/MemberDriveList.tsx` | FlashList + infinite query, 20 / cap 50 | session; target figure only if revealed (11b.13) | the 11b.15 fields |
| Member drive detail | `app/(contribution)/drive/[driveToken].tsx` → `components/drive-detail/MemberDriveDetail.tsx` | — | session, own Pariwar | the 11b.17 fields |
| Member contributor list | `app/(contribution)/contributors.tsx` → `components/contributor-list/PoolContributorList.tsx` | **unpaginated**, 60 s poll | `resolveMemberLivePool`: an `active` member assigned to a pool whose alert is `live` with a committed freeze; else fail-soft `{ assigned: false }` and the screen suppresses itself | the 11b.21 name form |
| Vivran entry | `components/sahyog-vivran/SahyogVivranEntry.tsx` (home, after `ActiveContributionCard`) | — | — | — |
| Memorial authorship | `app/(memorial)/*`, `components/memorial-authorship/*` | — | same server switch | — |
| Admin | `apps/admin/src/modules/{memorial-review,memorial-takedown,sahyog-totals,drive-target,nominee-bank-masking}` (routes: DL2) | memorial review 50 / 200, offset ≤ 10000 | permissions per module (DL2's table); take-down / kinship need step-up | — |

⚠ ⛔ Do not mistake `(tabs)/shradhanjali.tsx` (a P0-5 prototype on `components/shradhanjali/sample-data.ts`) for an 11b surface.

### The register seed (re-grep at Task 0 — this is the start, ⛔ not the bound)

⚠ Bare ids (`RD5`, `RD6`, `W1` …) repeat across story sections of `deferred-work.md` — re-locate each item by its
quoted text at Task 0 and cite it STORY-QUALIFIED everywhere this story writes it.

| Item (as named in its source) | Where cited | Disposition | Note |
|---|---|---|---|
| `role="group"` downgrading a region landmark — `[driveToken].astro` | deferred-work | FIX-HERE | |
| page-wide inert classes — `[driveToken].astro`; 11b.12's focus ring (same `-420` line) | deferred-work; `-420` Not covered | FIX-HERE | dispose at every site |
| decorative empty `alt` (13 (d)) | deferred-work ×2; `-420` Not covered | FIX-HERE WITH COPY APPROVAL | `-420`: *"⛔ no copy invented"* |
| 200-character holder name overflowing on a phone (code review of `11b-20`, the message-block table) | deferred-work | FIX-HERE | also DL4 rule 2 |
| Astro grouping attributes asserted by no test (family 13, AI-11a-3) | deferred-work; `sahyog-drive-link-a11y.test.ts:6-10` (*"11b.8 still owes the general family-13 Astro sweep"*) | FIX-HERE | say at the code site which part axe covers |
| 11b.2b AC7 scans missing two render sites | deferred-work | FIX-HERE | |
| RD6 — row controls share one label; the unfinished-row line neither names nor focuses the row; 14 radios with no `radiogroup`; a tautological test mock | deferred-work | FIX-HERE WITH COPY APPROVAL | its text: *"Any fix needs new accessibility copy (BigDev approval)"* |
| RD18 family-screen changes not announced (13 (d), mobile) | deferred-work | FIX-HERE (announcement wiring) | `announce()` only; Android double-speak trap (below) |
| RW1 *"Try again"* outcome not announced | deferred-work | FIX-HERE (announcement wiring) | |
| RR18 focus falling to the body | deferred-work | FIX-HERE | |
| RD16 — *"the limit-line announcement does not manage focus when the focused 'Add someone' button is removed at 20 rows"* | deferred-work | FIX-HERE | the focus half; its observability / test leftovers are RE-OWNED (below) |
| RU11 step-up prompt vanishing without a message (admin) | deferred-work | FIX-HERE WITH COPY APPROVAL | admin `src` ⇒ microcopy gate |
| `PanchayatNoticeboard.tsx` — three 13 (a), one 13 (b) | deferred-work 11a.5 CR item 5 + 11a.6 (d); checklist family 13 | FIX-HERE | DL8's table |
| `CR-11b.2a-2P-W2` (`-170`) — bounded-decrypt shape for an AST gate | deferred-work; `-170` | FIX-HERE (a mechanization DL3 names) or RE-OWNED with the reason | DL3's revisit record |
| 11b.7's loading / initial-offline / refetch-complete announcement gaps; 13 (d) on iOS for the aggregate strip | ledger 2026-12-19i; deferred-work | ROW-LEG + a cadence question for BigDev (Q6) | *"would have to answer the cadence question anyway"* |
| 11b.2b *"no React Native mount harness"* re-trigger | deferred-work | ROW-LEG | |
| V4 — the memorial call site (`useMemorialAnnounce`) | deferred-work | ROW-LEG | the rest of V4 → UNOWNED |
| RD5 (family screen discards up to 20 typed names with no confirmation), RD11, RD16 (its observability / test leftovers), RD19 (RTL first name reverses the list — the fix changes wire bytes), RT11 (*"Story 11b.8's operator-console pass"*) | deferred-work | RE-OWNED | functional, ⛔ not a11y markup |
| 11b.2b *"A first-fetch error renders the absence copy — `isError` is never consumed"* (re-trigger: *"11b.8's real-data gate"*) | deferred-work | RE-OWNED | still live: `PoolContributorList.tsx:86` reads only `{ data, isLoading }`; AC8's shaped network will likely hit it |
| DL6 (e) — the Vivran back link drops filters and `?lang=hi` | this story | RE-OWNED (if the run shows it) | |
| 6.39 claim-closure `role=alert/status` lines no screen reader heard (*"Trigger: the admin accessibility audit (11b.8)"*) | deferred-work | UNOWNED — ESCALATED | ⛔ not an 11b surface |
| 6.38 D8 (the helpline "held" line) and D5 (`cannot-file`; native VoiceOver/TalkBack of 6.38's announcements) | deferred-work | UNOWNED — ESCALATED | |
| 6.33 `QuestionnaireVersionsPage` `role=status` | deferred-work | UNOWNED — ESCALATED | |
| admin radiogroup without arrow keys — `apps/admin/src/modules/helpline-claims/HelplinePeerRequests.tsx` | deferred-work | UNOWNED — ESCALATED | trigger also names *"the admin's first shared radio component"* |
| *"AC 8 — `WaCodeEntry.tsx`: NOT REACHED"* (*"Owner: NONE YET"*) | deferred-work | UNOWNED — ESCALATED | |
| V4's remainder (*"Owner of the remainder: NONE YET"*), minus the memorial call site and the noticeboard | deferred-work | UNOWNED — ESCALATED | |
| 3.13a-R2-W1 (*"Owner: BigDev. Trigger: the Android / TalkBack pass (3.13a AC9, Row 57 (b)) … and Epic 11b.8's accessibility audit"*) | deferred-work | RETURNED → Row 57 (b) / BigDev | app-wide 13 (a) |
| `contact.tsx`'s live region | deferred-work | UNOWNED — ESCALATED | |
| V1 (signup wizard — the item says 11b.8 is ⛔ not its owner) | deferred-work | RETURNED → Story 3.15a | |
| R13.3a-10 / -11 (field-worker app) | deferred-work | RETURNED → their owner | |
| Z2 / Y1 / Y2 announcement families outside 11b; W3 / W9 (app-wide 13 (a), Spinner ×13); the `(fee)` screen; 12.4-W2 / -W4 (offers shelf) | deferred-work | RETURNED → each item's stated owner; an item with ⛔ no owner → UNOWNED | |
| app-wide 13 (b): `ActiveContributionCard.tsx:257` (also 13 (a)), `BankStatementUpload.tsx:214`, `SelfVerifySurface.tsx:233` | found at validation | RETURNED → Epic 8 / 9.12 owners (new `deferred-work.md` item if none) | |
| `CR-11b.2a-AC8-TONE` (*"⛔ 11b.8 does not own this item"*; *"do not let this slip past it unreviewed"*) | deferred-work | RETURNED — with its status as read at 11b.8 (open, un-attested) | |
| `CR-11b.2a-COMBINED-W3` — the RTBF device-cache residual (`-172`) | deferred-work; `-172` | TRIGGER FIRED | DL8; Q5; ⛔ never Row 74 |
| S4's outcome (DL6 (d)) | this story | ROUTED (Panel) if the run shows it | |

**Code sites (AC10 — appended dated lines, ⛔ never rewritten; three found by `git grep "11b\.8\|11b-8"`, the fourth by `grep -rin "NO a11y CI gate"`):** `apps/public/tests/sahyog-vivran-a11y.test.ts:16-17` and
`apps/public/src/pages/sahyog-vivran/[driveToken].astro:506-508` (*"⛔ NO a11y CI gate is minted here … (C-2: 19 gates
in `scripts/`, ⛔ none a11y)"*); `apps/public/tests/sahyog-drive-link-a11y.test.ts:6-10`; `apps/mobile/app/(claim)/consent.tsx:86`
(*"un-mechanized BY RULING (BigDev 2026-08-23, revisit at 11b.8)"* — the file stays outside the 11b scan).

### Seeding (patterns to COPY — ⛔ never re-invent, ⛔ never import across packages)
- `apps/api/tests/integration/public-pages/sahyog-drive.spec.ts`: `seedDrives(t, specs[])` (members, KYC with encrypted name, district posting, approved claim, pool with `public_token`, close events), `setMode`, `setPublicationEnabled` — **module-local** (⛔ not exported; importing a spec would run its suite). Task 5.1 extracts them. ⚠ As written: every drive closes at `now() - interval '2 days'` in one transaction (identical close instants), the posting is fixed at `now() - interval '10 days'`, `pool_index = poolIds.length` (codes run A…LH), the Pariwar is always `randomUUID()`, and no nominee bank row is written unless `nomineeName` is passed.
- `apps/api/tests/integration/contributions/member-drive-detail.spec.ts`: `seedDrive`, `revealTargetToMembers` — ⚠ its confirmations have ⛔ no member / KYC rows (every contributor unnamed); use it for the alert / freeze shape only.
- `apps/api/tests/integration/memorial/_fixture.ts`: `seedMemorialWorld` (has `intoPariwar`).
- `packages/domain/tests/integration/_helpers.ts`: `seedPool`, `seedClaim`, `seedEvent`, `seedTcVersion`, `seedPinnedClause` (posture ii — test DB only), `seedConsentRecord`, `seedPassport` — ⚠ **patterns only**: they import domain internals by relative path and `apps/api`'s `rootDir: "."` + the relative-import lint rule bar importing them (`apps/jobs/tests/_claim-correction-seed.ts:3-4` records the trap). Copy, or seed through `@twt/domain`'s public exports.
- `apps/jobs/tests/pool-cohort-seed.ts`: the chunked bulk-insert model (`SEED_CHUNK_SIZE = 500`).
- Precedent for a stub-API public render: `apps/public/tests/integration/public-pages/family-memorial-render.spec.ts` (runs in CI); `apps/public/scripts/dynamic-html-weight.mjs` (⛔ not in CI — lessons only).
- ⚠ Live-DB traps: [[index_ci_and_db_tests]] (oversubscription, clock ties, FK deadlock); read `today` from the DB ([[project_ist_vs_utc_test_date_window]]); test DDL only as `pg_temp` clones ([[project_test_only_ddl_use_pg_temp_clone]]).

### Playwright / axe / CDP specifics (checked 2026-12-19)
- Playwright **1.60.0** is in the lockfile (via `apps/mobile`); ⚠ its Chromium (revision 1223) is ⛔ not installed — locally or in CI (Task 3.1, DL3). CDP: `const cdp = await page.context().newCDPSession(page)` then `cdp.send('Network.enable')`, `cdp.send('Network.emulateNetworkConditions', { offline:false, latency:562.5, downloadThroughput:1474.56*1024/8, uploadThroughput:675*1024/8 })` (⚠ CDP throughput is **bytes/s** — convert from Kbps; ⚠ the method is marked deprecated in the current protocol in favour of `emulateNetworkConditionsByRule` + `overrideNetworkState` — it is still what Lighthouse's DevTools mode applies; if it stops working, use the replacement and record which), `cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })`, `cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'deuteranopia' | 'protanopia' | 'none' })`. Chromium only.
- `@axe-core/playwright`: `await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()` → `results.violations` (and `results.incomplete`, recorded only). `include` / `exclude` take ONE selector per call (arrays of >1 unsupported — chain calls).
- Landmark outline: `await page.locator('body').ariaSnapshot()`. Equivalence: `page.emulateMedia({ reducedMotion: 'reduce' })`, `page.emulateMedia({ forcedColors: 'active' })`.
- Timings: `PerformanceObserver` for `largest-contentful-paint` and `longtask` via `page.addInitScript`; "time to list" = a `waitForSelector` on the last row by a STRUCTURAL selector (DL3 — ⛔ no test ids), measured from `performance.timeOrigin`.

### Mobile announcement traps (AC9; [[index_mobile_traps]])
- A standing Android live region plus `announce()` speaks twice — that is why `lib/death-certificate-announce.ts` announces only on iOS; guard call sites with `Platform.OS` where a live region exists.
- TalkBack re-reads a standing live region on press and on clear; render tests must `waitFor` the announce (announce-after-heading race).
- Tamagui disabled state needs an explicit `accessibilityState={{ disabled }}`; a Tamagui `Button` takes its children as its label — a labelled `Text` inside it is never announced (V14 (c)).
- The ESLint rule (`apps/mobile/eslint.config.mjs`) forbids `announceForAccessibility` / `…WithOptions` everywhere except `lib/announce.ts`.

### Previous-story intelligence (11b.7, landed `4dee3dfc`)
- Its records route the strip's loading / initial-offline / refetch-complete announcement gaps and family 13 (d) to **this** audit — register them (ROW-LEG + Q6).
- Footgun #88: next-free ids from EVERY branch; run each banned-token AC over the story's own copy; run all six `microcopy.yaml` tone regexes over any new label (⚠ *"Not counted yet"* failed one).
- Browser passes there stated "simulated vs real" per state — do the same in §6 and AC8.
- Its friction-budget disposition block (`friction-budget.md`) is the shape for Task 9.6.

### Git intelligence
The last five commits are 11b.7's landing, second review and fix (`2541e0fe`, `07cc4a82`): records-only and test-only commits are separated from code, `records(<key>):` / `test(<key>):` / `fix(<area>):` prefixes, and every landing is a fast-forward (`scripts/land.sh`; [[feedback_land_prs_by_fast_forward]]).

### Testing standards
Vitest for unit/source scans (root 2.1.8; admin 3); Playwright for the browser legs (new to `apps/public`); live-DB specs gated on `DATABASE_URL`. Collection globs: `apps/public` and `apps/api` both include `tests/**/*.test.ts` + `tests/integration/**/*.spec.ts` ⇒ Playwright files are `*.pw.ts`; the env-gated seeder is `*.test.ts` + `skipIf`. `vitest -t` is a regex ([[project_vitest_t_filter_regex_false_green]]). Hand-format (Prettier not enforced). Markdown emphasis in JSDoc can close a comment (`**/`) — [[project_markdown_emphasis_closes_jsdoc]].

### Out of scope (stated so it is ⛔ not rediscovered as a defect)
In Memoriam and the member-app memorial (not built) · `/members` in the audit legs (it IS in the axe scan) · the Yogdaan Bahi half of UX-DR69 · the 10k / 50k list contract · an admin CI axe job · app-wide mobile family-13 mechanization (`components/panchayat` is the one non-11b dir scanned) · creating `canonical-validation-device.md` · running the participant sessions (needs Q-P1) · NVDA / iOS VoiceOver legs (no hardware in this environment — ⏳ OPEN, owner BigDev) · UNOWNED register items (escalated, ⛔ not fixed) · any change to what a surface discloses.

### Project Structure Notes
New: `apps/public/playwright.a11y.config.ts`, `apps/public/playwright.real-data.config.ts`; `apps/public/tests/a11y/{stub-api.ts,seed-db.ts,routes.ts,axe.pw.ts,axe-exemptions.json}`; `apps/public/tests/real-data-test/real-data.pw.ts`; `apps/api/tests/real-data-test/real-data-world.test.ts` (+ its manifest output under the evidence folder); a shared fixture extracted from `sahyog-drive.spec.ts`; `apps/mobile/tests/unit/{_a11y-walker.ts,family13-11b-scan.test.ts}`; `_bmad-output/research/epic-11b-validation-gates.md` + `-evidence/` + `-protocol/`; the routing note. Modified: `apps/public/package.json` (`@axe-core/playwright`, `@playwright/test`, `@twt/measured-validation`), `.github/workflows/ci.yml`, `scripts/ci-local.sh`, `apps/mobile/tests/unit/memorial-a11y-scan.test.ts` (repointed), `sahyog-drive.spec.ts` (repointed), fixed components, `docs/launch-gate-inventory/inventory-roster.md`, `.decision-log.md`, `deferred-work.md` (appended lines + new items), `_bmad/custom/load-bearing-invariant-checklist.md` (an appended family-13 line), `friction-budget.md`, `epics.md` (two dated pointers), `sprint-status.yaml`, the four code-comment sites (appended lines).

### References
- `epics.md` — Story 11b.8 (`:7426-7439` at `c08077c6`); Epic 11b reconciliation block (C-2, C-5); UX-DR66–UX-DR70 (`:499-503`); NFR-20–NFR-22.
- UX spec — § *Responsive Design & Accessibility* (touch targets, WCAG table, TWT-specific considerations, Testing Strategy → *Real Data Test*, *Accessibility Audit*); § *Performance Contracts for Virtualized Lists*; § *Real Data Test* (the §8 version + its 2026-08-30 annotation); § *Users*; § *Phase 4 — Public Website + Memorial*.
- PRD §8 Cross-Cutting NFRs (Performance, Accessibility); §2.1 Sushil; §2.2 Reena.
- `architecture.md` §4.10.
- Decisions: `2026-06-05-026`, `2026-08-30` `-168`, `2026-09-01-170`, `-171`, `-172`, `-219`, `-224`, `2026-10-29-420`, `2026-12-09-568`, `2026-12-19-614`.
- `_bmad/custom/load-bearing-invariant-checklist.md` family 13; `epic-11a-retro-2026-08-23.md` AI-11a-3.
- `_bmad-output/research/p0-2c-vi-validation.md` + `p0-2c-vi-validation-protocol/`; `contribution-loop-90s-validation.md`; `pool-engine-validation-gate.md`; `p0-5-native-stack-validation.md`.
- `docs/launch-gate-inventory/` README, `inventory-roster.md` (Rows 5, 16, 41, 69–72), `closure-criteria-rubric.md` §5.
- `packages/domain/src/rbac/roles.ts` (DL2's holders); `scripts/friction-budget/lib.ts`; `friction-budget.md`.
- Lighthouse `docs/throttling.md`; `@axe-core/playwright` README; Playwright 1.60 `BrowserContext.newCDPSession`.

### ❓ Questions for BigDev (each has a default; ⛔ none blocks the story)
- **Q1** — DL3: axe over **every** rendered public page (default) rather than only the 11b pages? And admin pages ⛔ not in the CI job yet (default — DEFERRED to Row 74 (m), ⛔ not narrowed: the leg stays ⏳ OPEN until the admin launcher is committed and the admin pages join `a11y-axe`)?
- **Q2** — DL2: admin 11b defects **hold Row 74 open, except on trustee-only screens** (default — NFR-20's carve-out in its own words). If you want all admin carved out, that narrows a ratified text and becomes Panel question Q-P2 (Task 2.4).
- **Q3** — DL7 Row 73 (c): **≥ 2 Sushil-class and ≥ 2 Reena-class** participants (default)? The sources set no number.
- **Q4** — DL4: Lighthouse's mobile Slow-4G preset as the stand-in (default), or the UX spec's *"3G throttled"* and/or a slower CPU (e.g. 6×) for Reena's ~2 GB phone? Slow 4G is a recorded departure either way.
- **Q5** — DL8 `CR-11b.2a-COMBINED-W3`: the shared-device / sign-out half of the RTBF device-cache residual is yours to decide (author-commit) — default: re-dispositioned with a dated line, left ⏳ OPEN with you named as decider.
- **Q6** — the 11b.7 strip's announcement cadence on a 60 s poll (iOS 13 (d)) is a product question — default: recorded ROW-LEG, ⛔ no announcement added until you choose.
- **Q-P1** (the Panel's, drafted at Task 2, sent only by you) — participant sessions on the 11b pages under a new consent form.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), via `bmad-dev-story`, with four delegated agents (the axe CI job; the Real Data world + harness; the web audit legs; a read-only register survey). Every agent's output was re-run or reviewed before it was committed.

### Debug Log References

- Throwaway Postgres `twt-11b8-pg` on `:5488` (`postgres:16.16-alpine`, migrated) — every live-DB run, the axe job's local runs, the Real Data worlds, the admin launcher.
- Real Data: `-evidence/real-data/results-{i,ii}.json`; emulator: `-evidence/emulator/*.speech.txt`, `gfxinfo-*.summary.txt`; web audit: `-evidence/web-audit/{public,admin}/results.json`.
- Seeder bug found at the emulator pass: the live pools had ⛔ `pool_snapshots` row, so the member card / contributor list answered `{ assigned: false }` — fixed in `real-data-world.test.ts` (`b91b8b78`); the harness run's public pages never read that path.
- The dev client kept a stale bundle after Fast Refresh / a dev-menu reload; a clean `expo start -c` + `pm clear` was needed to see `5c732e60` on the device.

### Completion Notes List

- **Governance first (AC0):** `-615` (author-commit; BigDev's Q1–Q4 answers verbatim, all defaults), Rows 73 / 74, the Q-P1 routing note and a draft Hindi + English consent pair — committed alone (`515758bc`) before any code. ⛔ Nothing sent; the Hindi draft's path was given to BigDev (Task 2.3). Q-P2 ⛔ not drafted (BigDev chose the default, Q2).
- **The axe CI gate (AC2, AC3):** `a11y-axe` (the 44th job) over every `renders: true` matrix route × every render-branch state × 360 / 1280 × `en` / `?lang=hi` — 208 scans; exemptions `[]`; proven red by all four mutants. Added later, each red first: a 360 reflow check on every state and a one-`main` check. Divergences recorded in the evidence file §6 (empty-body 404s render the 404 page; `/terms`' provisional banner is unreachable; extra seeds for the clause history and the T&C approval; `@twt/contracts` deep import under Playwright).
- **Mobile family 13 (AC4):** the walker moved to `_a11y-walker.ts` (the memorial scan 68/68 before and after); `family13-11b-scan.test.ts` — 13 (a) + a new 13 (b) rule over the 11b dirs, the three route files, `NomineeConsole.tsx` and the noticeboard; proven red on three labelled containers and the skeleton's value.
- **Real Data Test (AC5, AC6):** both postures, both viewports, run by the agent and committed as they came out — rule 2 RUN — FAILED on all 22 `/sahyog` pages in posture (i) (built before `617e14fd`); rules 1 and 3 held; S4 and the back link observed. Fake KMS, no KMS audit hook, rate ceilings 100000.
- **Web audit legs (AC7):** public pages in both postures and the five admin 11b routes (+ one axe scan each). Fixed from them: two `main` landmarks on five public pages (`17350a0e`); the admin nav overflow, reconciliation review's landmark / h1, masking's focus loss (`4fd9df1c`).
- **Emulator pass (AC8):** drive list and 330-row contributor list scrolled to their ends (frame data EMULATOR-ONLY); font 2.0; Hindi; shaped network; a held API; TalkBack speech captured TTS-off (non-blocking, `-568`). Fixed from it: the two header-less 11b routes under the status bar (`5c732e60`). **BigDev on Row 74 (e): *"No — real phone needed (Recommended)"*.** NOT RUN: English via the in-app switch; the first-fetch error state (cache survived).
- **FIX-HERE (AC9):** noticeboard ×4 (`6f484a88`); RR18 / RW1 (`a32fdee3`); RU11 (`e2d77c5d`, existing words); RD6 / RD18 with BigDev-approved copy (`ffd988e8`, device-heard); the explainer icon (WCAG 2.5.3, `3a927e0b`); reflow, landmarks, the explainer focus ring, the approved photo-`alt` fallback (`617e14fd`); NomineeConsole scan + the mock's `expanded` (`9047fdbf`). **Reverted:** the RD6 / RD16 focus moves (BigDev chose RD16's on condition of the emulator check; the device put focus on the wrong row) — `e142b2ce`; both focus halves are `11b.8-D4`.
- **Register (AC10):** 54 items found = 54 dispositioned (evidence file §7); a dated line at every citing site — 50 `deferred-work.md` sites, 25 story-file / retro lines, checklist family 13, four code comments. New items `11b.8-D1`…`D18`. Q5 (the RTBF shared-device half): the story's default — TRIGGER FIRED, left open, BigDev the decider. Q6: BigDev *"Record it, add nothing"*.
- **Later surfaces (AC11):** epics 11b.5 / 11b.6 dated notes, both sprint rows' comments, Row 41.
- **AC12 sweep:** closure words in everything written checked against evidence; synthetic data only; the publication clause row and the memorial switch exist only in the throwaway `:5488` database; ⛔ no new flag, ⛔ no new wire field.
- **Not done by this story (owned):** every human leg (§8); NVDA / VoiceOver / a real phone; Q-P1 is BigDev's to send.

### File List

- `.decision-log.md`
- `.github/workflows/ci.yml`
- `_bmad-output/implementation-artifacts/0-10-p0-2c-vi-low-vision-member-accessibility-validation.md`
- `_bmad-output/implementation-artifacts/11a-6-pinned-notice-component.md`
- `_bmad-output/implementation-artifacts/11b-10-sahyog-vivran-unguessable-address-and-inbound-path.md`
- `_bmad-output/implementation-artifacts/11b-14-live-drives-listed-and-the-progress-meter.md`
- `_bmad-output/implementation-artifacts/11b-2b-contributor-list-mobile-render-layer.md`
- `_bmad-output/implementation-artifacts/11b-3a-nominee-bank-public-presentation-and-masking-schedule.md`
- `_bmad-output/implementation-artifacts/11b-4a-family-memorial-public-render.md`
- `_bmad-output/implementation-artifacts/11b-5-memorial-visual-components-memorial-record-portrait-frame-kinship-lattice.md`
- `_bmad-output/implementation-artifacts/11b-5a-kinship-capture-and-lattice.md`
- `_bmad-output/implementation-artifacts/11b-7-stat-card-strip-component.md`
- `_bmad-output/implementation-artifacts/11b-8-real-data-test-gate-accessibility-audit-gate.md`
- `_bmad-output/implementation-artifacts/12-4-grief-context-module-shelf-suppression.md`
- `_bmad-output/implementation-artifacts/3-18-return-to-unfinished-joining.md`
- `_bmad-output/implementation-artifacts/6-33-questionnaire-editor-versions-and-approval.md`
- `_bmad-output/implementation-artifacts/6-38-death-locks-erasure-and-non-member-claims-refused.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/epic-11a-retro-2026-08-23.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-19-11b-8-participant-sessions.md`
- `_bmad-output/research/epic-11b-validation-gates-protocol/informed-consent-11b-english.md`
- `_bmad-output/research/epic-11b-validation-gates-protocol/informed-consent-11b-hindi.md`
- `_bmad-output/research/epic-11b-validation-gates.md`
- `_bmad/custom/load-bearing-invariant-checklist.md`
- `apps/admin/src/modules/memorial-takedown/MemorialTakedownPage.tsx`
- `apps/admin/src/modules/nominee-bank-masking/MaskingSchedulePage.tsx`
- `apps/admin/src/routes/ReconciliationReviewRoute.tsx`
- `apps/admin/src/routes/RootLayout.tsx`
- `apps/admin/tests/memorial-takedown.test.tsx`
- `apps/admin/tests/nominee-bank-masking-page.test.tsx`
- `apps/admin/tests/reconciliation-review.test.tsx`
- `apps/admin/tests/root-layout-nav-reflow.test.ts`
- `apps/api/tests/integration/public-pages/_fixture.ts`
- `apps/api/tests/integration/public-pages/sahyog-drive.spec.ts`
- `apps/api/tests/real-data-test/real-data-world.test.ts`
- `apps/mobile/app/(claim)/consent.tsx`
- `apps/mobile/app/(contribution)/contributors.tsx`
- `apps/mobile/app/(contribution)/drive/[driveToken].tsx`
- `apps/mobile/app/(memorial)/family.tsx`
- `apps/mobile/components/panchayat/PanchayatNoticeboard.tsx`
- `apps/mobile/tests/unit/_a11y-walker.ts`
- `apps/mobile/tests/unit/contribution-routes-safe-area.test.ts`
- `apps/mobile/tests/unit/family13-11b-scan.test.ts`
- `apps/mobile/tests/unit/memorial-a11y-scan.test.ts`
- `apps/mobile/tests/unit/memorial-screens-render.test.ts`
- `apps/mobile/tests/unit/panchayat-noticeboard-render.test.ts`
- `apps/public/package.json`
- `apps/public/playwright.a11y.config.ts`
- `apps/public/playwright.real-data.config.ts`
- `apps/public/playwright.web-audit.config.ts`
- `apps/public/src/components/FamilyMemorial.astro`
- `apps/public/src/layouts/PublicShell.astro`
- `apps/public/src/lib/family-memorial.ts`
- `apps/public/src/pages/blog.astro`
- `apps/public/src/pages/blog/[postId].astro`
- `apps/public/src/pages/members.astro`
- `apps/public/src/pages/sahyog-vivran/[driveToken].astro`
- `apps/public/src/pages/sahyog.astro`
- `apps/public/tests/a11y/axe-exemptions.json`
- `apps/public/tests/a11y/axe.pw.ts`
- `apps/public/tests/a11y/routes.ts`
- `apps/public/tests/a11y/seed-db.ts`
- `apps/public/tests/a11y/stub-api.ts`
- `apps/public/tests/family-memorial-gating.test.ts`
- `apps/public/tests/family-memorial-source.test.ts`
- `apps/public/tests/integration/public-pages/family-memorial-render.spec.ts`
- `apps/public/tests/real-data-test/real-data.pw.ts`
- `apps/public/tests/sahyog-drive-link-a11y.test.ts`
- `apps/public/tests/sahyog-vivran-a11y.test.ts`
- `apps/public/tests/web-audit/admin-web-audit.pw.ts`
- `apps/public/tests/web-audit/legs.ts`
- `apps/public/tests/web-audit/web-audit.pw.ts`
- `docs/launch-gate-inventory/inventory-roster.md`
- `friction-budget.md`
- `packages/i18n/locales/en/memorial.json`
- `packages/i18n/locales/en/sahyog-vivran.json`
- `packages/i18n/locales/hi/memorial.json`
- `packages/i18n/locales/hi/sahyog-vivran.json`
- `pnpm-lock.yaml`
- `scripts/ci-local.sh`
- `scripts/microcopy/memorial.test.ts` (`4adfff24` — two spoken removal-confirmation keys added to `FAMILY_LIST_ROW_KEYS`, the memorial guard's family-list exception set; BigDev-confirmed per the code comment)
- `_bmad-output/research/epic-11b-validation-gates-evidence/` — `real-data/` (manifests, records, results, api-close), `web-audit/public/` and `web-audit/admin/` (results, aria outlines, focus lists, screenshots), `emulator/` (TalkBack speech text, frame-stat summaries, screenshots) — synthetic data only

### Review Findings

Full `bmad-code-review`, 2026-12-19, scope A: branch `story/11b-8-real-data-test-gate-accessibility-audit-gate` at `c8a10a18`,
baseline `c08077c6` → tip, **code paths only** (`apps packages scripts .github _bmad/custom`: 56 files, +6,202 / −453; the records
were read as spec and evidence, ⛔ not reviewed). Blind Hunter, Edge Case Hunter and Acceptance Auditor all completed; ⛔ no failed
layer. The three layers raised about 75 findings; merged and read against the code, **1 decision-needed, 9 patch, 5 defer, about
30 dismissed.** The Auditor found ⛔ no AC0–AC12 violation in the shipped behaviour; its two real findings are about closure
language and one check that cannot fail. The decision is BigDev's own copy call — ⛔ not a Panel question (Panel gate §0: it changes
words a screen reader speaks, ⛔ not what the Trust discloses or owes). Read-only: ⛔ no code changed by the review itself.

- [x] [Review][Decision] The spoken "copied" line reads "1 names copied" and "0 names copied" — `family.copied_a11y` [packages/i18n/locales/en/memorial.json, apps/mobile/app/(memorial)/family.tsx:196] — The RD18 line is `"{count} names copied from the list you sent."` (approved by BigDev 2026-12-19). A one-name list is spoken "1 names copied"; a copy where every name was left out (`copied.rows.length === 0`, `copied.omitted`) speaks "0 names copied" and the "not copied" notice speaks on the same press. Hindi (`{count} नाम कॉपी किए गए`) is unaffected. ⭐ The ONE fact that decides it: the sentence is approved copy, so changing it is BigDev's word, not mine. Options — **A (recommended)** reword number-last, no plural form needed: *"Names copied from the list you sent: {count}."* — one key, ⛔ no new key; cost: a second copy approval and the key's test leg re-pinned; **B** singular and plural keys (`copied_a11y_one` / `_other`) — correct English, but two keys to keep in step and a real-`t()` leg for each; **C** leave it — free, but a screen-reader user hears bad grammar on the commonest case (one person). Whichever is chosen, the engineering half is mine and goes with it: when `rows.length === 0`, ⛔ speak no count (the omitted notice speaks).
- [x] [Review][Patch][Medium] Real Data S5 will crash on the vivran back link [apps/public/tests/real-data-test/real-data.pw.ts:669] — `page.locator('main > p:first-of-type > a')` no longer matches: `17350a0e` turned the page's own `<main>` into a `<div>` inside the shell's one `<main class="shell-main">`, so the `<p><a href="/sahyog">` is now `main > div > p > a`. `getAttribute(...)` is caught to `null`, but the next `backLink.click({ timeout: 10_000 })` is uncaught, so the serial S5 test dies and S6 never runs. The committed `results-i/ii.json` predate the landmark fix (run at `f804f82e1`), so nothing on disk shows it. Fix: select by `a[href="/sahyog"]` inside `main`; re-run S5 against a booted vivran page before relying on a re-run.
- [x] [Review][Patch][Medium] Inverted `⛔` glyphs in the persistent reviewer file and the records [_bmad/custom/load-bearing-invariant-checklist.md:100,105; story file Completion Notes (AC12 sweep line); evidence file §8 and §11] — The story's own register says a `⛔` before a positive clause is an **inversion**. Checklist family 13's 2026-12-19 addendum reads "(⛔ retired)" and "⛔ Mechanized: **(c)**, **(d)** …, the admin pages, app-wide mobile" — as written, (c)/(d)/admin/mobile ARE mechanized, the opposite of the intent, in the one file every future Acceptance Auditor reads, on the family that is "the half that decays". Read by me: those two sites and the AC12 sweep line "⛔ new flag, ⛔ new wire field". The Auditor also cites "Q-P2 ⛔ drafted" (Dev Agent Record), "⛔ drafted, ⛔ sent" (evidence §8) and "⛔ Edited / ⛔ Created here / ⛔ Back-filled" (evidence §11) — ⚠ ⛔ read by me; re-grep each at patch time. Fix: "(⛔ not retired)", "⛔ Not mechanized:", "⛔ no new flag, ⛔ no new wire field", and a negator at each remaining site.
- [x] [Review][Patch][Medium] "No colour-only status" is judged by a check that cannot fail [apps/public/tests/web-audit/legs.ts:389; evidence file `epic-11b-validation-gates.md` §6(c), §10 Row 74 (c)] — `textCarried: own !== '' || contextText !== ''`, where `contextText` is the text of the nearest `tr / li / dd / dt / td / p / section …` ancestor: non-empty for almost any element on a page that has text, so `colourOnly` is empty by construction. The record says "every coloured element also carries text" and Row 74 (c) is MET with that behind it. ⚠ Related: the committed web-audit `results.json` files predate the fixes (admin shows `horizontalOverflow: true` on every route and two `main`s on reconciliation; public shows two `main`s) — the prose says FIXED, no artefact shows the fixed state. Fix: either tighten the check so it can be red (the element's OWN text, or a non-colour cue inside the same element), or reword the leg to what was actually judged ("chromatic elements listed; text read from the screenshots; recorded pre-fix") — ⛔ never MET on a check that cannot fail ([[feedback_gate_scope_semantic_coverage]]).
- [x] [Review][Patch][Low] Random-port boot can attach to the wrong server, in a merge-blocking job [apps/public/tests/a11y/axe.pw.ts:131; also real-data.pw.ts:297, web-audit.pw.ts:113] — `4800 + Math.floor(Math.random() * 600)` for `main` and again for `peer`, booted back to back; readiness is `fetch('/404').status < 500`, and the child's exit is never watched. 1 draw in 600 gives both the same port: the second child dies of EADDRINUSE while the probe is satisfied by the first, so the store-buttons (`peer`) state is scanned against `main`'s env — a wrong result, not only a flake. Fix: draw `peer` ≠ `main` (or bind port 0), and fail if the child exits before ready.
- [x] [Review][Patch][Low] The Real Data seeder will write into whatever `DATABASE_URL` is exported [apps/api/tests/real-data-test/real-data-world.test.ts:385] — `describe.skipIf(!ENABLED || !hasDatabase)`; `hasDatabase` is `Boolean(DATABASE_URL)`. AC12 forbids the `SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID` clause row and the memorial switch flip outside a test database, and "THROWAWAY" is a comment. With `REAL_DATA_TEST=1` and the shell's default `DATABASE_URL` (`:5432`, [[project_prepush_hook_inherits_5432]]) posture (ii) inserts ~326 drives, ~675 members, the clause row and an admin. Fix: refuse unless the host is loopback and say the port in the refusal. ⚠ Honest limit: that cannot tell a loopback dev database from a throwaway one; it stops a remote one only.
- [x] [Review][Patch][Low] A typo'd or non-numeric env var silently changes what the Real Data run measures [apps/api/tests/real-data-test/real-data-world.test.ts:62-71; real-data.pw.ts:45] — `REAL_DATA_POSTURE=II` / `2` / `ii ` runs posture (i) (memorial off, no clause row) and records it as a valid (i) run; `REAL_DATA_WAIT_MS=abc` is NaN so the launcher waits out the 5 h test timeout; `REAL_DATA_PORT=abc` is NaN. Fix: reject any posture that is not exactly `i` or `ii`; `Number.isFinite` the two numbers.
- [x] [Review][Patch][Low] A whitespace-only photo description renders `alt="   "` [apps/public/src/lib/family-memorial.ts:50,63] — `plan.alt` is the raw `familyMemorialPhotoAltText ?? ''` and `memorialPhotoAlt` tests `plan.alt !== ''`; `"   "` passes, is skipped by readers and flagged by axe `alt-space-value`. Fix: `plan.alt.trim() !== ''`; one leg in `family-memorial-gating.test.ts` (`'   '` ⇒ the fallback).
- [x] [Review][Patch][Low] `seedRunPariwar` reads stdout before it checks the spawn failed [apps/public/tests/a11y/axe.pw.ts:174] — if `pnpm` cannot spawn, `run.stdout` is `null`, `.trim()` throws a TypeError, and `run.error` (the real cause) is never read. Fix: `(run.stdout ?? '')`, and name `run.error` in the thrown message.
- [x] [Review][Patch][Low] Records: the File List omits a changed file, and a task tick overstates [story File List; Task 8.1] — `scripts/microcopy/memorial.test.ts` changed in `4adfff24` (two keys added to `FAMILY_LIST_ROW_KEYS`, widening a ratified guard's exception set) and is not listed. Task 8.1 is ticked `[x]` with no note that the RD6 and RD16 focus halves were built, reverted at the device pass, and re-owned as `11b.8-D4` (disclosed elsewhere in the record; the tick itself says "all"). Fix: add the file; annotate the tick "except RD6 / RD16 focus halves → 11b.8-D4".
- [x] [Review][Defer] Takedown refusals that unmount a section still drop focus to `<body>` [apps/admin/src/modules/memorial-takedown/MemorialTakedownPage.tsx] — deferred, pre-existing: RR18 was written for `onSuccess`; an `already_decided` / `shown_changed` / `request_already_open` refusal whose refetch removes the focused section leaves focus on `<body>`. Same class, a different path; ⛔ not caused by this change.
- [x] [Review][Defer] About fifteen other admin routes still draw their own `<main>` inside `RootLayout`'s — deferred, pre-existing and out of scope: only `ReconciliationReviewRoute` was fixed; the one-`main` check has no admin counterpart. Row 74 (m) / `11b.8-D1` own the admin pages.
- [x] [Review][Defer] Masking Save's `role="status"` is mounted with its text while focus moves to the heading [apps/admin/src/modules/nominee-bank-masking/MaskingSchedulePage.tsx:221] — deferred: a region inserted with its content is unreliably spoken, and the new focus move can cut it off. Cannot be judged from source; needs the admin assistive-technology pass (Row 74 (m)).
- [x] [Review][Defer] The mobile family-13 scan's file list is hand-typed and non-recursive, and its walker has gaps [apps/mobile/tests/unit/family13-11b-scan.test.ts, `_a11y-walker.ts`] — deferred: a new 11b mobile directory (11b.5c) is silently unscanned; `scrollbar` / `spinbutton` are not in `RANGE_ROLES`; `accessibilityValue={undefined}` passes check (b); a label supplied through a spread (`SectionHeader`) is invisible to check (a). The header admits the non-recursive limit. Re-trigger: the next 11b mobile directory, or the first walker false-green.
- [x] [Review][Defer] The Real Data records do not name the instrument that produced them — deferred, disclosed in the Debug Log: `results-i/ii.json` carry `gitCommit` `f804f82e1` / `d04b37b2d`, both before the harness commit `1ed4297e`, and `treeState()` tracks only `apps/public/src`, `apps/api/src`, `packages` (⛔ not `tests/`); the stored results have no `builtFromCommit`. A bare run number is un-attestable without it. Re-trigger: any re-run (Row 73 (a)).


**Resolved 2026-12-19 (BigDev: decision *1 → A*, then *apply all*).** Applied (code and tests in `921a1db8`; the records in the commit after it):
decision A — `family.copied_a11y` (en) is now *"Names copied from the list you sent: {count}."* (Hindi unchanged), and the screen speaks
⛔ no count when every name was left out (two new legs; the zero-count leg proven RED by removing the guard); patch 1 — S5's back link is
selected by `main a[href="/sahyog"]`; patch 2 — the negators added at the checklist (2 sites), the story (2) and the evidence file
(6) and the roster (1); patch 3 — `colourOnly` is documented as a LIST, ⛔ not a verdict, and the evidence leg now says it was judged
by READING the committed 16 chromatic elements (the filter cannot be red), plus a note that the committed web-audit `results.json`
files predate `4fd9df1c` / `17350a0e` and were ⛔ not re-captured; patch 4 — `a11y-axe`'s servers take OS-assigned free ports and a
child that exits before it is ready fails loud (⚠ the web-audit and Real Data harnesses keep their random ports: each boots ONE
server, so the `main` / `peer` confusion cannot occur there); patch 5 — the Real Data world refuses a non-loopback `DATABASE_URL`
(⚠ it cannot tell a loopback dev database from a throwaway one); patch 6 — `REAL_DATA_POSTURE` must be `i` / `ii`, the wait / port /
runs numbers must be whole numbers (the typo guard shown firing: `REAL_DATA_POSTURE=II`); patch 7 — a spaces-only description falls
back (leg proven RED by removing `.trim()`); patch 8 — a failed spawn names its error; patch 9 — the File List and the Task 8.1 tick.
Verified: mobile unit 176 files / 3,658 tests; `@twt/public` 39 files / 839; `@twt/i18n` 17 / 138; `pnpm microcopy:test` 15 / 446;
`astro check` 0 errors; `tsc` on `@twt/api` clean; eslint on every touched TypeScript file clean; the `a11y-axe` scan run locally
against the throwaway `:5488` database after the port change — passed. The S5 selector is now asserted by the `a11y-axe` job itself (`routes.ts`, vivran `live`, `main a[href="/sahyog"]` ×1 — the
gate passes locally, and with the OLD selector `main > p:first-of-type > a` it goes RED on all four live scans, which confirms the
finding). ⚠ **Un-attested:** the Real Data harness was ⛔ not re-run (its S5 click is not exercised, only the selector); the colour-only
reading is of the COMMITTED list, ⛔ not a fresh capture.

Dismissed (read against the code or the spec; each with its reason): the axe tag set stops at WCAG 2.1 and `best-practice` rules do not run, `incomplete` results do not fail the job, the exemption id is checked for form only, and the reflow check is 360 not 320 (all specified: spec `:265`, `:895`, DL4 rule 2 — ⚠ the comment cites WCAG 1.4.10, whose threshold is 320; the 320 measure is in the non-CI web audit); the takedown "already decided" inference, the retry flag not reset on a scope change (the page is keyed `pariwarId:poolId`, `MemorialTakedownRoute.tsx:52`) and the focus-after-retry ordering (the query result is read fresh at render, so the form's ref is mounted); the noticeboard heading's spoken name differing from its visible title (the DL8 idiom, ⛔ a heading is not an interactive target); `td { overflow-wrap: anywhere }` (deliberate and commented at the site); the memorial-photo scan not seeing `alt=""` (pinned by `family-memorial-gating.test.ts` and `-source.test.ts`); `coverageErrors` with `locales: []` (no case declares it); the CI job's `timeout-minutes: 25`, no branch protection, `ci-local` rows left in the shared database, `if-no-files-found: warn`; the oracle self-check recorded not thrown (specified: "a disagreement is data"); source-regex pins, vestigial focus mocks, the three copies of `bootServer`, stale comments, `UNSCANNED_STATES` as documentation, the global `details > summary > span` glyph rule, the loopback `/otp` endpoint (vitest-only), `Infinity` in the records (checked: rule 1 is RED, not vacuous), `paddingTop: insets.top` (the `MemorialHeader` idiom, checked on the device), `afterAll` ENOENT, caret blink in the focus-pixel check, the T&C reuse edge in chunked `seedDrives`, a partial seed after a mid-run failure, scroll regions as tab stops (named in the friction budget), and the loading-state announcement and the RD6 / RD16 focus halves (both disclosed and owned: Row 74 (e)/(g), `11b.8-D4`).

**Checklist verdicts (AI-6-5, families the diff touches):** 13(a) covered-by-test (`family13-11b-scan.test.ts` per file; memorial scan 68/68; web by `a11y-axe`). 13(b) covered-by-test (the live site, `PinnedSkeleton`, now has `accessibilityValue`; spoken-on-device un-attested). 13(c) covered-by-construction (no new `button` / `link` role without a handler; not mechanized, by ruling). 13(d) covered-by-test where wired (RD18, RD6 spoken line, RR18 / RW1 / RU11); **REAL GAP, disclosed and owned** — the RD6 / RD16 focus halves (`11b.8-D4`); not constructible from source — whether TalkBack / VoiceOver speaks the skeleton or the 11b.7 strip gaps (Row 74 (e)/(g), open). Family 10 closure honesty: **REAL GAP** — the inverted glyphs and the colour-only check above (both patches). Family 9: covered-by-construction (the seeder's raw inserts carry header blocks and manifest `rawInserts`).

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-19 | v1.0 | Created by `bmad-create-story` (baseline `c08077c6`, worktree `story/11b-8-real-data-test-gate-accessibility-audit-gate`). Ultimate context engine analysis completed — comprehensive developer guide created. Status `ready-for-dev`. |
| 2026-12-19 | v1.1 | Validated (`bmad-create-story validate`, 4 parallel verifiers against `c08077c6`; BigDev chose **all**): 12 critical, 24 should-fix, 3 minor groups applied. Critical: Chromium absent in CI (revision 1223); the friction-budget job; ⛔ no test ids in `apps/public` (`-219` cl.3); four DB-backed routes the stub cannot serve; the CI precedent path; the `measured-validation` record shape and its `pass`; the memorial switch ON in the test suite (two Pariwars, two boots); unnamed contributors from `seedDrive`; three noticeboard 13 (a) hits (`:235` never grouped); the noticeboard added to the scan; `CR-11b.2a-COMBINED-W3` re-dispositioned TRIGGER FIRED; DL2's admin reading corrected to NFR-20's own words (trustee-only screens; Q-P2 only on BigDev's word). Also: DL8 seven dispositions + a register table; Vivran default 50; Live / Closed / Verified; nominee names in both postures; the back-link finding; Latin-only names; rate limits; the manifest; ratified performance texts (3G departure); AC8 device mechanics; Row 74 (e) device and (l) equivalence; AC11 targets; AC12 Task 10.2; Q5, Q6. Then a fresh review of the rewrite (1 HIGH, 13 MEDIUM, 15 LOW — all the pass's own) applied: Row 74 (c)(f) reach non-trustee-only operator screens; admin axe deferred to a new Row 74 (m) (⛔ not narrowed); AC2 step order (empty states before seeding, fresh Pariwar per run); stub + servers in `beforeAll`, staleness inside the loop test; separate `testDir`s; story-qualified exemption ids; 3.13a-R2-W1 RETURNED; RD16 split; the `-219` item 4(c) cite; the code-grep facts; the seeder handshake; Row 41 named correctly; eleven bullet fields; the canonical-device departure recorded. |
| 2026-12-19 | v1.2 | Implemented by `bmad-dev-story` (baseline `c08077c6`): governance `-615` + Rows 73 / 74 + Q-P1 drafts; the `a11y-axe` CI job; the mobile family-13 scan; the Real Data world, harness and run; the web audit legs; the emulator pass; FIX-HERE fixes (incl. BigDev-approved copy) and one revert on device evidence; the evidence file; the register at every site; AC11 pointers; friction disposition. Status `in-progress`. |
| 2026-12-19 | v1.3 | Gates: turbo typecheck + lint + test 81 / 81; `a11y-axe` green locally; friction-budget and microcopy pass. Ledger `2026-12-19m`; row `in-progress` → `review`; Status `review`. Task 10.3 (push + GitHub CI 44 / 44) waits on BigDev's word. |
| 2026-12-19 | v1.4 | Pushed (BigDev: *"Push and watch CI"*, then *"Open the PR, watch CI"*): PR #406. First CI run failed `a11y-axe` (Ubuntu 26.04 runner — pinned to 24.04) and `microcopy` (`microcopy:test` not run locally; the memorial guard's family-list exception gained the two spoken removal keys — BigDev: *"Add them to the exception"*). Re-run at `4adfff24`: 44 / 44 (run `50490651963`). Row 74 (a) MET. Not landed. |
| 2026-12-19 | v1.5 | Q-P1 SENT by BigDev (*"note sent"*) — the routing note as committed in `515758bc`; recorded on the note, Rows 73 (d) / 74 (h) and the evidence file §8. Not ruled. |
| 2026-12-19 | v1.6 | Q-P1 RULED — `-616` (Trustee-ratified, DR + KB, relayed: *"option A"*), committed alone (`817702e3`): sessions + consent pair approved as drafted; Row 73 (d) MET; 73 (c) / 74 (h) open until sessions run. Panel guidance (`-616` item 2): questions of this type are BigDev's. Recorded on the note, the consent pair, the rows, the evidence file and the routing template's §0. |
| 2026-12-19 | v1.7 | Code review (`bmad-code-review`, scope A — code paths only, `c08077c6..c8a10a18`; three layers, none failed): 1 decision (BigDev's copy call, ⛔ not the Panel's), 9 patch, 5 defer (`deferred-work.md`), about 30 dismissed. Findings appended under *Review Findings*. |
| 2026-12-19 | v1.8 | Review resolved (BigDev: decision 1 → A; *apply all*): the decision and 9 patches applied (see *Resolved* under Review Findings); 5 deferrals in `deferred-work.md` (`11b.8-CR1-W1..W5`). Status stays `review` and the row stays `review` — `done` only at the fast-forward. Code fixes `921a1db8`; records in the next commit. |
| 2026-12-19 | v1.9 | LANDED on `main` by fast-forward (BigDev: *"land it when done, push the records and pull main"*): PR #406, `c08077c66..4537daf7e`, 27 commits, SHAs unchanged (`scripts/land.sh`). `ci.yml` on the PR tip `4537daf7`, run `50500342628`, took THREE attempts — attempt 1 RED (`integration-tests`: `field-worker-people.spec.ts` Story 13.3b AC8, a seeded attribution code tripped `field_worker_attribution_codes_code_denylist_check`; `test`: admin `field-worker-actions.test.tsx` RP-1, an empty status line); attempt 2 RED (`test`: mobile `field-worker-screens-render.test.ts`, "OFFLINE keeps the snapshot", element not found; `integration-tests` green); attempt 3 GREEN 44/44. None of the three failing files is in this branch's diff since the last green tip `4adfff24` (44/44, run `50490651963`); that is a diff read, ⛔ not a root cause — recorded as `11b.8-CF1` in `deferred-work.md`. On the push to `main`: `ci.yml` run `50507763270` 44/44 on the FIRST attempt at `4537daf7`; `code-escrow-mirror` run `50507763259` RED on its known cause, read for this run: *"MIRROR_DESTINATION_URL is unset — Story 0.3 Task 8 (secret wiring) has not closed"* — ⛔ this story's. Row `11b-8-real-data-test-gate-accessibility-audit-gate` `review` → `done`; Status `done`. ⚠ **Merge is not go-live and ⛔ not a gate closure:** launch-gate Rows 73 and 74 stay OPEN (Row 73 (c) / 74 (h) wait on the participant sessions; the assistive-technology and real-device legs are un-run; the Real Data posture-(i) run was RUN — FAILED, ⛔ not MET). Open: `11b.8-D1..D4`, `11b.8-CR1-W1..W5`, `11b.8-CF1`. ⛔ Not cleaned up: this worktree, the local and remote story branches. |
