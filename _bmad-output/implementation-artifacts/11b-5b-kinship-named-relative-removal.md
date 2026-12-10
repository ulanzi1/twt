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

Status: done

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
the same key with another index must ⛔ not return the first result). `201 { removalId, carried: number }` (`carried` is always 0 under KR6 (b)). ⚠ **SUPERSEDED by code review P7 / P14 (2026-12-10; BigDev: *"apply all"*):** the namespace is `memorial-takedown:kinship-removal:${pariwar}:${poolId}:${shownSubmissionId}:${index}` — the VERSION the operator looked at is in it too (a replay does ⛔ not compare the body, so the same key + index on ANOTHER version would otherwise replay the old `201` and never reach `shown_changed`); and `carried` is the LITERAL `0` on the wire (`z.literal(0)`; OpenAPI `type: number, enum: [0]`), ⛔ not an integer.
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
| K-17 | admin `takedown.kinship.unknownOutcome` (review P17 / R2-2 — a call that got no answer, a 5xx, `idempotency_in_progress`) | We did not get an answer. The name may have been removed — reload to check before trying again. (**BigDev's wording, D2 option 1**) |
| K-18a | admin `memorial.detail.kinshipRemovalsIncomplete` (review P25 / R2-6 — the version card, above the family list) | Some names on an earlier list couldn't be loaded. A name the helpline removed at someone's request may be missing from this page. Try after sometime. (✅ **APPROVED by BigDev 2026-12-10** — card option 1 + his closing line) |
| K-18b | admin `memorial.withdraw.kinshipRemovalsIncomplete` (review P25 / R2-6 — the withdraw-approval form) | We couldn't load every earlier list. If you withdraw, a name someone asked to have removed could come back on the page, and we can't tell you which. You may want to try after sometime. (✅ **APPROVED by BigDev 2026-12-10** — form option 1 + his closing line) |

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
namespace — ⚠ SUPERSEDED by review P7: the shown version is in it too; the same key + index on ANOTHER version is a NEW act); concurrent removals of the same entry yield ONE row (the UNIQUE + lock —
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
when the returning version lists ⛔ no removed name or ⛔ no older approval would return. ⚠ **ADDED by review P25 / R2-6:** each version carries TWO flags (review R3-6): `kinshipRemovalsIncomplete` — `true` on a version whose K-3 / K-4 notes depend on an older version's family list that could ⛔ NOT be READ (a decrypt or parse failure; ⛔ a version that simply has no list does not count), shown on its CARD as K-18a; and `kinshipReturnsIncomplete` — `true` on the withdraw TARGET when the version that would come back, or a newer version holding a removal, could not be read, shown on the WITHDRAW FORM as K-18b — even on a version with no earlier removal. Neither is ever set on the unreadable version's own card. An unreadable list must ⛔ look like a clean read.

### AC7 — The operator's screen (KR2, KR4, KR11)
**Then** the drive view's `shown.kinshipEntries` lists exactly the visible entries with their indexes, raw names (drawn with
`bidiVisible` on the screen) and ⛔ no `inPhoto`; the screen shows one remove control per entry, the script K-6, the two-step confirm K-7,
the step-up with K-14 (⛔ never the take-down's prompt), K-12 when an identical entry remains, and the done / refusal lines (K-8, K-15, K-16) — and, after a call that got NO answer, a 5xx, or `idempotency_in_progress`, K-17 with the confirm and the Idempotency-Key kept (review P17 / R2-2); verifying the OTP after a removal's `auth.step_up_required` fires the REMOVAL and ⛔ never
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
  the namespace (⚠ review P7: and `shownSubmissionId`) → decrypt the shown list (and, under KR6 (a), the older approved lists) OUTSIDE any tx → `withCompensatingAudit` mutate;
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

**Review patches (code review rounds 1 and 2 — COMMITTED as `cafe684f` on `story/11b-5b-kinship-named-relative-removal` (the two NEW files included)):**
- NEW (⛔ untracked) `apps/api/tests/unit/memorial-kinship-removal-handler-order.test.ts` (P7 scope pin, P10 decrypt-before-lock pin)
- NEW (⛔ untracked) `packages/contracts/tests/memorial-kinship-migration-pin.test.ts` (P2 — `entry_index < 20` = `MEMORIAL_KINSHIP_MAX_ENTRIES`)
- every other review-patch change is an EDIT to a file listed below or to its test; `git diff --stat 6b965a7f..HEAD -- apps packages scripts openapi` is the list.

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

### Review Findings

**2026-12-10 — bmad-code-review (Blind Hunter + Edge Case Hunter + Acceptance Auditor), CHUNKED at BigDev's request (1 `packages/domain`; 2 contracts / OpenAPI / i18n / `apps/api` / microcopy gate; 3 `apps/admin` + `apps/mobile`; 4 roster + friction budget, read by the reviewer alone — nothing found), HEAD `6b965a7f`, merge-base `00ed4c26` (the frontmatter `baseline_commit` `5af5d54d` is stale after the 13.3e rebase).** READ-ONLY: every layer read the code; ⛔ no test, migration or device was run, so every "can fail?" below is a reading, not a mutant.

**Panel-routing gate (template §0) applied; nothing routed.** The two `decision_needed` items (D1, D2) are about what STAFF see, not what the Trust discloses about a person or owes one — `-575` Q1 A / Q2 A already ruled that the reviewer is told. BigDev resolved both (2026-12-10: *"D1 1, D2 1"*): D1 → patch P25, D2 → the sentence in P17.

**Load-bearing-invariant checklist (AI-6-5), verdicts.** 1 state-machine totality: covered by test + construction (nothing shown / taken down / erased ⇒ `404`). 2 concurrency / idempotency: covered by test (`races.spec.ts` same-entry 201 → 409, removal × withdraw-approval both orders) — ⚠ lock-first ordering has NO domain-slice mutant (P6, P8); the idempotency scope omits `shownSubmissionId` (P7). 3 tenant / actor boundary: covered by test except a foreign `poolId` under the caller's own path, covered by construction only (P11). 5 DB backstops: covered (policy spec a–j; leg (k) cannot fail, P5). 6 projection: covered by test (the public wire, `inPhoto` never on the operator screen). 8 audit / attribution: audit hash + no name covered; the marker's `actor_id` / `actor_display` NOT pinned at the new call site (P9). 9 deliberate bypass: none. 10 closure honesty: the "not mutated" list is honest; the AC2 "no KMS call under the lock" pin is ⛔ absent and not listed (P10). 11 policy meaning: by construction. 12 cross-member ownership: covered. 13 semantic a11y: K-2 announced by construction, no `announced()` leg (P23); admin row buttons share one name (P19). **No AC violation; no HIGH.** `-575` Q1 A / Q2 A / Q3 A and KR1–KR12 are built as ruled.

**Dismissed (≈19, recorded so they are not re-found).** RATIFIED, not findings: a removed name coming back on a newer version or a withdraw-approval fallback (`-575` Q1 A / Q2 A — the reviewer is told); a duplicate entry surviving one removal (KR2: two identical entries may be two people); no undo, the 5-minute step-up window, the attestation nothing verifies (KR10 / KR4); the Hindi `family.start_from_sent_removed` wording (BigDev approved K-1..K-16; (s) carries the non-author review). FALSE, read in the code: duplicate React keys on the review page (`earlier` and `kinshipReturnsOnFallback` are both de-duplicated by relation + name in `kinship-removals.ts`); upper-case UUID mismatch (branded ids are lower-case — [[project_branded_ids_lowercase]]). NOISE: the pool-wide marker read (≤20 rows a version, indexed on `(pariwar_id, pool_id)`); policy-spec test (j); the unverifiable OpenAPI "5 minutes" claim; the decrypt-without-read-audit remark (the module's pattern); the client-side K-12 twin check (code-point equality on both sides, Trap 6); RTL / wrap layout remarks on a name; a draft saved before a removal still carrying the name (KR8 filters at the copy action — the reviewer is told, K-4); "removed" beside the 5-minute line (K-7 / K-8 approved wording); the "emulator pass not recorded" remark (the story record and Row 41 already carry those passes as not run, `-568`).

#### Patches — chunk 1 (`packages/domain`, all LOW)

- [x] [Review][Patch] **P1** — `recordMemorialKinshipRemoval` trusts the caller's `entryCount`: NaN passes `index >= entryCount` (false) and a value over 20 sends `index ≥ 20` to the DB CHECK as a raw `23514`. Refuse a non-integer / negative `entryCount` and write the guard as `!(index < entryCount)`. Only caller (`handlers.ts` `removeKinship`) bounds it today. [`packages/domain/src/memorial/kinship-removal.ts`:63-65] — ⚠ **APPLIED PARTLY (round-2 Auditor F3):** a non-integer / negative / NaN `entryCount` is refused; a count over 20 with `index ≥ 20` is ⛔ guarded in the domain (it cannot import the constant) and reaches the CHECK as `23514` — only the API's list parse (cap 20) prevents it today, and the P2 pin protects the migration's literal, ⛔ not this path.
- [x] [Review][Patch] **P2** — nothing ties the migration's `entry_index < 20` (and the schema `check`) to `MEMORIAL_KINSHIP_MAX_ENTRIES`; raise the constant and positions ≥ 20 fail with a raw `23514`. Domain can NEVER call a contracts helper ([[project_contracts_domain_bundle_boundary]]) ⇒ the pin is a CONTRACTS test that reads `0236` and asserts the literal equals the constant. [`packages/domain/migrations/0236_memorial-kinship-removals.sql`:43, `packages/contracts/src/memorial/text-classes.ts`:56]
- [x] [Review][Patch] **P3** — "NO PERSONAL DATA … and the operator's display snapshot" contradicts itself: `actor_display` is a staff member's name, and the append-only grants make it unscrubbable. It is the SAME convention as `0187` ("STAFF display snapshots"), so say so: "no family data; the operator's display name snapshot is kept as governance history, as in 0187". Wording only in the `anonymize.ts` comment and the `0236` header; ⚠ check the migrator keys on the journal `when`, not the file hash, before touching the applied-migration file. [`0236…sql`:18-20, `packages/domain/src/member/anonymize.ts`:208-211, `kinship-removal.ts`:19] — ✅ checked before editing: `packages/domain/scripts/migrate.ts` uses drizzle's `migrate()`, which skips by the journal `when`, ⛔ not a file hash; ⛔ no file-hash gate in `scripts/`. `schema/index.ts`:517 still says "no personal data" (outside the finding's three files).
- [x] [Review][Patch] **P4** — the eight new `GUARDED` names have no committed positive control (the only RED proof was a one-off `kinshipRemovedOnRequest` plant, in prose); drop any one from the regex and every test stays green. Add them to the pin's planted map. [`packages/domain/tests/memorial/kinship-purpose-pin.test.ts`:188-204]
- [x] [Review][Patch] **P5** — policy-spec leg (k) "a marker leaves `kinship_ciphertext` byte-identical" does a raw INSERT and asserts another table's column: it fails only if a trigger exists, which leg (d) already forbids. The real splice pin is the domain spec's. Say so in the leg's title / comment (or fold it into (d)). [`packages/domain/tests/integration/rls/memorial-kinship-removals-policy-regression.spec.ts`:248-262]
- [x] [Review][Patch] **P6** — the domain spec's `toMatchObject` omits `actorId` (a wrong `actor_id` survives; no FK), and no leg removes the SAME index again on the NEWER version after a removal (`-575` Q1 A "the person may call again" is covered only through the helper's `submissionId` filter). Add both. [`packages/domain/tests/integration/memorial/kinship-removal.spec.ts`:121, 220-232]

#### Patches — chunk 2 (contracts, OpenAPI, API, microcopy gate)

- [x] [Review][Patch] **P7** — the idempotency namespace is `…:${poolId}:${input.index}`; `withIdempotency` replays the stored result without comparing the body, so the same key + index on a DIFFERENT `shownSubmissionId` replays the earlier 201 and never evaluates `shown_changed`. Add `shownSubmissionId` to the scope (tightens the namespace KR2 gave — say so in the commit). [`apps/api/src/modules/memorial-takedown/handlers.ts`:447]
- [x] [Review][Patch] **P8** — the Trap 9 sink pin filters emitted events to types containing `kinship`; an extra `emitAuthAudit` of any other name passes. Assert `emitted` equals `[]` for the slice from `sinkBefore`. Also: no domain leg pins lock-first ordering (single connection) — the API race legs are un-mutated per the dev record; mutate `lockMemorialPool` after `readMemorialChain` once and record what went RED. [`apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts`:164-166] — ⚠ **APPLIED PARTLY → R2-9:** the filter drops `scope.change` (the scope middleware's line, emitted for every request) and the name scan is restored over the WHOLE slice; the lock-first half is pinned by the API race leg (see R2-9), ⛔ not a domain leg.
- [x] [Review][Patch] **P9** — no leg asserts the marker's `actor_id` / `actor_display` equal the operator's snapshot, or that a missing display name blocks the act (`markers()` selects only `submission_id`, `entry_index`); `takedown.spec.ts:125` is the precedent. Mutant that survives: the email or `actorId` passed as the display. [`apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts`:104]
- [x] [Review][Patch] **P10** — AC2 requires "no KMS call under the lock (a source pin or a spy leg)"; neither exists and the dev record does not list it as un-attested. Add a spy leg (decrypt called before the transaction opens) or a source pin on `removeKinship`; move the decrypt into the `mutate` closure as the mutant. [`apps/api/src/modules/memorial-takedown/handlers.ts`:465-475]
- [x] [Review][Patch] **P11** — the R28 "another Pariwar's ids under my own path" leg covers record, outcome and drive only, and `tables()` does not count `memorial_kinship_removals`. Extend both to the new route (foreign `poolId` ⇒ the neutral 404, zero markers). [`apps/api/tests/integration/memorial-takedown/actor-denial.spec.ts`:147, 186]
- [x] [Review][Patch] **P12** — KR7 "one more decrypt counted": drop `fieldsDecrypted += 1` on the second decrypt and every test stays green. Pin the `memorial.member.read` context count. [`apps/api/src/modules/memorial/handlers.ts`:440]
- [x] [Review][Patch] **P13** — untested handler branches: the `ANONYMIZED_SENTINEL` ⇒ 404 and unparseable-list ⇒ 404 paths (the erased leg hits `isDeceasedErased` first), a decrypt failure ⇒ fault, and the `…kinship_remove_rolled_back` audit pair on a 404/409 refusal. `races.spec.ts` race 3 is titled "v1 comes back with no marker" but asserts only the marker table — assert the page after the withdrawal. [`apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts`, `races.spec.ts`]
- [x] [Review][Patch] **P14** — `carried` is `z.number().int()` / OpenAPI `integer` while the domain type is the literal `0` (`-575` Q2 A): dead wire surface advertising a carry concept. `z.literal(0)` in `MemorialTakedownKinshipRemovalResponse`, regenerate the OpenAPI (compare with anchors resolved — [[project_openapi_yaml_anchor_renumbering]]), and keep the contracts test. [`packages/contracts/src/memorial/takedown.ts`:227-229]
- [x] [Review][Patch] **P15** — the microcopy test's "screens DO use them" check is `used.includes("'key'")` over concatenated source, so a comment or dead code naming the key passes. Match a `t('key'` call (or the real render leg), and say what mutant it kills. [`scripts/microcopy/memorial.test.ts`:444-445]

#### Patches — chunk 3 (`apps/admin`, `apps/mobile`)

- [x] [Review][Patch] **P16 — MEDIUM** (AC7, K-8 / K-8b) — the section's own state is lost on the very refetch the mutation triggers. `MemorialTakedownPage` mounts `KinshipRemovalSection` only while `kinshipEntries.length > 0` and with `key={d.shown.submissionId}`; the mutations (`remove`, `stepUp`, `verify`) live inside it and `onSettled` refetches the drive. (a) a `409 shown_changed` ⇒ the refetch returns a new `submissionId` ⇒ the section REMOUNTS ⇒ the "page now shows a different version" sentence is discarded, which is the one case the copy exists for; (b) removing the LAST visible entry ⇒ `kinshipEntries: []` ⇒ the section unmounts with its live region, and "That name has been removed." never shows (the comment "the done line outlives the refetch" is false for the last row); (c) a `kinship_entry_not_shown` on the last entry loses its refusal the same way. Hoist the status / error lines (or the three mutations) to the page's always-mounted region; add legs where `serve()` returns a CHANGED drive after the write. [`apps/admin/src/modules/memorial-takedown/KinshipRemovalSection.tsx`:95-96, 171-175; `MemorialTakedownPage.tsx`:295-302]
- [x] [Review][Patch] **P17 — MEDIUM** (KR2; the "timeout = unknown outcome" rule — [[feedback_timeout_is_unknown_outcome_not_failure]]; **D2 → option 1**) — `onError` clears the confirm and the idempotency key for EVERY non-step-up error, including a transport failure with no HTTP status; the POST may have committed, the retry gets a fresh key and a `409 kinship_entry_not_shown` ("no longer on the page"), and the operator is told "Could not record this. Please reload and try again." For an error that is ⛔ not an `ApiError`: keep the key, keep the confirm open, and show ONE new sentence — `takedown.kinship.unknownOutcome` = **"We did not get an answer. The name may have been removed — reload to check before trying again."** (BigDev chose this wording, D2 option 1). Leave `errorSentence` for the coded refusals; a 400 / 403 / 429 on this route must not read "Could not record this". [`KinshipRemovalSection.tsx`:83-89; `i18n-en.ts` `kinshipErrorSentence`] — ⚠ **APPLIED PARTLY:** a `400` / `429` on the removal route still reads "Could not record this. Please reload and try again." — no existing sentence fits and none was invented; a 5xx and `idempotency_in_progress` are now treated as unknown outcomes too (R2-2).
- [x] [Review][Patch] **P18** — Cancel has no `disabled={remove.isPending}`: Cancel during the in-flight POST clears the key and `remove.reset()`s, the write commits, the done line is dropped, and Remove can be pressed again on the same entry with a new key ⇒ a 409. Disable Cancel while pending. [`KinshipRemovalSection.tsx`:150-159]
- [x] [Review][Patch] **P19 — MEDIUM** (a11y; KR / the admin a11y constraints) — every row button, the confirm button, the group and the section carry the same accessible name "Remove at this person's request" (the test enshrines `getAllByRole('button',{name})` length 3), opening the confirm moves no focus and announces nothing, and after Cancel / success the focused button unmounts so focus falls to `body`. Keep the approved K-5 copy; add `aria-describedby` on each row button to its row text, move focus to the confirm group on open and back to the row (or the heading) on close, and announce the confirm in the status region. [`KinshipRemovalSection.tsx`:115-126, 133-160]
- [x] [Review][Patch] **P20** — the mobile K-2 note ("left out a name removed at that person's request") is set only by the Start-from-sent press and never cleared: the family retypes the name or clears the rows and the line stays beside a list that now contains it. Clear it when the rows change. [`apps/mobile/app/(memorial)/family.tsx`:868, 895-899]
- [x] [Review][Patch] **P21** — `onSettled` calls `qc.invalidateQueries` without returning it, so the done line shows beside the still-listed row and its Remove button is enabled for the refetch window (a second press = a fresh key = a 409). Return the promise. [`apps/admin/src/api/hooks.ts`:2299-2312] ⚠ **SUPERSEDED by R2-3 (2026-12-10):** the promise is ⛔ returned any more — it tied every control and the error state to the drive read; the section hides the removed row locally instead.
- [x] [Review][Patch] **P22** — section state hygiene: (a) `confirming` stays non-null while `chosen` is null (another operator removed the entry, or the list changed after a step-up 403) ⇒ a step-up panel with no entry named; clear `confirming` when `chosen === null`; (b) row Remove buttons stay enabled while a verify is pending; (c) after a verify succeeds and the retry 403s again, `stepUp.isSuccess` / `verify.isSuccess` still read true ⇒ "Code sent" with no new code — reset both on a repeat `auth.step_up_required`. [`KinshipRemovalSection.tsx`:96-97, 115-126, 162-170]
- [x] [Review][Patch] **P23** — test strength in the UI slice (every "survives" is a reading): the admin `serve()` never changes the drive after a write (the P16 legs); no leg for `kinshipEntries: null` ("no removal section when … cannot be read" passes only `[]`); the "no free-text input" DOM scan runs only on the idle section, not with the confirm open; the K-13 test has a ONE-version chain, so `chain[0]` / `chain[length-1]` survive as the target index (the `guardianDeclaration` prop beside it likewise); no leg renders `approved_with_omissions` with both blocks to pin K-1's order, and K-9's `earlierApprovalStands` trigger is covered only for `with_the_trust` (a `state === 'with_the_trust'` mutant passes); K-2 has no `announced()` leg though checklist 13(d) names it (the file's precedent at :730-762); the "no block … after a take-down" mobile leg sets `kinshipRemovedFromHead` but leaves `kinshipRemovedOnRequest` `[]`, so it cannot fail; confirm the take-down page regression after the `StepUpPanel` extraction (verify still calls `decideWith('taken_down')`). [`apps/admin/tests/memorial-takedown.test.tsx`, `apps/admin/tests/memorial-review.test.tsx`, `apps/mobile/tests/unit/memorial-screens-render.test.ts`]
- [x] [Review][Patch] **P24 (nit)** — `visibleNameText` re-implements `bidiVisibleString` (`memorial-review/derive.ts`:134) — reuse it; the roster annotation cites `-574` / `-575` as `](../../.decision-log.md)` while its siblings carry `#decision-…` anchors — add them. [`KinshipRemovalSection.tsx`:48-52, `docs/launch-gate-inventory/inventory-roster.md`:793]

#### Patch — from D1 (BigDev: option 1)

- [x] [Review][Patch] **P25 — MEDIUM** (`-575` Q1 A / Q2 A — "the reviewer is told" must not fail open; **D1 → option 1**) — `reviewKinshipRemovalFields` reads each marker's name from ITS version's decrypted list. A `null` list (decrypt failure, parse failure, the erased sentinel) makes `removedEntry()` return `null` and `back.list ?? []` empty, so K-3 (`kinshipRemovedOnRequest`, `sameAsRemoved`) and K-13 (`kinshipReturnsOnFallback`) come back `[]` — identical to "nobody was ever removed" — and the reviewer can withdraw or approve and republish a name someone asked off. The only signal is `unavailable` on the unreadable version's own card, and the unit test pins the silence. Add a per-version flag (`kinshipRemovalsIncomplete`, name to check against the purpose pin's stems — KR names first) set when a marker's version, or the returning version, has an unreadable list; contracts + OpenAPI + handler + `MemorialReviewPage` line beside K-3 / K-13; flip the unit test from "no row, no crash" to "no row AND the flag". ⚠ NEW REVIEWER COPY — one sentence (draft: **"We could not read every version's family list, so this may not show every name removed at a person's request."**), ⛔ not yet approved: BigDev approves the wording before it lands (K-1..K-16 were approved line by line). [`apps/api/src/modules/memorial-review/kinship-removals.ts`:56-62, 99-112; `apps/api/src/modules/memorial-review/handlers.ts`; `apps/admin/src/modules/memorial-review/MemorialReviewPage.tsx`]

#### Patches APPLIED (BigDev: *"apply all"*, 2026-12-10) — what was run, and what was NOT

All 25 applied (committed with round 2 as `cafe684f`; the tree was dirty on `story/11b-5b-kinship-named-relative-removal` at tip `6b965a7f` while the rounds ran): three forks applied P1–P6 / P7–P15 / P16–P24 on disjoint files, P25 by hand afterwards. **Gate:** `pnpm ci:local` **42 / 42 on the FIRST run on a RECREATED `twt-11b5b-pg`** (:5482, DB `twt_dev`; 13 m 42 s for the integration job), `DATABASE_URL` set on the command, at the tree described here. How it got there, in order — ⛔ do not read it as one green run: (1) the first `ci:local` run on the build's DB was 41 / 42 — `integration-tests` red on THREE legs the forks wrote and could not run (P8: `scope.change`, the scope middleware's one emit line per request, tripped `expect(emitted).toEqual([])`; P7 and P12: a clean `approved` head refuses a newer send — `11b.5b-KD4` — so the two legs now approve v1 WITH an omission, as the other multi-version legs do); fixed in the spec, ⛔ no source change. (2) a re-run of `@twt/api` on that SAME database was 6 files / 67 tests red, ALL in files this branch does not touch (field-worker sign-in / visits / people — 63 of them `429`, a rate limit — a ground-inspection spec, a fixed-amount spec): the second api pass on one database ([[project_ci_local_double_run_pollution]]), ⛔ not a regression. (3) the container recreated and the whole gate re-run: 42 / 42.

**Mutants actually run RED, then restored byte-identical (`cmp`/`git diff` after each):** P4 — `kinshipEntries` out of `GUARDED` (ONE of the nine names); P7 — `shownSubmissionId` out of the idempotency scope (the unit source pin AND, live, the P7 integration leg); P10 — the decrypt moved into the `mutate` closure; P15 — a `t('…')` call commented out; P16 — the length gate and the `key` back on the page; P17 — the key cleared on every error; P18 — Cancel enabled; P19 — `aria-describedby`, the focus-in, the focus-back and the announcement each removed; P20 — the K-2 clear removed; P21 — the promise not returned; P22 — rows not disabled by verify, no reset after a repeat 403; P23 — K-13 `chain[0]` / `chain[length-1]`, K-9 `state === 'with_the_trust'`, K-1 from head positions, K-1 below the left-out block, the announce hook and the live-region prop; P25 — five: the earlier-version flag, the returning-version-null flag, the newer-removal-unreadable flag, the withdraw-form note, the form reading `chain[last]`.

**Ran GREEN but ⛔ NOT mutated (a green leg proves nothing until its mutant is run):** P1 (the NaN / non-integer `entryCount` guard — the leg ran in the domain job), P5, P6 (`actorId`; the re-removal on the newer version), P8 (the `scope.change`-filtered sink pin — and the lock-first ordering mutant, which the review also asked for, is ⛔ NOT run), P9, P11, P12, P13 (the sentinel / unparseable / decrypt-fault / `_rolled_back` legs; race 3's page assertion), P14 (`carried` literal — rejection cases only), P2 (the contracts drift pin: the constant itself was ⛔ not mutated, only its matcher), P22 (a), the P25 handler wiring (`f.kinshipRemovalsIncomplete` → the wire — ⛔ no live leg makes a list unreadable; only the strict response schema backs it) and the P25 card note in isolation.

**Not run at all:** a real browser, an emulator, TalkBack, font 2.0 — every focus / a11y leg is a jsdom reading ([[project_jsdom_disabled_button_keeps_focus]]). The patch DIFF was ⛔ read in full: the source diffs were read (the section, the page, the hooks, the i18n, the domain writer, the handler scope, the contract, the migration header, `family.tsx`) and `bidiVisibleString` was confirmed identical to the helper it replaced; the ≈800 lines of TEST changes were ⛔ read by the author, only through the forks' reports and the red / green runs above — they were read by the ROUND-2 Auditor (see ROUND 2). [[feedback_review_the_fix_diff_before_commit]]: a second review round over the patch diff is the next step, ⛔ not done.

**Cost and gaps the patches leave (each is a recorded fact, not a finding):**
- **P25's sentence is a DRAFT, ⛔ not approved:** *"We could not read every version's family list, so this may not show every name removed at a person's request."* (`memorial.detail.kinshipRemovalsIncomplete`, `apps/admin/src/modules/memorial-review/i18n-en.ts` — marked "DRAFT, NOT YET APPROVED" in the file). BigDev approves or rewords it before landing; it is the ONLY new copy in this round besides P17's, which is BigDev's own wording. ✅ **SUPERSEDED 2026-12-10:** BigDev asked for plainer wording and approved K-18a (the card) and K-18b (the withdraw form) — see the copy table; the sentence quoted here is ⛔ no longer in the code.
- P17: a `400` / `429` on the removal route still reads "Could not record this. Please reload and try again." — no existing sentence fits and none was invented. A `403` that is not the step-up signal now reads the screen's "no access" line.
- ~~P21: the mutation now stays pending until the drive is read again; a hung drive fetch keeps Remove / Confirm / Cancel disabled until it settles.~~ ⚠ **SUPERSEDED by R2-3:** `onSettled` no longer returns the promise, and the removed row is hidden locally; the new cost of the R2-1 lock (a hung VERIFY keeps Confirm and the rows disabled) was removed by R3-2 (Cancel is enabled during a verify).
- P3: `packages/domain/src/schema/index.ts`:517 still says "no personal data" (outside the three files the finding named) — ⛔ not touched.
- P2: the pin protects the migration and the schema CHECK; ⛔ nothing stops a writer from sending `entryCount > 20` (the domain cannot import the constant) — the API's parse caps it at 20.

#### ROUND 2 — the review of the PATCH diff (BigDev: option 1 "re-run code review", 2026-12-10)

**2026-12-10 — bmad-code-review again (Blind Hunter + Edge Case Hunter + Acceptance Auditor, read-only), over `git diff HEAD` (1,704 lines, 30 files, ≈726 of them test lines) — the uncommitted patches P1–P25.** ⚠ `git diff HEAD` ⛔ omits UNTRACKED files: the two new test files `apps/api/tests/unit/memorial-kinship-removal-handler-order.test.ts` (P7 / P10) and `packages/contracts/tests/memorial-kinship-migration-pin.test.ts` (P2) were read by the Auditor from disk only. **⛔ They must be `git add`ed at commit or P2 / P10 vanish.** No AC, KR or ratified-ruling violation; K-1..K-16 unchanged; the only new copy is P17's sentence (BigDev's wording) and P25's DRAFT (✅ since replaced by BigDev's approved K-18a / K-18b). Panel-routing gate: nothing routed. **0 decision-needed, 10 patches, 0 defers, ≈9 dismissed.** Round 2 found, as the notes said it would ([[feedback_review_the_fix_diff_before_commit]]), what round 1's patches introduced or left: R2-1, R2-3, R2-5 and R2-6 are in the code the patches wrote or rewrote.

**Dismissed (≈9):** the idempotency scope across a deploy (the memorial is dark until go-live; the keys are 24-hour); one flag shared by K-3 / K-4 and K-13 with a sentence that fits K-3 better (a cost, recorded — BigDev rewords the one draft sentence for both places when he approves it); `entryCount > 20` reaching the CHECK (the list parse caps at 20 — recorded under P2); the P10 pin's second test slicing from the writer call (a mutant between `mutate:` and the writer call survives — LOW, the exactly-once counts catch the real move); the `Idempotency-Key`-less retry (CR-D2); the `fields_decrypted` +1 comparison across two differently-built worlds (it ran green live); `useId` colons in `aria-describedby` (valid); the focus-on-success timing (works with the default notify scheduler); state leaking across pools (the route keys the page by pariwar:pool).

- [x] [Review][Patch] **R2-1 — MEDIUM** (irreversible, a narrow window; KR10 no undo) — **Cancel, or the Confirm button, pressed while a code verify is in flight still runs the removal.** Cancel is `disabled={remove.isPending}` only, and after a `403 step_up_required` the removal is in the error state, not pending; `closeConfirm` never resets `verify`. `StepUpPanel` calls `verify.mutate(otp, { onSuccess })` on the SECTION's mutation, which stays mounted after the panel unmounts, so its per-call `onSuccess` fires and runs `onVerified` — a closure over the OLD `chosen` — i.e. `removeAt(old index)` after the operator cancelled. Variant: Confirm pressed while verifying unmounts the panel, then the verify success fires a SECOND `removeAt` with the same key (`409 idempotency_in_progress`, see R2-2). Fix: Cancel / Confirm / the rows disabled while `verify.isPending`; `closeConfirm` and the confirm-gone effect `verify.reset()` (drops the per-call callback); and `onVerified` runs only while the confirm it was opened for is STILL the open one (compare against a ref). Legs: Cancel during verify ⇒ ⛔ no second removal call and ⛔ no done line; Confirm during verify ⇒ one call. [`KinshipRemovalSection.tsx`:106-110, 225-236, 245-248; `StepUpPanel.tsx`]
  - **Outcome:** ✅ APPLIED — Cancel, Confirm and the rows are `locked` while `remove` OR `verify` is pending; `closeConfirm` and the confirm-gone effect `stepUp.reset()` / `verify.reset()`; `onVerified` runs only while the confirm it was opened for is still the open one (a ref, ⛔ not the closure). Mutants: guard + resets BOTH removed ⇒ RED; ⚠ removing ONLY the `onVerified` ref guard (⛔ the `locked` disable), or ONLY the resets, stays green (two independent defences).
- [x] [Review][Patch] **R2-2 — MEDIUM** (P17's own intent — never "could not" when the write may have committed) — **a 5xx `ApiError` (a proxy `502 / 503 / 504`, a `500` after COMMIT when `recordResult` throws) and a `409 memorial_takedown.idempotency_in_progress` (the same-key retry P17 now makes while the first call is still served) are treated as a definite refusal**: the confirm closes, the key is dropped, the sentence is "Could not record this". Treat them as UNKNOWN: keep the key and the confirm, show `takedown.kinship.unknownOutcome` (no new copy). Leg per case. P17's `[x]` carries the 400 / 429 gap as written (no sentence fits; ⛔ none invented) — annotate that on the P17 line. [`KinshipRemovalSection.tsx`:127-130; `i18n-en.ts` `kinshipErrorSentence`]
  - **Outcome:** ✅ APPLIED — `isKinshipUnknownOutcome(code, status)` (no answer, any 5xx, `memorial_takedown.idempotency_in_progress`) keeps the confirm + the key and shows K-17; 400 / 429 unchanged (no sentence). Legs for 504, 500 and the in-progress 409 each assert the next press replays the SAME key; mutants RED.
- [x] [Review][Patch] **R2-3 — MEDIUM** (P21 introduced it) — **returning the invalidate promise from `onSettled` ties every disabled control, the step-up panel and the refusal sentence to the drive read**: the per-call callbacks and the error state wait on `onSettled`, `apiFetch` has no timeout, so a hung read leaves Confirm / Cancel / the rows disabled with nothing on screen until a reload; a FAILED read (`invalidateQueries` resolves) shows "That name has been removed." beside the stale row with a live Remove — P21's own symptom. Do not return the promise; instead the section hides, per version, the position it just removed until the drive no longer lists it (a local set keyed by `shownSubmissionId` + index). Legs: a refetch that never settles still shows the done line and a usable section; a refetch that fails shows no row for the removed name. [`apps/admin/src/api/hooks.ts`:2310; `KinshipRemovalSection.tsx`]
  - **Outcome:** ✅ APPLIED — the hook no longer returns the promise (comment says why); the section hides `${version}:${index}` the moment the call succeeds. Legs: a refetch that never settles, and one that fails; mutants RED. ⚠ `removedHere` is ⛔ pruned — one key per removal for the life of the mounted section.
- [x] [Review][Patch] **R2-4 — LOW** — **the done line and the refusal are not scoped to a shown version, and the section unmounts when the list becomes unreadable.** `status` / `showError` come from `remove.*`: a removal done on version A, then a refetch (another mutation on the page) returns version B, and "That name has been removed." stands beside B's list. And `d.shown.kinshipEntries !== null` unmounts the section — the done line with it — when the refetch returns `null` (a transient decrypt fault) right after a committed write. Record the version of the last act and show the line only for it; keep the section mounted whenever `d.shown` exists (entries `?? []`). [`KinshipRemovalSection.tsx`:141-167; `MemorialTakedownPage.tsx`:298]
  - **Outcome:** ✅ APPLIED WITH A DEVIATION — the page mounts the section whenever a version is shown (`entries ?? []`) and the done line is tied to the version of the last act; ⚠ `shown_changed` and the unknown-outcome refusals ⛔ stay across a version change (the P16 leg exists to show that sentence after the swap), only the done line and other refusals are tied to the act's version.
- [x] [Review][Patch] **R2-5 — MEDIUM** (a11y + silent) — **a confirm that vanishes under a `step_up_required` shows nothing, and focus is lost on every path that closes the confirm other than Cancel / success.** (a) the entry removed by another operator after a `403 step_up_required`: `confirmGone` drops the confirm and the panel, `needsStepUp` is true so `showError` is false, `codeSent` needs `chosen` — no sentence at all (P22(a)'s test asserts only absence). Show `kinshipErrorSentence('memorial_takedown.kinship_entry_not_shown')` (the existing K-8b copy). (b) `confirmGone` never sets `focusAfterClose`, so the focused confirm is removed and focus falls to `body`; (c) after an unknown-outcome failure (R2-2) the confirm stays but the disabled Confirm dropped focus — return focus to the confirm group when the call settles with it still open. jsdom readings only. [`KinshipRemovalSection.tsx`:85-93, 152, 239]
  - **Outcome:** ✅ APPLIED — a vanished confirm shows the existing K-8b sentence (`takedown-kinship-gone`), focus goes to the section, and after an unknown outcome focus returns to the confirm. jsdom readings only.
- [x] [Review][Patch] **R2-6 — MEDIUM** (P25's own defect) — **"We could not read every version's family list" fires on a version that simply HAS no list.** `list: null` means both "no ciphertext was ever sent" and "decrypt / parse failed" (`handlers.ts`: `kinship = kin.value === null ? null : parse(...)`); the K-13 rule reads `back.list === null && a newer removal exists` as unreadable. v1 approved with no list (every pre-11b.5a memorial), v2 approved with a list and a removal on it, the Trust opens withdraw-approval on v2 ⇒ the bold note on healthy data, which teaches reviewers to ignore it when it is real. Add `listUnreadable: boolean` to `ReviewKinshipVersionInput`, set from the handler's `kin.failed || parse failure` per version, and flag the returning version only on THAT. The unit fixtures use `v('v1', null)` for both meanings — split them; add the no-list returning version ⇒ ⛔ not flagged. [`apps/api/src/modules/memorial-review/kinship-removals.ts`:89, 107; `handlers.ts`:216-218; the unit test]
  - **Outcome:** ✅ APPLIED — `listUnreadable` is a REQUIRED input to `reviewKinshipRemovalFields`, set per version from the handler's `kinshipFailed`; K-13's returning-version rule flags on it, ⛔ not on `list === null`. Unit fixtures split `none(...)` / `unreadable(...)`; a three-version chain asserts the flag on every index. Five unit mutants RED. ⚠ the handler wiring `listUnreadable: kinshipUnreadable[i]` has ⛔ no live leg (a hard-coded `false` survives).
- [x] [Review][Patch] **R2-7 — LOW** (P20's own defect) — **`Next` clears the K-2 note with no edit.** `next()` calls `save(kept)`, and `save()` now clears `copiedWithoutRemoved`: the family copies, changes nothing, presses Next, comes Back from the preview, and the only notice that a name was left out is gone. Clear K-2 in the row-edit handlers (`setRow`, add / remove row), ⛔ in `save()`; a leg for Next-then-Back. [`apps/mobile/app/(memorial)/family.tsx`:118-127, 133-150]
  - **Outcome:** ✅ APPLIED — `save()` no longer clears K-2; a new `edit()` (row retype / add / remove) does. Four mutants RED. ⚠ `without()` still does not clear it (the spec said only Next).
- [x] [Review][Patch] **R2-8 — tests that cannot fail, claim more than they assert, or were weakened** (each a reading until its mutant is run): **P22(a)** (`memorial-takedown.test.tsx`:1459) asserts the confirm and panel are absent, which the derived render already guarantees — delete the `confirmGone` effect and it stays green; reopen the same entry afterwards and assert the step-up prompt is fresh ("Send me a code", ⛔ "Code sent"). **P22(c)** (:1487) waits for "Code sent" to disappear while the retry is still pending (`mutate` has cleared `remove.error`) — wait until the mutation settles, then assert the prompt is fresh. **The unit leg "flag only on the target"** (`memorial-review-kinship-removals.test.ts`:100) asserts `f[0]` false, which no path can set — a THREE-version chain with the target in the middle, flag asserted on each index. **P17's 403 test** title is garbled (it says "that is the step-up signal"; it uses `rbac.forbidden`, which is ⛔ not). **P18's** comment says the key stays — assert it or drop the claim. **P8** removed the only no-name-in-audit check (`not.toContain('परीक्षा')`) — restore it over the WHOLE slice, `scope.change` included. **P15's** loop has a conditional `expect` over strings the test built (a tautology) — drop it. **Mobile K-2 announce:** Android asserts only that `aria-live` exists (`none` / `off` pass) — assert `polite`; iOS does not assert the live region is absent. **P23:** the `guardianDeclaration` prop beside K-13 has no multi-version leg (a `chain[0]` mutant survives) — add it. Legs for R2-1 … R2-7.
  - **Outcome:** ✅ APPLIED WITH DEVIATIONS — P22(c) waits for the settle then asserts the fresh prompt; the unit 'flag only on target' leg is a three-version chain; P17's 403 title and P8's name scan fixed; P15's tautology dropped; the guardianDeclaration multi-version leg added (`chain[0]`, `chain[last]`, always-`true` ⇒ RED). ⚠ **Deviation 1:** P22(a) ⛔ cannot observe the effect's resets by reopening (a row click already resets them) — it now asserts the gone sentence and the section focus (RED when deleted); the resets' protection is the R2-1 version-moves-on leg. ⚠ **Deviation 2:** the mobile iOS leg asserts `polite` (as Android), ⛔ not "absent" — `announcementPlan` gives `polite` on both platforms and the screen never withholds the prop; iOS speaks through `announce()`, which the leg counts. P18's comment claiming the key stays was DELETED, ⛔ asserted.
- [x] [Review][Patch] **R2-9 — P8's second half was never done** — **no domain-slice leg pins lock-first ordering, and the mutant the review asked for was ⛔ run**: `lockMemorialPool` moved after `readMemorialChain` in `recordMemorialKinshipRemoval`. Run it against the API race legs on the live DB and RECORD what goes RED; if nothing does, add a two-connection domain leg (the lock holder blocks the writer until it commits; the writer then refuses `shown_changed`), run its mutant RED, restore. [`packages/domain/src/memorial/kinship-removal.ts`:61-62; `races.spec.ts`]
  - **Outcome:** ✅ NO DOMAIN LEG ADDED — the mutant (`lockMemorialPool` after `readMemorialChain`) was run on the live DB 3 times: exactly ONE leg goes RED every time, in the API races (`kinship removal races > removal × Trust withdraw-approval of the shown v2 — the TRUST first: the page falls back to v1, so the removal (about v2) is 409 shown_changed; no marker`); the domain spec stays 11/11 green (single connection). The pin lives in that one API race leg; file restored `cmp`-identical.
- [x] [Review][Patch] **R2-10 — the story's text and its record say what the patches replaced** ([[feedback_spec_edits_must_propagate_to_tasks]] — "AC says X, Task orders X ⇒ ships X"; [[feedback_supersede_never_reinterpret]]): **KR2 (:197-199), AC2 (:436-437) and Task 5 (:571)** still give the idempotency namespace as `…:${poolId}:${index}` and "the same key AND index returns the first result" — P7 made it `…:${poolId}:${shownSubmissionId}:${index}` and its leg asserts the opposite: a dated SUPERSEDED-by-review-P7 line on each, ⛔ not a silent edit. **KR2's `201 { removalId, carried: number }`** — P14: the literal `0`. **AC6 / AC7 / the KR11 copy table** do not name `kinshipRemovalsIncomplete` or the two new sentences (P17's, P25's) and AC6's "no banner on a version with no earlier removal" can now show a note — add them with a number (K-17, K-18), the P25 one marked ⛔ NOT APPROVED — ✅ since APPROVED by BigDev as K-18a / K-18b. **The Dev Agent Record's File List** — add the two untracked test files (⚠ git add), the new unit test, the contracts pin. **P17's `[x]`** carries "400 / 429 still read 'Could not record this'" on its line; **P1's** carries "`entryCount > 20` is capped only by the API's parse"; **P8's** carries "no domain lock-first leg" until R2-9; **P3's** carries that the migrator keys on the journal `when` (checked: `scripts/migrate.ts` uses drizzle's `migrate()`; ⛔ no file-hash gate in `scripts/`). The 'Patches APPLIED' line that says the test diff was "⛔ read" — it was read by the round-2 Auditor.
  - **Outcome:** ✅ APPLIED — KR2 / AC2 / Task 5 carry a dated SUPERSEDED-by-review line (P7, P14), AC6 / AC7 / the copy table gain the flag, K-17 and K-18 (K-18a / K-18b ✅ approved), the File List names the two untracked files, and P1 / P3 / P8 / P17 carry what they did not do.

#### ROUND 2 APPLIED (BigDev: option 1 "apply every patch", 2026-12-10) — what was run, and what was NOT

All 10 (R2-1 … R2-10) applied by four forks on disjoint files (admin section; the API flag + review tests; the live-DB items; mobile) and by hand (this record). ✅ COMMITTED (BigDev: *"commit it"*) as `cafe684f` — 31 files (29 modified + the 2 formerly untracked test files, added) — and ⛔ NOT pushed. **Gate:** `pnpm ci:local` **42 / 42 on the FIRST run on a RECREATED `twt-11b5b-pg`** (:5482, DB `twt_dev`; 13 m 20 s for the integration job), `DATABASE_URL` set on the command, at the tree described here. The fork that used the live DB ran only the specs it touched, and the container was recreated before the whole-suite pass ([[project_ci_local_double_run_pollution]]).

**Mutants run RED then restored (each fork `cmp`-checked its source):** R2-1 — guard + resets BOTH removed; the 'version moves on during verify' leg; rows / Cancel / Confirm not locked by verify. R2-2 — a 5xx, and `idempotency_in_progress`, treated as an answer. R2-3 — the hook returning the promise; no local hide. R2-4 — the done line unscoped; the page gating on a readable list. R2-5 — the gone notice / the focus tick / the focus-back deleted. R2-6 — five mutants of `kinship-removals.ts` (the old `back.list === null` rule, the unconditional flag, K-13 on every version from the target, K-13 on the last version, the draws-a-list guard dropped) and three of `MemorialReviewPage`'s `declared=` (`chain[0]`, `chain[last]`, always-`true`). R2-7 — K-2 cleared by `save()`, `setRow`, remove-row, add-row; the live-region prop dropped / set `assertive`. R2-9 — `lockMemorialPool` after `readMemorialChain` ⇒ ONE API race leg RED, 3 of 3 runs. P8 name scan — a throwaway plant of a name in a scanned event ⇒ RED. P15 — `callsKey` testing the un-stripped source ⇒ RED.

**Ran GREEN, ⛔ NOT mutated, or mutants that SURVIVED:** the R2-1 guard alone and the R2-1 resets alone each survive (two independent defences — only both removed is RED); the P8 name scan was proven on a string the spec built, ⛔ not by making production code leak a name; the R2-6 handler wiring `listUnreadable: kinshipUnreadable[i]` has ⛔ no live leg (a hard-coded `false` survives — as does P25's `kinshipRemovalsIncomplete` handler wiring); retyping the in-photo tick has no leg of its own (shares `edit()`); `without()` does not clear K-2. ⛔ A real browser, an emulator, TalkBack and font 2.0 were ⛔ NOT run — every focus and live-region leg is a jsdom reading ([[project_jsdom_disabled_button_keeps_focus]]).

**Not reviewed again.** Round 2 found, in round 1's patches, what a second look finds; round 2's own patches (the rewritten `KinshipRemovalSection`: `openConfirm`, `removedHere`, `goneNotice`, `focusTick`, `locked`, `actVersion` — about 40 more lines of state than the build had) have had ⛔ NO third review — only the forks' mutants, the gate, and the author's read of the section. A third round is the next step if BigDev wants it; ⛔ not done. Costs recorded: `removedHere` is never pruned; the section now carries six pieces of state beside the three mutations.

**Open for BigDev:** (1) ~~K-18's sentence~~ — ✅ **APPROVED and applied 2026-12-10** (BigDev: card option 1 + *"Try after sometime."*, form option 1 + *"You may want to try after sometime."*): TWO sentences, K-18a (the card) and K-18b (the withdraw form), keys `memorial.detail.kinshipRemovalsIncomplete` and `memorial.withdraw.kinshipRemovalsIncomplete`, both in `memorial-review/i18n-en.ts`; the leg asserts BOTH exact sentences and a swap of the two keys goes RED (run); admin suite 2754 / 2754, `microcopy:check` and `microcopy:test` 446 / 446 green — ✅ the full `ci:local` was then RE-RUN at BigDev's request on a RECREATED `twt-11b5b-pg`: **42 / 42 on the FIRST run** (13 m 39 s for the integration job) — so the 42 / 42 stands at the FINAL tree, K-18a / K-18b included. (2) the two untracked test files. (3) the 400 / 429 gap (no sentence). (4) `schema/index.ts`:517 still says "no personal data".

#### LIVE API + REAL-BROWSER PASS (BigDev: *"do the live test and browser pass"*, 2026-12-10) — what was SEEN, and what was NOT

**Supersedes every "no real browser / no browser pass" line above.** Run by a fork on the Mac's own Chrome (`list_connected_browsers`: "Browser 1", `isLocal: true`; a `127.0.0.1` probe loaded first) against the REAL API on `localhost:3000` (a seeded server built with the fake WebAuthn provider; sessions minted through the real passkey routes — ⛔ no passkey in the browser), the Vite admin on `:3001`, and a FRESH throwaway Postgres (`twt-11b5b-bp`, :5483, 198 tables, `memorial_kinship_removals` present; removed afterwards). The permission classifier refused nothing. Launcher spec uncommitted and deleted; `git status` empty afterwards.

| Leg | Result | What was observed |
|---|---|---|
| **A** operator happy path | **PASS** | script K-6 → Remove → confirm (K-7, and the K-12 twin line) → Confirm → `403` → the step-up panel (K-14) → code read from the launcher's `/otp` → Verify → done line K-8; the row gone; ONE `memorial_kinship_removals` row at index 1 with `actor_display` "Helpline Operator" and `actor_id` = the browser operator's user id; the PUBLIC page's Wife entries went from two to one. |
| **B** focus / accessibility in real Chrome | **observed; ONE DEFECT** | focus → the confirm group on Remove; → the row's own button on Cancel; → the section after success; → the confirm after an unknown outcome; `aria-describedby` resolves to the row text on every row button. **DEFECT:** when Confirm drew the step-up `403`, focus dropped to `<body>` (Confirm is disabled while the call is in flight) — **FIXED `b1b54521`** (`StepUpPanel` opt-in `focusOnMount`, the removal section passes it; a leg asserts `document.activeElement` is "Send me a code"; the removal-section prop dropped ⇒ RED). Still true as a READING of the accessibility tree (⛔ not a screen-reader run): the section, the group, the confirm button and every row button share the name "Remove at this person's request", and the confirm text sits both in the focused group and in the `sr-only` live region (a screen reader may read it twice). |
| **C** the LAST visible entry removed | **PASS** | the section stays mounted with zero rows, the done line shows after the refetch, focus on the section. |
| **D** `shown_changed` | **PASS** | a newer version approved behind the page; Confirm ⇒ `409`; "The page now shows a different version…" stayed after the refetch swapped the list; ⛔ no marker. |
| **E** an answer that never came | **PASS, with two caveats** | the API killed: K-17 and the confirm stayed; the retry (during the outage, then after the restart) sent the SAME Idempotency-Key; ONE marker, ONE audit row; the session survived the restart. ⚠ Vite's proxy turned the dead API into a `500`, so this exercised the 5xx path, ⛔ not a raw network error; the FIRST attempt's key was ⛔ captured (the fetch wrapper was installed after it). |
| **F** Cancel while a code verify is in flight | **PARTIAL** | OBSERVED: while the verify was pending Cancel, Confirm, Verify and both rows were all `disabled` (the delay was a page-level `fetch` delay, ⛔ a server one). **NOT RUN:** a real click on Cancel during the flight — the click landed after the verify had completed; the removal then committed once, as designed. |
| **G** the review chain (Trust) | **PASS** | K-3, K-4, K-11 and K-13 (Wife would come back). |
| **H** an unreadable list | **PASS** | one version's list corrupted: the card showed K-18a and the withdraw form K-18b, BOTH exactly as approved; a version that simply has NO list showed ⛔ K-18 — the live check of `listUnreadable`'s "no list" direction (R2-6). No console errors or React key warnings on the pages loaded after console tracking began (the earliest drive pages were before it). |
| **I** the take-down page | **PASS** | its OWN prompt ("Taking a memorial down needs a fresh verification") even with the removal's elevation live; after Verify the DB has a `taken_down` outcome, a helpline withdrawal and ZERO kinship markers. |

**NOT run:** a screen reader (⛔ VoiceOver / TalkBack); font scale 2.0; a real mid-flight Cancel click (F); a raw network error (E); hidden-tab behaviour; the Android emulator (the mobile family and outcome screens) — ⏳ BigDev asked for it next; recorded below when it has run. Everything focus-related was read from `document.activeElement` in Chrome, ⛔ from a screen reader.

**The gate, three attempts at `b1b54521` ([[project_ci_flakes_seen_2026_12_02]]):** (1) 23 / 24 tasks, 52 m 48 s — 15 tests in 11 files timed out (30 s / 120 s), ALL in claims / field-worker specs this branch does not touch; the one-minute load average peaked above 22. (2) `@twt/domain#test` red — 6 timeouts (20 s limit, some tests ran 255 s) in 5 other claim specs; turbo bailed, the other 8 packages never ran; load above 25. Both on a RECREATED database; ⛔ never the same files twice, ⛔ never memorial code, and the diff since the last green is three admin files the integration job's packages do not import. (3) **42 / 42 on the FIRST run on a recreated `twt-11b5b-pg`, 24 / 24 tasks, 13 m 42 s** (a one-minute load logger ran beside it) — the pass that counts, and all three are recorded.

#### REAL-BROWSER PASS, COMPLETED ON THE FINAL CODE (BigDev: *"complete the browser pass"*, 2026-12-10)

**Supersedes the first pass's NOT-run lines for the admin screens** (F, E-raw, the round-3 behaviour). Run by a fork on the Mac's own Chrome (`isLocal: true`; a `127.0.0.1` probe loaded first) at HEAD `cfe061c7` (code `44b1840e`), against the REAL API and the real Vite admin on a FRESH throwaway Postgres (`twt-11b5b-bp2`, :5486, 198 tables). The permission classifier refused nothing. ⚠ Fastify refuses `addHook` after `buildServer`, so the launcher put a small FAULT PROXY on :3000 in front of the real API (:3100); every delay applies AFTER the write has committed. The family token and the handover step-up lapse in ≈15 min, so `/seed/newer` re-mints both per call. The launcher spec is deleted; `git status` empty afterwards; the Chrome tab closed.

| Leg | Result | What was observed |
|---|---|---|
| **J1** (R3-1) success while the shown version moves | **PASS** | "That name has been removed." AND the existing "The page now shows a different version…" alert; no stray "no longer on the page" alert; DB: one marker, on the OLD version. |
| **J2** (R3-2) a REAL mid-flight Cancel click during a verify | **PASS** | while verifying: Confirm and the rows DISABLED, Cancel ENABLED; Cancel closed the confirm and the panel, focus back on the row; when the verify resolved NO removal POST was sent (read_network_requests), no done line; DB: ZERO markers and zero removal audit rows. Cancel is DISABLED while the removal POST is in flight (seen in two other legs). |
| **J3** (R3-3) verify → the retry answers 503 | **PASS** | ONE Idempotency-Key carried the 403, the injected 503 and the manual Confirm that committed; after the 503: K-17, the confirm stayed, the panel gone, ⛔ no "Code sent", focus back on the confirm. ⚠ the 're-asks' branch (the window lapsing) was ⛔ exercised — the step-up window was still open. |
| **J4** (R3-4) rows locked after an unknown outcome | **PASS** | the other rows disabled; Cancel and Confirm enabled. |
| **J5** a raw network error | **PASS AS A SIMULATION** | the removal POST rejected with a `TypeError` at the fetch boundary: K-17, the confirm stayed, the retry sent the SAME key and committed. ⚠ **A real origin outage is ⛔ reachable** — see the surprise below. |
| **J6** (R3-5) the gone notice by cause | **PASS ×4** | (a) another operator removed it ⇒ "That name is no longer on the page…"; (b) a newer version ⇒ the "different version" sentence; (c) an unreadable shown list ⇒ ⛔ no notice, the page's own "could not be read just now" lines; (d) a held success after a refetch that already dropped the entry ⇒ ONLY the done line. |
| **J7** (R3-7) | **PASS** | "Send me a code" disabled while a verify is in flight. |
| **J8** focus / a11y on the final code | **PASS** | after Confirm's 403 focus lands on "Send me a code" (the `b1b54521` fix, now seen on the final code); Remove → the confirm group; Cancel → the row; success → the section; a LATE error with focus moved elsewhere does ⛔ steal it (R3-8). Reading (⛔ a screen reader): `aria-describedby` resolves on every row button; the done line is `role=status`; every button, the group and the section STILL share the name "Remove at this person's request". |
| **J9** (R3-6) the split flags, real route | **PASS** | scenario A (v1 unreadable WITH a marker, ⛔ standing; v2 the readable target) ⇒ v2's CARD shows K-18a and the form shows NO K-18b; scenario B (v1 unreadable and standing; v2 the target, readable, with its own marker) ⇒ the FORM shows K-18b and v2's card NO K-18a; the no-list control ⇒ neither; the wording matches the approved text exactly. |
| **J10** 200 % text on the removal section | **PASS AS A SIMULATION** | CSS `zoom: 2` (⛔ browser zoom is not scriptable): nothing clipped, every button inside the viewport, no horizontal overflow. |
| **J11** the take-down page | **PASS** | its OWN step-up (outcome 403 → step-up request → verify → outcome 200) even while the removal elevation was live; the removal panel never appeared; the take-down panel did ⛔ take focus; DB: `taken_down`, one `helpline` withdrawal, zero kinship markers. |
| console | clean | nothing beyond the React DevTools info line (tracking armed from the first page load). |

**Surprises (nothing fixed; none a defect of this diff):** (1) **a real origin outage never reaches K-17**: for any mutating call the admin client first fetches `/auth/session`; with Vite killed that fetch rejects and the app routes to `/login` before the removal code runs (seen twice) — existing admin behaviour outside this story, so K-17 is reachable by a no-answer from the API / a 5xx / `idempotency_in_progress`, ⛔ by a total origin outage; (2) `visibilitychange` / window `focus` do NOT refetch the drive in this app — the page's own "Record the request" form was the refetch trigger; (3) a session holds ONE elevated context at a time, so the take-down's verify replaced the removal context (which is how J2 got a fresh 403).

**Still NOT run:** a REAL screen reader (VoiceOver / NVDA) — ⛔ cannot be run by this tooling; browser zoom / OS text scale (J10 is a CSS simulation); hidden-tab behaviour; a true origin outage reaching K-17 (see surprise 1).

#### ANDROID EMULATOR PASS (BigDev: *"run emulator pass"*, 2026-12-10) — what was SEEN, and what was NOT

**Supersedes every "no emulator / device pass" line above for the two mobile screens.** Run by a fork on the `Pixel_9` AVD (a cold boot; the dev client built with Gradle, 170 of 366 tasks from cache) against local Metro and the REAL API, on a fresh Postgres (198 tables; removed afterwards). The bundle proof: the served bundle carried this branch's code (the R2-7 `edit()` and the `memorial-family-removed-not-copied` marker). The member signed in through the real mobile + OTP flow; every removal went through the real helpline route with its step-up. The permission classifier refused nothing. All reads are `uiautomator dump` text and `screencap`, TalkBack OFF. Arrival state (font 1.0, accessibility off, Google TTS default) restored; the AVD shut down; `git status` empty afterwards.

| Leg | Result | What was seen |
|---|---|---|
| **1** outcome, K-1 | **PASS** (hi + en) | one removal ⇒ ONE line, "Removed from the family list at that person's own request: Wife — परीक्षा-पत्नी"; two removals ⇒ two lines; the RLO-bearing name arrives wrapped in isolates (U+2068 / 2069) and renders inline without scrambling the line; the block sits below the state line and above the left-out block; ⛔ not tappable. |
| **2** outcome, K-9 | **PASS** (hi + en) | a newer version sent and with the Trust ⇒ the heading "On the page now (an earlier version):" above the K-1 lines. |
| **3** outcome, K-10 | **PASS** (hi + en) | the shown list corrupted ⇒ "We cannot show just now which names were removed…", ⛔ not a blank. |
| **4** family screen, K-2 | **PASS** (hi + en) | 'Start from the list I sent' did ⛔ copy the removed names and did copy the others; the K-2 note showed. **R2-7 live:** `Next` then Back ⇒ K-2 STILL shown; retyping a name, removing a row and adding a row each CLEAR it (each checked with a fresh K-2). |
| **5** font scale 2.0 | **PASS** (hi only) | K-1 lines and the K-2 note wrap fully, nothing clipped; the outcome screen scrolls to "write again" and the helpline button. ⛔ English at 2.0 was NOT re-run. Font scale reset to 1.0. |
| **6** announce | **PARTIAL** | no `TYPE_ANNOUNCEMENT` — expected: Android announces K-2 through a live region, ⛔ an `announce()` call; with TalkBack OFF `uiautomator events` prints empty text for content changes, so the K-2 text is ⛔ in that stream. TalkBack-ON listen: **not run (non-blocking, `-568`)**. |

**Seen, none changed (⛔ not defects of this diff):** K-2 is LOST when the family leaves the screen (e.g. to the photo step) and comes back — the screen remounts, the rows persist, the note (local state) does not: ⛔ specified by any KR / AC / decision — *not specified; deferred* (`11b.5b-CR-D4`); R2-7 covers only Next → Back, which holds. "Start from the list I sent" DOES copy a name the Trust left out of the list — KR8 says so itself ("⛔ not fix 11b.5a RD5": a review omission is the family's to reconsider); only helpline-removed positions are dropped. The existing memorial header's "save and come back" label clips at the right edge at font 2.0 — pre-existing, outside this diff. The dev-warnings toast swallows taps on bottom buttons (a dev-build artifact; it made "Next" look dead until dismissed). The harness's 15-minute member token expired mid-pass (the launcher mints per call afterwards); after a launcher restart the app showed "cannot open" until a fresh sign-in — read as the restart / an expired session, ⛔ investigated.

**NOT run:** TalkBack / a screen-reader listen (`-568`), English at font 2.0, hidden-tab behaviour; the real-Chrome gaps above (a screen reader on the admin screens, a mid-flight Cancel click, a raw network error) stand.

#### ROUND 3 — the review of ROUND 2's patches (BigDev: *"alright review it"*, 2026-12-10)

**2026-12-10 — bmad-code-review a third time (Blind Hunter + Edge Case Hunter + Acceptance Auditor, read-only), over exactly what changed AFTER the first fix round: the R2-1 … R2-10 patches, K-18a / K-18b and the focus fix — 969 lines, 16 files, rebuilt as `diff` of (the base `6b965a7f` + round 1's saved patch diff) against HEAD `ae5cefb6`; the Blind and Edge layers read the FULL final `KinshipRemovalSection.tsx`, not the diff.** **No HIGH; no AC, KR or ratified-ruling violation;** K-17, K-18a and K-18b match the copy table code point for code point (a swap of the two K-18 keys is RED). Panel-routing gate: nothing routed — the copy is ⛔ changed by any patch below. **0 decision-needed, 11 patches, 2 defers, ≈6 dismissed.** The severities are lower than round 2's (round 1: 25 patches; round 2: 10, four MED; round 3: 11, three MED, none of them reversible-write bugs) — as in the earlier rounds the findings are in what the previous round WROTE, not in the original build.

**Dismissed (≈6):** state outliving a pool change (the route keys the page by pariwar:pool — read in round 2); `isKinshipUnknownOutcome(null, null)` is true when there is no error (it only feeds `showError`, gated on `isError`); `removedHere` renumbering across a refetch (`visibleKinshipEntries` keeps the ORIGINAL index); StrictMode double effects (every effect is a no-op on first mount); the handler's `kinshipUnreadable[]` is aligned with `chain` (no `continue`); the P8 name scan proven on a self-built string (known, recorded).

- [x] [Review][Patch] **R3-1 — MEDIUM** (a committed write that goes unreported) — **a removal that SUCCEEDS while the refetch lands on ANOTHER version shows no confirmation at all.** `status = remove.isSuccess && actIsCurrent ? done : …`: `actVersion` is the version at CALL time, so a window-focus or other refetch that swaps the shown version before the answer arrives hides "That name has been removed." — the operator, on the phone with the caller, sees a different list with no line and may repeat the act (on V2 a repeat removes ANOTHER entry). Show K-8 whenever the call succeeded (it did commit), and when it was made on another version than the one now shown add the EXISTING approved sentence `error.kinship.shown_changed` ("The page now shows a different version…") beside it — ⛔ no new copy. Legs: success + a version swap before the answer ⇒ both lines. [`KinshipRemovalSection.tsx`:185, 193; the R2-4 test]
  - **Outcome:** ✅ APPLIED — K-8 shows whenever the call succeeded; when the act's version is no longer the shown one a `takedown-kinship-moved` line shows the existing `error.kinship.shown_changed` sentence beside it (⛔ no new copy). Mutants RED.
- [x] [Review][Patch] **R3-2 — MEDIUM** (the R2-1 lock, with no way out) — **a verify that never settles leaves Cancel, Confirm and every row disabled until a reload**, and `apiFetch` has no timeout (the same class R2-3 removed for the drive read). `locked = remove.isPending || verify.isPending` also disables CANCEL, but since R2-1 `closeConfirm` resets `verify`, which drops the per-call callback — Cancel during a verify is SAFE now (the mutants say so: each reset alone is enough). Cancel is disabled by `remove.isPending` ONLY (a write in flight must not be abandoned — P18); Confirm and the rows stay locked by verify. The leg R2-1 asked for and could not make reachable becomes real: press Cancel during an in-flight verify ⇒ ⛔ no removal call after the verify resolves, ⛔ no done line; prove it RED by removing the reset. [`KinshipRemovalSection.tsx`:197, 278]
  - **Outcome:** ✅ APPLIED — Cancel is disabled by `remove.isPending` only; Confirm and the rows stay locked by verify. The leg R2-1 could not reach is real: Cancel during an in-flight verify ⇒ no removal call, no done line. ⚠ Mutants: `closeConfirm` without `verify.reset()` ⇒ RED; reset AND guard both dropped ⇒ RED; ⚠ dropping ONLY the `onVerified` guard stays GREEN (`verify.reset()` alone drops the callback) — the guard is a second defence no single leg isolates.
- [x] [Review][Patch] **R3-3 — MEDIUM** (R2-2 widened the keep-the-confirm set without widening the reset) — **after an unknown outcome on the retry the code verified for, `stepUp.isSuccess` / `verify.isSuccess` stay set**: the retry returns a 503, the panel unmounts, the operator presses Confirm again (a manual press — `isRetryAfterVerify` is false), the server answers `step_up_required` (the window lapsed), and the panel remounts showing a stale "Code sent. Enter it below." with no code sent — the bug P22(c) exists to prevent. Reset `stepUp` and `verify` in `onError` for EVERY answer that is not itself `step_up_required`. Leg: verify → retry 503 → Confirm → 403 ⇒ a fresh prompt. [`KinshipRemovalSection.tsx`:166-178]
  - **Outcome:** ✅ APPLIED — `onError` resets `stepUp` and `verify` for every answer that is not `step_up_required`. Leg: verify → retry 503 → Confirm → 403 ⇒ a FRESH prompt. Two mutants RED.
- [x] [Review][Patch] **R3-4 — LOW** — **the other rows stay live after an unknown outcome, and a row click wipes the warning and the key.** The confirm and the key are kept (R2-2), but `locked` is false once the call settles in error; clicking another row runs `remove.reset()` (the "may have been removed — reload to check" sentence disappears) and, coming back, `attemptKey` carries another index, so the first entry gets a FRESH key and the replay protection for the possibly-committed call is lost (the UNIQUE constraint still prevents a second row). While the unknown-outcome confirm is open, the other rows are disabled; Cancel (or a reload) is the way out. [`KinshipRemovalSection.tsx`:233-240]
  - **Outcome:** ✅ APPLIED — an `unknownOpen` flag disables every other row until Cancel. Leg + mutant RED.
- [x] [Review][Patch] **R3-5 — LOW** — **`goneNotice` is not scoped to its cause.** The confirm-gone effect has no `remove.isPending` guard on `setGoneNotice(true)`: the write commits, a refetch without the entry lands first, and the screen shows BOTH "That name has been removed." and a `role=alert` "no longer on the page"; on a VERSION change the alert says "no longer on the page" and ⛔ that V2 may name the person again (the existing `error.kinship.shown_changed` sentence is the right one for a client-detected change); an UNREADABLE list passed as `[]` produces the same alert (the name was not removed — it cannot be read); and `goneNotice` is cleared only by the next act, so it outlives later versions. Fix: no notice while a call is pending; a version change ⇒ the `shown_changed` sentence; an unreadable list (`kinshipEntries === null` — pass `readable` to the section) ⇒ no notice (the page's own "could not be read" line stands); tie the notice to the version it was raised on. Legs for each. [`KinshipRemovalSection.tsx`:103-115, 238, 305; `MemorialTakedownPage.tsx`]
  - **Outcome:** ✅ APPLIED (WITH ONE ADDITION) — `goneNotice` is `{version, kind}`: none while a call is pending, none while an error or the moved line already speaks, none when the list is unreadable (a new required `readable` prop from the page), a version change ⇒ the `shown_changed` sentence, tied to the version it was raised on. Four mutants RED. ⚠ ADDITION beyond the spec (the fork's, accepted): R2-4's scoping hid an answered refusal about the OLD version after a swap, and the confirm-gone suppression assumed that error was on screen — silence; closed by the `takedown-kinship-moved` line (R3-1's sentence, ⛔ no new copy).
- [x] [Review][Patch] **R3-6 — MEDIUM** (P25's own defect, found by all three layers) — **ONE `kinshipRemovalsIncomplete` flag drives TWO differently worded sentences, and each can be false for the cause.** The (a)-loop (K-3 / K-4: an older version's marker could not be read) and the K-13 branch (the returning version, or a newer version holding a removal, could not be read) set the same boolean; the card says K-18a ("…may be missing from this page") and the withdraw form K-18b ("…a name … could come back…"). Trigger A: v1 unreadable with a marker but ⛔ a standing approval, v2 the readable target — the (a)-loop flags v2, the FORM says a name could come back, and nothing can; trigger B: v1 unreadable and standing, v2 (target) readable with its own marker — only K-13 flags v2, and v2's CARD says a name "may be missing", although its earlier-removal list is complete. **Split into two flags:** `kinshipRemovalsIncomplete` (K-3 / K-4; the card reads it) and `kinshipReturnsIncomplete` (K-13; the withdraw form reads it) — contracts, OpenAPI (regenerate), the pure function, the handler, the page, `GUARDED` + the planted-name leg, fixtures; ⛔ no copy changes (K-18a / K-18b stay as BigDev approved them). Unit legs for triggers A and B; one page leg per flag. [`kinship-removals.ts`:97, 117; `MemorialReviewPage.tsx`:400, 456, 1011; `dto.ts`]
  - **Outcome:** ✅ APPLIED — TWO flags: `kinshipRemovalsIncomplete` (K-3 / K-4; the card, K-18a) and `kinshipReturnsIncomplete` (K-13; the withdraw form reads the TARGET's, K-18b); contracts (required), OpenAPI regenerated (+3 lines, no anchors renumbered, determinism check green), pure function, handler, page, fixtures, `GUARDED` + the planted-name leg. ⛔ NO copy change. Unit legs for BOTH triggers (A: only the card flag; B: only the returns flag) and the three-version chain; page legs assert each sentence is ABSENT when only the other flag is true. Mutants RED: K-13 branch setting the card flag; the form reading the card flag; the card reading the returns flag. ⚠ NOT mutated: the `v.list !== null` guard in the older-version loop.
- [x] [Review][Patch] **R3-7 — LOW** — **"Send me a code" pressed while a code is verifying silently drops the removal retry.** The Send button is not disabled on `verify.isPending`, and its `verify.reset()` removes the in-flight `onSuccess`: the code verifies, the server window opens, `onVerified` never runs, `locked` goes false, no error shows and a second needless code is sent. Disable Send while `verify.isPending` (`StepUpPanel` — the take-down's panel gets the same, harmlessly). [`StepUpPanel.tsx`:56-59]
  - **Outcome:** ✅ APPLIED — 'Send me a code' disabled while `verify.isPending` (the take-down's panel gets the same, harmlessly). Leg + mutant RED.
- [x] [Review][Patch] **R3-8 — LOW** — **the unknown-outcome focus effect steals focus** whenever the late error arrives (`confirmRef.current?.focus()` regardless of where focus is): the operator has tabbed to another row or the page and is pulled back. Focus the confirm only when `document.activeElement` is `<body>` or already inside the section. [`KinshipRemovalSection.tsx`:134-137]
  - **Outcome:** ✅ APPLIED — the late unknown-outcome focus applies only when focus is on `<body>` or inside the section. Leg + mutant RED. jsdom reading.
- [x] [Review][Patch] **R3-9 — MEDIUM** (checklist 6 — REAL GAP, disclosed in round 2) — **the handler-to-wire wiring of the incomplete flags has no automated leg**: `listUnreadable: kinshipUnreadable[i]` can be hard-coded `false` and every test stays green — the fail-open P25 and AC6 exist to prevent; the real-Chrome pass saw it work by hand (leg H). It is constructible: an integration leg in `kinship-removal.spec.ts` corrupts one version's `kinship_ciphertext` in the throwaway DB, reads the review detail through the real route and asserts the flag(s) on the right version, plus the no-list control (a version that simply has none ⇒ ⛔ flagged). Prove it RED by hard-coding `false` in the handler, restore. (Needs R3-6's two flags first.)
  - **Outcome:** ✅ APPLIED — four integration legs corrupt a real `kinship_ciphertext` and read the review detail through the Trust route: an older version with a removal unreadable ⇒ the card flag on the newer version; the returning version unreadable under a newer removal ⇒ the returns flag on the target; a version with NO list ⇒ neither; everything readable ⇒ neither. Mutants RED: `listUnreadable: false` hard-coded; each flag hard-coded false in the handler; the two flags swapped on the wire. Ran 26 / 26 on the fork's own fresh DB.
- [x] [Review][Patch] **R3-10 — LOW** — **tests that claim more than they assert, and survivors the record omits:** R2-4's refusal scoping is untested (an unknown outcome must outlive a version swap — it may be a committed irreversible removal; other refusals must not) — add the legs and run both mutants (drop the scoping; drop the `isKinshipUnknownOutcome` disjunct); the R2-1 leg "the version moves on while a code verifies" moves ⛔ no version (it removes an entry on the SAME submission id, so the `forSubmission` clause of the `onVerified` guard survives) — make it swap the submission id; the leg "Cancel, Confirm and the rows are all disabled while a code verifies" asserts only Cancel and Confirm (rows are in an older leg) and, after R3-2, becomes "Confirm and the rows"; the R2-1 'retry refused again' leg's `waitFor(Confirm not disabled)` can resolve before the retry's pending render (flaky) — wait on the mutation settling; the focus-fix leg ends on a COMMENT that the take-down panel is unchanged — assert it (no focus move on the take-down's panel; a `focusOnMount` default of `true` is RED); the P22(c) / R2-5 survivors (`remove.reset()` in the confirm-gone effect; the `!(remove.isError && !needsStepUp)` suppression) get a leg or are listed as survivors.
  - **Outcome:** ✅ APPLIED — R2-4's refusal scoping has both mutants RED (drop the scoping; drop the `isKinshipUnknownOutcome` disjunct); the R2-1 'version moves on' leg swaps the submission id; the Cancel/Confirm/rows leg asserts Confirm + rows; P22(c) uses a held retry that rejects on cue (no guess from a button's state); the take-down panel's focus is an ASSERTION (a `focusOnMount` default of true ⇒ RED). ⚠ SURVIVORS: dropping ONLY the `forSubmission` clause of the `onVerified` guard stays green (the confirm-gone effect clears `openConfirm`, so no leg reaches it alone); the `remove.reset()` inside the confirm-gone effect and the 'suppress the gone notice when an error shows' branch are mutated only through the pending and version legs.
- [x] [Review][Patch] **R3-11 — LOW (records)** — **text that still says what a patch replaced, and costs the record omits:** story **P21's `[x]` line** ("Return the promise") and the "Cost and gaps" bullet that says the mutation stays pending until the drive is read — both REVERSED by R2-3: a dated SUPERSEDED pointer; `KinshipRemovalSection.tsx`:11-15 still says the section mounts "whenever the list can be read" (R2-4: whenever a version is shown); AC6's wording of the flag ("when a version's family list could not be read") is ⛔ true of the version the NOTES depend on, never the unreadable version's own card — after R3-6 say which flag means what; the File List's "33 files at round 2" vs "31 files in `cafe684f`"; R2-1's "removing only the guard stays green" says WHICH guard (the `openConfirm` ref check, ⛔ the `locked` disable); the cost of the R2-1 lock (a hung verify — fixed by R3-2); the emulator record's "K-2 is lost on remount — by design" (⛔ backed by no KR / AC / decision: say **not specified; deferred**, see the deferral below).
  - **Outcome:** ✅ APPLIED — see the pointers below: P21 and the cost bullet carry a SUPERSEDED-by-R2-3 line; AC6 names the two flags; the File List drops its stale file count; R2-1's 'guard' says which; the emulator record's K-2 sentence says *not specified; deferred (`11b.5b-CR-D4`)*; the section's header comment says 'mounted whenever a version is shown'.

#### ROUND 3 APPLIED (BigDev: option 1 "apply every patch", 2026-12-10) — what was run, and what was NOT

All 11 (R3-1 … R3-11) applied by two forks on disjoint files (the admin removal section and its tests; the flag split + the wiring legs, on their own fresh DB) and by hand (the records). ✅ COMMITTED as `44b1840e` (14 files) — ⛔ NOT pushed. **Gate:** `pnpm ci:local` **42 / 42 on the FIRST run on a RECREATED `twt-11b5b-pg`** (:5482, DB `twt_dev`; 24 / 24 tasks; 13 m 17 s for the integration job), `DATABASE_URL` set on the command, at the tree committed in `44b1840e` — a single attempt this time (the machine was quiet, load ≈ 3).

**Mutants run RED then restored byte-identical:** the admin fork — 17 (R3-1 ×2, R3-2 ×3, R3-3 ×2, R3-4, R3-5 ×4, R3-7, R3-8, the two refusal-scoping mutants, `focusOnMount` defaulting to true); the flag-split fork — 7 (the K-13 branch setting the card flag; the form reading the card flag; the card reading the returns flag; `listUnreadable: false` hard-coded; each flag hard-coded false in the handler; the two flags swapped on the wire). **SURVIVORS:** dropping ONLY the `onVerified` ref guard (`verify.reset()` alone drops the callback) and dropping ONLY its `forSubmission` clause stay green (the confirm-gone effect clears `openConfirm`); the `remove.reset()` inside the confirm-gone effect and the 'suppress the gone notice when an error shows' branch are mutated only through the pending and version legs; the `v.list !== null` guard in the older-version loop has a unit leg but no mutant. **Beyond the spec (the fork's, accepted):** the `takedown-kinship-moved` line (R3-1's sentence reused, ⛔ no new copy) closing the silence R2-4's scoping left after a version swap.

**NOT run:** the round-3 admin changes in a REAL browser (the real-Chrome pass above ran BEFORE R3-1 … R3-8 — Cancel-during-verify, the moved line, the locked rows and the split flags are jsdom + API-integration readings); a screen reader; font 2.0 on the admin screens; a mid-flight Cancel click in a real browser (now reachable — R3-2 enabled Cancel during a verify); English at font 2.0 on mobile; a TalkBack listen (`-568`). **Not reviewed again:** round 3's own patches (the section grew by `unknownOpen`, `goneNotice {version, kind}`, `readable`, the moved line). Each round's findings came from the previous round's patches and got smaller (round 1: 25 patches; round 2: 10, four MED; round 3: 11, three MED, none able to lose a write); a fourth round is BigDev's call.

#### Round 3 — deferred

- [x] [Review][Defer] Pressing Confirm while the step-up panel is open unmounts the panel (its `needsStepUp` gate is false while the call is pending) and loses the typed code; the 403 remounts it with a stale "Code sent" and, since the focus fix, focuses "Send me a code" [`KinshipRemovalSection.tsx`:99, 288; `StepUpPanel.tsx`:44-47] — deferred: the unmount was in the original build (round 1's panel did the same), the operator's remedy is the panel's own Verify, and R3-3 clears the stale flag.
- [x] [Review][Defer] The K-2 note is local screen state: it is lost when the family leaves the family screen and returns (a remount), the rows persist [`apps/mobile/app/(memorial)/family.tsx`] — deferred: ⛔ specified by no KR / AC / decision (R2-7 covers only Next → Back); K-1 on the outcome screen and K-4 for the reviewer still tell the family and the reviewer; persisting the note in the draft is a mobile-state change that wants BigDev's call (what the FAMILY is told, and once or every time).

#### Deferred (pre-existing)

- [x] [Review][Defer] Body validation runs before the guards on the new route, so a malformed body from an unauthenticated / wrong-role / other-Pariwar caller gets `400` with Zod detail instead of `401` / `403` / `404` [`apps/api/src/modules/memorial-takedown/routes.ts`] — deferred, pre-existing: the module's outcome route has the same shape (schema validation precedes `preHandler`); `actor-denial.spec` posts only valid payloads.
- [x] [Review][Defer] A lost response with no `Idempotency-Key` makes a committed removal look like an error (the retry gets `409 kinship_entry_not_shown`) [`apps/api/src/modules/memorial-takedown/handlers.ts` `withIdempotency`] — deferred, pre-existing: the header is opt-in in the shared helper; the admin client sends one (P17 keeps it across a lost response).

### Landing

LANDED on `main` by fast-forward (BigDev: *"land it when github CI is green"*): PR #387 MERGED 2026-12-10T17:19:58Z, `00ed4c26..ad83cdd8`, 21 commits, SHAs unchanged (⛔ merge commit, ⛔ squash), `scripts/land.sh 387` (five checks green: OPEN to main; `ci.yml` run 48595782235 success, 42/42 jobs, on exactly `ad83cdd8`; a clean fast-forward; no run in progress on main; the newest finished main run green). `main`'s OWN run for the landing push (48602728918, `ad83cdd8`): ATTEMPT 1 — 41 / 42: the integration job red on ONE test of 4,085 — `apps/api/tests/integration/claims/cycle-freeze.spec.ts` (⛔ a file this branch does not touch; its `ddl` helper, line 66, was cancelled by a Postgres lock timeout `55P03`, the known test-DDL flake class); re-ran ONLY the failed job — ATTEMPT 2 — 42 / 42 success. `code-escrow-mirror` FAILED on its known cause (the mirror secret is not wired), ⛔ this story's. The row `11b-5b-kinship-named-relative-removal` is `done` (done means landed). ⚠ NOTHING IS LIVE (Row 41 open; the memorial is dark behind `MEMORIAL_AUTHORSHIP_ENABLED`).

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
| 2026-12-10 | v1.7 | `bmad-code-review 11b.5b` (chunked, three layers, read-only) — 0 AC violations; 2 decisions (BigDev: D1 → P25 a reviewer-facing `kinshipRemovalsIncomplete` flag + one sentence, D2 → P17's unknown-outcome sentence), 25 patches, 2 deferrals (`11b.5b-CR-D1/D2`), ≈19 dismissed; BigDev: *"apply all"* — all 25 applied (NOT committed), `ci:local` 42 / 42 on the first run on a recreated database; mutants run and NOT run listed under "Patches APPLIED"; P25's sentence awaits BigDev's approval; a second review round over the patch diff NOT done. Row stays `review`. Ledger `2026-12-10l`. |
| 2026-12-10 | v1.8 | Code review ROUND 2 over the patch diff (three layers; 0 decisions, 10 patches R2-1 … R2-10, ≈9 dismissed) — BigDev: option 1, *"apply every patch"* — all 10 applied (NOT committed; 2 untracked files), `ci:local` 42 / 42 on the first run on a recreated database; deviations (P22(a), the mobile iOS leg, R2-4's scoping, R2-9 no domain leg) and the survivors listed under "ROUND 2 APPLIED"; KR2 / AC2 / Task 5 carry SUPERSEDED-by-review lines; K-17 and K-18a / K-18b (BigDev's wording, both approved) added to the copy table; a third review of round 2's own patches NOT done. Row stays `review`. Ledger `2026-12-10m`. |
| 2026-12-10 | v1.9 | The review patches (rounds 1 and 2, 35) COMMITTED as `cafe684f` (code + tests, 31 files, ⛔ not pushed); this records commit follows. `ci:local` 42 / 42 on the first run on a recreated database at that tree (final re-run after K-18a / K-18b). Row stays `review`. Ledger `2026-12-10n`. |
| 2026-12-10 | v1.10 | LIVE API + REAL-CHROME PASS (legs A–I; a fork, the Mac's Chrome, a fresh throwaway DB): PASS A, C, D, E (via a proxy 500), G, H (incl. the no-list control), I; B observed with ONE defect — focus dropped to `<body>` when Confirm drew the step-up `403` — FIXED `b1b54521` (opt-in `StepUpPanel.focusOnMount`, a leg, a mutant); F partial (a real mid-flight Cancel click NOT run). `ci:local` 42 / 42 on the THIRD attempt (two failed on timeouts in untouched specs under machine load — recorded). NOT run: a screen reader, font 2.0, the Android emulator (next). Row stays `review`. Ledger `2026-12-10o`. |
| 2026-12-10 | v1.11 | ANDROID EMULATOR PASS (a fork; Pixel_9; the real API; a fresh throwaway DB): outcome K-1 / K-9 / K-10 and the family screen's K-2 PASS in hi + en; R2-7 live (Next → Back keeps K-2; an edit clears it); font 2.0 PASS in hi (en not re-run); announce PARTIAL (a live region, TalkBack-off events carry no text); TalkBack not run (non-blocking, `-568`). No defect in the code under test; five observations recorded, none changed. Row stays `review`. Ledger `2026-12-10p`. |
| 2026-12-10 | v1.12 | Code review ROUND 3 over round 2's patches (three layers; 0 decisions, 11 patches R3-1 … R3-11, 2 deferrals `11b.5b-CR-D3` / `-D4`, ≈6 dismissed) — BigDev: option 1, all 11 applied and COMMITTED `44b1840e` (not pushed): a committed removal is always confirmed; Cancel enabled during a verify; one flag per reviewer sentence (`kinshipRemovalsIncomplete` card / `kinshipReturnsIncomplete` form, K-18a / K-18b unchanged); the handler wiring now has live legs. `ci:local` 42 / 42 on the first run on a recreated database. Not run: the round-3 admin changes in a real browser; a screen reader; font 2.0 on admin. Row stays `review`. Ledger `2026-12-10q`. |
| 2026-12-10 | v1.13 | REAL-BROWSER PASS COMPLETED on the final code (legs J1–J11; a fork, the Mac's Chrome, a fresh throwaway DB, a fault proxy in front of the real API): PASS throughout — a REAL mid-flight Cancel click during a verify (no removal, zero markers), the done line + the moved line, one key across 403 / 503 / manual Confirm, the gone notice by cause, Send disabled while verifying, focus on the final code, the split flags K-18a / K-18b on a real route, the take-down regression; J5 and J10 are SIMULATIONS (a fetch-boundary TypeError; CSS zoom). One surprise: a total origin outage is caught by the admin's session guard before K-17 (existing behaviour). Not run: a screen reader, browser zoom, hidden-tab. No defect found. Row stays `review`. Ledger `2026-12-10r`. |
| 2026-12-10 | v1.14 | LANDED on `main` by fast-forward — PR #387, `00ed4c26..ad83cdd8`, 21 commits, `scripts/land.sh 387`; `ci.yml` 42 / 42 on the PR tip; `main`'s own run 42 / 42 on attempt 2 (attempt 1: one integration test red on a lock timeout in an untouched claims spec — recorded). Status `review` -> `done`; Row 41 (r)'s 11b-5b leg annotated; deferred-work landing section. Ledger `2026-12-10s`. |
