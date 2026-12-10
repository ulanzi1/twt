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
  branch ([[project_sibling_migration_when_order_shared_db]]); 13-3e's `0235` has journal `when` `1797999900000` — this story's must be later) ·
  `PERMISSION_CATALOG_VERSION` — **unchanged by this story** (KR4 (a)); `main` holds 68 (`packages/domain/src/rbac/permissions.ts:969`),
  ⚠ the 13-3e branch raises it to 69 — whatever is current when this story lands stays as it is · ADR ⛔ none expected · launch-gate roster ⛔ no new row (this row is already a leg of Row 41 (r)) ·
  ledger: `main` holds `2026-12-09y`; the 13-3e branch holds `-09z`/`-09aa`/`2026-12-10a`/`-10b` ⇒ this creation is **`2026-12-10c`** (⚠ RELABELLED `2026-12-10d` at the rebase onto `00ed4c26` — 13-3e landed its own `-10c` on `main`).
⭐ WORKTREE: `.claude/worktrees/11b-5b-kinship-named-relative-removal`, branch `story/11b-5b-kinship-named-relative-removal` (created from
`5af5d54d`; upstream `origin/main` — push the FIRST time with an explicit refspec `git push -u origin story/11b-5b-…:story/11b-5b-…`,
[[project_story_branch_upstream_is_main]]). A peer interactive session shares the main checkout ⇒ ⛔ never `cd` there; use absolute paths
inside this worktree. `hooksPath` is ABSOLUTE ([[project_hookspath_absolute_main_checkout]]) — the main checkout's hook runs.
⭐ LETTERS: `KR1–KR12` = this story's build decisions (⛔ no prior `KR` in `.decision-log.md` — `grep -c '\bKR[0-9]'` = 0 at creation);
`PQ1` = the one question this story may put to the Panel, in three limbs — (a) a newer version (KR9), (b) an older version the page
falls back to (KR6), (c) a guardian for a child (KR3) — one note (Task 0.3, only for the limbs BigDev's §0 answer at Task 0.2 routes). Other stories'
letters are cited qualified (`11b.5a KL14`, `11b.5a RD2`, `11b.4a MP8`).
⚠ GLYPH INVERSIONS UPSTREAM: `deferred-work.md`'s 11b.4 section, its 6.27a section and `-416` carry ⛔ markers with the negator MISSING.
⛔ Never copy text from those; quote the story files, the decision log's clause text read in context, or the code.
⚠ PRIVATE CORPUS: `docs/legal/` is ABSENT from this repository by design (`-167`; [[project_legal_corpus_private_repo_split]]). Cite by
section number only; ⛔ never paste its text into a tracked file.
-->

# Story 11b.5b: Kinship — a Named Relative's Own Name Removed through the Helpline

Status: review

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
| **`2026-12-10-575`** (Trustee-ratified, DR + KB) — this story's note, *"Q1 A, Q2 A, Q3 A"* | **Q1 A** a newer version naming the person again: the reviewer TOLD only (KR9 (a-i)). **Q2 A** an older version that comes back after a Trust withdraw-approval may show the name; the reviewer is WARNED first (KR6 (b) + K-13 — the warning MUST be built). **Q3 A** the person only — ⛔ never a parent or guardian for a child (KR3); v4 ⑤B stands, ⛔ no v5. Each was our build's MATCH; ⚠ ⛔ not our suggestion (B). The author-commit is [`-574`](../../.decision-log.md) (KR1–KR12 as answered). |
| **v4 permission ⑤B** (`packages/domain/src/memorial/authorisation-copy.ts` `'2026-10-31.v4-pending-hi-review'`, current) | Already PROMISES this: *"…the helpline will not remove it at anyone else's request — except that a person named in the family list may ask for their own name to be removed."* ⇒ v4 is ⛔ never live with the switch on unless THIS row is `done` (launch-gate Row 41 (r)). If this row is descoped, a v5 without ⑤B's exception is minted before go-live. ⚠ ⑤B is what the FAMILY agreed to at Send, and v4 can ⛔ never be edited: it names **the person** asking for **their own** name — anyone else asking (KR3's guardian case) goes beyond it. |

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
✅ **Re-run 2026-12-10 (recorded in `-574`): SILENT — ⛔ no conflict.** *family* 1 and *relative* 1 (both the claim-initiation line), *memorial*
1 (the public outcomes line, consent-gated), *helpline* 2 and *remov* 4 (sanctions and rosters, unrelated); परिवार / रिश्तेदार / स्मृति / हटा 0. ⚠ The "used for nothing else" half stays mechanical: the new
table joins 11b.5a's AC10 purpose pin (AC9 below).

## 🎯 What already EXISTS — read at `5af5d54d` (re-verify at Task 0.1)

| Need | What exists | Reuse? |
|---|---|---|
| The version shown | `shownMemorialLink(chain)` = `chain[latestApprovedIndex(chain)]` (`packages/domain/src/memorial/public-read.ts:41-44`); `latestApprovedIndex` (`status.ts:126`) = the newest `approved` / `approved_with_omissions` link with `withdrawal === null`; a take-down makes it `-1`. `readMemorialChain` (`submission.ts:50`) returns oldest → newest `{submission, decision, withdrawal}` (`.select()` — every column) | ⭐ The removal is keyed to THIS link's `submissionId` |
| ⚠ The fall-back | A Trust withdraw-approval (`memorial-review/handlers.ts:365`, `lockMemorialPool` :394, target `latestApprovedIndex` via `review.ts:51`) withdraws the shown version; an OLDER un-withdrawn approval then becomes the version shown again. A marker on the newer version does ⛔ not reach the older one | ⭐ KR6 — a §0 limb (PQ1 (b)); the build default is BigDev's |
| The pool lock | `lockMemorialPool` = `pg_advisory_xact_lock(hashtext('memorial:'||poolId))` (`submission.ts:42`); every memorial writer takes it FIRST, then re-reads the chain | ⭐ Reuse |
| The helpline module | `apps/api/src/modules/memorial-takedown/` — routes (`routes.ts`): five routes under the prefix **`/api/v1/p/:pariwarId/memorial-takedowns/`** (:50-79 — ⛔ not `/api/v1/admin/…`), guarded by ONE `guards` array (:41: `requireAdminSession`, `scopeResolutionHook`, `requirePermissionHook(deps, 'memorial.takedown', { dimension: 'pariwar' })`) passed BY REFERENCE to four routes (:51,56,63,71) and spread only for the outcome route (:82); step-up only for `taken_down` (`stepUpForTakedown` :45-47, body-conditional, context `MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT = 'memorial_takedown'`, contracts `takedown.ts:25` — its doc: contexts have ⛔ no registry, a free string, so route AND admin caller import the constant). ⚠ **The step-up is a session WINDOW, ⛔ not a token:** `requireStepUp` (`apps/api/src/modules/step-up/gate.ts:16-23`) checks only `session.elevatedUntil > now && session.elevatedAction === ctx`; the window is 5 minutes (set at `step-up.handlers.ts:88`) and nothing consumes it — one OTP covers every act with that context for 5 minutes. Every OpenAPI path is registered by name in `packages/contracts/scripts/emit-openapi.ts` (~:5109-5122 schemas, ~:5185 paths); the admin calls live in `apps/admin/src/api/client.ts` (:301-310 imports every `MemorialTakedown*Input`) and `hooks.ts`; ⛔ none obeys the memorial switch (11b.4a MP13). Handlers (`handlers.ts`): `drive()` :158 (scope tx read → decrypt AFTER the tx; any sentinel ⇒ neutral 404 :200-207; unreadable list ⇒ words/photo/list null :210-218; `kinship = publicMemorialKinship(entries, kinshipOmissions.map(k => k.index))` :243-246; `shown = {submissionId, sentAt, words, hasPhoto, photoUrl, altText, kinship}` :248-256; audit `memorial.takedown.read` :273); `recordRequest()` :327 (`withCompensatingAudit` on `servicePool`, echoes `shownSubmissionId`, `409 shown_changed`); `decide()` :413; `withIdempotency` :91-111 (opt-in key ≤ 255, 24 h; the guards run first as preHandlers, then header check → claim → replay or `409` in-progress → run (COMMIT) → `recordResult`, `release` on throw — [[project_idempotent_write_handler_shape]]; ⚠ a replay does ⛔ not compare the body, and a replay after the step-up window lapsed gets the step-up `403` first). Error codes: `MEMORIAL_TAKEDOWN_ERROR_CODES` (contracts `takedown.ts:28-37`, closed list; ⛔ no gate consumes it) → admin copy `error.memorial_takedown.<code>` (`i18n-en.ts`), with a request-specific mapper (`errorSentence` maps `shown_changed` to *"…Close the request as changed…"*, `i18n-en.ts:85,99-106`; `recordErrorSentence` is the precedent for a per-act mapper). Audit: chain actions have ⛔ no registry (`packages/domain/src/audit/write.ts:95-102` checks a regex only); `audit-sink.ts:820` comments the module's two writes; ⚠ `apps/api/tests/integration/memorial-takedown/takedown.spec.ts:145-150` pins the EXACT set of `memorial.takedown.%` actions for its fixture Pariwar. Header :7-8: *"⛔ No note, ⛔ no reason: the operator records THAT the nominee asked, ⛔ not why"* | ⭐ KR2 adds ONE route + one drive-view field here |
| The take-down domain | `packages/domain/src/memorial/takedown.ts`: `readMemorialTakedownDrive` :142; `recordMemorialTakedownRequest` :201 (lock :214 → re-read :215 → nothing shown ⇒ `not_found` :217 → `isDeceasedErased` ⇒ `not_found` :218 → `shown_changed` :219 — ⚠ nothing shown is a 404 here, ⛔ not a 409); `decideMemorialTakedown` :280 (a `helpline` withdrawal on EVERY un-withdrawn link :315-332) | ⭐ Model the removal write on `recordMemorialTakedownRequest` |
| Take-down tables | Migration `0187_memorial-takedown.sql`: `memorial_takedown_requests` / `_outcomes` — ⛔ no Tier-1 column, ids + timestamps + `actor_id` + `actor_display` snapshot (CHECK non-blank); composite FKs `(pariwar_id, submission_id)` and `(pool_id, submission_id)` to `memorial_submissions`; `GRANT SELECT, INSERT` only (append-only by grants — ⛔ no trigger); RLS ENABLE + FORCE with per-command SELECT / INSERT policies `TO "twt_app"` on `pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid` (:134-147); grants `TO twt_app` only (:121-125); index `(pariwar_id, pool_id)`; ⛔ no DELETE grant, ⛔ never `FOR ALL`; idempotent DDL; FKs to `memorial_submissions` `ON DELETE no action` (⛔ no path deletes a submission). The Drizzle `pgPolicy` mirror lives in `packages/domain/src/policies/memorial-takedown-rls.ts`, re-exported by `policies/index.ts` (:288, :290). Every path in scope runs as `twt_app`: `openScopeTx` = `SET LOCAL ROLE twt_app` + `setPariwarScope` (`multi-tenant/scope-tx.ts:33-43`) — the public read (Pariwar from the URL, `public-pages/handlers.ts:600,624`), the member view, the review detail, and the take-down writes (`withCompensatingAudit` puts only the AUDIT lines on `servicePool`, `compensating.ts:59-67`) | ⭐ KR1's table copies this shape |
| Permission | `memorial.takedown` (`permissions.ts:1558`, rationale :780-787 — names the take-down act only), bound to `helpline_operator` (`roles.ts:84`, :897) + derived `super_admin`; `memorial.review` → `trustee_panel`. `PERMISSION_CATALOG_VERSION = 68` on `main` (69 on the 13-3e branch) | ⭐ KR4 |
| The grouping helper | `groupMemorialKinship(entries, leftOutIndexes = [])` (`packages/contracts/src/memorial/kinship.ts:94`) — `new Set(leftOutIndexes)`, skips those `i`, groups in `MEMORIAL_KINSHIP_RELATIONS` order, names in the family's order, ⛔ no empty row, drops `inPhoto`; out-of-range / NaN / negative / duplicate indexes silently ignored (pinned `packages/contracts/tests/memorial-kinship.test.ts:329,333`). `publicMemorialKinship` (`apps/api/src/modules/public-pages/memorial-public-text.ts:114`) = it + `isolateMemorialBidi` per name; callers `memorial-public-read.ts:85` and `memorial-takedown/handlers.ts:246`. The public wire is exactly `{words, photo:{altText}, kinship}` (`apps/public/src/lib/sahyog-vivran.server.ts:227-230` enforces the keys); "In the photo: {name}" is ONLY the family's own edit-screen label (`family.tsx:225`) — ⛔ no public or take-down output draws names from `inPhoto`; the photo's `altText` is family-written free text (`memorial/handlers.ts:527-536` — the "words", ⛔ not derived from the list). Bidi: the SERVER isolates with `isolateMemorialBidi` (api); `bidiVisible` is an ADMIN client helper (`apps/admin/src/modules/memorial-review/derive.ts:108`) | ⭐ Reused UNCHANGED — removals join the left-out input (KL14's own words) |
| The public read | `readPublicMemorial` (`public-read.ts:58`) returns `{submissionId, …, kinshipCiphertext, kinshipOmissions: shown.decision?.kinshipOmissions ?? [], photo}`; `resolvePublicFamilyMemorial` (`memorial-public-read.ts`) decrypts AFTER the read, one decrypt rule (a bad list drops the WHOLE memorial), `kinship = publicMemorialKinship(entries, shown.kinshipOmissions.map(k => k.index))` :85. Page `Cache-Control: public, max-age=60, s-maxage=300` (`apps/public/src/pages/sahyog-vivran/[driveToken].astro:264`) | ⭐ KR5 adds `kinshipRemovedIndexes` |
| The family's view | `GET /api/v1/member/memorial` `view()` (`apps/api/src/modules/memorial/handlers.ts:352`): ⚠ reads the **HEAD** (`latest = chain[chain.length-1]`, :385), ⛔ not the version shown; `kinship` (head as SENT, :449), `kinshipLeftOut` (head's decision, :450); a list decrypt failure blanks words / alt text / list ⇒ `unavailable` (:409-420), which turns off `canSend` (:457) AND `canWithdraw` (:458). It never reads the version shown — only `earlierApprovalStands` (`status.ts:165`). `outcome.tsx` renders all eight states (:154-163), `with_the_trust` included; the "earlier version stands" line appears only under `withdrawn`, `not_approved`, `approval_withdrawn` (:119). Contract `MemorialMemberView` (`packages/contracts/src/memorial/dto.ts:51-104`, `kinship` :82, `kinshipLeftOut` :84, `guardianDeclaration` :89) | ⭐ KR7 adds what was removed from the version SHOWN |
| The family's screens | `family.tsx` :124 `sentList` (head's list, rows empty, a re-send) → button `memorial-family-start-from-sent` → `memorialKinshipStartFromSent(sentList, keepsPrevious)` (`apps/mobile/components/memorial-authorship/memorial-kinship.ts:65` — copies every entry; ⚠ left-out entries are ⛔ not filtered today — 11b.5a RD5). `outcome.tsx` :81-84 builds left-out lines from `view.kinshipLeftOut`, rendered only under `approved_with_omissions` (:182-187, `testID="memorial-kinship-left-out"`, copy `outcome.kinship_left_out` + `outcome.reason`) | ⭐ KR7 / KR8 |
| The review screen | `memorial-review/handlers.ts` `detail()` :184 — per version `kinship` with `inPhoto` (:210-222), `guardianDeclaration` (:227), `decision.kinshipLeftOut` (:238). `MemorialReviewPage.tsx` `VersionCard` :413 (entries :454-465, the decision's left-out list :526-536), `DecisionForm` :686 (per-entry checkbox + reason :851-868), `WithdrawApprovalForm` :933 (rendered :394; props = target, label, declaration only). `detail()` decrypts EVERY version's list in one loop (:204-223) ⇒ cross-version matching needs ⛔ no extra decrypt. Admin copy keys are `memorial.detail.*` / `memorial.decide.*` (e.g. `memorial.detail.kinship`, `memorial.detail.kinshipInPhoto` — `i18n-en.ts:111-113`; `memorialReview` occurs nowhere). ⛔ No screen tells the reviewer of an earlier removal | ⭐ KR9 |
| The operator's screen | `apps/admin/src/modules/memorial-takedown/MemorialTakedownPage.tsx` (466 lines): `MemorialTakedownDrivePage` :161, shown block :262-300 (`<dl data-testid="takedown-kinship">`, `kinshipLabel(row.relation)` from `../memorial-review/i18n-en.js` :28, `row.names.join(', ')`), decide :381 with a two-step confirm (`takedown-take-down` → `takedown-confirm`, `takedown.confirm.latency` *"It leaves the page within about 5 minutes."*) and the step-up panel `takedown-step-up` :411-436 — ⚠ **hard-wired to the take-down**: `needsStepUp` derives from the `decide` mutation's error (:229) and verify's `onSuccess` calls `decideWith('taken_down')` (:431). Copy `i18n-en.ts` (flat `takedown.*` keys, English-only) | ⭐ KR2 adds a per-entry "Remove at this person's request" control under the shown list; the step-up panel is parameterised by the act it confirms |
| The AC10 purpose pin | `packages/domain/tests/memorial/kinship-purpose-pin.test.ts` — `GUARDED` (:36-38) = a word-bounded list (`kinship_ciphertext`, `kinshipCiphertext`, `kinshipLeftOut`, `kinship_omissions`, `kinshipOmissions`, `memorialSubmissions`, `memorial_submissions`) **plus un-bounded STEMS** `MemorialKinship`, `memorialKinship`, `MEMORIAL_KINSHIP_`, `KinshipRow`, `kinshipLatticeRows`, `KinshipLatticeRow`, `familyMemorialKinship` (substring match — `MemorialKinshipRemovalInput` and `memorialKinshipRemovals` are ALREADY guarded). `ALLOWED` (:40-72): domain `src/memorial/**`, `schema/memorial_*.ts`, `schema/index.ts`, `member/anonymize.ts`, `encryption/field-classes.ts`, **only** `policies/memorial-rls.ts`; contracts `src/memorial/**`, `public-pages/sahyog-vivran.ts`; api `modules/{memorial,memorial-review,memorial-takedown}/**`, `modules/public-pages/memorial-public-*.ts`; mobile `(memorial)/**`, `components/memorial-authorship/**`, `lib/{memorial-draft,use-memorial-send,memorial-i18n}.ts`; admin `modules/{memorial-review,memorial-takedown}/**`; six named `apps/public` files. ⛔ NOT allowed: `apps/admin/src/api/{client,hooks}.ts`, `packages/contracts/scripts/emit-openapi.ts`, any other `policies/*.ts`. Skipped: test dirs / `*.test.*` / `*.spec.*`, migrations, `openapi/`, `.json` | ⭐ AC9 — a guarded name in a file outside `ALLOWED` is RED on write: KR1 / KR2 / KR4 name every new identifier that crosses into those files so it does ⛔ not match a stem |
| Erasure | `packages/domain/src/member/anonymize.ts:200-245` scrubs `kinship_ciphertext` of the DECEASED member's submissions (`deceased_member_id = memberId`, by UPDATE only) to the sentinel and KEEPS `kinship_omissions` indexes as governance history (comment :205; the `-423` / 6.38 legality at :188-191 and :221-225). `docs/runbooks/personal-data-breach-response.md:196` lists the memorial tables. RLS spec `memorial-policy-regression.spec.ts`: `TABLES` (submissions, decisions, withdrawals), `SCRUBBABLE` (:55-59, five columns), the named-CHECK exact list (:313-334, fourteen) | ⭐ The new table has ⛔ no PII ⇒ ⛔ no scrub (KR1); it gets its OWN policy spec (the 0187 precedent: `memorial-takedown-policy-regression.spec.ts`) — the memorial spec's lists do ⛔ not move |

**What does NOT exist (checked by grep at `5af5d54d`):** any removal table, column, contract, route, audit action, copy key or admin
control for a relative's own name; any reviewer-facing signal about an earlier removal; any filter of removed entries in "Start from the
list I sent". `git grep -n -i "kinship_remov\|kinshipRemov" -- packages apps scripts` → empty.

## 🧭 Build decisions KR1–KR12 — ✅ ANSWERED by BigDev at Task 0.2 (2026-12-10). ⭐ marks the recommendation.

⭐ **The answers, verbatim (BigDev's selections in session, 2026-12-10):**
- PQ1 §0 call — *"All 3 to Panel (Recommended)"* ⇒ limbs (a) a newer version naming the person again, (b) an older version the page
  falls back to, (c) a parent or guardian asking for a child's name — ONE routing note, written at Task 0.3 from the template; the build
  does ⛔ not wait on it and ships the literal ruling meanwhile (told-only; the shown version only; the person only).
- KR6 build default — *"Shown version only (Rec.)"* ⇒ KR6 (b), the MATCH: ⛔ no carried markers, ⛔ no `origin_removal_id` column; KR9 (c)'s
  withdraw-approval warning (K-13) is IN.
- KR7 failure rule — *"Blank removal lines (Rec.)"* ⇒ a shown-version list that cannot be decrypted (head ≠ shown) blanks only
  `kinshipRemovedOnRequest` + K-10; the head's words, Send and Withdraw are untouched.
- KR10 — *"No undo (Recommended)"* ⇒ KR10 (a).
- KR1–KR5, KR8, KR9, KR12 — *"All as recommended"* ⇒ each ⭐ option.
- Copy — *"Approve all"* ⇒ K-1…K-16 English and the Hindi of K-1, K-2, K-9, K-10 as drafted (the Hindi still goes to the non-author
  review, Row 41 (s) as widened at Task 9).

### KR1 — The record: an append-only removal table, a MARKER per (submission, index) — ⛔ never a splice
⭐ **(a)** Migration `0236_memorial-kinship-removals.sql` (re-take the number): table `memorial_kinship_removals` — `removal_id uuid PK
DEFAULT gen_random_uuid()`, `pariwar_id uuid NOT NULL`, `pool_id uuid NOT NULL`, `submission_id uuid NOT NULL`, `entry_index integer NOT NULL
CHECK (entry_index >= 0 AND entry_index < 20)` (`MEMORIAL_KINSHIP_MAX_ENTRIES` — cite it in a comment, ⛔ no cross-file SQL constant),
`removed_at timestamptz NOT NULL DEFAULT clock_timestamp()`, **only if KR6 (a) is chosen:** `origin_removal_id uuid NULL` (the removal this one was
carried from; self-FK `(pariwar_id, origin_removal_id)`, with UNIQUE `(pariwar_id, removal_id)` below for it — under KR6 (b) both are
omitted), `actor_id uuid NOT NULL`, `actor_display text NOT NULL CHECK (length(btrim(actor_display)) > 0)`;
UNIQUE `(submission_id, entry_index)` (one removal per entry per version — the idempotent-repeat guard); KR6 (a) ONLY: UNIQUE `(pariwar_id, removal_id)`
(for the self-FK); composite FKs `(pariwar_id, submission_id)` and `(pool_id, submission_id)` → `memorial_submissions` exactly as 0187;
`GRANT SELECT, INSERT … TO twt_app` only; RLS ENABLE + FORCE; SELECT / INSERT policies on `app.pariwar_id` (0187's text); ⛔ no UPDATE,
⛔ no DELETE, ⛔ never `FOR ALL`; an index on `(pariwar_id, pool_id)` (0187's). Idempotent DDL (0187's conventions). Drizzle schema
`packages/domain/src/schema/memorial_kinship_removals.ts` (+ `schema/index.ts`), export `memorialKinshipRemovals`; its `pgPolicy` mirror
goes in **`packages/domain/src/policies/memorial-rls.ts`** (the ONLY policies file in the purpose pin's `ALLOWED` — a new
`policies/memorial-kinship-removals-rls.ts` importing `memorialKinshipRemovals` is RED on write) and is re-exported through
`policies/index.ts`'s existing `export * from './memorial-rls.js'` (:288 — ⛔ no named re-export, so `index.ts` carries ⛔ no guarded name;
keep it that way). The breach runbook's memorial-table list (`docs/runbooks/personal-data-breach-response.md:196`) is ⛔ not
extended: the table holds ⛔ no personal data — say so in the migration header. **⛔ No name, ⛔ no relation, ⛔ no Tier-1 column, ⛔ no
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
⭐ **(a)** `POST /api/v1/p/:pariwarId/memorial-takedowns/drives/:poolId/kinship-removals` (the module's prefix, `routes.ts:50-79`),
`preHandler: [...guards, requireStepUp(deps, MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT)]` — a SPREAD, ⛔ never the shared array
(Trap 12), and the step-up ALWAYS (KR4); a `registerPath` in `packages/contracts/scripts/emit-openapi.ts` + `pnpm contracts:emit-openapi`.
Body `MemorialTakedownKinshipRemovalInput = { shownSubmissionId: uuid, index: int ≥ 0, callerAskedForOwnName: z.literal(true) }.strict()`,
response `MemorialTakedownKinshipRemovalResponse` (contracts `takedown.ts`). ⚠ **Naming is load-bearing:** every new identifier that
reaches `apps/admin/src/api/{client,hooks}.ts` or `emit-openapi.ts` (outside the purpose pin's `ALLOWED`) is spelt `MemorialTakedownKinship…`
/ `memorialTakedownKinship…` — ⛔ never `MemorialKinship…` / `memorialKinship…` / `MEMORIAL_KINSHIP_…`, which the pin's stems match.
Server, under the pool lock (`lockMemorialPool` FIRST, then re-read the chain — 11b.4a MP8 (c)'s window), the refusals in
`recordMemorialTakedownRequest`'s order (`takedown.ts:217-219`): nothing shown ⇒ `404` `not_found`; the deceased's record erased
(`isDeceasedErased`) ⇒ `404` `not_found`; `shown.submissionId !== shownSubmissionId` ⇒ `409 memorial_takedown.shown_changed` (EXISTING
code — reuse); then the index must be an entry **visible now** — in range of the decrypted list (⚠ the list is decrypted BEFORE the lock,
outside the tx — `submission.ts:9`: ⛔ no KMS call under the lock; pass the decrypted entries in and re-check `submissionId` under the lock),
⛔ not in the shown decision's `kinship_omissions`, ⛔ not already removed ⇒ otherwise `409 memorial_takedown.kinship_entry_not_shown` (NEW
code: add it to `MEMORIAL_TAKEDOWN_ERROR_CODES` (contracts `takedown.ts:28-37`), its OpenAPI `errorResponse` text, and the admin copy key
`error.memorial_takedown.kinship_entry_not_shown`). ⭐ **One entry per act — duplicates included.** The act removes the CHOSEN position only. Two entries
identical in relation and name (code-point equality, Trap 6) may be two different people (two daughters-in-law both named Sunita) —
removing both on one call would remove a person who never asked (KR3's ⛔ never act for a third person; v4 ⑤B's *"their **own**
name"*) — a WIDENING of `-428`'s *"that one name"*, ⛔ not built. When another visible entry of the shown version is identical, the
confirm step says so (copy **K-12**) and the operator asks the caller whether that entry is ALSO them; if yes, it is removed by a second
act on its own position (each act is the caller's own name — a MATCH). Then INSERT the marker (+ KR6 (a)'s carried markers) in the same tx;
`withCompensatingAudit` action `memorial.takedown.kinship_remove` with a request hash of `{pool_id, shown_submission_id, index}` — ⛔ never
the name or relation (update the comment at `apps/api/src/audit/audit-sink.ts:820` that lists the module's writes); `withIdempotency` namespace
`memorial-takedown:kinship-removal:${pariwar}:${poolId}:${index}` (the index IN the namespace — a replay does ⛔ not compare the body, so
the same key with another index must ⛔ not return the first result). `201 { removalId, carried: number }` (`carried` is always 0 under KR6 (b)).
**The drive view** (`drive()`) gains `shown.kinshipEntries: { index; relation; name }[] | null` — the entries VISIBLE now (after omissions
and removals), names **raw** from the server (⛔ not `isolateMemorialBidi`'d — the admin screen draws each with its own `bidiVisible`,
`memorial-review/derive.ts:108`, which is a client helper the API cannot call); ⛔ never `inPhoto` (KL15: the ticks are the reviewer's and
the family's only). **The screen:** under the shown list, one row per visible entry with a *"Remove at this person's request"* button → a
confirm step naming the entry, the script line (KR3), and *"It leaves the page within about 5 minutes."* (the `s-maxage=300` fact; ⛔ no CDN
purge exists — a take-down waits out the TTL too) → the step-up panel, **parameterised by the act it confirms** (today verify's `onSuccess`
calls `decideWith('taken_down')`, `MemorialTakedownPage.tsx:431`, and `needsStepUp` reads only the `decide` mutation, :229 — reused as is it
would TAKE THE MEMORIAL DOWN; a leg proves verify after a removal's step-up fires the removal and ⛔ never `decide`) → done line. The
removal's errors go through their own mapper (the `recordErrorSentence` precedent) — ⛔ never `errorSentence`, whose `shown_changed` copy talks
about closing a request. ⛔ No free-text field anywhere (the module's no-note rule).
**Why:** the operator already finds the drive here and sees what the public sees (11b.5a KL11); `-412` MP7's confirm-with-the-page mirror.
**Cost:** the `shown` block carries per-entry names WITH positions to the admin bundle (⛔ never public; the operator already sees the names
grouped). Rejected — **(b)** a separate admin page (a second lookup flow for the same drive); **(c)** route it through the take-down
request/outcome workflow (a 7-day nominee window and a call-back the relative cannot be given).

### KR3 — Who may ask, and what the operator checks — ✅ the guardian case RULED `-575` Q3 A: the person only (`-428`: *"the build's, with the cost accepted that it cannot prove identity"*)
⭐ **(a)** The operator acts on a caller who says they are the person on that entry and asks for **their own** name to be removed. The
input carries `callerAskedForOwnName: true` (the operator's attestation, like `calledBack: true`); the admin script (copy, KR11) says:
ask the caller to say their name and their relation to the member; act only if both match an entry; ⛔ never read the list out to the
caller (the caller must name themselves — reading it out discloses the family's list to anyone who phones); ⛔ never act for a third
person (a parent for an ADULT child, a spouse for a spouse, a guardian for a child). ⛔ No caller name, number or note is stored (KR1).
**Cost (accepted by the Panel):** a family quarrel can play out through it — anyone who knows a name and a relation can have it removed.
Rejected — **(b)** a call-back to a number on record (the Trust holds ⛔ no number for a relative — collecting one would be a new purpose
under `-398` MA2).
⚠ **A guardian for a CHILD on the list — ⛔ NOT built; it joins the §0 call as PQ1 (c).** `-428` leaves *who may ask* to the build, but the
family's permission (v4 ⑤B, which can ⛔ never be edited) told the family only that *"a person named in the family list may ask for their
**own** name to be removed"* — a parent or guardian asking for a child goes BEYOND what the family agreed to at Send, and it decides who
may have a person's name taken off ("who may ask" — a Panel shape, [[feedback_told_line_must_not_carry_panel_choice]]). Match / widen:
the person themselves = a MATCH of ⑤B; a guardian for a child = a WIDENING. The build ships the person only; a child's name stays until
ruled (the cost: a child cannot phone — until then the nominee's re-send without the child, or a take-down, is the only route). If the
Panel allows it, it is an additive change (copy K-6's guardian clause, ⛔ no new input field — the attestation stays one literal) — in this
story if ruled before code review, else a minted row; ⚠ whether families who sent under v4 must first be told (a v5 — v4's words cannot
change) is part of the same question, ⛔ not the build's.

### KR4 — Permission and step-up
⭐ **(a)** Reuse `memorial.takedown` (helpline_operator + derived super_admin) — ⛔ no new key, `PERMISSION_CATALOG_VERSION` unchanged by this
story; step-up REQUIRED on every removal, because the act changes the public page like `taken_down` — under its OWN context constant
**`MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT = 'memorial_takedown_kinship_removal'`** (contracts `takedown.ts`, beside
`MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT`; the route AND the admin OTP caller import it — ⛔ never a retyped literal; the name avoids the pin's
`MEMORIAL_KINSHIP_` stem because `apps/admin/src/api/client.ts` imports it). **Why a separate context:** the step-up is a 5-minute session
window that nothing consumes (`gate.ts:19-23`) — with ONE shared context, an OTP verified for a take-down would authorise name removals
for 5 minutes and the reverse; two contexts keep each OTP to the act the operator was asked to confirm. ⚠ It does ⛔ not make an OTP
single-use: one OTP still covers several removals within 5 minutes (the same as every step-up in the system — accepted, recorded).
Before reusing the key, check whether the rationale text at `permissions.ts:780-787` (which names only the take-down) is pinned by a
hash or snapshot; if it is ⛔ not, add one sentence naming the removal; if it is, leave it and record the widening in the author-commit.
**Why:** same actor, same screen, a narrower power than the take-down the key already grants. **Cost:** least privilege is ⛔ not
separable (anyone who can take down can remove a name). Rejected — **(b)** a new key `memorial.kinship_remove` (a catalog bump, a minted
authority-bearing key ⇒ an author-commit mint and every role/catalog pin moves); **(c)** ⛔ no step-up (a public-page change without it
would be the only one); **(d)** the shared `MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT` (one OTP would cover both acts).

### KR5 — Every reader of the version shown applies the removals, through the ONE helper
⭐ **(a)** Domain: `readMemorialKinshipRemovals(tx, poolId)` returns every marker of the pool; `readPublicMemorial` gains
`kinshipRemovedIndexes: number[]` = the markers of the SHOWN submission; `readMemorialTakedownDrive` the same. API: both
`resolvePublicFamilyMemorial` (:85) and `drive()` (:246) pass `[...omissionIndexes, ...removedIndexes]` to `publicMemorialKinship` →
`groupMemorialKinship` (⛔ not changed). ⭐ **No trace:** a removed entry is indistinguishable from one never listed — the page, the wire
(⛔ no index, ⛔ no count, ⛔ no flag — 11b.5a Trap 8) and the take-down `shown.kinship` are byte-identical to a submission that never
listed it (⚠ `shown.kinshipEntries` (KR2) is ⛔ not: its gaps in the indexes show the operator that something was left out — admin-only,
⛔ never public, accepted); removing the LAST visible entry removes the heading and the `<dl>` (11b.5a KL10's existing ≥ 1-row rule). ⛔ No change to
`apps/public` (the wire shape is unchanged). **Cost:** none new. Rejected — filtering at the page (the wire would carry the name).

### KR6 — The fall-back: an older version the page can fall back to — ✅ RULED `-575` Q2 A = (b) below (the shown version only; the reviewer warned)
**The fact.** Two un-withdrawn approvals are reachable: v1 `approved_with_omissions` → the family may send v2 (`memorialCanSend` refuses
only a clean `approved`, `status.ts:110-112`) → v2 approved (approving touches ⛔ no older version, `memorial-review/handlers.ts:340-355`).
A Trust withdraw-approval withdraws ONLY its target (`review.ts:50-51`) ⇒ v1 is the version shown again (`MemorialReviewPage.tsx:390-392`
says so). A helpline take-down withdraws every version (`takedown.ts:316-331`), so after one, older markers no longer matter.
**The ruled text.** The accepted cost says *"The removal holds only for the version shown"*. Carrying a removal to an OLDER version is a
**WIDENING** of those words; ⛔ not carrying it is the **MATCH**. ⚠ Rejecting the match as "the trace the Panel ruled out" would be a misreading:
*"leaving no trace on the page"* means ⛔ no MARK of a removal, ⛔ not "the name never comes back". Whether a request outlives the version it
was made about is the SAME question PQ1 asks about a newer version ⇒ the Panel's (template §0: what the Trust DISCLOSES about a named
person) — it joins the §0 call at Task 0.2 as **PQ1 (b)**.
**Build default — BigDev chooses at Task 0.2** (the build does ⛔ not wait on the Panel; nothing is live):
- ⭐ **(b) the MATCH — the shown version only, the reviewer told before the fall-back.** ⛔ No carried markers. KR9 (c) is then **in**: the
  withdraw-approval form shows, for the version that would come back, every earlier removal whose relation + name it still lists — so the
  reviewer withdrawing v2 sees that v1 names a person who asked to be removed, before pressing. **Cost:** a withdraw-approval brings the
  name back unless the person calls again (a new removal on v1). If the Panel later rules for carrying, it is additive and deterministic
  (write carried markers for existing removals by exact match — a migration or a one-off job, recorded).
- **(a) the WIDENING — carry.** At removal, in the same tx, a carried marker (`origin_removal_id` = the new marker) is written on **every
  OLDER un-withdrawn approved version** whose list holds a VISIBLE entry **identical in relation and name** (code-point equality on the raw
  string, Trap 6) — one carried marker per matching older entry (if the older list names it twice, the operator is told, as K-12). (The older lists are decrypted BEFORE the lock with the shown one; the
  lock re-check of `shownSubmissionId` covers the chain — ⛔ no older approval can change without the shown version changing.) Recorded as
  our reading, ⛔ not ratified. **Cost:** a widening of ruled words shipped before the Panel answers; markers are append-only by grants, so a
  ruling against it needs a NEW mechanism to ignore them (⛔ not a delete); a respelt name is ⛔ not caught.
- Rejected — **(c)** compute at read time from later markers (hidden logic in every reader; ⛔ not explicit, ⛔ not auditable).
⚠ KR1's `origin_removal_id` column and its self-FK exist ONLY under (a); under (b) they are ⛔ not created (a later additive migration adds
them if ruled) — and KR9 deduplicates by `removal_id`.

### KR7 — The family is told, in the app (`-428` PC1: *"which entry and why"*)
⭐ **(a)** `MemorialMemberView` gains `kinshipRemovedOnRequest: { relation; name }[]` — the entries removed from the version SHOWN (⚠
the view reads the HEAD; when the head is ⛔ not the shown version, the shown version's list is decrypted too — one more decrypt
counted); empty when nothing is shown (`taken_down`, `approval_withdrawn` with no older approval — nothing is on the page to remove
from). ⚠ **A shown-version list that cannot be decrypted** — under 11b.5a's rule it would set `unavailable`, which blanks a pending HEAD's
words and turns off `canSend` AND `canWithdraw` (`memorial/handlers.ts:409-420,457-458`) because of a version the family is ⛔ not
editing. ⭐ Build: a failure of the SHOWN list (when it is ⛔ not the head) blanks only `kinshipRemovedOnRequest` to `[]` and sets a new
`kinshipRemovedUnavailable: true`, which `outcome.tsx` shows as copy **K-10** (the mobile file has only the whole-memorial
`outcome.unavailable`, :121 — ⛔ no part-unavailable line exists) — the head's words, Send and Withdraw are untouched; when the shown version IS the head, 11b.5a's rule applies unchanged (one decrypt). ⚠ BigDev may prefer 11b.5a's rule as is
(simpler, one failure behaviour) — say so at Task 0.2. **The server decides "shown"**: `outcome.tsx` renders K-1 whenever the list is
non-empty, in ANY state, one line per entry: copy **K-1** (⛔ not `outcome.reason` — a removal has ⛔ no reviewer reason): *"Removed from
the family list at that person's own request: {relation} — {name}"*, `{name}` bidi-isolated, `testID="memorial-kinship-removed"`, placed
in its own block BELOW the state's own lines and ABOVE the left-out block. When the head is ⛔ not the shown version — exactly the existing
`earlierApprovalStands` (`status.ts:164-167`: `approved >= 0 && approved < last`), K-9's trigger (e.g. `with_the_trust` over an
approved v1) — the block is headed by copy **K-9**: *"On the page now (an earlier version):"* — so the family is ⛔ not
led to think the line is about the version with the Trust. ⛔ No SMS, ⛔ no email — *"told in the app"*. **Cost:** the nominee learns THAT
the person asked (⛔ not who called). Rejected — **(b)** reuse `outcome.kinship_left_out` + a pseudo-reason (that is
the fifth reason the reading forbids).

### KR8 — "Start from the list I sent" does ⛔ not revive a removed name (KL14 design point (2))
⭐ **(a) omit** — ⚠ ⛔ NOT from KR7's `kinshipRemovedOnRequest`: that list is about the version SHOWN and is EMPTY exactly when the
family can send again after a removal (the nominee's take-down — KR10's own route — or a Trust withdraw-approval leaves nothing shown,
while the HEAD is still the version the name was removed from; "Start from the list I sent" would then copy the name back silently,
without K-2). ⭐ The member view gains a SEPARATE field `kinshipRemovedFromHead: number[]` — the positions in the HEAD's own list that
carry a removal marker (the head is the list "Start from the list I sent" copies, `family.tsx:124`), read from
`readMemorialKinshipRemovals` for the head's `submissionId` (⛔ no extra decrypt — the head's list is already decrypted). Positions, ⛔
not names: the screen already holds the head's list. `memorialKinshipStartFromSent` (`components/memorial-authorship/memorial-kinship.ts:65`)
gains those positions and drops them (⚠ recorded gap: a head SENT BEFORE a removal on an older version still names the person — it
carries ⛔ no marker of its own; it is copied, and KR9 tells the reviewer of the next version); when it dropped any, `family.tsx`
shows copy **K-2**: *"Names removed at the person's own request were not copied."* The family may still type the name again (their
right — KR9 tells the reviewer). ⚠ It does ⛔ not fix 11b.5a RD5's *"re-seeds entries the Trust left out"* (a review omission is the
family's to reconsider; ⛔ not in scope). ⭐ **Row 11b-5c** (the member app's memorial — a reader of the version shown) must apply the
removals through KR5's read: Task 9 annotates its row. Rejected — **(b) flag** (copy the row with a warning — a tap away from sending
the name again; the omission is the safer default and the family is told).

### KR9 — The reviewer of a later version is told — ✅ RULED `-575` Q1 A: (a-i) told only; (c) REQUIRED (Q2 A) (`-428`: *"the reviewer must be told"*)
⭐ **(a)** The review detail gains, per version, `kinshipRemovedOnRequest: { relation; name; removedAt; fromSubmissionId }[]` = every
removal on ANY OLDER version of the chain (one row per removal — under KR6 (a) a carried marker is folded into its origin by
`origin_removal_id`, ⛔ never shown twice; identical relation + name on several removals shown once with the earliest `removedAt`), and on
each entry of THAT version's `kinship` a `sameAsRemoved: boolean` (relation + name code-point equal to one of them); ⭐ and, per version,
`kinshipRemovedHere: number[]` — the positions of THAT version's own list removed by the helpline, so the version that carries a removal
marks the entry *"Removed by the helpline at this person's request"* (copy **K-11**) on its own card too. `VersionCard` shows a banner when the list is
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
⭐ **PQ1 has three limbs, one §0 call, one note:** (a) a NEWER version naming the person again (this KR); (b) an OLDER version the page falls
back to (KR6); (c) a parent or guardian asking for a child's name (KR3). Each is "does the request reach beyond the person, the moment or
the version it was made about" — the same disclosure question.
**(c) — the withdraw-approval form** (`WithdrawApprovalForm`, `MemorialReviewPage.tsx:933`, rendered :394) shows a banner for the
version that would come back: ⛔ not K-3 / `kinshipRemovedOnRequest` (which hold removals on OLDER versions only — the removal that matters
here sits on the TARGET, the newer one). ⭐ `detail()` computes a SERVER field on the withdraw target, `kinshipReturnsOnFallback: { relation;
name }[]` — every removal on the target (or any version newer than the returning one) whose relation + name the RETURNING version (the
next older un-withdrawn approved link) still lists visibly (code-point equality) — and the form, given it as a new prop (today its props are
only the target, its label and the declaration), shows copy **K-13**: *"If you withdraw this approval, the page goes back to an earlier
version that still shows these names, removed at the person's own request: …"* ⛔ No client-side name matching. **⭐ In** — REQUIRED under KR6 (b) (it is the reviewer's only warning before the fall-back) and the respelling-gap guard
under KR6 (a); it is one read the detail already has.

### KR10 — Undo
⭐ **(a) ⛔ No undo.** A wrong removal (a mistaken row, a false caller) is corrected by the family's next version — the nominee sends the
name again and the reviewer is told (KR9). **Why:** an undo is a second power over a living person's name with ⛔ no ruling behind it; the
table stays append-only by grants. **Cost:** an operator's slip takes a name off until the family re-sends (and over a clean `approved`
head, 11b.4 MA13 refuses a new Send — `memorialCanSend` refuses only a clean `approved` (`status.ts:110-112`), surfaced as `409
memorial.already_reviewed` (`memorial/handlers.ts:657-658`) — ⇒ the nominee must ask for a take-down first, `-412` MP8 (b), or the Trust
withdraws its approval (either leaves nothing shown — or, after a withdraw-approval, an older approved version (KR6) — until the new version is approved; KR8's head-positions field keeps "Start from the
list I sent" from reviving the name on both paths) — ⚠ heavy for an operator's mistake).
Rejected — **(b)** an operator undo within N minutes (a new authority; needs its own decision). ⚠ BigDev may prefer (b) — say so at Task 0.2.

### KR11 — Copy (⏳ BigDev approves at Task 0.2; Hindi then goes to the non-author review — Row 41 (s))

| # | Key | English | Hindi (draft — BigDev reads Hindi, [[user_bigdev_reads_hindi_member_copy]]) |
|---|---|---|---|
| K-1 | `memorial` `outcome.kinship_removed_on_request` | Removed from the family list at that person's own request: {relation} — {name} | उस व्यक्ति के अपने अनुरोध पर परिवार की सूची से हटाया गया: {relation} — {name} |
| K-2 | `memorial` `family.start_from_sent_removed` | Names removed at the person's own request were not copied. | जिन लोगों के अपने अनुरोध पर नाम हटाए गए थे, वे नाम कॉपी नहीं किए गए। |
| K-3 | admin `memorial.detail.kinshipRemovedEarlier` (English — the review file's `memorial.detail.*` style, `i18n-en.ts:111-113`) | Earlier, at their own request, the helpline removed these names from the family list: | — |
| K-4 | admin `memorial.detail.kinshipSameAsRemoved` | Asked to be removed earlier | — |
| K-5 | admin `takedown.kinship.remove` | Remove at this person's request | — |
| K-6 | admin `takedown.kinship.script` | Ask the caller to say their own name and how they are related to the member. Do not read the list out. Remove a name only if the caller is that person. This removes the name from the family list only — not from the family's words or the photo. | — |
| K-7 | admin `takedown.kinship.confirm` | Remove {relation} — {name} from the page? It leaves the page within about 5 minutes. The family will be told in the app that it was removed at that person's request. | — |
| K-8 | admin `takedown.kinship.done` / `error.memorial_takedown.kinship_entry_not_shown` | That name has been removed. / That name is no longer on the page. Reload to see what the page shows now. | — |
| K-9 | `memorial` `outcome.kinship_removed_shown_heading` (KR7 — only when the head is ⛔ not the shown version) | On the page now (an earlier version): | अभी पेज पर (पहले का एक संस्करण): |
| K-10 | `memorial` `outcome.kinship_removed_unavailable` (KR7 — the shown list unreadable) | We cannot show just now which names were removed from the page. Please try again in a little while. | अभी हम यह नहीं दिखा पा रहे हैं कि पेज से कौन-से नाम हटाए गए हैं। कृपया थोड़ी देर बाद फिर कोशिश करें। |
| K-11 | admin `memorial.detail.kinshipRemovedHere` (KR9 — on the version that carries the removal) | Removed by the helpline at this person's request | — |
| K-12 | admin `takedown.kinship.sameNameAlsoListed` (KR2 — confirm step, when another visible entry is identical) | The list also has another {relation} — {name}. Ask the caller whether that entry is also them; if it is, remove it separately. | — |
| K-13 | admin `memorial.withdraw.kinshipReturns` (the review file's `memorial.withdraw.*` keys, `i18n-en.ts:80-84`) (KR9 (c) — the withdraw-approval form) | If you withdraw this approval, the page goes back to an earlier version that still shows these names, removed at the person's own request: | — |
| K-14 | admin `takedown.kinship.stepUpNeeded` (KR2 — the parameterised step-up panel; ⛔ never `takedown.stepUp.needed`, which says *"Taking a memorial down…"*) | Removing a name needs a fresh verification. | — |
| K-15 | admin `error.kinship.shown_changed` (the removal's own mapper — the `error.record.shown_changed` precedent, `i18n-en.ts:89,105`) | The page now shows a different version. Reload to see what it shows before removing a name. | — |
| K-16 | admin `error.kinship.not_found` (the removal's own mapper) | There is no family list on the page to remove a name from. | — |

⚠ K-6's guardian clause (*"…or the parent or guardian of that child"*) is ⛔ NOT in the copy: it waits on PQ1 (c) (KR3). K-6's last
sentence is KR12's words / photo gap, said to the operator so ⛔ no other act is offered to the caller.
⚠ K-9's Hindi reuses the file's own word for a version (*संस्करण* — `outcome.earlier_approval_*`, `hi/memorial.json:113-115`); K-10's
close is the file's own *"कृपया थोड़ी देर बाद फिर कोशिश करें"* (`outcome.unavailable`, `hi/memorial.json:121`).

⚠ Admin copy passes the microcopy gate — ⛔ no "receipt" / "report" / "invoice" anywhere in admin copy, test ids OR comments
([[project_microcopy_gate_scans_admin_code]]). Every interpolated key gets a real-`t()` leg ([[feedback_stub_must_call_not_transcribe]]).

### KR12 — Counsel, the words, the photo, go-live
⭐ **(a)** Counsel: *whether a named person has a legal right to removal* stays carried (the 11b.4 counsel item, extended by 11b.5a) — ⛔
not asked by this story, ⛔ not a blocker ([[project_dpdpa_counsel_engaged_but_unrecorded]]). **The words:** a relative named in the family's
WORDS is ⛔ not removable by this act (`-428` dated note (2)); the operator script (K-6) says the helpline can take the name off the list
only, and offers nothing else — recorded as a known gap, ⛔ not a new act. **The photo:** ⛔ not asked of the Panel; ⛔ not built (KL15's tick
is ⛔ not shown to the operator; a removed person ticked "in the photo" is still IN the photo — K-6 tells the operator the removal reaches
the list only). **Go-live:** this row `done` discharges one leg of Row 41 (r) — Row 41 is ⛔ not marked MET (11b-5c and the rest stay
open); a dated annotation records it at Task 9. ⚠ Row 41 **(s)** covers only *"the non-author Hindi review of Story 11b.5a's copy"* — it
does ⛔ not reach K-1 / K-2 / K-9 / K-10; the same Task 9 annotation WIDENS (s) by name to this story's member-facing Hindi lines.

## Acceptance Criteria

### AC0 — Governance before code
**Given** Task 0 **Then** (1) BigDev's answers to KR1–KR12, the copy K-1…K-16 and the §0 call on PQ1's three limbs ((a) a newer version
— KR9; (b) an older version the page falls back to — KR6; (c) a guardian for a child — KR3) are recorded verbatim under each, with KR6's
build default ((b) the match, or (a) the widening) and KR7's failure rule; (2) if PQ1 is routed, ONE note
`_bmad-output/planning-artifacts/trustee-panel-routing-note-<date>-11b5b-kinship-removal.md` carrying every routed limb is written FROM
THE TEMPLATE (by path, ⛔ never a copied shape), quoting the ratified cost verbatim and labelling each option MATCH / WIDEN / NARROW against
it, committed **alone**, and every record reads *"prepared for relay — ⛔ not yet sent"* until BigDev confirms; the agent ⛔ never sends it;
(3) our author-commit `-NNN` (KR1–KR12 as answered; mints the table, the route, the error code `memorial_takedown.kinship_entry_not_shown`,
the step-up context `memorial_takedown_kinship_removal`, the audit action, the copy keys; supersedes ⛔ no ratified text; names every
build default chosen while a PQ1 limb is open, with its MATCH / WIDEN label) is committed **alone** before records and code
([[feedback_governance_commits_precede_implementation]]); (4) every number is re-taken immediately before its own commit.

### AC1 — The record (KR1)
**Then** migration `0236` (re-taken) creates `memorial_kinship_removals` as KR1 (with `origin_removal_id` and its self-FK ONLY under KR6
(a)), index `(pariwar_id, pool_id)`, idempotent (`psql -f` twice succeeds), ⛔ no PII column, `GRANT SELECT, INSERT … TO twt_app` only, RLS
ENABLE + FORCE with SELECT / INSERT policies `TO "twt_app"`; its `pgPolicy` mirror sits in `policies/memorial-rls.ts`; its journal `when`
is later than every entry on every branch (> `1797999900000`, 13-3e's `0235`); it is ⛔ never regenerated once applied
([[project_live_db_test_gotchas]]); a NEW policy spec
(`packages/domain/tests/integration/rls/memorial-kinship-removals-policy-regression.spec.ts`, the shape of
`memorial-takedown-policy-regression.spec.ts`) proves: UPDATE and DELETE refused, cross-Pariwar SELECT / INSERT refused, the UNIQUE
`(submission_id, entry_index)`, the `entry_index` CHECK, the FKs (a submission of another pool refused); ⭐ **a splice test:** after a
removal, `kinship_ciphertext` of the submission is byte-identical to before (RD2's pin — "remove by marker, never splice").

### AC2 — The act (KR2, KR3, KR4)
**Given** a drive with a shown version whose list has visible entries **When** a helpline operator with a step-up under
`memorial_takedown_kinship_removal` removes one at `POST /api/v1/p/:pariwarId/memorial-takedowns/drives/:poolId/kinship-removals` **Then**
exactly one marker row is written, for the chosen position (a duplicate leg: a list naming `son B` twice — removing one leaves the other on
the page, the drive view still lists it, and the confirm step showed K-12) (+ KR6 (a)'s carried rows, if chosen), one audit line `memorial.takedown.kinship_remove` (hash of
pool, shown submission, index — a leg asserts the payload holds ⛔ no name and ⛔ no relation), `201 {removalId, carried}`;
and it is refused, writing ⛔ no row: without `memorial.takedown` (403); without a step-up; with a step-up verified ONLY under
`memorial_takedown` (the take-down's context — a leg; and the reverse: a removal's step-up does ⛔ not open the `taken_down` outcome);
with `callerAskedForOwnName` absent or `false` (400, `.strict()` — the extra-key leg's base object carries every required field, so it
fails for the extra key alone, footgun #77 (d)); with an extra key (400); when nothing is shown (taken down, or no un-withdrawn approval
— `404 not_found`, `recordMemorialTakedownRequest`'s order); when the deceased's record is erased (`404 not_found`); when the shown
version changed (`409 memorial_takedown.shown_changed` — a race leg: a withdraw-approval or a newer approval between the view and the
act); for an index out of range, left out by review, or already removed (`409 memorial_takedown.kinship_entry_not_shown`); an idempotent
replay of the same key AND index returns the first result, the same key with another index runs as a new act (the index is in the
namespace); concurrent removals of the same entry yield ONE row (the UNIQUE + lock —
[[project_row_lock_waiters_need_recursive_blocking_walk]] for the race legs); ⛔ no KMS call under the lock (decrypt before; a source pin or
a spy leg). Removal legs live in a NEW `apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts` — ⛔ never
`takedown.spec.ts`, which pins the exact set of `memorial.takedown.%` actions (:145-150).

### AC3 — No trace (KR5)
**Given** a shown list `son A, wife W, son B` **When** `son B` is removed **Then** the public wire's `kinship` equals, with `toEqual`, the wire for
a submission that listed `wife W, son A` only (INTERLEAVED input — 11b.5a AC7's pattern), and the rendered page is byte-identical (a
built-server leg if the 11b.4a render spec can seed it; else record the substitution as 11b.5a RP27 did); removing every visible entry
removes the heading and the `<dl>` (the memorial itself stays — `memorial-public-read.ts:84` decides existence before the list); the wire
carries ⛔ no index, ⛔ no count, ⛔ no removal flag (a leak leg on the memorial object); the take-down `shown.kinship` equals the public rows
(one helper — 11b.5a AC8's comparison extended); a removal combined with a review omission on the same version leaves out both.

### AC4 — The fall-back (KR6, as BigDev chose)
**Given** versions v1 (`approved_with_omissions`, lists `son B`) and v2 (approved, shown, lists `son B`) **When** `son B` is removed on v2
**Then — under KR6 (b):** ⛔ no marker is written on v1; after a Trust withdraw-approval of v2 the page shows v1 WITH `son B` (the leg records
it as the ratified cost, ⛔ not a bug); the withdraw-approval form for v2 shows K-13 naming `son B` before the withdrawal (AC6).
**— under KR6 (a):** a carried marker is written on v1 with `origin_removal_id` = v2's marker; after the withdraw-approval the page shows
v1 **without** `son B`; an older version whose entry differs by one code point gets ⛔ no marker (the exact-match leg); a withdrawn or
`not_approved` older version gets ⛔ no marker.

### AC5 — The family is told (KR7, KR8)
**Then** the member view carries `kinshipRemovedOnRequest` for the SHOWN version (a leg where head ≠ shown: v1 shown with a removal, v2
pending — the view still reports v1's removal, and `outcome.tsx` heads the block with K-9); `outcome.tsx` shows K-1 per removed entry
whenever the list is non-empty, in its own block below the state's lines, ⛔ never through `outcome.reason`; the list is empty under
`taken_down` (server-side, ⛔ not a client state check); a shown-version list that cannot be decrypted while the head is another version
gives `kinshipRemovedOnRequest: []` + `kinshipRemovedUnavailable: true` + K-10, and leaves the head's words, `canSend` and `canWithdraw` as
they were (a leg) — unless BigDev chose 11b.5a's rule at Task 0.2, in which case `unavailable` + `canSend: false` + `canWithdraw: false`
and the leg says so. "Start from the list I sent" omits every position in `kinshipRemovedFromHead` and shows K-2 only when it omitted one,
**including after a take-down and after a Trust withdraw-approval** (two legs: v1 clean `approved` with a removal, then (i) a helpline
take-down, (ii) a Trust withdraw-approval — `kinshipRemovedOnRequest` is `[]` and the start-from-sent list still omits the name); the
family may still type the name again (⛔ not blocked).

### AC6 — The reviewer is told (KR9)
**Then** a later version's review detail carries `kinshipRemovedOnRequest` (one row per removal — under KR6 (a) a carried marker ⛔ never
doubled) and `sameAsRemoved` per entry; the version carrying a removal carries `kinshipRemovedHere` and its card marks the entry K-11;
`VersionCard` shows K-3 and marks K-4; a version with ⛔ no earlier removal shows ⛔ no banner; under (a-i) the `DecisionForm` and
`validateMemorialDecision` are unchanged (a source pin: ⛔ no fifth value in `MEMORIAL_REVIEW_REASONS`, the pgEnum unchanged); the
`WithdrawApprovalForm` (`MemorialReviewPage.tsx:933`) shows K-13 from the server's `kinshipReturnsOnFallback` (KR9 (c)), and ⛔ no banner
when the returning version lists ⛔ no removed name or ⛔ no older approval would return.

### AC7 — The operator's screen (KR2, KR4, KR11)
**Then** the drive view's `shown.kinshipEntries` lists exactly the visible entries with their indexes, raw names (drawn with
`bidiVisible` on the screen) and ⛔ no `inPhoto`; the screen shows one remove control per entry, the script K-6, the two-step confirm K-7,
the step-up with K-14 (⛔ never the take-down's prompt), K-12 when an identical entry remains, and the done / refusal lines (K-8, K-15, K-16); verifying the OTP after a removal's `auth.step_up_required` fires the REMOVAL and ⛔ never
`decide` (a leg — the panel is parameterised by the act); the take-down's step-up still fires `decideWith('taken_down')` (its existing leg
stays green); a `409 kinship_entry_not_shown` reloads the drive and shows K-8's refusal line through the removal's own error mapper (⛔
never `errorSentence`'s request copy); ⛔ no free-text input exists on the screen (a DOM leg); admin tests in
`apps/admin/tests/memorial-takedown.test.tsx`.

### AC8 — Erasure
**Then** `anonymizeMember` needs ⛔ no change (the new table has ⛔ no PII — a pinned comment says so beside the existing
"`kinship_omissions` indexes kept as governance history" line at `anonymize.ts:205`); the erasure legality is unchanged (`-423` + row
6-38's lock, `anonymize.ts:188-191,221-225` — read it on `main` before writing the sentence; ⛔ never "erased with the record" unqualified
— [[feedback_trace_internal_state_never_cite_decision_text]]); the breach runbook's table list is ⛔ not extended (the migration header
says why).

### AC9 — Purpose limitation, mechanically
**Then** `kinship-purpose-pin.test.ts`'s `GUARDED` gains the three names its stems do ⛔ not already match —
`memorial_kinship_removals`, `kinshipRemovedIndexes`, `kinshipRemovedOnRequest` — plus `kinshipRemovedFromHead`, `kinshipRemovedHere`,
`kinshipRemovedUnavailable`, `kinshipReturnsOnFallback` and `kinshipEntries` (`memorialKinshipRemovals` / `MemorialKinship…` are already matched by the stems);
after adding them, the pin is RUN and every hit sits in `ALLOWED` — paste the grep, ⛔ never a recalled list (if `kinshipEntries` hits a
file outside `ALLOWED` that cannot be renamed, drop it from `GUARDED` and record why). `ALLOWED` is ⛔ not widened: the identifiers in
`apps/admin/src/api/{client,hooks}.ts` and `emit-openapi.ts` are spelt `MemorialTakedownKinship…` (KR2 / KR4) and the policy lives in
`policies/memorial-rls.ts` (KR1). A planted guarded name in `apps/admin/src/api/client.ts` is proven RED, then restored byte-identical
([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### AC10 — Gates
**Then** green (root scripts; CI job names in brackets): `pnpm i18n:check` [`i18n-parity`] (K-1, K-2, K-9, K-10 in en + hi
`memorial.json`); a real-`t()` leg for K-1 / K-2 / K-7 / K-9 / K-10 / K-12 / K-13 in their renderers; `pnpm microcopy:check` + `microcopy:test`
[`microcopy`] (admin copy and test ids); `pnpm friction:check` [`friction-budget`] (a new `**Story 11b.5b disposition` block — AC-4 fires
on an `apps/mobile/` diff, `MEMBER_FACING_PREFIXES`; the baseline ⛔ never raised — [[project_friction_budget_baseline_ratchet]]);
`pnpm contracts:emit-openapi` then `pnpm contracts:check-openapi-determinism` (committed — compare with YAML anchors resolved,
[[project_openapi_yaml_anchor_renumbering]]); `pnpm db:check` [`db-check`]; [`pii-scrape`]; `contracts:check-pii-scrape` (in the contracts
package — `pnpm --filter @twt/contracts …`); the source fence in the `apps/api` unit suite ([[project_source_fence_lives_in_api_unit_suite]]).

### AC11 — Nothing goes live
**Then** `MEMORIAL_AUTHORSHIP_ENABLED` stays off (the take-down module, and so the new route, ignores it by design — 11b.4a MP13);
Row 41 gets a dated annotation (this row `done` ⇒ (r)'s 11b-5b leg discharged; 11b-5c and the other legs open; ⛔ no criterion marked MET
by this story beyond what is literally true) that also WIDENS (s) by name to K-1 / K-2 / K-9 / K-10's Hindi; every PQ1 limb still open is
listed in that annotation as carried (⛔ not a go-live blocker unless BigDev made it one at Task 0.2) — ✅ none is open: `-575` ruled all three; row 11b-5c's comment gains *"must apply
kinship removals through `readPublicMemorial`'s `kinshipRemovedIndexes` (Story 11b.5b KR5/KR8)"*; the un-attested items (Story 0.9;
device / TalkBack (non-blocking — `-568`) / real-browser passes of the operator screen; the Hindi review of K-1 / K-2 / K-9 / K-10) are
recorded as carried, ⛔ not closed.

### AC12 — Done means a clean gate on the committed tree
**Then** the row moves `review` → `done` only after `pnpm ci:local` all green on the COMMITTED tip, on a fresh database NAMED `twt_dev`
in its own container ([[project_known_livedb_test_failures]]), with `DATABASE_URL` set on the push
([[project_prepush_hook_inherits_5432]]); a red run is re-run and recorded, ⛔ never skipped; landing by fast-forward
(`scripts/land.sh --dry-run <pr>` first — [[feedback_land_prs_by_fast_forward]]).

## Tasks / Subtasks

- [x] **Task 0 — Preflight and decisions (AC0)** ⛔ no code — ✅ DONE 2026-12-10 (v1.4)
  - [x] 0.1 ✅ **Done 2026-12-10** — fetched; REBASED onto `origin/main` `00ed4c26` (13.3e landed — it touched `apps/admin/src/api/client.ts` and `emit-openapi.ts`, ⛔ no memorial path); STOP 1–6 clear (STOP 3's only hits are this story's own `-574` / `-575`); numbers: next decision `-576`, migration `0236` (`when` > `1797999900000`), catalog 69 (unchanged by this story); Niyamavali SILENT (Policy meaning). `git fetch origin`; rebase onto `origin/main` if it moved; re-diff from `5af5d54d`; run STOP 1–6; re-take every number in the
    header across all branches and worktrees (`git for-each-ref refs/heads refs/remotes` + `git show <ref>:…`); re-run the Niyamavali grep
    (Policy meaning); `grep -c '\bKR[0-9]' .decision-log.md` (expect 0).
  - [x] 0.2 ✅ **Done 2026-12-10** (answers verbatim under the Build decisions heading; v1.2). BigDev answers KR1–KR12 (each ⭐ or an alternative — incl. KR6's build default (b) MATCH / (a) WIDEN, KR7's shown-list
    failure rule, KR10's undo), approves K-1…K-16 (Hindi K-1 / K-2 / K-9 / K-10 read by BigDev), and makes the §0 call on PQ1's three
    limbs — (a) a newer version naming the person again (KR9 (a-ii)), (b) an older version the page falls back to (KR6), (c) a parent or
    guardian asking for a child's name (KR3). Record verbatim; story version bump.
  - [x] 0.3 ✅ **Done 2026-12-10** — the note `trustee-panel-routing-note-2026-12-10-11b5b-kinship-removal.md` WRITTEN (`7a495c49`, committed alone) and SENT by BigDev (*"sent"*); ⏳ no ruling yet; the build does ⛔ not wait on it (v1.3). IF routed: write ONE note from the template carrying every routed limb (the questions in plain words — (a) *"When a family
    sends the memorial again and names a person who earlier asked to have their name removed, may the reviewer leave that name out on
    the earlier request, or only tell the reviewer and wait for the person to call again?"*; (b) *"If the Trust withdraws its approval of
    the version on the page and an older version comes back, should a name removed from the newer one stay off the older one too?"*;
    (c) *"May a parent or guardian ask for a child's name to be removed, though the family's permission promised this only to the named
    person themselves?"* — the one fact: *the request was made by one person about the version then on the page*; the ratified cost
    quoted verbatim; every option labelled MATCH / WIDEN against it, with a cost on every option; evidence last; E-commands RUN); commit
    **alone**; ⛔ never send.
  - [x] 0.4 ✅ **Done 2026-12-10** — `-574` committed ALONE (`1d0c50f1`); the Panel then RULED `-575` (Q1 A, Q2 A, Q3 A — committed alone, `1f925cf4`). Re-take the decision id; write the author-commit `-NNN`; commit **alone**.
- [x] **Task 1 — Records** — ✅ Done 2026-12-10 (ledger `2026-12-10i`) — sprint row `ready-for-dev` → `in-progress`; `deferred-work.md` dated lines (⛔ no "Closed by" before code): 11b.5a
  RD2 (*"homed by 11b.5b KR1 — marker table; ⛔ not closed until done"*), RD9 (the shapes this story touches), the counsel item (KR12 unchanged);
  ledger.
- [x] **Task 2 — Migration + schema (AC1)** — re-take the number and `when` (later than every branch's newest); write
  `0236_memorial-kinship-removals.sql` (0187's conventions; `origin_removal_id` only under KR6 (a)); Drizzle schema + `schema/index.ts`;
  the `pgPolicy` mirror in `policies/memorial-rls.ts` (⛔ not a new policies file — purpose pin); apply on your own container; the policy
  spec + the splice leg.
- [x] **Task 3 — Domain (AC2, AC4)** — in `packages/domain/src/memorial/` (a new `kinship-removal.ts` or beside `takedown.ts`):
  `readMemorialKinshipRemovals`, `recordMemorialKinshipRemoval(tx, input)` (lock FIRST → re-read chain → nothing shown `not_found` →
  `isDeceasedErased` `not_found` → `shown_changed` → visibility checks using the pre-decrypted entries passed in → insert one marker per
  chosen position (+ carried inserts under KR6 (a))); extend `readPublicMemorial` / `readMemorialTakedownDrive` with
  `kinshipRemovedIndexes`. Unit + live-DB legs (separate transactions for ordering —
  [[project_db_clock_ordering_tests_tie]]; 23505 under SAVEPOINT if a leg expects a UNIQUE violation inside a tx —
  [[project_domain_limit_clamp_and_savepoint_retry]]).
- [x] **Task 4 — Contracts (AC2, AC5, AC6, AC7)** — `MemorialTakedownKinshipRemovalInput` / `…Response` (⛔ never a `MemorialKinship…` name —
  the admin client imports them, outside the pin's `ALLOWED`), `MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT`, `shown.kinshipEntries`,
  the error code in `MEMORIAL_TAKEDOWN_ERROR_CODES`, `MemorialMemberView.kinshipRemovedOnRequest` + `kinshipRemovedFromHead` +
  `kinshipRemovedUnavailable`, `MemorialReviewVersion.kinshipRemovedOnRequest` + `kinshipRemovedHere` + `sameAsRemoved` + `kinshipReturnsOnFallback`; the
  `registerPath` + schema registrations in `packages/contracts/scripts/emit-openapi.ts`; contracts tests (outside
  tsc — fix fixtures for new required fields, [[project_contracts_tests_outside_tsc]]); ⛔ never a contracts helper called from domain
  ([[project_contracts_domain_bundle_boundary]]); `pnpm contracts:emit-openapi`.
- [x] **Task 5 — API (AC2, AC3, AC5, AC6)** — the route `POST /api/v1/p/:pariwarId/memorial-takedowns/drives/:poolId/kinship-removals`,
  `preHandler: [...guards, requireStepUp(deps, MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT)]` + handler (`withIdempotency`, index in
  the namespace → decrypt the shown list (and, under KR6 (a), the older approved lists) OUTSIDE any tx → `withCompensatingAudit` mutate;
  the `audit-sink.ts:820` comment); `drive()` and `resolvePublicFamilyMemorial` pass the union; the member view's shown-version
  read; the review detail's chain read. Integration specs: `apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts` (+ a race
  leg in `races.spec.ts`, + `actor-denial.spec.ts`), `apps/api/tests/integration/memorial/kinship.spec.ts` (the AC3 interleaved wire leg).
- [x] **Task 6 — Admin (AC6, AC7)** — `apps/admin/src/api/{client,hooks}.ts` (the call + hook, `MemorialTakedownKinship…` names only); the
  take-down drive page controls + copy; the step-up panel parameterised by the act it confirms (⛔ not the hard-wired `decideWith('taken_down')`);
  the removal's own error mapper; `VersionCard` banner + K-4 / K-11 marks; `WithdrawApprovalForm` banner (KR9 (c)), the returning version
  passed in from `data.chain`; tests.
- [x] **Task 7 — Mobile (AC5)** — `outcome.tsx` K-1 (+ K-9 heading, K-10); `memorialKinshipStartFromSent` (positions from
  `kinshipRemovedFromHead`) + `family.tsx` K-2; `memorial.json` en + hi; render +
  unit legs (real `t()`); ⚠ `useT()` defeats memo ([[project_uset_fresh_closure_memo_trap]]).
- [x] **Task 8 — Pins and gates (AC8, AC9, AC10)** — purpose pin (the new names, RUN, the planted-name RED leg); erasure comment; the
  `permissions.ts:780-787` rationale (KR4 — pinned or ⛔ not); `pnpm i18n:check`, `microcopy:check`, `friction:check`,
  `contracts:emit-openapi` + `contracts:check-openapi-determinism`, `db:check`.
- [x] **Task 9 — Mutants, records, done (AC11, AC12)** — RED on named mutants (drop the removal from the union; splice the list; skip the
  lock re-check; remove EVERY identical entry on one act (must go RED — one entry per act); read KR8's positions from the shown version instead of the head; share the take-down's step-up
  context; send a name in the audit hash; under KR6 (a) carry on a one-code-point-different name) — each restored byte-identical; list
  what was ⛔ not mutated; Row 41 annotation ((r)'s leg + (s) widened + open PQ1 limbs) + row 11b-5c annotation; `deferred-work.md`; `ci:local` on the committed tip; story → `review`.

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
12. **Fastify:** never share a preHandler array between routes ([[project_rate_limit_prehandler_hook_order]]) — spread the module's `guards`
    (the module itself passes `guards` by reference to four routes today — ⛔ never copy that).
13. **Name for the pin, ⛔ not for taste.** The purpose pin's stems (`MemorialKinship`, `memorialKinship`, `MEMORIAL_KINSHIP_`) are substring
    matches; anything imported into `apps/admin/src/api/*` or `emit-openapi.ts` is spelt `MemorialTakedownKinship…`.
14. **The step-up is a window, ⛔ not a token.** A shared context lets one OTP cover two different acts for 5 minutes — the removal has its own
    context, and the admin panel fires the act it was opened for.
15. **"Shown" vs "head" vs "start-from-sent".** K-1 is about the version SHOWN (KR7); "Start from the list I sent" copies the HEAD (KR8) —
    they are two fields because, after a take-down or a withdraw-approval, nothing is shown while the head still carries the removal.

### Architecture compliance
- Tier-1: the removal record holds ⛔ no PII (ids, an index, timestamps, a staff snapshot); the name stays in the Tier-1 ciphertext.
- RLS on `app.pariwar_id`, per-command policies, ⛔ never `FOR ALL`; append-only by grants; migrations hand-written, idempotent, ⛔ never regenerated.
- Audit through `withCompensatingAudit` (the module's pattern); idempotency claim → COMMIT → `recordResult`.
- ⛔ No new permission key, role, event or job (KR4 (a)); one new step-up context string (KR4).

### Library / framework
⛔ No new dependency. Fastify, Drizzle + hand SQL, Zod (contracts), React (admin, English-only), Expo Router + Tamagui (mobile — ⚠
[[project_tamagui_button_text_one_line]] for the K-5 button text). Web research: ⛔ none needed — no library or API changes.

### File structure (NEW / UPDATE — verify each path at Task 0.1)
- NEW `packages/domain/migrations/0236_memorial-kinship-removals.sql`; UPDATE `meta/_journal.json`
- NEW `packages/domain/src/schema/memorial_kinship_removals.ts`; UPDATE `schema/index.ts`, `packages/domain/src/policies/memorial-rls.ts` (⛔ not a new policies file)
- NEW/UPDATE `packages/domain/src/memorial/{kinship-removal.ts|takedown.ts}`, `public-read.ts`, `index.ts`
- UPDATE `packages/contracts/src/memorial/{takedown,dto}.ts` (+ tests), `packages/contracts/scripts/emit-openapi.ts`; `openapi/v1.yaml` (emitted)
- UPDATE `apps/api/src/modules/memorial-takedown/{routes,handlers}.ts`, `apps/api/src/modules/memorial/handlers.ts`, `memorial-review/handlers.ts`, `public-pages/memorial-public-read.ts`
- UPDATE `apps/admin/src/api/{client,hooks}.ts` (⚠ outside the purpose pin — `MemorialTakedownKinship…` names only), `apps/admin/src/modules/memorial-takedown/{MemorialTakedownPage.tsx,i18n-en.ts}`, `apps/admin/src/modules/memorial-review/{MemorialReviewPage.tsx,i18n-en.ts}`
- UPDATE `apps/mobile/app/(memorial)/{outcome,family}.tsx`, `apps/mobile/components/memorial-authorship/memorial-kinship.ts`, `packages/i18n/locales/{en,hi}/memorial.json`
- UPDATE `packages/domain/tests/memorial/kinship-purpose-pin.test.ts`, `friction-budget.md`, `apps/api/src/audit/audit-sink.ts` (the :820 comment), `packages/domain/src/member/anonymize.ts` (comment only)
- NEW tests: the policy spec, `apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts`, domain live-DB legs; UPDATE `races.spec.ts`, `actor-denial.spec.ts`, `apps/api/tests/integration/memorial/kinship.spec.ts`, `apps/admin/tests/memorial-takedown.test.tsx`, mobile tests — ⛔ never `memorial-takedown/takedown.spec.ts` (it pins the exact action set)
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

### Questions for BigDev (Task 0.2) — ✅ ALL ANSWERED 2026-12-10 (see the Build decisions heading); PQ1 RULED by `-575`
1. KR1–KR12: take each ⭐, or say which alternative.
2. PQ1 — the §0 call on its three limbs (recommend: all three are the Panel's, one note): (a) may the reviewer act on the earlier
   request when a NEWER version names the person again (build ships told-only meanwhile — the MATCH); (b) does a removal reach an OLDER
   version the page falls back to (KR6); (c) may a parent or guardian ask for a CHILD's name (KR3 — v4 ⑤B promised only the person;
   build ships the person only — the MATCH).
3. KR6 — the build default while (b) is open: ⭐ (b) the MATCH (shown version only + the withdraw-approval banner), or (a) the WIDENING
   (carry to older versions now)?
4. KR7 — a shown-version list that cannot be decrypted: ⭐ blank only the removal lines (K-10), or 11b.5a's rule (blocks Send AND
   Withdraw of a pending head)?
5. KR10 — ⛔ no undo, or an operator undo window?
6. K-1…K-16 copy and the four Hindi lines (K-1, K-2, K-9, K-10).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 11b.5b`, 2026-12-10.

### Debug Log References

- Own test database: container `twt-11b5b-pg` (postgres:16.16-alpine, :5482, DB `twt_dev`), 236 migrations; idempotency of `0236` proven by `psql -f` a second time (NOTICEs only).
- ⚠ The local OTP limiter's `__global__` bucket (1 000 / 20 min) tripped after several back-to-back API suite runs on that private DB (`429` at `handover`); its rows were deleted on the throwaway container and the runs repeated — a test-machine artefact, ⛔ not a code finding.
- `packages/contracts` `members-home-sections.test.ts` failed to COLLECT once inside a concurrent `turbo test` run and passed alone (3/3) — load; ⛔ not touched by this story.

### Completion Notes List
- 2026-12-10 — **Tasks 1–8 built** (`bmad-dev-story 11b.5b`; ⛔ no rebase needed — the branch sat on `origin/main` `00ed4c26`). Records `232a64de`; build `df86b6a4`.
  - **KR1 / AC1** — migration `0236_memorial-kinship-removals.sql` (journal `when` `1797999960000` > 13-3e's `1797999900000`): `memorial_kinship_removals` — ids, `entry_index` 0..19, `removed_at`, actor + display snapshot; UNIQUE `(submission_id, entry_index)`; composite FKs as 0187; `GRANT SELECT, INSERT` only; RLS ENABLE + FORCE, SELECT / INSERT policies; ⛔ no `origin_removal_id` (KR6 (b) / `-575` Q2 A). Drizzle schema + the `pgPolicy` mirror in `policies/memorial-rls.ts`. Policy spec 11/11 (incl. the splice pin at the table level).
  - **KR2–KR4 / AC2** — domain `recordMemorialKinshipRemoval` (lock → re-read → `not_found` / `not_found` (erased) / `shown_changed` / `entry_not_shown`; ONE marker; `carried: 0`) + `readMemorialKinshipRemovals` / `kinshipRemovedIndexesOf` (own module `kinship-removal-read.ts` — ⛔ an import cycle through the writer); `isDeceasedErased` exported from `takedown.ts`. API route `POST …/drives/:poolId/kinship-removals`, `[...guards, requireStepUp(deps, MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT)]` (a spread); the shown list decrypted BEFORE the lock (a decrypt fault propagates — KD5); index in the idempotency namespace; audit `memorial.takedown.kinship_remove` hashing `{pool_id, shown_submission_id, index}`. Permission: `memorial.takedown` reused (its rationale was ⛔ not hash-pinned — one sentence added); catalog unchanged.
  - **KR5 / AC3** — `readPublicMemorial` / `readMemorialTakedownDrive` carry `kinshipRemovedIndexes`; the public read and the drive view pass `[...omissions, ...removals]` to the ONE helper; `apps/public` ⛔ not touched. The wire leg compares with a world that never listed the person (interleaved input) — `toEqual` on the whole memorial object; ⛔ no index / count / flag. ⚠ The rendered-page byte comparison is SUBSTITUTED by the wire comparison (the page renders the wire; ⛔ no built-server leg was added — the 11b.5a RP27 substitution).
  - **KR7 / KR8 / AC5** — member view: `kinshipRemovedOnRequest` (the SHOWN version; a second decrypt when shown ≠ head; its failure ⇒ `[]` + `kinshipRemovedUnavailable`, Send / Withdraw untouched), `kinshipRemovedFromHead` (the HEAD's positions). Mobile: K-1 block below the state lines (K-9 heading when `earlierApprovalStands`; K-10); `memorialKinshipStartFromSent(sent, keepsPrevious, removedPositions)` now returns `{rows, omitted}`; `family.tsx` shows K-2 (a polite live region) only when it omitted one.
  - **KR9 / AC6** — review detail: per version `kinshipRemovedOnRequest` (older versions, one row per (relation, name), earliest time), `kinship[].sameAsRemoved`, `kinshipRemovedHere`, and on the withdraw target `kinshipReturnsOnFallback` — a pure helper `memorial-review/kinship-removals.ts` (code-point matching, unit-tested with a zero-width / NFD near-miss). Admin: `VersionCard` K-3 / K-4 / K-11; `WithdrawApprovalForm` K-13 from the server field (⛔ no client matching).
  - **AC7** — admin: `KinshipRemovalSection` (K-6 script, rows with bidi markers, K-5, confirm K-7, K-12 twin line, K-8 done, its own error mapper `kinshipErrorSentence` — K-15 / K-16 / K-8b); the step-up panel extracted as `StepUpPanel`, parameterised by the act (the take-down keeps `takedown-step-up` + `decideWith('taken_down')`; the removal uses its own request hook and K-14). Client / hooks spelt `…TakedownKinship…`.
  - **AC8** — `anonymize.ts` comment: the table holds ⛔ no personal data ⇒ ⛔ no scrub; legality as the list's own line (6.38 / `-423`); the breach runbook ⛔ not extended (the migration header says why).
  - **AC9** — `GUARDED` gains the eight names; the pin RUN green; ⛔ ALLOWED not widened. Three of MY comments first named a guarded word in `client.ts` / `hooks.ts` / `emit-openapi.ts` — the pin caught them; reworded. **Planted RED:** `export const plantedForPin = 'kinshipRemovedOnRequest';` appended to `apps/admin/src/api/client.ts` ⇒ 2 failed (the file listed), restored ⇒ sha256 `a56a66cf05f29775…` before = after, 6/6 green.
  - **AC10 gates** (on the build tree): `i18n:check` ✓ · `microcopy:check` ✓ · `microcopy:test` 444/444 ✓ (after KD6) · `friction:check` ✓ (AC-4 sees the new disposition after the commit) · `contracts:emit-openapi` + `contracts:check-openapi-determinism` ✓ · `db:check` ✓ · `pii:check` ✓ · `schema:check` ✓ · lint + typecheck of domain / contracts / api / admin / mobile 38/38 ✓.
  - **Live specs** (own DB): domain `kinship-removal.spec.ts` + policy spec + the 11b.4a domain take-down spec 42/42; API memorial + take-down + public-pages 18 files / 291, then the take-down folder 54/54 with the race legs (same-entry race ⇒ ONE marker; removal × withdraw-approval both orders).
  - ✅ **KD6 CONFIRMED by BigDev 2026-12-10** (*"yes, add the planted check and record it"*): the second named exception stays (the keys as `-574` minted them). Added: a PLANTED leg in `scripts/microcopy/memorial.test.ts` — K-1 / K-2 / K-10 built into a Button are flagged in en + hi through the real `t()`; K-9 names ⛔ no removal and is ⛔ not flagged (pinned — correct); ⛔ none is in the 11b.5a (e) exemption. Mutants: the scan skipping the notice keys ⇒ RED; a notice key added to the (e) set ⇒ RED; both restored byte-identical. `microcopy:test` 445/445, `microcopy:check` ✓. ⚠ Correction of my own earlier statement in session: I said all four notice texts carry a removal word — K-9 does ⛔ not. (Earlier note, kept: ⏳ For BigDev: (1) KD6 — confirm the exception, or ask for the keys renamed. (2) The approved English K-5 / K-6 / K-7 use a straight apostrophe as written in the story's table (the admin file's older lines use ’).)
- **Task 9 — named mutants, each RED, each restored byte-identical (sha256 checked by the runner):** M1 drop the removal from the public union ⇒ 5 RED (AC3 wire, combined omission, duplicates, every-entry) · M1b … from the drive-view union ⇒ 2 RED · M2 splice the stored list in the writer ⇒ the splice pin RED (alone) · M3 skip the lock re-check of `shownSubmissionId` ⇒ the shown-changed leg RED · M4 remove EVERY identical entry on one act ⇒ the one-entry-per-act leg RED · M5 KR8's positions from the SHOWN version ⇒ 3 AC5 legs RED (head ≠ shown, after take-down, after withdraw-approval) · M6 the take-down's step-up context on the route ⇒ 14/14 RED · M7 a name in the audit hash ⇒ the hash leg RED · M8 the removal panel's verify does ⛔ not retry the removal ⇒ the admin step-up leg RED · M9 the removal's refusals through `errorSentence` ⇒ the K-15 / K-16 legs RED.
  - ✅ **AC12's gate:** `pnpm ci:local` **42 / 42 on the FIRST run** at the committed `df86b6a4` (12 m 52 s for the integration job), on a RECREATED `twt-11b5b-pg` (:5482, DB `twt_dev`, 236 migrations), `DATABASE_URL` set on the command. The integration job ran the new live specs (⛔ skipped): domain `kinship-removal.spec.ts` 9/9 and the policy spec 11/11; API `memorial-takedown/kinship-removal.spec.ts` 14/14, `races.spec.ts` 15/15, `actor-denial.spec.ts` 7/7, `takedown.spec.ts` 18/18 (its exact action set untouched), `memorial/kinship.spec.ts` 28/28. Totals: domain 9 659, api 4 057, public 826, jobs 2 478. ⚠ `done` still waits for the code review and the landing (AC12: done means landed by fast-forward).
  - ⛔ **NOT mutated:** the K-12 twin computation; the K-9 trigger (`earlierApprovalStands`); the K-10 path in the member view; the `kinshipReturnsOnFallback` returning-version choice at the API level (unit-tested only); the idempotency namespace's index; the erasure `not_found`; the RLS policy text. The race legs were ⛔ not mutated.
- 2026-12-10 — Story created (`bmad-create-story 11b.5b`). Ultimate context engine analysis completed — comprehensive developer guide created. Status `ready-for-dev`; Task 0 (BigDev's answers) precedes any code.
- 2026-12-10 — v1.1: validated (`bmad-create-story validate 11b.5b`); see the Change Log. Status stays `ready-for-dev`; Task 0 still precedes any code.

### File List

Build `df86b6a4` (`git diff-tree`):
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/memorial-review/MemorialReviewPage.tsx`
- `apps/admin/src/modules/memorial-review/i18n-en.ts`
- NEW `apps/admin/src/modules/memorial-takedown/KinshipRemovalSection.tsx`
- `apps/admin/src/modules/memorial-takedown/MemorialTakedownPage.tsx`
- NEW `apps/admin/src/modules/memorial-takedown/StepUpPanel.tsx`
- `apps/admin/src/modules/memorial-takedown/i18n-en.ts`
- `apps/admin/tests/memorial-review.test.tsx`
- `apps/admin/tests/memorial-takedown-route.test.tsx`
- `apps/admin/tests/memorial-takedown.test.tsx`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/memorial-review/handlers.ts`
- NEW `apps/api/src/modules/memorial-review/kinship-removals.ts`
- `apps/api/src/modules/memorial-takedown/handlers.ts`
- `apps/api/src/modules/memorial-takedown/routes.ts`
- `apps/api/src/modules/memorial/handlers.ts`
- `apps/api/src/modules/public-pages/memorial-public-read.ts`
- `apps/api/tests/integration/memorial-takedown/actor-denial.spec.ts`
- NEW `apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts`
- `apps/api/tests/integration/memorial-takedown/races.spec.ts`
- `apps/api/tests/integration/memorial/kinship.spec.ts`
- `apps/api/tests/unit/memorial-public-read.test.ts`
- NEW `apps/api/tests/unit/memorial-review-kinship-removals.test.ts`
- `apps/mobile/app/(memorial)/family.tsx`
- `apps/mobile/app/(memorial)/outcome.tsx`
- `apps/mobile/components/memorial-authorship/memorial-kinship.ts`
- `apps/mobile/tests/unit/memorial-draft.test.ts`
- `apps/mobile/tests/unit/memorial-screens-render.test.ts`
- `friction-budget.md`
- `openapi/v1.yaml`
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/contracts/src/memorial/dto.ts`
- `packages/contracts/src/memorial/takedown.ts`
- `packages/contracts/tests/memorial.test.ts`
- NEW `packages/domain/migrations/0236_memorial-kinship-removals.sql`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/member/anonymize.ts`
- `packages/domain/src/memorial/index.ts`
- NEW `packages/domain/src/memorial/kinship-removal-read.ts`
- NEW `packages/domain/src/memorial/kinship-removal.ts`
- `packages/domain/src/memorial/public-read.ts`
- `packages/domain/src/memorial/takedown.ts`
- `packages/domain/src/policies/index.ts`
- `packages/domain/src/policies/memorial-rls.ts`
- `packages/domain/src/rbac/permissions.ts`
- `packages/domain/src/schema/index.ts`
- NEW `packages/domain/src/schema/memorial_kinship_removals.ts`
- NEW `packages/domain/tests/integration/memorial/kinship-removal.spec.ts`
- NEW `packages/domain/tests/integration/rls/memorial-kinship-removals-policy-regression.spec.ts`
- `packages/domain/tests/memorial/kinship-purpose-pin.test.ts`
- `packages/i18n/locales/en/memorial.json`
- `packages/i18n/locales/hi/memorial.json`
- `scripts/microcopy/memorial.test.ts`

Records: `_bmad-output/implementation-artifacts/11b-5b-kinship-named-relative-removal.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, `_bmad-output/implementation-artifacts/deferred-work.md`, `docs/launch-gate-inventory/inventory-roster.md`.

## Change Log
| Date | Version | Change |
|---|---|---|
| 2026-12-10 | v1.0 | Created from row `11b-5b-kinship-named-relative-removal` (minted by 11b.5a, `-428` PQ2 B / `-431` KL14) at `5af5d54d`; ledger `2026-12-10c`. |
| 2026-12-10 | v1.1 | Validated (`bmad-create-story validate 11b.5b`, three read-only traces at `571fe17a` + a hand read of `-428` / `-431` / v4; BigDev: "all"): the route prefix `/api/v1/p/:pariwarId/…`; nothing shown / erased ⇒ `404 not_found`; a separate step-up context + the admin panel parameterised by the act; names kept off the purpose pin's stems and the policy in `memorial-rls.ts`; KR6 and KR3's guardian case moved into PQ1 as limbs (b) / (c) with MATCH / WIDEN labels (KR6's default now BigDev's); KR8 reads the HEAD's removal positions (`kinshipRemovedFromHead`), so a take-down or withdraw-approval cannot revive a name; duplicates removed together; KR7's shown-list failure rule; KR9 (c) at `WithdrawApprovalForm` + K-11 on the carrying version; copy keys `memorial.detail.*`, K-6 person-only, K-9–K-16 added; Row 41 (s) widened at Task 9; gate script names; ledger `2026-12-10d`. A review of the patch diff itself (BigDev's standing rule) then corrected it: one entry per act (an identical second entry may be a second person — removing both would widen `-428`'s "that one name"; K-12 asks the caller instead); the withdraw-approval banner fed by a server field `kinshipReturnsOnFallback` (K-13); the removal's own step-up prompt and error lines (K-14–K-16); K-9's trigger `earlierApprovalStands`; Hindi K-10 in the file's style; pointers. |
| 2026-12-10 | v1.2 | Task 0.2 done — BigDev's answers recorded verbatim: PQ1 all three limbs to the Panel; KR6 (b) shown version only; KR7 blank removal lines; KR10 no undo; KR1–KR5, KR8, KR9, KR12 as recommended; copy K-1…K-16 approved. Ledger `2026-12-10e`. |
| 2026-12-10 | v1.3 | Task 0.3 done — the Panel note written (Q1 a newer version, Q2 an older version, Q3 a parent for a child; suggests B on each, built A meanwhile) and SENT by BigDev. The branch REBASED onto `origin/main` `00ed4c26` (Story 13.3e landed; backup `backup/11b-5b-pre-rebase-2026-12-10`); this branch's ledger labels RELABELLED `-10c`→`-10d`, `-10d`→`-10e`, `-10e`→`-10f` (`main` holds 13-3e's `-10c`); the version rows above keep the labels they were written with. Numbers re-taken: next decision `-574`, migration `0236` (`0235` now on `main`, `when` > `1797999900000`), catalog 69 on `main` (unchanged by this story). Ledger `2026-12-10g`. |
| 2026-12-10 | v1.4 | The Panel RULED `-575` (DR + KB): *"Q1 A, Q2 A, Q3 A"* — told only; the name may come back with the reviewer warned; the person only — each the MATCH already built (⚠ ⛔ not our suggestion B). `-574` (author-commit) and `-575` committed alone. Task 0 DONE: 0.1 re-run after the rebase (STOP 1–6 clear; Niyamavali SILENT, recorded in Policy meaning), 0.4 ticked. The KR3 / KR6 / KR9 headings carry the ruling; the K-13 withdraw-approval warning is now required by Q2 A. Next decision `-576`. Ledger `2026-12-10h`. |
| 2026-12-10 | v1.5 | `bmad-dev-story 11b.5b` — Tasks 1–9 DONE: records `232a64de`; build `df86b6a4` (migration `0236` marker table; domain writer + reads; the removal route under its own step-up; no-trace reads; member view / review detail fields; admin removal section, parameterised step-up panel, review banners and the K-13 warning; mobile K-1 / K-2 / K-9 / K-10; purpose pin, microcopy exception KD6, friction disposition, OpenAPI). Nine named mutants RED and restored. `ci:local` 42/42 first run on the committed tip. Row 41 annotated (built ⛔ not discharged; (s) widened by name); row 11b-5c annotated; deferred-work 11b.5b-KD1–KD6. Status → review. Ledger `2026-12-10j`. |
| 2026-12-10 | v1.6 | KD6 CONFIRMED by BigDev (keep the second named exception in the 11b.4 microcopy key-name gate); a planted leg added (K-1 / K-2 / K-10 flagged on a Button in en + hi; K-9 names no removal — pinned); two mutants RED; `microcopy:test` 445/445. Ledger `2026-12-10k`. |
