---
baseline_commit: 5af5d54d
---

<!--
⭐ BASELINE: `5af5d54d` — `records(13.3d): LANDED on main by fast-forward …` = `origin/main` at creation (fetched 2026-12-10).
Every code claim below was read at `5af5d54d` (perishable). Re-diff `packages apps scripts friction-budget.md
docs/launch-gate-inventory` from `5af5d54d` at Task 0.1.
⚠ No `file:NNN` pointer in this file points into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` (all newest-first).
Cite those by decision id / clause / item / row key only.
⭐ NUMBERS — taken 2026-12-10 at `5af5d54d` across EVERY local + remote branch and EVERY worktree (main, 13-3e, this one). Re-take ALL
of them at Task 0.1 and again immediately before each write (`-366` decision 6: a number belongs to the first COMMIT):
  next decision id **`-574`** (⚠ `main` ends at `-571`; `-572` and `-573` are HELD by `story/13-3e-field-worker-number-change-after-allowed-appeal`,
  pushed to its own branch, ⛔ not on `main`) · migration **`0236`** (main's newest is `0234_field-worker-visit-plans.sql`, journal `when`
  `1797999840000`; ⚠ `0235_field-worker-new-number-after-appeal.sql` is HELD by the 13-3e branch — if 13-3e has not landed when this
  story reaches Task 3, take the number after whatever is newest on EVERY branch, and a `when` later than every journal entry on every
  branch ([[project_sibling_migration_when_order_shared_db]])) · `PERMISSION_CATALOG_VERSION` **68** (`packages/domain/src/rbac/permissions.ts:969`
  — ⛔ no change under KR4 (a)) · ADR ⛔ none expected · launch-gate roster ⛔ no new row (this row is already a leg of Row 41 (r)) ·
  ledger: `main` holds `2026-12-09y`; the 13-3e branch holds `-09z`/`-09aa`/`2026-12-10a`/`-10b` ⇒ this creation is **`2026-12-10c`**.
⭐ WORKTREE: `.claude/worktrees/11b-5b-kinship-named-relative-removal`, branch `story/11b-5b-kinship-named-relative-removal` (created from
`5af5d54d`; upstream `origin/main` — push the FIRST time with an explicit refspec `git push -u origin story/11b-5b-…:story/11b-5b-…`,
[[project_story_branch_upstream_is_main]]). A peer interactive session shares the main checkout ⇒ ⛔ never `cd` there; use absolute paths
inside this worktree. `hooksPath` is ABSOLUTE ([[project_hookspath_absolute_main_checkout]]) — the main checkout's hook runs.
⭐ LETTERS: `KR1–KR12` = this story's build decisions (⛔ no prior `KR` in `.decision-log.md` — `grep -c '\bKR[0-9]'` = 0 at creation);
`PQ1` = the one question this story may put to the Panel (Task 0.3, only if BigDev's §0 answer at Task 0.2 says so). Other stories'
letters are cited qualified (`11b.5a KL14`, `11b.5a RD2`, `11b.4a MP8`).
⚠ GLYPH INVERSIONS UPSTREAM: `deferred-work.md`'s 11b.4 section, its 6.27a section and `-416` carry ⛔ markers with the negator MISSING.
⛔ Never copy text from those; quote the story files, the decision log's clause text read in context, or the code.
⚠ PRIVATE CORPUS: `docs/legal/` is ABSENT from this repository by design (`-167`; [[project_legal_corpus_private_repo_split]]). Cite by
section number only; ⛔ never paste its text into a tracked file.
-->

# Story 11b.5b: Kinship — a Named Relative's Own Name Removed through the Helpline

Status: ready-for-dev

## ⭐ GLYPH REGISTER — read this before any clause below

⭐ = do this / the load-bearing fact · ⚠ = a hazard or a cost · ⛔ = a prohibition, and in THIS file it is always followed by its own
negator word (*not*, *no*, *never*, *none*). A ⛔ with no negator is a defect: infer the sense from the cited source, note it.

## PREFLIGHT — Task 0 is BigDev's answers (KR1–KR12, the copy, the §0 call on PQ1); ⛔ no code before Task 1's author-commit

### ⚖️ RULED — what binds the build (this block WINS over any plan text below that still reads otherwise)

| Ruling | What it means for this story |
|---|---|
| **`2026-10-31-428` item 2 — PQ2 B** (Trustee-ratified, DR + KB) | As put: *"The relative may call the helpline, and the Trust removes **that one name** (⛔ not the memorial), leaving no trace on the page."* Cost as put, ACCEPTED: *"This is a reason for leaving part of the family's memorial out beyond the four you set — B makes an exception to that rule for a person's own name. The helpline cannot prove the caller is that person, so a family quarrel can play out through it. **The removal holds only for the version shown: if the family later sends a new version naming them again, the reviewer must be told.** A new helpline step to build (it would come in a later piece of work)."* ⇒ THIS story is that later piece of work. |
| **`-428` item 3 — PC1 A** | As put: an entry is left out only for one of the four reasons *"— and, under PQ2 B, at the named person's own request; the family is told in the app which entry and why; ⛔ no mark on the public page."* |
| **`-428` "Our readings" (⛔ not ratified)** | *"PQ2 B's helpline act removes ONE entry from the version shown; the family is told in the app that a name was removed at that person's request (PC1's 'the family is told in the app which entry and why'); ⛔ no mark on the page."* · *"⛔ No fifth reviewer reason is minted — the removal is a helpline act"* (RECLASSIFIED as our reading by `-428`'s dated note (3)). · *"Used for nothing else"* — the removal view is one of the memorial's own paths (AC10 of 11b.5a). |
| **`-428` "does ⛔ not cover"** | counsel (*a named person's legal right to removal*); *who may ask under PQ2 B and how the helpline confirms the caller* — **the build's, with the cost accepted that it cannot prove identity** (KR3); *a person's own PHOTO removal (⛔ not asked)*; **a named person's own name inside the family's WORDS** (`-428` dated note (2) — `-391` item 7 still governs the words); In Memoriam. |
| **`2026-10-31-431` KL14 (a)** (author-commit) | The row's comment block (verbatim in `sprint-status.yaml`, row `11b-5b-…`): one entry removed *"by submission + index"* from the version shown; ⛔ not a review reason; ⛔ no trace on the page — the public read and the take-down `shown` apply removals through 11b-5a's grouping helper's left-out input; the family told in the app (a new outcome line, ⛔ not `outcome.reason`); DESIGN POINTS (1)–(5) — each is homed below (KR5, KR7, KR3, AC10, KR12). |
| **v4 permission ⑤B** (`packages/domain/src/memorial/authorisation-copy.ts` `'2026-10-31.v4-pending-hi-review'`, current) | Already PROMISES this: *"…the helpline will not remove it at anyone else's request — except that a person named in the family list may ask for their own name to be removed."* ⇒ v4 is ⛔ never live with the switch on unless THIS row is `done` (launch-gate Row 41 (r)). If this row is descoped, a v5 without ⑤B's exception is minted before go-live. |

⭐ **What this story is, in one paragraph.** Story 11b.5a put an optional family list on the memorial: entries of one relation and one
name, stored as ONE Tier-1 ciphertext on the submission (`memorial_submissions.kinship_ciphertext`, migration `0194`), reviewed entry by
entry (`memorial_review_decisions.kinship_omissions`, `{index, reason}` on the four reasons), drawn on the public Sahyog Vivran page as a
`<dl>` and shown to the helpline operator in the take-down view. The Panel ruled that **a person named on that list may ask the
helpline to take their own name off** — only that name, ⛔ not the memorial, with ⛔ no trace on the page. This story builds that one
helpline act end to end: the operator's control on the take-down drive view, an append-only removal record keyed to the version shown
and the entry's position (a **marker**, ⛔ never a splice of the stored list — 11b.5a RD2), every reader of the version shown applying
it, the family told in the app, the family's "Start from the list I sent" ⛔ not reviving the name, and the reviewer of any later
version told the name was removed.

### STOP conditions — run at Task 0.1 (any one ⇒ stop and ask BigDev)

1. Any file under `packages/domain/src/memorial/`, `packages/contracts/src/memorial/`, `apps/api/src/modules/{memorial,memorial-review,memorial-takedown,public-pages}/`,
   `apps/admin/src/modules/{memorial-review,memorial-takedown}/`, `apps/mobile/app/(memorial)/`, `apps/mobile/components/memorial-authorship/`
   or `apps/public/src/{components/{FamilyMemorial,KinshipLattice}.astro,lib/family-memorial.ts,lib/sahyog-vivran.server.ts}` changed since `5af5d54d`.
2. Row `11b-5c-member-app-shows-the-memorial` moved off `backlog` (it builds a FOURTH reader of the version shown — the member app's
   memorial — and must apply removals: KR8). If 11b-5c is in flight, agree with its session which story adds the removal input to the shared read.
3. A ruling on PQ2 B's mechanics exists (`grep -n -i "own name\|named relative\|kinship removal" .decision-log.md` shows a Trustee-ratified entry newer than `-432`).
4. `MEMORIAL_SUBMISSION_AUTHORISATION_COPY_VERSION` is no longer v4, or v4's ⑤B sentence changed (this story builds what ⑤B promises).
5. Any `memorial_kinship_removal*` table, `kinshipRemov*` identifier or `memorial.kinship.remove*` action exists anywhere
   (`git grep -n -i "kinship_remov\|kinshipRemov" -- packages apps scripts` must be empty).
6. The memorial switch `MEMORIAL_AUTHORSHIP_ENABLED` is on anywhere (it must ⛔ not be — Row 41 open).

## Story

As **a living relative named on a deceased member's family list**,
I want to call the helpline and have **my own name** taken off the public memorial — without the family's memorial being taken down and
without any sign on the page that a name was there,
so that being named by a grieving family never puts my name on a public page against my wish.

As **the nominee who wrote the memorial**,
I want to be told in the app that a name was removed at that person's own request, and not to have my next version silently put it back
or silently drop it,
so that I know what the page shows and why.

As **the Trust's reviewer**,
I want to be told when a later version names again a person who asked to be removed,
so that I can review it knowing that request was made (`-428` PQ2 B's cost: *"the reviewer must be told"*).

## 📜 Policy meaning (AI-10-1 — read before the ACs)

⭐ **This story introduces no predicate that gates a member's access to a benefit, and changes none.** In the member's terms: *a relative
having their name taken off a memorial's family list changes nothing that any member, family or nominee receives — the list, and every
removal from it, is never read by a claim, a nominee check, the choice of neighbours asked about a death, or any eligibility rule.*
⭐ **Checked against the Niyamavali** (11b.5a's grep of 2026-10-30 — the rulebook defines no family of a deceased member and gives no
purpose for recording relatives; its memorial passages are §6.5 and Part 10 item (c) only) — **re-run the grep at Task 0.1** (`family`,
`relative`, `remov`, `memorial`, `helpline` in the main checkout's private `docs/legal/niyamavali.md`) and record the result here.
Expected: **no conflict; the rulebook is silent on a relative's removal.** ⚠ The "used for nothing else" half stays mechanical: the new
table joins 11b.5a's AC10 purpose pin (AC9 below).

## 🎯 What already EXISTS — read at `5af5d54d` (re-verify at Task 0.1)

| Need | What exists | Reuse? |
|---|---|---|
| The version shown | `shownMemorialLink(chain)` = `chain[latestApprovedIndex(chain)]` (`packages/domain/src/memorial/public-read.ts:41-44`); `latestApprovedIndex` (`status.ts:126`) = the newest `approved` / `approved_with_omissions` link with `withdrawal === null`; a take-down makes it `-1`. `readMemorialChain` (`submission.ts:50`) returns oldest → newest `{submission, decision, withdrawal}` (`.select()` — every column) | ⭐ The removal is keyed to THIS link's `submissionId` |
| ⚠ The fall-back | A Trust withdraw-approval (`memorial-review/handlers.ts:365`, `lockMemorialPool` :394, target `latestApprovedIndex` via `review.ts:51`) withdraws the shown version; an OLDER un-withdrawn approval then becomes the version shown again. A marker on the newer version does ⛔ not reach the older one | ⭐ KR6 |
| The pool lock | `lockMemorialPool` = `pg_advisory_xact_lock(hashtext('memorial:'||poolId))` (`submission.ts:42`); every memorial writer takes it FIRST, then re-reads the chain | ⭐ Reuse |
| The helpline module | `apps/api/src/modules/memorial-takedown/` — routes (`routes.ts`): five routes under `requireAdminSession`, `scopeResolutionHook`, `requirePermissionHook(deps, 'memorial.takedown', { dimension: 'pariwar' })` (:40); step-up only for `taken_down` (`stepUpForTakedown` :44-46, context `MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT = 'memorial_takedown'`, contracts `takedown.ts:25`); ⛔ none obeys the memorial switch (11b.4a MP13). Handlers (`handlers.ts`): `drive()` :158 (scope tx read → decrypt AFTER the tx; any sentinel ⇒ neutral 404 :200-207; unreadable list ⇒ words/photo/list null :210-218; `kinship = publicMemorialKinship(entries, kinshipOmissions.map(k => k.index))` :243-246; `shown = {submissionId, sentAt, words, hasPhoto, photoUrl, altText, kinship}` :248-256; audit `memorial.takedown.read` :273); `recordRequest()` :327 (`withCompensatingAudit` on `servicePool`, echoes `shownSubmissionId`, `409 shown_changed`); `decide()` :413; `withIdempotency` :91 (opt-in key ≤ 255, 24 h, claim → run (COMMIT) → `recordResult` — [[project_idempotent_write_handler_shape]]). Header :7-8: *"⛔ No note, ⛔ no reason: the operator records THAT the nominee asked, ⛔ not why"* | ⭐ KR2 adds ONE route + one drive-view field here |
| The take-down domain | `packages/domain/src/memorial/takedown.ts`: `readMemorialTakedownDrive` :142; `recordMemorialTakedownRequest` :201 (lock :214 → re-read → `shown_changed` :219); `decideMemorialTakedown` :280 (a `helpline` withdrawal on EVERY un-withdrawn link :315-332) | ⭐ Model the removal write on `recordMemorialTakedownRequest` |
| Take-down tables | Migration `0187_memorial-takedown.sql`: `memorial_takedown_requests` / `_outcomes` — ⛔ no Tier-1 column, ids + timestamps + `actor_id` + `actor_display` snapshot (CHECK non-blank); composite FKs `(pariwar_id, submission_id)` and `(pool_id, submission_id)` to `memorial_submissions`; `GRANT SELECT, INSERT` only (append-only by grants — ⛔ no trigger); RLS ENABLE + FORCE with per-command SELECT / INSERT policies on `pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid`; ⛔ no DELETE grant, ⛔ never `FOR ALL`; idempotent DDL | ⭐ KR1's table copies this shape |
| Permission | `memorial.takedown` (`permissions.ts:1558`, rationale :780-787), bound to `helpline_operator` (`roles.ts:84`, :831, :897) + derived `super_admin`; `memorial.review` → `trustee_panel`. `PERMISSION_CATALOG_VERSION = 68` | ⭐ KR4 |
| The grouping helper | `groupMemorialKinship(entries, leftOutIndexes = [])` (`packages/contracts/src/memorial/kinship.ts:94`) — `new Set(leftOutIndexes)`, skips those `i`, groups in `MEMORIAL_KINSHIP_RELATIONS` order, names in the family's order, ⛔ no empty row, drops `inPhoto`; out-of-range / NaN / negative / duplicate indexes silently ignored (pinned `packages/contracts/tests/memorial-kinship.test.ts:329,333`). `publicMemorialKinship` (`apps/api/src/modules/public-pages/memorial-public-text.ts:114`) = it + `isolateMemorialBidi` per name; callers `memorial-public-read.ts:85` and `memorial-takedown/handlers.ts:246` | ⭐ Reused UNCHANGED — removals join the left-out input (KL14's own words) |
| The public read | `readPublicMemorial` (`public-read.ts:58`) returns `{submissionId, …, kinshipCiphertext, kinshipOmissions: shown.decision?.kinshipOmissions ?? [], photo}`; `resolvePublicFamilyMemorial` (`memorial-public-read.ts`) decrypts AFTER the read, one decrypt rule (a bad list drops the WHOLE memorial), `kinship = publicMemorialKinship(entries, shown.kinshipOmissions.map(k => k.index))` :85. Page `Cache-Control: public, max-age=60, s-maxage=300` (`apps/public/src/pages/sahyog-vivran/[driveToken].astro:264`) | ⭐ KR5 adds `kinshipRemovedIndexes` |
| The family's view | `GET /api/v1/member/memorial` `view()` (`apps/api/src/modules/memorial/handlers.ts:352`): ⚠ reads the **HEAD** (`latest = chain[chain.length-1]`, :385), ⛔ not the version shown; `kinship` (head as SENT, :449), `kinshipLeftOut` (head's decision, :450); a list decrypt failure ⇒ `unavailable` + `canSend: false` (:389-420). Contract `MemorialMemberView` (`packages/contracts/src/memorial/dto.ts:51-104`, `kinship` :82, `kinshipLeftOut` :84, `guardianDeclaration` :89) | ⭐ KR7 adds what was removed from the version SHOWN |
| The family's screens | `family.tsx` :124 `sentList` (head's list, rows empty, a re-send) → button `memorial-family-start-from-sent` → `memorialKinshipStartFromSent(sentList, keepsPrevious)` (`apps/mobile/components/memorial-authorship/memorial-kinship.ts:65` — copies every entry; ⚠ left-out entries are ⛔ not filtered today — 11b.5a RD5). `outcome.tsx` :81-84 builds left-out lines from `view.kinshipLeftOut`, rendered only under `approved_with_omissions` (:182-187, `testID="memorial-kinship-left-out"`, copy `outcome.kinship_left_out` + `outcome.reason`) | ⭐ KR7 / KR8 |
| The review screen | `memorial-review/handlers.ts` `detail()` :184 — per version `kinship` with `inPhoto` (:210-222), `guardianDeclaration` (:227), `decision.kinshipLeftOut` (:238). `MemorialReviewPage.tsx` `VersionCard` :413 (entries :454-465, the decision's left-out list :526-536), `DecisionForm` :686 (per-entry checkbox + reason :851-868). ⛔ Nothing tells the reviewer of an earlier removal | ⭐ KR9 |
| The operator's screen | `apps/admin/src/modules/memorial-takedown/MemorialTakedownPage.tsx` (466 lines): `MemorialTakedownDrivePage` :161, shown block :262-300 (`<dl data-testid="takedown-kinship">`, `kinshipLabel(row.relation)` from `../memorial-review/i18n-en.js` :28, `row.names.join(', ')`), decide :381 with a two-step confirm (`takedown-take-down` → `takedown-confirm`, `takedown.confirm.latency` *"It leaves the page within about 5 minutes."*) and the step-up panel `takedown-step-up` :411-436. Copy `i18n-en.ts` (flat `takedown.*` keys, English-only) | ⭐ KR2 adds a per-entry "Remove at this person's request" control under the shown list |
| The AC10 purpose pin | `packages/domain/tests/memorial/kinship-purpose-pin.test.ts` — `GUARDED` (:37-38), `ALLOWED` (:41-73: domain `src/memorial/**`, `schema/memorial_*.ts`, …; api `modules/{memorial,memorial-review,memorial-takedown}/**`; admin `{memorial-review,memorial-takedown}/**`; mobile `(memorial)/**`, `components/memorial-authorship/**`); `apps/jobs` denied | ⭐ AC9 — the new identifiers join `GUARDED`; every new file already sits inside `ALLOWED` (verify) |
| Erasure | `anonymize.ts:200-245` scrubs `kinship_ciphertext` to the sentinel and KEEPS `kinship_omissions` indexes as governance history (comment :204). RLS spec `memorial-policy-regression.spec.ts`: `TABLES` (submissions, decisions, withdrawals), `SCRUBBABLE` (:55-59, five columns), the named-CHECK exact list (:313-334, fourteen) | ⭐ The new table has ⛔ no PII ⇒ ⛔ no scrub (KR1); it gets its OWN policy spec (the 0187 precedent: `memorial-takedown-policy-regression.spec.ts`) — the memorial spec's lists do ⛔ not move |

**What does NOT exist (checked by grep at `5af5d54d`):** any removal table, column, contract, route, audit action, copy key or admin
control for a relative's own name; any reviewer-facing signal about an earlier removal; any filter of removed entries in "Start from the
list I sent". `git grep -n -i "kinship_remov\|kinshipRemov" -- packages apps scripts` → empty.

## 🧭 Build decisions KR1–KR12 — ⏳ FOR BigDev AT TASK 0.2. ⭐ marks the recommendation.

### KR1 — The record: an append-only removal table, a MARKER per (submission, index) — ⛔ never a splice
⭐ **(a)** Migration `0236_memorial-kinship-removals.sql` (re-take the number): table `memorial_kinship_removals` — `removal_id uuid PK
DEFAULT gen_random_uuid()`, `pariwar_id uuid NOT NULL`, `pool_id uuid NOT NULL`, `submission_id uuid NOT NULL`, `entry_index integer NOT NULL
CHECK (entry_index >= 0 AND entry_index < 20)` (`MEMORIAL_KINSHIP_MAX_ENTRIES` — cite it in a comment, ⛔ no cross-file SQL constant),
`removed_at timestamptz NOT NULL DEFAULT clock_timestamp()`, `origin_removal_id uuid NULL` (KR6 — the removal this one was carried from;
self-FK `(pariwar_id, origin_removal_id)`), `actor_id uuid NOT NULL`, `actor_display text NOT NULL CHECK (length(btrim(actor_display)) > 0)`;
UNIQUE `(submission_id, entry_index)` (one removal per entry per version — the idempotent-repeat guard); UNIQUE `(pariwar_id, removal_id)`
(for the self-FK); composite FKs `(pariwar_id, submission_id)` and `(pool_id, submission_id)` → `memorial_submissions` exactly as 0187;
`GRANT SELECT, INSERT … TO twt_app` only; RLS ENABLE + FORCE; SELECT / INSERT policies on `app.pariwar_id` (0187's text); ⛔ no UPDATE,
⛔ no DELETE, ⛔ never `FOR ALL`; an index on `(pool_id)`. Idempotent DDL (0187's conventions). Drizzle schema
`packages/domain/src/schema/memorial_kinship_removals.ts` (+ `schema/index.ts`). **⛔ No name, ⛔ no relation, ⛔ no Tier-1 column, ⛔ no
caller detail** — the entry is identified by position in a write-once ciphertext (the name lives only in the submission's list).
⛔ The stored list is ⛔ never re-encrypted, rewritten or spliced (11b.5a RD2 — positions are stable only because the list is write-once;
the only UPDATE on `kinship_ciphertext` is the erasure scrub, which leaves a sentinel that drops the memorial).
**Why:** RD2's trigger is THIS story's creation: *"It must remove by marker, never splice, and pin that with a test."* The review's
`kinship_omissions` uses the same index model; the removal is a separate record because it is ⛔ not a review decision (`-428` reading;
`memorial_review_decisions` is one row per submission, written once by the reviewer). **Cost:** one more table, its RLS spec, its
purpose-pin entry. Rejected — **(b)** a column on `memorial_review_decisions` (it has ⛔ no UPDATE grant, and a reviewer's record would
carry a helpline act); **(c)** re-encrypt the list without the entry (a splice: every later index shifts, the review's
`kinship_omissions` would point at the wrong people, and the family's own record of what they sent would be rewritten).

### KR2 — The operator's act: one route, one confirm, on the take-down drive view
⭐ **(a)** `POST /api/v1/admin/memorial-takedowns/drives/:poolId/kinship-removals` (match the module's actual prefix — read `routes.ts`),
guards = the module's `guards` (KR4) + the step-up (KR4), body `MemorialKinshipRemovalInput = { shownSubmissionId: uuid, index:
int ≥ 0, callerAskedForOwnName: z.literal(true) }.strict()` (contracts `takedown.ts`). Server, under the pool lock (`lockMemorialPool`
FIRST, then re-read the chain — 11b.4a MP8 (c)'s window): `shown === null` or `shown.submissionId !== shownSubmissionId` ⇒ `409
memorial_takedown.shown_changed` (EXISTING code — reuse); the index must be an entry **visible now** — in range of the decrypted list (⚠
the list is decrypted BEFORE the lock, outside the tx — `submission.ts:9`: ⛔ no KMS call under the lock; pass its length
in and re-check `submissionId` under the lock), ⛔ not in the shown decision's `kinship_omissions`, ⛔ not already removed ⇒ otherwise `409
memorial_takedown.kinship_entry_not_shown` (NEW code — grep `MEMORIAL_TAKEDOWN_ERROR_CODES` first, footgun 63(b)); then INSERT the
marker (+ KR6's carried markers) in the same tx; `withCompensatingAudit` action `memorial.takedown.kinship_remove` with a request hash of
`{pool_id, shown_submission_id, index}` — ⛔ never the name or relation; `withIdempotency` namespace
`memorial-takedown:kinship-removal:${pariwar}:${poolId}`. `201 { removalId, carried: number }`. **The drive view** (`drive()`) gains
`shown.kinshipEntries: { index; relation; name }[] | null` — the entries VISIBLE now (after omissions and removals), each name through
the same bidi handling the review screen uses (`bidiVisible`) for the operator's eyes; ⛔ never `inPhoto` (KL15: the ticks are the
reviewer's and the family's only). **The screen:** under the shown list, one row per visible entry with a *"Remove at this person's
request"* button → a confirm step naming the entry, the script line (KR3), and *"It leaves the page within about 5 minutes."* (the
`s-maxage=300` fact) → step-up → done line. ⛔ No free-text field anywhere (the module's no-note rule).
**Why:** the operator already finds the drive here and sees what the public sees (11b.5a KL11); `-412` MP7's confirm-with-the-page mirror.
**Cost:** the `shown` block carries per-entry names WITH positions to the admin bundle (⛔ never public; the operator already sees the names
grouped). Rejected — **(b)** a separate admin page (a second lookup flow for the same drive); **(c)** route it through the take-down
request/outcome workflow (a 7-day nominee window and a call-back the relative cannot be given).

### KR3 — Who may ask, and what the operator checks (`-428`: *"the build's, with the cost accepted that it cannot prove identity"*)
⭐ **(a)** The operator acts on a caller who says they are the person on that entry and asks for **their own** name to be removed. The
input carries `callerAskedForOwnName: true` (the operator's attestation, like `calledBack: true`); the admin script (copy, KR11) says:
ask the caller to say their name and their relation to the member; act only if both match an entry; ⛔ never read the list out to the
caller (the caller must name themselves — reading it out discloses the family's list to anyone who phones); ⛔ never act for a third
person (a parent for an ADULT child, a spouse for a spouse) — ⚠ **a guardian for a CHILD on the list** is the one open case: **⭐ (a)
allow it** (a parent or guardian may ask for their child's own name — the declaration logic of `-426` runs the same way), recorded as
our reading. ⛔ No caller name, number or note is stored (KR1). **Cost (accepted by the Panel):** a family quarrel can play out through
it — anyone who knows a name and a relation can have it removed. Rejected — **(b)** a call-back to a number on record (the Trust holds
⛔ no number for a relative — collecting one would be a new purpose under `-398` MA2); **(c)** ⛔ no guardian case (a child cannot phone).
⚠ If BigDev reads the guardian case as the Panel's (it decides who may ask for a person's name — "who is told / who may ask" is a Panel
shape, [[feedback_told_line_must_not_carry_panel_choice]]), it joins PQ1 at Task 0.3 and the build ships (a) only for the person themselves until ruled.

### KR4 — Permission and step-up
⭐ **(a)** Reuse `memorial.takedown` (helpline_operator + derived super_admin) — ⛔ no new key, `PERMISSION_CATALOG_VERSION` stays 68;
step-up REQUIRED (the same OTP panel and `MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT`), because the act changes the public page like `taken_down`.
**Why:** same actor, same screen, a narrower power than the take-down the key already grants. **Cost:** least privilege is ⛔ not
separable (anyone who can take down can remove a name). Rejected — **(b)** a new key `memorial.kinship_remove` (catalog 69, a minted
authority-bearing key ⇒ an author-commit mint and every role/catalog pin moves); **(c)** ⛔ no step-up (a public-page change without it
would be the only one).

### KR5 — Every reader of the version shown applies the removals, through the ONE helper
⭐ **(a)** Domain: `readMemorialKinshipRemovals(tx, poolId)` returns every marker of the pool; `readPublicMemorial` gains
`kinshipRemovedIndexes: number[]` = the markers of the SHOWN submission; `readMemorialTakedownDrive` the same. API: both
`resolvePublicFamilyMemorial` (:85) and `drive()` (:246) pass `[...omissionIndexes, ...removedIndexes]` to `publicMemorialKinship` →
`groupMemorialKinship` (⛔ not changed). ⭐ **No trace:** a removed entry is indistinguishable from one never listed — the page, the wire
(⛔ no index, ⛔ no count, ⛔ no flag — 11b.5a Trap 8) and the take-down `shown` are byte-identical to a submission that never listed
it; removing the LAST visible entry removes the heading and the `<dl>` (11b.5a KL10's existing ≥ 1-row rule). ⛔ No change to
`apps/public` (the wire shape is unchanged). **Cost:** none new. Rejected — filtering at the page (the wire would carry the name).

### KR6 — The fall-back: a removal follows the person to an older version the page can fall back to
⭐ **(a)** At removal, in the same tx, a carried marker (`origin_removal_id` = the new marker) is written on **every OLDER un-withdrawn
approved version** of the chain whose list holds an entry **identical in relation and name** (code-point equality on the raw string —
names are ⛔ never normalised, Trap 12 of 11b.5a) that is visible on that version — so a Trust withdraw-approval that drops the page
back to an older version does ⛔ not put the name back. (The older lists are decrypted BEFORE the lock with the shown one; the lock
re-check covers the chain.) **Our reading (⛔ not ratified):** *"removes that one name … leaving no trace on the page"* covers every
version the PAGE can show without a new act by the family; the Panel's *"holds only for the version shown"* is about a NEW version the
family sends (KR9). **Cost:** a respelt name on an older version is ⛔ not caught (exact match only) — the reviewer who withdraws an
approval is ⛔ not told today; recorded as a known gap (KR9 (c) closes it if BigDev wants). Rejected — **(b)** the shown version only (a
withdraw-approval silently restores the name — the trace the Panel ruled out); **(c)** compute at read time from later markers (hidden
logic in every reader; ⛔ not explicit, ⛔ not auditable).

### KR7 — The family is told, in the app (`-428` PC1: *"which entry and why"*)
⭐ **(a)** `MemorialMemberView` gains `kinshipRemovedOnRequest: { relation; name }[]` — the entries removed from the version SHOWN (⚠
the view reads the HEAD; when the head is ⛔ not the shown version, the shown version's list is decrypted too — one more decrypt
counted, a failure ⇒ `unavailable` + `canSend: false` exactly as 11b.5a's rule); empty when nothing is shown (`taken_down` — nothing is
on the page to remove from). `outcome.tsx` renders, whenever non-empty and in ANY state where a version is shown, one line per entry:
copy **K-1** (⛔ not `outcome.reason` — a removal has ⛔ no reviewer reason): *"Removed from the family list at that person's own request:
{relation} — {name}"*, `{name}` bidi-isolated, `testID="memorial-kinship-removed"`. ⛔ No SMS, ⛔ no email — *"told in the app"*. **Cost:**
the nominee learns THAT the person asked (⛔ not who called). Rejected — **(b)** reuse `outcome.kinship_left_out` + a pseudo-reason (that is
the fifth reason the reading forbids).

### KR8 — "Start from the list I sent" does ⛔ not revive a removed name (KL14 design point (2))
⭐ **(a) omit** — `memorialKinshipStartFromSent` (`components/memorial-authorship/memorial-kinship.ts:65`) gains the view's removed
entries and drops every head entry identical in relation and name (code-point equality) to one of them; when it dropped any, `family.tsx`
shows copy **K-2**: *"Names removed at the person's own request were not copied."* The family may still type the name again (their
right — KR9 tells the reviewer). ⚠ It does ⛔ not fix 11b.5a RD5's *"re-seeds entries the Trust left out"* (a review omission is the
family's to reconsider; ⛔ not in scope). ⭐ **Row 11b-5c** (the member app's memorial — a reader of the version shown) must apply the
removals through KR5's read: Task 9 annotates its row. Rejected — **(b) flag** (copy the row with a warning — a tap away from sending
the name again; the omission is the safer default and the family is told).

### KR9 — The reviewer of a later version is told (`-428`: *"the reviewer must be told"*)
⭐ **(a)** The review detail gains, per version, `kinshipRemovedOnRequest: { relation; name; removedAt; fromSubmissionId }[]` = every
removal on ANY OLDER version of the chain (carried markers deduplicated by `origin_removal_id`), and on each entry of THAT version's
`kinship` a `sameAsRemoved: boolean` (relation + name code-point equal to one of them). `VersionCard` shows a banner when the list is
non-empty — copy **K-3** (English, admin): *"Earlier, at their own request, the helpline removed these names from the family list: …"* —
and marks a matching entry *"Asked to be removed earlier"*. ⭐ **What the reviewer may then do — build default: (a-i) TOLD ONLY** —
the review proceeds on the four reasons, ⛔ no new control; if the version is approved with the name, the person may call again (a new
removal on the new version). This is the Panel's cost **as put** (*"The removal holds only for the version shown … the reviewer must be
told"*) — a MATCH, ⛔ not a widening. ⚠ **(a-ii) — the open question (PQ1):** may the reviewer leave the re-named entry out **on that
person's earlier request**, without a new call (a carried removal written at the decision, ⛔ not a fifth review reason)? PC1 A as put lists
*"at the named person's own request"* as a ground for leaving an entry out, which reads as allowing it; the cost's *"holds only for the
version shown"* reads the other way. ⇒ ⭐ **Recommend: the build ships (a-i); BigDev applies the §0 gate at Task 0.2** — it decides what
the Trust DISCLOSES about a named person and whether a request outlives its version ⇒ ⭐ **the Panel's** (template §0: *"what the Trust
DISCLOSES about a person"*); if routed, the note is written at Task 0.3 from the template and the build does ⛔ not wait on it (a-i is the
ratified cost itself); a ruling for (a-ii) becomes an additive change (in this story if ruled before code review, else a minted row).
**(c) — optional:** the withdraw-approval form shows the same banner for the version that would come back (KR6's respelling gap). ⭐ Recommend
(c) **in**: it is one read the detail already has.

### KR10 — Undo
⭐ **(a) ⛔ No undo.** A wrong removal (a mistaken row, a false caller) is corrected by the family's next version — the nominee sends the
name again and the reviewer is told (KR9). **Why:** an undo is a second power over a living person's name with ⛔ no ruling behind it; the
table stays append-only by grants. **Cost:** an operator's slip takes a name off until the family re-sends (and over a clean `approved`
head, 11b.4 MA13 refuses a new Send ⇒ the nominee must ask for a take-down first, `-412` MP8 (b) — ⚠ heavy for an operator's mistake).
Rejected — **(b)** an operator undo within N minutes (a new authority; needs its own decision). ⚠ BigDev may prefer (b) — say so at Task 0.2.

### KR11 — Copy (⏳ BigDev approves at Task 0.2; Hindi then goes to the non-author review — Row 41 (s))

| # | Key | English | Hindi (draft — BigDev reads Hindi, [[user_bigdev_reads_hindi_member_copy]]) |
|---|---|---|---|
| K-1 | `memorial` `outcome.kinship_removed_on_request` | Removed from the family list at that person's own request: {relation} — {name} | उस व्यक्ति के अपने अनुरोध पर परिवार की सूची से हटाया गया: {relation} — {name} |
| K-2 | `memorial` `family.start_from_sent_removed` | Names removed at the person's own request were not copied. | जिन लोगों के अपने अनुरोध पर नाम हटाए गए थे, वे नाम कॉपी नहीं किए गए। |
| K-3 | admin `memorialReview.kinship.removedEarlier` (English) | Earlier, at their own request, the helpline removed these names from the family list: | — |
| K-4 | admin `memorialReview.kinship.sameAsRemoved` | Asked to be removed earlier | — |
| K-5 | admin `takedown.kinship.remove` | Remove at this person's request | — |
| K-6 | admin `takedown.kinship.script` | Ask the caller to say their own name and how they are related to the member. Do not read the list out. Remove a name only if the caller is that person, or the parent or guardian of that child. | — |
| K-7 | admin `takedown.kinship.confirm` | Remove {relation} — {name} from the page? It leaves the page within about 5 minutes. The family will be told in the app that it was removed at that person's request. | — |
| K-8 | admin `takedown.kinship.done` / `error.memorial_takedown.kinship_entry_not_shown` | That name has been removed. / That name is no longer on the page. Reload to see what the page shows now. | — |

⚠ Admin copy passes the microcopy gate — ⛔ no "receipt" / "report" / "invoice" anywhere in admin copy, test ids OR comments
([[project_microcopy_gate_scans_admin_code]]). Every interpolated key gets a real-`t()` leg ([[feedback_stub_must_call_not_transcribe]]).

### KR12 — Counsel, the words, the photo, go-live
⭐ **(a)** Counsel: *whether a named person has a legal right to removal* stays carried (the 11b.4 counsel item, extended by 11b.5a) — ⛔
not asked by this story, ⛔ not a blocker ([[project_dpdpa_counsel_engaged_but_unrecorded]]). **The words:** a relative named in the family's
WORDS is ⛔ not removable by this act (`-428` dated note (2)); the operator script (K-6) says the helpline can take the name off the list
only, and offers nothing else — recorded as a known gap, ⛔ not a new act. **The photo:** ⛔ not asked of the Panel; ⛔ not built (KL15's tick
is ⛔ not shown to the operator). **Go-live:** this row `done` discharges one leg of Row 41 (r) — Row 41 is ⛔ not marked MET (11b-5c and
the rest stay open); a dated annotation records it at Task 9.

## Acceptance Criteria

### AC0 — Governance before code
**Given** Task 0 **Then** (1) BigDev's answers to KR1–KR12, the copy K-1…K-8 and the §0 call on PQ1 are recorded verbatim under each;
(2) if PQ1 is routed, the note `_bmad-output/planning-artifacts/trustee-panel-routing-note-<date>-11b5b-kinship-removal.md` is written FROM
THE TEMPLATE (by path, ⛔ never a copied shape), committed **alone**, and every record reads *"prepared for relay — ⛔ not yet sent"* until BigDev
confirms; the agent ⛔ never sends it; (3) our author-commit `-NNN` (KR1–KR12 as answered; mints the table, the route, the error code
`memorial_takedown.kinship_entry_not_shown`, the audit action, the copy keys; supersedes ⛔ nothing ratified; names KR3 / KR6 / KR9 (a-i)
as readings) is committed **alone** before records and code ([[feedback_governance_commits_precede_implementation]]); (4) every number is
re-taken immediately before its own commit.

### AC1 — The record (KR1)
**Then** migration `0236` (re-taken) creates `memorial_kinship_removals` as KR1, idempotent (`psql -f` twice succeeds), ⛔ no PII column,
`GRANT SELECT, INSERT` only, RLS ENABLE + FORCE with SELECT / INSERT policies; its journal `when` is later than every entry on every
branch; it is ⛔ never regenerated once applied ([[project_live_db_test_gotchas]]); a NEW policy spec
(`packages/domain/tests/integration/rls/memorial-kinship-removals-policy-regression.spec.ts`, the takedown spec's shape) proves: UPDATE
and DELETE refused, cross-Pariwar SELECT / INSERT refused, the UNIQUE `(submission_id, entry_index)`, the `entry_index` CHECK, the FKs
(a submission of another pool refused); ⭐ **a splice test:** after a removal, `kinship_ciphertext` of the submission is byte-identical to
before (RD2's pin — "remove by marker, never splice").

### AC2 — The act (KR2, KR3, KR4)
**Given** a drive with a shown version whose list has visible entries **When** a helpline operator with a step-up removes one **Then** one
marker row is written (+ KR6's carried rows), one audit line `memorial.takedown.kinship_remove` (hash of pool, shown submission, index — a
leg asserts the payload holds ⛔ no name and ⛔ no relation), `201 {removalId, carried}`; and it is refused, writing ⛔ no row: without
`memorial.takedown` (403), without step-up, with `callerAskedForOwnName` absent or `false` (400, `.strict()`), with an extra key (400), when
the shown version changed (`409 memorial_takedown.shown_changed` — a race leg: a withdraw-approval or a newer approval between the view
and the act), for an index out of range, left out by review, or already removed (`409 memorial_takedown.kinship_entry_not_shown`), when
nothing is shown (taken down — 409 `shown_changed`); an idempotent replay returns the first result; concurrent removals of the same entry
yield ONE row (the UNIQUE + lock — [[project_row_lock_waiters_need_recursive_blocking_walk]] for the race legs); ⛔ no KMS call under the
lock (decrypt before; a source pin or a spy leg).

### AC3 — No trace (KR5)
**Given** a shown list `son A, wife W, son B` **When** `son B` is removed **Then** the public wire's `kinship` equals, with `toEqual`, the wire for
a submission that listed `wife W, son A` only (INTERLEAVED input — 11b.5a AC7's pattern), and the rendered page is byte-identical (a
built-server leg if the 11b.4a render spec can seed it; else record the substitution as 11b.5a RP27 did); removing every visible entry
removes the heading and the `<dl>`; the wire carries ⛔ no index, ⛔ no count, ⛔ no removal flag (a leak leg on the memorial object); the
take-down `shown.kinship` equals the public rows (one helper — 11b.5a AC8's comparison extended); a removal combined with a review
omission on the same version leaves out both.

### AC4 — The fall-back (KR6)
**Given** versions v1 (approved, lists `son B`) and v2 (approved, shown, lists `son B`) **When** `son B` is removed on v2 **Then** a carried
marker is written on v1 with `origin_removal_id` = v2's marker; after a Trust withdraw-approval of v2, the page shows v1 **without**
`son B`; an older version whose entry differs by one code point gets ⛔ no marker (the exact-match leg); a withdrawn or `not_approved`
older version gets ⛔ no marker.

### AC5 — The family is told (KR7, KR8)
**Then** the member view carries `kinshipRemovedOnRequest` for the SHOWN version (a leg where head ≠ shown: v1 shown with a removal, v2
pending — the view still reports v1's removal); `outcome.tsx` shows K-1 per removed entry in every state with a shown version, ⛔ not under
`taken_down`, ⛔ not through `outcome.reason`; "Start from the list I sent" omits a removed entry (relation + name exact) and shows K-2 only
when it omitted one; a head entry with a respelt name is copied (exact match only — the leg records it); a shown-version list decrypt
failure sets `unavailable` + `canSend: false`.

### AC6 — The reviewer is told (KR9)
**Then** a later version's review detail carries `kinshipRemovedOnRequest` (each origin once — carried markers ⛔ never doubled) and
`sameAsRemoved` per entry; `VersionCard` shows K-3 and marks K-4; a version with ⛔ no earlier removal shows ⛔ no banner; under (a-i) the
`DecisionForm` and `validateMemorialDecision` are unchanged (a source pin: ⛔ no fifth value in `MEMORIAL_REVIEW_REASONS`, the pgEnum
unchanged); if KR9 (c) is in, the withdraw-approval form shows the banner for the version that would come back.

### AC7 — The operator's screen (KR2, KR11)
**Then** the drive view's `shown.kinshipEntries` lists exactly the visible entries with their indexes and ⛔ no `inPhoto`; the screen
shows one remove control per entry, the script K-6, the two-step confirm K-7, the step-up, and the done / refusal lines; a `409
kinship_entry_not_shown` reloads the drive; ⛔ no free-text input exists on the screen (a DOM leg); admin tests in
`apps/admin/tests/memorial-takedown.test.tsx`.

### AC8 — Erasure
**Then** `anonymizeMember` needs ⛔ no change (the new table has ⛔ no PII — a leg or a pinned comment says so, beside the existing
"`kinship_omissions` indexes kept as governance history" line); the erasure legality is unchanged (`-423` + row 6-38's lock — read it on
`main` before writing the sentence; ⛔ never "erased with the record" unqualified — [[feedback_trace_internal_state_never_cite_decision_text]]).

### AC9 — Purpose limitation, mechanically
**Then** `kinship-purpose-pin.test.ts`'s `GUARDED` gains `memorial_kinship_removals|memorialKinshipRemovals|kinshipRemovedIndexes|kinshipRemovedOnRequest`;
every new file sits in `ALLOWED` (domain `src/memorial/**` + `schema/memorial_*.ts`, api `memorial-takedown/**` / `memorial/**` /
`memorial-review/**` / `public-pages/memorial-public-*.ts`, admin, mobile) — paste the grep, ⛔ never a recalled list; a planted reference
outside the list is proven RED ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### AC10 — Gates
**Then** green: `i18n-parity` (K-1, K-2 in en + hi `memorial.json`); a real-`t()` leg for K-1 / K-2 / K-7 in their renderers; `microcopy`
(admin copy and test ids); `friction-budget` (a new 11b.5b disposition block — AC-4 fires on an `apps/mobile/` diff; the baseline ⛔
never raised — [[project_friction_budget_baseline_ratchet]]); `contracts:check-openapi-determinism` (`pnpm contracts:emit-openapi`,
committed — compare with YAML anchors resolved, [[project_openapi_yaml_anchor_renumbering]]); `db-check`; `pii-scrape`;
`contracts:check-pii-scrape`; the source fence in the `apps/api` unit suite ([[project_source_fence_lives_in_api_unit_suite]]).

### AC11 — Nothing goes live
**Then** `MEMORIAL_AUTHORSHIP_ENABLED` stays off; Row 41 gets a dated annotation (this row `done` ⇒ (r)'s 11b-5b leg discharged; 11b-5c and
the other legs open; ⛔ no criterion marked MET by this story beyond what is literally true); row 11b-5c's comment gains *"must apply
kinship removals through `readPublicMemorial`'s `kinshipRemovedIndexes` (Story 11b.5b KR5/KR8)"*; the un-attested items (Story 0.9;
device / TalkBack (non-blocking — `-568`) / real-browser passes of the operator screen; the Hindi review of K-1 / K-2) are recorded as
carried, ⛔ not closed.

### AC12 — Done means a clean gate on the committed tree
**Then** the row moves `review` → `done` only after `pnpm ci:local` all green on the COMMITTED tip, on a fresh database NAMED `twt_dev`
in its own container ([[project_known_livedb_test_failures]]), with `DATABASE_URL` set on the push
([[project_prepush_hook_inherits_5432]]); a red run is re-run and recorded, ⛔ never skipped; landing by fast-forward
(`scripts/land.sh --dry-run <pr>` first — [[feedback_land_prs_by_fast_forward]]).

## Tasks / Subtasks

- [ ] **Task 0 — Preflight and decisions (AC0)** ⛔ no code
  - [ ] 0.1 `git fetch origin`; rebase onto `origin/main` if it moved; re-diff from `5af5d54d`; run STOP 1–6; re-take every number in the
    header across all branches and worktrees (`git for-each-ref refs/heads refs/remotes` + `git show <ref>:…`); re-run the Niyamavali grep
    (Policy meaning); `grep -c '\bKR[0-9]' .decision-log.md` (expect 0).
  - [ ] 0.2 BigDev answers KR1–KR12 (each ⭐ or an alternative), approves K-1…K-8 (Hindi read by BigDev), and makes the §0 call on PQ1
    (KR9 (a-ii)) and on KR3's guardian case. Record verbatim; story version bump.
  - [ ] 0.3 IF routed: write the note from the template (the question in plain words — *"When a family sends the memorial again and names
    a person who earlier asked to have their name removed, may the reviewer leave that name out on the earlier request, or only tell
    the family's reviewer and wait for the person to call again?"* — the one fact: *the request was made about the version then on the
    page*; options with a cost on every option; evidence last; E-commands RUN); commit **alone**; ⛔ never send.
  - [ ] 0.4 Re-take the decision id; write the author-commit `-NNN`; commit **alone**.
- [ ] **Task 1 — Records** — sprint row `ready-for-dev` → `in-progress`; `deferred-work.md` dated lines (⛔ no "Closed by" before code): 11b.5a
  RD2 (*"homed by 11b.5b KR1 — marker table; ⛔ not closed until done"*), RD9 (the shapes this story touches), the counsel item (KR12 unchanged);
  ledger.
- [ ] **Task 2 — Migration + schema (AC1)** — re-take the number and `when`; write `0236_memorial-kinship-removals.sql` (0187's
  conventions); Drizzle schema + `schema/index.ts`; apply on your own container; the policy spec + the splice leg.
- [ ] **Task 3 — Domain (AC2, AC4)** — in `packages/domain/src/memorial/` (a new `kinship-removal.ts` or beside `takedown.ts`):
  `readMemorialKinshipRemovals`, `recordMemorialKinshipRemoval(tx, input)` (lock FIRST → re-read chain → `shown_changed` → visibility
  checks using the pre-decrypted lists' facts passed in → insert + carried inserts); extend `readPublicMemorial` /
  `readMemorialTakedownDrive` with `kinshipRemovedIndexes`. Unit + live-DB legs (separate transactions for ordering —
  [[project_db_clock_ordering_tests_tie]]; 23505 under SAVEPOINT if a leg expects a UNIQUE violation inside a tx —
  [[project_domain_limit_clamp_and_savepoint_retry]]).
- [ ] **Task 4 — Contracts (AC2, AC5, AC6, AC7)** — `MemorialKinshipRemovalInput`, the response, `shown.kinshipEntries`, the error code,
  `MemorialMemberView.kinshipRemovedOnRequest`, `MemorialReviewVersion.kinshipRemovedOnRequest` + `sameAsRemoved`; contracts tests (outside
  tsc — fix fixtures for new required fields, [[project_contracts_tests_outside_tsc]]); ⛔ never a contracts helper called from domain
  ([[project_contracts_domain_bundle_boundary]]); `pnpm contracts:emit-openapi`.
- [ ] **Task 5 — API (AC2, AC3, AC5, AC6)** — the route + handler (`withIdempotency` → decrypt the shown list and the older approved lists
  OUTSIDE any tx → `withCompensatingAudit` mutate); `drive()` and `resolvePublicFamilyMemorial` pass the union; the member view's shown-version
  read; the review detail's chain read. Integration specs: `apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts` (+ a race
  leg in `races.spec.ts`, + `actor-denial.spec.ts`), `apps/api/tests/integration/memorial/kinship.spec.ts` (the AC3 interleaved wire leg).
- [ ] **Task 6 — Admin (AC6, AC7)** — the take-down drive page controls + copy; `VersionCard` banner + marks (+ KR9 (c) if in); tests.
- [ ] **Task 7 — Mobile (AC5)** — `outcome.tsx` K-1; `memorialKinshipStartFromSent` + `family.tsx` K-2; `memorial.json` en + hi; render +
  unit legs (real `t()`); ⚠ `useT()` defeats memo ([[project_uset_fresh_closure_memo_trap]]).
- [ ] **Task 8 — Pins and gates (AC8, AC9, AC10)** — purpose pin; erasure comment/leg; microcopy; friction block; openapi; `db-check`.
- [ ] **Task 9 — Mutants, records, done (AC11, AC12)** — RED on named mutants (drop the removal from the union; splice the list; skip the
  lock re-check; carry on a one-code-point-different name; send a name in the audit hash) — each restored byte-identical; list what was
  ⛔ not mutated; Row 41 + row 11b-5c annotations; `deferred-work.md`; `ci:local` on the committed tip; story → `review`.

## Dev Notes

### Traps

1. **Positions are the identity.** The list is write-once; an index is stable ONLY because nothing rewrites `kinship_ciphertext` except
   the erasure scrub (which drops the memorial). ⛔ Never re-encrypt, filter-and-store or "clean up" a list. RD2's pin (AC1) guards it.
2. **The version shown ≠ the head.** The public read, the take-down view and (later) 11b-5c read `latestApprovedIndex`; the family's view
   reads the HEAD. Every new field says which one it is about (11b.5a RD9 — `kinship: null` already means different things per layer).
3. **Encrypt / decrypt outside the lock** (`submission.ts:9`) — a KMS call under `pg_advisory_xact_lock` stalls every write on the pool.
   Decrypt first, then lock + re-read + re-check `submissionId`; if the shown version changed, `409` — ⛔ never decrypt again under the lock.
4. **No trace means no trace.** ⛔ no index, ⛔ no count, ⛔ no flag on the wire; the grouping helper unchanged; a removal looks exactly like a
   never-listed entry (11b.5a Trap 8; `-411` item 3's hiding).
5. **⛔ No fifth reason.** `MEMORIAL_REVIEW_REASONS`, the pgEnum `memorial_review_reason` and `memorial_kinship_omissions_valid` do ⛔ not
   change; the family's line is K-1, ⛔ never `outcome.reason` (KL14's comment block).
6. **Names are never touched.** Matching (KR6, KR8, KR9) is code-point equality on the raw strings — ⛔ no `trim()`, ⛔ no `normalize()`, ⛔ no
   case-folding ([[feedback_never_mangle_member_names]]). A respelt name is ⛔ not matched — that is a recorded gap, ⛔ not a bug to "fix" with fuzzy matching.
7. **The operator never reads the list to the caller.** The script and the screen order (the caller names themselves first) protect the
   family's list from anyone who phones.
8. **The append-only shape is grants, ⛔ not a trigger** (0187's). A new scrubbable column would need the guard function REPLACED
   ([[project_append_only_guard_names_erasure_columns]]) — this table has none, keep it that way.
9. **Compensating audit + emit = 2 prod rows** ([[project_compensating_audit_plus_emit_writes_two_prod_rows]]) — the removal is a write:
   chain audit only; pin the sink count.
10. **Pool-state producer.** The memorial exists only on a `closed` / `settled` pool and ⛔ no production code moves a pool there (Row 41
    (f)) — tests seed the state.
11. **The page cache.** `s-maxage=300`: the removal leaves the page within ~5 minutes — K-7 says so; ⛔ never the word "immediately".
12. **Fastify:** never share a preHandler array between routes ([[project_rate_limit_prehandler_hook_order]]) — spread the module's `guards`.

### Architecture compliance
- Tier-1: the removal record holds ⛔ no PII (ids, an index, timestamps, a staff snapshot); the name stays in the Tier-1 ciphertext.
- RLS on `app.pariwar_id`, per-command policies, ⛔ never `FOR ALL`; append-only by grants; migrations hand-written, idempotent, ⛔ never regenerated.
- Audit through `withCompensatingAudit` (the module's pattern); idempotency claim → COMMIT → `recordResult`.
- ⛔ No new permission key, role, event or job (KR4 (a)).

### Library / framework
⛔ No new dependency. Fastify, Drizzle + hand SQL, Zod (contracts), React (admin, English-only), Expo Router + Tamagui (mobile — ⚠
[[project_tamagui_button_text_one_line]] for the K-5 button text). Web research: ⛔ none needed — no library or API changes.

### File structure (NEW / UPDATE — verify each path at Task 0.1)
- NEW `packages/domain/migrations/0236_memorial-kinship-removals.sql`; UPDATE `meta/_journal.json`
- NEW `packages/domain/src/schema/memorial_kinship_removals.ts`; UPDATE `schema/index.ts`
- NEW/UPDATE `packages/domain/src/memorial/{kinship-removal.ts|takedown.ts}`, `public-read.ts`, `index.ts`
- UPDATE `packages/contracts/src/memorial/{takedown,dto}.ts` (+ tests); `openapi/v1.yaml` (emitted)
- UPDATE `apps/api/src/modules/memorial-takedown/{routes,handlers}.ts`, `apps/api/src/modules/memorial/handlers.ts`, `memorial-review/handlers.ts`, `public-pages/memorial-public-read.ts`
- UPDATE `apps/admin/src/modules/memorial-takedown/{MemorialTakedownPage.tsx,i18n-en.ts}`, `apps/admin/src/modules/memorial-review/{MemorialReviewPage.tsx,i18n-en.ts}`
- UPDATE `apps/mobile/app/(memorial)/{outcome,family}.tsx`, `apps/mobile/components/memorial-authorship/memorial-kinship.ts`, `packages/i18n/locales/{en,hi}/memorial.json`
- UPDATE `packages/domain/tests/memorial/kinship-purpose-pin.test.ts`, `friction-budget.md`
- NEW tests: the policy spec, `kinship-removal.spec.ts` (api), domain live-DB legs; UPDATE `races.spec.ts`, `actor-denial.spec.ts`, `kinship.spec.ts`, admin + mobile tests
- ⛔ no `apps/public` changes (the wire shape is unchanged — if a change appears necessary, STOP: it would be a trace).

### Testing standards
- Live-DB specs `describe.skipIf(!hasDatabase)`, run in `integration-tests` on your own container, DB NAMED `twt_dev`; a domain red hides 8
  packages — re-run the whole job ([[project_known_livedb_test_failures]]); `docker stop` of a `--rm` DB deletes it.
- Heavy live-DB tests need their own timeout (the domain package has ⛔ no `testTimeout` — [[project_ci_flakes_seen_2026_12_02]]).
- Synthetic names only (`-398` MA2: ⛔ no real-looking relative lists in fixtures); include a Devanagari name and a bidi control in the exact-match legs.
- `vitest -t` is a regex ([[project_vitest_t_filter_regex_false_green]]).
- Review the PATCH diff after any "apply all" ([[feedback_review_the_fix_diff_before_commit]]).

### Previous story intelligence (11b.5a, done; 11b.4a, done)
- 11b.5a built every reader this story extends and named this story's two hard points: RD2 (marker, ⛔ never a splice) and KL14's design points.
  Its review deferrals that touch these shapes: RD5 (start-from-sent re-seeds left-out entries — ⛔ not in scope), RD9 (shape drift — don't add
  a fifth name for the same thing: call it `kinshipRemoved…` everywhere), RD11 (operator names joined with `, `), RD17 (unreadable list on
  the helpline screen).
- 11b.4a (the take-down) set the module pattern: the shown version echoed by the client and re-checked under the lock (`409
  shown_changed`), ⛔ no note, ⛔ no reason, the compensating audit, step-up for the public-page change, ⛔ no `family_asked` reason minted (MP2 — the
  same "no fifth ground" logic as KR's).
- 11b.5a wire legs ran "⛔ not yet run" on a live DB at one point (RP27) — run every live spec you touch before claiming it.

### Git intelligence (last 5 commits on `main`)
All 13.3d (field-worker numbers) — ⛔ no memorial code touched since 11b.5a. Pattern to copy: a `decision(…)` commit alone, then
`records(…)`, then `feat(…)`, then `fix(…): code review rounds`, then `records(…): LANDED` — each commit one kind.

### References
- `.decision-log.md`: `-428` (items 2, 3, the readings, the dated note (2)–(3)), `-431` (KL14, §3), `-426`, `-432`, `-412` (MP2, MP7, MP8),
  `-411` (item 3), `-391` (item 7), `-398` (MA2), `-423`, `-568`.
- `_bmad-output/implementation-artifacts/11b-5a-kinship-capture-and-lattice.md` (KL5, KL6, KL10, KL11, KL14, KL15, Traps, RD1–RD19).
- `_bmad-output/implementation-artifacts/11b-4a-family-memorial-public-render.md` (the take-down).
- `sprint-status.yaml` rows `11b-5b-…`, `11b-5c-…`; `docs/launch-gate-inventory/inventory-roster.md` Row 41 (r), (s).
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` (by path, if PQ1 is routed).
- `epics.md`: ⛔ no story block for 11b.5b (the row was minted outside the epic's list — the 11b-2a / 11b-4a / 11b-5a precedent); the
  dated note under Story 11b.5 names this row.

### Questions for BigDev (Task 0.2) — saved for the end
1. KR1–KR12: take each ⭐, or say which alternative.
2. KR9 PQ1 — is "may the reviewer act on the earlier request" the Panel's (recommend: yes, route; build ships told-only meanwhile)?
3. KR3 — may a parent or guardian ask for a CHILD's own name (recommend: yes, as our reading — or route with PQ1)?
4. KR10 — ⛔ no undo, or an operator undo window?
5. K-1…K-8 copy and the two Hindi lines.

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List
- 2026-12-10 — Story created (`bmad-create-story 11b.5b`). Ultimate context engine analysis completed — comprehensive developer guide created. Status `ready-for-dev`; Task 0 (BigDev's answers) precedes any code.

### File List

## Change Log
| Date | Version | Change |
|---|---|---|
| 2026-12-10 | v1.0 | Created from row `11b-5b-kinship-named-relative-removal` (minted by 11b.5a, `-428` PQ2 B / `-431` KL14) at `5af5d54d`; ledger `2026-12-10c`. |
