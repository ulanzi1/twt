---
baseline_commit: e47e1242
---

<!--
⭐ BASELINE: `e47e1242` — `records(11b.8): LANDED on main by fast-forward …` = `origin/main` at creation (fetched 2026-12-19).
Every code claim below was read at `e47e1242` (perishable). Re-diff `packages apps scripts docs/launch-gate-inventory` from `e47e1242`
at Task 0.1 (STOP 1).
⚠ No `file:NNN` pointer in this file points into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` (all newest-first).
Cite those by decision id / clause / item / row key only.
⭐ NUMBERS — taken 2026-12-19 at `e47e1242` across EVERY local + remote branch and EVERY worktree (main, 11b-8, 3-14b, this one).
Re-take ALL of them at Task 0.1 and again immediately before each write (`-366` decision 6: a number belongs to the first COMMIT):
  next decision id **`-617`** (`main` ends at `-616`; ⚠ the 3.14b worktree branch `story/3-14b-removed-member-receives-no-messages-or-asks`
  holds a SENT Panel note awaiting a ruling — its ruling may take `-617` first; footgun #88 (a)) · migration ⛔ none expected ·
  `PERMISSION_CATALOG_VERSION` unchanged (the routes are member-session routes, ⛔ no admin permission) · ADR ⛔ none ·
  launch-gate roster ⛔ no new row (this row is Row 41 (r)'s last leg) · ledger: `main` holds `2026-12-19q` ⇒ this creation is **`2026-12-19r`**.
⭐ RE-TAKEN 2026-12-20 (the second validation): `-617` is this story's (`4673a9ab`, amended by dated notes 11–14 in `6338a72f`); the 3.14b
  note was ruled as **`-618`** (`5d9a4e08`, on that branch) ⇒ the next free id is **`-619`**. The 3.14b branch holds ledger letter
  `2026-12-19v` ⇒ this story's next ledger entry is dated **`2026-12-20`** (re-take before each write).
⭐ WORKTREE: `.claude/worktrees/11b-5c-member-app-memorial`, branch `story/11b-5c-member-app-shows-the-memorial` (created from `e47e1242`;
upstream `origin/main` — push the FIRST time with an explicit refspec
`git push -u origin story/11b-5c-member-app-shows-the-memorial:story/11b-5c-member-app-shows-the-memorial`,
[[project_story_branch_upstream_is_main]]). A peer interactive session shares the main checkout ⇒ ⛔ never `cd` there; use absolute paths
inside this worktree. `hooksPath` is ABSOLUTE ([[project_hookspath_absolute_main_checkout]]) — the main checkout's hook runs.
⭐ LETTERS: `MC1–MC10` = this story's build decisions (⛔ no prior `MC<n>` in `.decision-log.md` — `grep -c '\bMC[0-9]\+\b'` = 0 at creation).
Other stories' letters are cited qualified (`11b.5a KL10`, `11b.5b KR5`, `11b.4a MP5`, `11b.17 AC2`).
⚠ PRIVATE CORPUS: `docs/legal/` is ABSENT from this repository by design (`-167`). Cite by section number only.
-->

# Story 11b.5c: The Members' App Drive Screen Shows the Family Memorial

Status: done

## ⭐ GLYPH REGISTER — read this before any clause below

⭐ = do this / the load-bearing fact · ⚠ = a hazard or a cost · ⛔ = a prohibition, and in THIS file it is always followed by its own
negator word (*not*, *no*, *never*, *none*). A ⛔ with no negator is a defect: infer the sense from the cited source, note it. A ⛔ inside a
QUOTED source text keeps that source's own glyphs (e.g. `-160` cl.4(e), a matrix scope) — ⛔ not a defect of this file.

## PREFLIGHT — Task 0 is BigDev's answers (MC1–MC10); ⛔ no code before Task 1's author-commit

### ⚖️ RULED — what binds the build (this block WINS over any plan text below that still reads otherwise)

| Ruling | What it means for this story |
|---|---|
| **`2026-10-31-428` item 1 — PQ1 A + the rider** (Trustee-ratified, DR + KB) | Relayed verbatim: *"member also sees the memorial page, they don't have to logout to see the public memorial page"*. The rider REPLACES PQ1 A's *"(⛔ not on the members' screen …)"*; PC2 A is ⛔ not taken. Consequence 1: *"it renders on the public page **and** in the member app's drive screen (with the words and photo) … the floor test's memorial exclusion is reversed."* Dated note (1) MOVED that render to THIS row. |
| **`2026-10-31-432` R1 A** (Trustee-ratified, DR + KB) — ⭐ THE BUILD | As put: *"The drive screen in the members' app shows the family's words, photo and family list, beside the member's name — **only for memorials sent with the new permission** (which tells the family it appears in the app)."* Cost as put, ACCEPTED: *"Children's names and faces sit beside the dead member's name, which the public page does ⛔ not do; one more place the family's material appears, **kept in step with the public page**; memorials sent earlier — whose families agreed to the public page only — **never appear in the app**."* Consequence 1: *"Row `11b-5c…` … builds the memorial itself (words, photo + description, list) on the members' app drive screen, beside the member's name, for v4+ memorials only (v1–v3 are ⛔ never shown)."* B (a link to the public page) was ⛔ not chosen. |
| **`-432` "Not covered"** | *"**how the members' app lays the memorial out (row 11b-5c's build)**"* ⇒ the layout, the transport and the copy reuse are THIS story's (author-commit, MC1–MC10). The R1–R3 note's §0 had already split *"how the app shows it, the wording of the screens"* out as ours. |
| **`2026-12-10-574` KR5 (a)** (author-commit) + `-575` | *"⛔ no trace. The public read and the take-down view pass the removed positions with the review's omissions to the ONE grouping helper (unchanged); the wire carries ⛔ no index, ⛔ no count, ⛔ no flag; removing the last visible entry removes the heading and the list."* Row 11b-5c's comment (Task 9 of 11b.5b): *"a FOURTH reader of the version shown — it must apply kinship removals through `readPublicMemorial`'s `kinshipRemovedIndexes` … and ⛔ never show a removed name."* |
| **`2026-10-23-391` item 2 / `-411` PC4 A / `-426` AQ3 (b)1 / `-431` KL15** | The words and photo *"as the Trust approved them"* (omissions applied); the description *"appears with the photo, as the Trust approved it"*; the `inPhoto` ticks *"stay with the review and the declaration"* — ⛔ never shown, here included. |
| **`-411` item 7 (PC5 A) — stands** | The "members see more" rule does ⛔ not *require* the memorial on the member screen; the Panel directs it there by its own choice (`-428`). ⇒ the member surface shows the SAME memorial as the public page and nothing more (⛔ no `inPhoto`, ⛔ no omitted span, ⛔ no removed name, ⛔ no earlier version). |
| **v4 permission ①** (`packages/domain/src/memorial/authorisation-copy.ts`, `'2026-10-31.v4-pending-hi-review'`, current) + copy 2.3 `family.where_shown` | Already PROMISE this surface: *"…on this member's Sahyog Vivran page (which anyone with its link can read) **and to members in the app**."* ⇒ v4 is ⛔ never live with the switch on unless THIS row is `done` (launch-gate Row 41 (r)). If this row is descoped or narrowed, a v5 without that clause is minted before go-live (Row 41 (r): *"if a promised clause is dropped or narrowed a v5 is minted first"*; the `authorisation-copy.ts:40-45` header; 11b.5a AC12). |
| **`-155` cl.3** (Trustee-ratified) + **`-159` item 5 / D3** + **`-160` cl.4(e)** (Trustee-ratified) — the publication switch | `-155` cl.3: *"THE POSTURE BINDS ALL FOUR PUBLIC SURFACES, ⛔ NOT `/members` ALONE."* `-159` D3: ONE per-Pariwar switch, `resolveDirectoryPublicationEnabled`, its meaning *"generalised to 'this Pariwar's public member-data surfaces'"*. `-160` cl.4(e): *"The kill switch remains — ⛔ but it is an emergency operational control, ⛔ NOT a consent mechanism. It turns publication off irrespective of the underlying member authorisation."* Read with `-432` R1 A's cost *"kept in step with the public page"* ⇒ MC5 (b). |
| **`2026-12-19-615` (11b.8) + roster Rows 73 (f) / 74 (j)** | Before THIS surface goes live: re-run the Real Data Test and the accessibility audit over it. ⚠ Those are GO-LIVE legs, ⛔ not done-legs: this story records them OPEN (story done ≠ gate closed — 11b.8 DL1). |

⭐ **What this story is, in one paragraph.** The family memorial (the nominee's words, an optional photo with its description, an optional
family list) is drawn today on ONE surface: the public Sahyog Vivran page. The Panel ruled that members also see it **inside the app**, on
the drive screen beside the dead member's name — but only for memorials sent under permission v4, whose text told the family it would
appear there. This story builds exactly that: a member-session read of the SAME version the public page shows, with the same omissions,
the same helpline removals, the same "nothing to show" rules and the same per-Pariwar publication switch, plus a v4+ filter the public page
does ⛔ not have; a member photo route serving the SAME metadata-free variant the public route serves; and a memorial section on
`MemberDriveDetail`, directly under the member's name, that mirrors the public section's order (heading → photo → words → family list). It closes the four declared GAPS in the member-drive floor test, widens the four
matrix rows' scope text, and adds the new files to the kinship purpose pin's allow-list. It changes nothing on the public page.

### STOP conditions — run at Task 0.1 (any one ⇒ stop and ask BigDev)

1. Any file under `packages/domain/src/memorial/`, `packages/contracts/src/memorial/`, `packages/contracts/src/public-pages/sahyog-vivran.ts`,
   `packages/contracts/src/contributions/member-drive-detail.ts`, `apps/api/src/modules/{memorial,member-pool}/`,
   `apps/api/src/modules/public-pages/{memorial-public-read,memorial-public-text,memorial-photo-variant,handlers,routes}.ts`,
   `apps/mobile/components/drive-detail/`, `apps/public/tests/member-drive-detail-field-floor.test.ts`,
   `packages/domain/tests/memorial/kinship-purpose-pin.test.ts`, `packages/domain/src/pool/member-drive-detail.ts`,
   `apps/api/src/modules/member-pool/handlers.ts` (the NUL guard), `packages/domain/src/member/directory-publication.ts` (`resolveDirectoryPublicationEnabled`, :74),
   `packages/contracts/public-pages/public-vs-private-matrix.yaml`, `apps/mobile/lib/{member-api,session}.ts` or `microcopy.yaml` changed since `e47e1242`.
2. `MEMORIAL_SUBMISSION_AUTHORISATION_COPY_VERSION` is no longer v4, a v5 exists, or v4's ① no longer says *"and to members in the app"*
   (MC2's flag must be set deliberately on every version; a v5 changes the set). ⚠ Check the JOINED runtime string, ⛔ never a grep of the
   source: v4's English splits the clause across a `+` (`'… and to ' +` / `'members in the app. …'`, `authorisation-copy.ts:156-157`).
3. A decision entry ADDED since `e47e1242` touches the memorial or this row:
   `git diff e47e1242..origin/main -- .decision-log.md | grep '^+' | grep -i -E "memorial|members' app|member app|11b-5c|kinship|sahyog"`
   — any hit ⇒ read it whole and stop if it rules on what members see. (⛔ Never the whole-file grep: at `e47e1242` the phrase
   "member app" alone hits 38 unrelated entries — appeals, field workers, TalkBack.)
4. The memorial switch `MEMORIAL_AUTHORSHIP_ENABLED` is on in any real environment (it must ⛔ not be — Row 41 open).
5. Any `memberDriveMemorial` / `MemberDriveMemorial` / `members-app` memorial identifier already exists
   (`git grep -n -i "memberDriveMemorial\|MemberDriveMemorial\|namesMembersApp" -- packages apps scripts` must be empty).
6. Row `11b-6-in-memoriam-roll-consent-governed-revocable-invariant` moved off `backlog` and touches `readPublicMemorial` (agree with its session
   who changes the shared read first).

## Story

As **a member looking at a drive in my Pariwar in the app**,
I want to read the family's memorial for the member who died — their words, the photo with its description, and the family list — on the
drive screen itself, beside that member's name,
so that I do not have to leave the app for the public page to see how the family remembers them.

As **the nominee who wrote the memorial under the v4 permission**,
I want the app to show exactly what the Trust approved for the public page — nothing the reviewer left out, no name the helpline removed, and
nothing at all if my memorial was taken down or was sent under an earlier permission that named only the public page,
so that what the Trust promised me at Send is what members see.

## 📜 Policy meaning (AI-10-1 — read before the ACs)

⭐ **This story introduces no predicate that gates a member's access to a benefit, and changes none.** In the member's terms: *whether a
family's memorial appears on a drive screen in the app changes nothing that any member, family or nominee receives — it is never read by a
claim, a contribution, a nominee check, the choice of neighbours asked about a death, or any eligibility rule.* ⚠ The one NEW predicate
(MC2: *"the version shown was sent under a permission that names the members' app"*) gates the DISPLAY of a family's own words, ⛔ not a
benefit; it is the Panel's own limit (`-432` R1 A), transcribed.
⭐ **Checked against the Niyamavali** (11b.5b's re-run of 2026-12-10, recorded in `-574`: SILENT on the memorial beyond §6.5 / Part 10
item (c); ⛔ no conflict) — **re-run the grep at Task 0.1** (`memorial`, `family`, `app`, `स्मृति`, `श्रद्धांजलि`, `परिवार`, `ऐप` in the main
checkout's private `docs/legal/niyamavali.md` and `niyamavali.hi.md`) and record the result here and in the Task 1 entry (✅ re-run 2026-12-19, same result, recorded in `-617`). Result at `e47e1242` (file unchanged since
Row 41 (j)): `memorial` / `स्मृति` / `family` → §6.5 (post-decision visibility); `श्रद्धांजलि` → Part 10 item (c); `app` / `ऐप` → only §7 R10(B)
("in-app" as an official channel); `परिवार` → the title, §6.5, §8.6. SILENT on the memorial in the app; ⛔ no conflict.

## 🎯 What already EXISTS — read at `e47e1242` (re-verify at Task 0.1)

| Need | What exists | Reuse? |
|---|---|---|
| The version shown | `latestApprovedIndex` (`packages/domain/src/memorial/status.ts:126-132`) = the newest approved link with `withdrawal === null`, else `-1` (a take-down writes a `helpline` withdrawal on every link ⇒ `-1`). ⚠ A Trust withdraw-approval writes a `trust` withdrawal on its TARGET only (`memorial-review/handlers.ts:434-441`) ⇒ the page FALLS BACK to an older un-withdrawn approval (`status.ts:126-132`, the loop :127-130; `-575` Q2 A; pinned by `packages/domain/tests/integration/memorial/kinship-removal.spec.ts:214-231`). `shownMemorialLink(chain)` (`public-read.ts:48`). `readMemorialChain(db,{pariwarId,poolId})` (`submission.ts:50`) — a full-row select, so `authorisationCopyVersion` (`schema/memorial_submissions.ts:64`, column `authorisation_copy_version`) is already on every link | ⭐ Reused unchanged — the member surface shows the SAME link the public page shows |
| The public read | `readPublicMemorial(db,{pariwarId,poolId}): Promise<PublicMemorialVersion|null>` (`public-read.ts:65-82`). `PublicMemorialVersion` (`:26-45`) = `{submissionId, bodyCiphertext, altTextCiphertext, omissions, kinshipCiphertext, kinshipOmissions, kinshipRemovedIndexes, photo}` — ⚠ it carries ⛔ no `authorisationCopyVersion` today; `photo` is null when the Trust left it out (`publicPhotoOf` :53-59). Removals: `readMemorialKinshipRemovals` + `kinshipRemovedIndexesOf` (`kinship-removal-read.ts`) | ⭐ MC2 adds ONE field (`authorisationCopyVersion` of the SHOWN submission) — additive, the public consumers ignore it |
| The photo's narrow read | `readPublicMemorialPhotoTarget(db, pariwarId, driveToken)` (`public-read.ts:91-127`): token → pool restricted to `SAHYOG_VIVRAN_VISIBLE_POOL_STATES` (imported, ⛔ never re-declared) → shown link → `publicPhotoOf` → null when the deceased is `anonymized` (`members.state`, :116-125; the object was deleted best-effort). ⛔ No decrypt | ⭐ MC4 adds a sibling with the MEMBER predicate and the v4+ filter |
| The two pool-state tuples | `SAHYOG_VIVRAN_VISIBLE_POOL_STATES = ['live','closed','settled']` (`packages/domain/src/pool/sahyog-vivran-read.ts:148`) and `MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES = ['live','closed','settled']` (`pool/member-drive-detail.ts:101`) are equal TODAY *"by accident of separate rulings … any may move alone"* (its doc block :66-75). `readPublicMemorial` applies ⛔ no pool-state predicate (the caller does). A memorial can only be SENT on a `closed` / `settled` drive (`memorial/resolve.ts:26` `MEMORIAL_DRIVE_POOL_STATES`) | ⭐ The member routes are sub-resources of the drive-detail address ⇒ they import THAT surface's tuple (that is ⛔ not the cross-surface "sharing" `-196` forbids). `memorial/public-read.ts → pool/member-drive-detail.ts` is cycle-free (checked) |
| The decrypt + compose | `resolvePublicFamilyMemorial(deps, log, tx, {pariwarId, pariwarIdStr, poolId, encryption})` (`apps/api/src/modules/public-pages/memorial-public-read.ts`), run inside the CALLER's tx (it opens none): switch off ⇒ null (:41) → `readPublicMemorial` (:42-43) → decrypt body / alt (alt only when a photo is shown) / list with `decryptMemorialField` (:49-55; a `KmsOutageError` is RETHROWN at :57 — ⚠ that class exists ONLY when `encryption` was wrapped by `withKmsOutageClassification` (`kyc/name-render.ts:123`; the public page wraps it at `public-pages/handlers.ts:859`); with the raw `deps.encryption` an outage is swallowed as a `null` memorial; any other decrypt error logs + null) → any `ANONYMIZED_SENTINEL` ⇒ null (:66-73) → `parseMemorialKinship` null ⇒ the WHOLE memorial null (:75-79, one decrypt rule) → `publicMemorialText({body, altText, omissions})` → `photo = shown.photo === null ? null : {altText: text.altText ?? ''}` → words empty AND no photo ⇒ null (:81-84) → `kinship = publicMemorialKinship(entries, [...kinshipOmissions.map(k=>k.index), ...kinshipRemovedIndexes])` (:87) → `{words, photo, kinship}`. Its log lines read *"sahyog-vivran: … keeping the page"* (:60, :71, :77); `sahyog-vivran-memorial.spec.ts:264` pins the substring `'family memorial decrypt failed'` | ⭐ MC3 — split it: the compose half becomes ONE exported function both surfaces call (⛔ never a second copy of the decrypt rule) |
| The public wire | `PublicSahyogVivranFamilyMemorial` (`packages/contracts/src/public-pages/sahyog-vivran.ts:222-236`) `= {words: string[]≥1ch, photo: {altText}.strict().nullable(), kinship: [{relation, names≥1}].strict()}.strict()` | ⭐ MC5 — the member wire REUSES this schema object (kept in step by construction) |
| The public photo bytes | `sahyogVivranMemorialPhoto` (`public-pages/handlers.ts:1280-1324`): switch off ⇒ 404 → per-Pariwar publication kill switch → narrow read → `getBytes` (`deps.memorialPhotoStorage`, `context.ts:725`) → `memorialPhotoVariant(stored)` (`public-pages/memorial-photo-variant.ts:31` — fit 960×1200, `toColourspace('srgb')`, mozjpeg q82, flatten on white, ⛔ no `withMetadata` / `keepIccProfile` ⇒ ⛔ NO metadata); every refusal an empty 404 through an INLINE `refuse()` (:1282-1285), ⛔ not a preHandler; `Content-Type: image/jpeg`, `Cache-Control: public, max-age=60, s-maxage=300`, `nosniff`. ⚠ It has ⛔ no NUL guard (its read sits in a `try/finally` with ⛔ no `catch`) — a `%00` token answers 500 there (⛔ not this story's to fix; ⛔ do not copy it) | ⭐ MC4 — the member route serves the SAME variant. ⚠ The STORED object still carries its ICC profile (`-400` item 3; the variant header: *"whose description and date tags would otherwise become public"*) — ingest strips every APP1–APP15 segment EXCEPT the ICC APP2 and the Adobe APP14, plus COM and PNG text chunks (`lib/photo-metadata.ts` header, `stripMemorialPhotoMetadata`) ⇒ ⛔ never hand a member the stored object (⛔ no signed URL — MC4 (c)) |
| The family's signed URL (⛔ not reused) | `signedPhotoUrl` (`apps/api/src/modules/memorial/handlers.ts:305-325`): `memorialPhotoStorage.signedReadUrl(key, 300 s)` + audit `memorial.photo.url` `viewer: 'family'` — serves the STORED object to the family that sent it | ⛔ Not for members (the ICC tags; one audit line per URL) |
| The member drive detail | Route `GET /api/v1/member/drive-detail/:driveToken` (`apps/api/src/modules/member-pool/routes.ts:158-169`, `preHandler: [memberSession]`, ⛔ no `config.rateLimit` — only the global per-IP limit, `rate-limit/index.ts:121-123`; :142 *"the rate-limit tier is NOT changed"*, `-184`); handler `driveDetail` → `resolveDriveDetail` (`handlers.ts:421`, `:721-~980`): `memberCtx` (:116) → the **NUL guard** `if (driveToken.includes('\u0000')) throw new NotFoundError(...)` (:748 — in the HANDLER, ⛔ not the schema and ⛔ not the domain read; without it Postgres raises `22021` ⇒ 500; its comment: ⛔ not a tighter param regex, which would answer 400 and become an oracle) → `poolDomain.readMemberDriveDetail` (`packages/domain/src/pool/member-drive-detail.ts:299-347`: `pariwar_id` + token + `MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES` + an INNER join to `claims`, always true — `pools.claim_case_id` is NOT NULL) → `null` ⇒ 404 (:750-761) → decrypts → one audit line `member_drive_detail.coordinates_viewed` (:927). 404 collapses five cases deliberately (an enumeration oracle otherwise). `memberSession` checks the JWT + `typ` only (`auth/shared/member-session-guard.ts:25-40`; ⛔ no member-state or DB check; `termination_access_block` acts at login only and is off). ⇒ the drive detail has ⛔ no gate beyond these; the new routes copy exactly these | ⭐ MC1 — ⛔ not widened; the memorial gets its OWN routes (below) |
| ⚠ The `.strict()` hazard | `packages/contracts/src/contributions/member-drive-detail.ts`: the header (:14-24) records it for `MemberDriveListEntry` — api-client's `call` uses a throwing `schema.parse` ⇒ *"one added field BLANKS THE WHOLE TAB"* on an installed build older than the API; the recorded remedy is *"prefer a NEW contract"* (*"a NEW route + a NEW contract is invisible to an older build"*, ≈:23); the other precedent is 8-17 AC8 (mobile first, API second). `MemberDriveDetailResponse` is separately `.strict()` (:179-182, *"an unknown key is a contract violation, ⛔ not an ignored one"*) ⇒ one added field puts the DETAIL screen into its error state on an older build | ⭐ MC1 (a) takes the NEW route |
| The mobile screen | `apps/mobile/app/(contribution)/drive/[driveToken].tsx` (thin; ⛔ no new `(sahyog)` group — 11b.10 D4, pinned by `sahyog-vivran-entry.test.ts`) → `apps/mobile/components/drive-detail/MemberDriveDetail.tsx` (776 lines): the detail query is called at the top of `MemberDriveDetail` (≈:114); early returns for loading / error / 404 (:165-238); `DriveDetailBody` (:245) renders only once the detail succeeded. Inside it: the outer `<YStack>` (:360) → **the header `<YStack px="$5" pt="$5" pb="$3" … borderBottomWidth={1}>` (:362-450)** which holds, in order, the back `Button`, the title `Text`, the name `<Text … accessibilityRole="header">{detail.deceasedMemberName ?? detail.poolLetterCode}</Text>` (:399-404) — ⭐ **"beside the member's name"** — AND the fact summary `<YStack gap="$1" accessible accessibilityRole="text" accessibilityLabel={screenA11y}>` (:409-449, one announced block); then the message block, the facts (:494-515; `FactRow` :542), `NomineeAccountsSection` (:584), `PublicPageLink` (:732). All namespaces are statically bundled (`packages/i18n/src/catalog.ts:91-92`); the screen passes `VIVRAN_NS` to `t()`. Query `useMemberDriveDetailQuery.ts` (`queryKey ['member','drive-detail', driveToken ?? '']`, `gcTime: 0`, `retry: false`, enabled on a non-empty token; ⚠ ⛔ no `staleTime` — do ⛔ not copy it blindly) | ⭐ MC6 places the section; MC7 the query |
| The mobile memorial render precedent | The family's preview `apps/mobile/app/(memorial)/preview.tsx:118-162`: `groupMemorialKinship(...)` → `<H3>{t('kinship.heading')}</H3>` + one `<Paragraph>` per row `` `${t(memorialKinshipLabelKey(row.relation, row.names.length))}: ${names.join(', ')}` `` (bidi-isolated per name with `isolateMemorialBidi`); photo `<Image accessible accessibilityRole="image" … resizeMode="contain" style={{width:'100%',height:240}}>` (:139-146). The app uses react-native `Image` (⛔ no `expo-image`). `MemorialText.tsx` renders paragraphs. `MemorialKeptPhoto.tsx` — the refetch-once-per-mount pattern, which works ONLY because each refetch yields a NEW signed URL (`photoUrl !== failedUrl`) | ⭐ Mirror the render idioms — ⚠ ⛔ not the retry (MC4). The server already groups, orders, filters and bidi-isolates (`publicMemorialKinship`) ⇒ the app calls ⛔ no `groupMemorialKinship` |
| An authenticated image | ⛔ None in `apps/mobile` today. `getAccessToken(): Promise<string | null>` (`apps/mobile/lib/session.ts:122`, async, refreshes near expiry). The API origin is recomputed per file as `(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')` (`lib/member-api.ts:13`, ⛔ not exported). RN `ImageSource.headers` is documented (*"An object representing the HTTP headers to send along with the request for a remote image"*) | ⭐ MC4 (a) exports the base from `lib/member-api.ts` (⛔ never `lib/public-site.ts` — the public site's origin) |
| Copy (⛔ no new keys needed) | `sahyog-vivran` `family_memorial.heading` *"In the family's words"* / *"परिवार के शब्द"*, `family_memorial.photo_alt_fallback` *"A photo the family shared"* / *"परिवार द्वारा साझा की गई फ़ोटो"*; `memorial` `kinship.heading` *"Mourned by"*, `kinship.<code>` / `_plural` (via `memorialKinshipLabelKey`, `packages/contracts/src/memorial/kinship.ts:133`) — all in BOTH hi and en of `packages/i18n/locales`, which the app bundles; the mobile hook for the `memorial` namespace is `useMemorialT()` (`apps/mobile/lib/memorial-i18n.ts`, `t(key, params, {namespace:'memorial'})`). ⚠ Review status: `family_memorial.heading` sits on `docs/tone-review-checklist.md`'s 2026-10-27 row with reviewer **NONE**; `photo_alt_fallback` is BigDev-approved only (11b.8, `617e14fd`), ⛔ no non-author review | ⭐ MC8 — reuse; the public page uses exactly these |
| The public section's order | `FamilyMemorial.astro`: `<section aria-labelledby="sv-family-memorial-heading">` → `<h2>` heading → `<figure><PortraitFrame alt={memorialPhotoAlt(plan, fallback)}/>` → one `<p dir="auto">` per paragraph → `<KinshipLattice>` (`<h3>` + `<dl>`). The description is the photo's ALT only (⛔ no visible caption); `memorialPhotoAlt` (`apps/public/src/lib/family-memorial.ts`) = `plan.alt.trim() !== '' ? plan.alt : fallback` — the test trims, the label is ⛔ not trimmed (11b.8) | ⭐ MC6 mirrors it exactly |
| The floor test | `apps/public/tests/member-drive-detail-field-floor.test.ts`: `MEMBER_COUNTERPART` (:40), the four memorial ids `family_memorial_{words,photo,photo_alt_text,kinship}: []` (:81-84, comments :76-80 / :93-96 *"DECLARED GAPS, OWED BY ROW `11b-5c-…`, which closes them"*); `MEMBER_KEYS = new Set(Object.keys(MemberDriveDetailResponse.shape))` (:116); the counterpart test loops over EVERY row of the map against `MEMBER_KEYS` (:153-163); the `unmapped` (:143-151), `stale` (:165-172) and `declaredGaps` (:275-287, seven ids: three appeal + four memorial; comment :273-274) tests read the SAME map; the "all FOUR ids are declared GAPS owed by row 11b-5c" test (:293-303); `DATA_CLASS_EXCLUDED = {}` (:101) | ⭐ AC6 closes the four gaps (7 → 3) through a SECOND map |
| The matrix | `packages/contracts/public-pages/public-vs-private-matrix.yaml`, surface `sahyog-vivran`: `family_memorial_words` (:1349; `description` *"(the permission names ONE place)"*; scope :1368-1371 *"⛔ `sahyog-vivran` ONLY … ⛔ not In Memoriam (11b.6), ⛔ not `/sahyog`, ⛔ not the member app's drive detail."*), `_photo` (:1373; its `description` names only the public route; scope :1386-1387 *"⛔ `sahyog-vivran` ONLY (and its photo route)…"*), `_photo_alt_text` (:1389, scope :1403 *"⛔ `sahyog-vivran` ONLY, ⛔ only with a photo that is shown."*), `_kinship` (:1408, scope :1426-1428 *"⛔ `sahyog-vivran` ONLY (until row 11b-5c adds the members' app surface, under the same ruling)…"*). Paired in `RULED_TIER1_PUBLIC_EXCEPTIONS` (`packages/contracts/src/public-pages/matrix.ts:398`, memorial entries :518-520, :523). The parser takes `scope: z.string().min(1)` (`matrix.ts:152`); ⛔ nothing pins matrix text or a hash; `pnpm pii:check` parses the file. ⚠ The matrix lists PUBLIC web surfaces only — there is ⛔ no member-app surface in it | ⭐ AC7 rewrites the four scope texts and two descriptions (⛔ no new surface, ⛔ no new exception) |
| The purpose pin | `packages/domain/tests/memorial/kinship-purpose-pin.test.ts`: `GUARDED` (:42-43) word-bounded names (`kinship_ciphertext`, `kinshipCiphertext`, `kinshipLeftOut`, `kinship_omissions`, `kinshipOmissions`, `memorialSubmissions`, `memorial_submissions`, `memorial_kinship_removals`, the `kinshipRemoved…` names listed ONE BY ONE — a bare `kinshipRemoved` is deliberately ⛔ not guarded (control :248) — `kinshipEntries`, …) **plus un-bounded, case-sensitive STEMS** `MemorialKinship`, `memorialKinship`, `MEMORIAL_KINSHIP_`, `KinshipRow`, `kinshipLatticeRows`, `KinshipLatticeRow`, `familyMemorialKinship`. It scans the RAW text (⛔ no comment stripping) of `.ts .tsx .mts .cts .astro .mjs .cjs .js .jsx` under every `packages/*`, `apps/*`, `scripts/`, `infra/`, SKIPPING `tests?` / `__tests__` / `openapi` / `migrations` dirs and `*.test.*` / `*.spec.*` files. `ALLOWED` globs (:46-78) already cover `apps/api/src/modules/memorial/**`, `public-pages/memorial-public-*.ts`, `packages/domain/src/memorial/**`, `packages/contracts/src/memorial/**`. ⛔ NOT on it: `apps/api/src/modules/member-pool/**`, `packages/domain/src/pool/**`, `packages/contracts/src/contributions/**`, `apps/mobile/components/drive-detail/**`, `packages/api-client/**`, `packages/contracts/scripts/emit-openapi.ts`; :160-175 lists files that must STAY off | ⭐ AC8 — a guarded name outside `ALLOWED` is RED on write ⇒ MC9 names every identifier |
| The switch | `MEMORIAL_AUTHORSHIP_ENABLED` (`apps/api/src/config.ts:110-115`, `:419`, default OFF; Row 41 closes it). `memorialSwitch` is a closure LOCAL to `registerMemorialRoutes` (`memorial/routes.ts:35-36`) → `throw memorialNotFound()` = `new NotFoundError('Not found', 'memorial.not_found')` (exported, `memorial/handlers.ts:145-146`) — a JSON 404. ⚠ It is used ONLY on the two POSTs (`routes.ts:63,74`, switch-before-session, AC19); the module's GETs do ⛔ not use it — *"a switch-off GET answers its own empty shape"* (`routes.ts:8`; `handlers.ts:330/353`; asserted by `memorial-gates.spec.ts:36-49`). Fastify validates params BEFORE any preHandler (a token over 200 chars ⇒ 400 even with the switch off). The integration suite turns it ON (`apps/api/tests/integration/_setup.ts:125`); `createTestApp({env:{MEMORIAL_AUTHORSHIP_ENABLED:'0'}})` turns it off (`memorial-gates.spec.ts:29`) | ⭐ MC1 / MC4 state each new route's switch-off answer |
| Audit of memorial reads | Every AUTHENTICATED memorial read that decrypts writes one read line: `memorial.member.read` (the family's GET, `memorial/handlers.ts:463`), `memorial.review.read`, `memorial.takedown.read` (`apps/api/src/audit/audit-sink.ts:807-822`, MA11). Only the unauthenticated public page writes none. The KMS `decryptDek` audit hook is fire-and-forget on the service pool and needs ⛔ no actor. ⛔ No gate requires a read audit | ⭐ MC10 names the departure |
| Rate limits | ⛔ No member GET declares `config.rateLimit` (drive detail `member-pool/routes.ts:158-169`; memorial GETs `memorial/routes.ts:44-54`). The one per-member precedent is CPU-driven: `CONTRIBUTION_NOTE_RATE` (`member-pool/routes.ts:37-42`, `perMemberKey`, `hook: 'preHandler'`, used at :98) for a PDF render. ⛔ No gate requires a route to declare one | ⭐ MC4 (a-rate) |
| The member-app a11y scan | `apps/mobile/tests/unit/family13-11b-scan.test.ts` — `DIRS` includes `components/drive-detail` (flat, non-recursive, `.tsx` only). Its walker `apps/mobile/tests/unit/_a11y-walker.ts:15` `ACCESSIBLE_BY_DEFAULT` = Button, Input, TextInput, Text, Paragraph, H1–H6, Pressable, TouchableOpacity — ⛔ NOT `Image` ⇒ a labelled `<Image>` without a bare `accessible` is flagged by `unannounced()` (`family13-11b-scan.test.ts:65-67`). ⛔ No per-file non-vacuity assertion exists today | ⭐ A new file directly in `components/drive-detail/` is scanned with ⛔ no list edit (deferred `11b.8-CR1-W4` stays untriggered — ⛔ no new sub-dir) |
| Mobile memorial query pins | `apps/mobile/tests/unit/memorial-source-pins.test.ts:36-45` reads ONE hard-coded file (`components/memorial-authorship/useMemorialQueries.ts`), `src.split('useQuery<')`, `expect(queries.length).toBe(2)`, each with `gcTime: 0` + `staleTime: 0` (*"the persisted MMKV cache must never hold the family's words"*). The client default `staleTime` is 1 h (`lib/query-client.ts:15`); `gcTime: 0` is what `components/Provider.tsx` reads as "never persist" | ⭐ AC10 adds a NEW `it` for the new hook (⛔ not picked up automatically) |
| Other gates the new files enter | `packages/contracts/tests/member-drive-detail.test.ts:298-312` scans every file under `components/drive-detail/` (comments stripped) for `/\.slice\(\s*-\d/`, `/\bmask(ed|ing)?\b/i`, `••`, `XXXX`. `microcopy.yaml` `scope.code_globs` lists ⛔ no `components/drive-detail` file (`MemberDriveDetail.tsx` is unscanned), but DOES list `packages/domain/src/memorial/authorisation-copy.ts` (:409; also `scripts/microcopy/memorial.test.ts:96,148-151`) — comments included. `openapi/v1.yaml` is committed and re-emitted byte-for-byte in CI (`contracts:check-openapi-determinism`, `ci.yml:175-199`, `turbo.json:43-50`). The `friction-budget` job (`ci.yml:337`; `scripts/friction-budget/lib.ts` `MEMBER_FACING_PREFIXES = ['apps/mobile/','apps/public/']`) demands a declaration or a `**Story <id> disposition (…)**` block in `friction-budget.md` (siblings: 11b.17 :2436, 11b.5 :3044, 11b.5a :3073, 11b.5b :3093, 11b.8 :3489) | ⭐ AC12 / Task 9 |

**What does NOT exist (checked by grep at `e47e1242`):** any member route, contract, api-client method, domain read or mobile component that
carries the memorial to a member other than the family that sent it; any code that filters by "the permission names the members' app"
(`readPublicMemorial` ignores the copy version; the flag's two consumers are `memorial-review/handlers.ts:237` and
`memorial/handlers.ts:492`, both `memorialVersionCarriesGuardianDeclaration`); any authenticated `<Image>` in the app; any
`MemorialRecord` component (MV1: Story 11b.6's). `apps/mobile/components/shradhanjali/*` is an 11a PROTOTYPE on `sample-data.ts` (⛔ no real
data; ⛔ not reused — it shares only a name).

## 🧭 Build decisions MC1–MC10 — ✅ ANSWERED by BigDev at Task 0.2 (2026-12-19). ⭐ marks the recommendation; every ⭐ was CHOSEN.

> **BigDev's answers, verbatim (2026-12-19, Task 0.2):**
> - MC5: *"(b) Hides app too (Recommended)"*. The reading: (b) applies `-160` cl.4(e) and `-432` R1 A as written. ⛔ No Panel question. The `-155` cl.3 "confines the switch" reading was offered as *"(b) + Panel note"* and ⛔ not chosen.
> - MC6: *"Under the name (Recommended)"*. Between the name `Text` and the fact-summary block.
> - MC4 rate: *"Photo 10/min only (Recommended)"*. (a-rate) on the photo route; ⛔ none on the read.
> - MC10: *"No audit line (Recommended)"*. (a), a named departure from MA11.
> - MC1–MC3: *"All as recommended"*. Each (a).
> - MC7–MC9: *"All as recommended"*. Each (a).
> ⇒ The build is MC1 (a) · MC2 (a) · MC3 (a) · MC4 (a) + (a-app) + (a-rate) · MC5 (b) · MC6 (a) · MC7 (a) · MC8 (a) · MC9 (a) · MC10 (a). The §0 call for all ten: ⛔ no Panel question.

⭐ **§0 gate (the routing template), run on each:** every MC below is *"how the members' app shows it"* — `-432`'s Not-covered line hands
it to this row's build, and the R1–R3 note's §0 split it out as ours (R1 A ruled WHAT and TO WHOM: the memorial, to members in the app,
v4+ only, *"kept in step with the public page"*). ⛔ None of MC1–MC4 or MC6–MC10 moves WHAT is disclosed
or TO WHOM ⇒ ⛔ no Panel question for them. **MC5 does** (it hides the memorial from members while the publication switch is off) and is gated
separately in MC5 itself. ⚠ Template §0 lists as the Panel's *"what the Trust DISCLOSES about a person, or to whom"*, *"two RATIFIED clauses that
conflict, so one of them must give"* and *"a ratified clause that must be SUPERSEDED, narrowed or extended"* — so "it only shows less" is
⛔ never by itself a reason a choice is ours.

### MC1 — Transport: a NEW member route + a NEW contract — ⛔ not a field on the drive detail
⭐ **(a)** `GET /api/v1/member/drive-detail/:driveToken/memorial` → `MemberDriveMemorialResponse = { familyMemorial: PublicSahyogVivranFamilyMemorial.nullable() }.strict()`,
(⭐ AMENDED 2026-12-20, `-617` note 11: `{ familyMemorial, photoVersion: string|null }.strict()` — the marker beside, ⛔ never inside, the
public schema object; every hidden case answers `{"familyMemorial":null,"photoVersion":null}`, still byte-identical) registered INSIDE
`registerMemorialRoutes` (`apps/api/src/modules/memorial/routes.ts` — modules register by plain function call with ⛔ no
prefix or encapsulation, `server.ts:257-267`, so the path coexists with member-pool's `/drive-detail/:driveToken`), `preHandler: [memberSession]`
(the tagged guard the login-wall gate looks for, `login-wall.spec.ts:330-334`), handled in a NEW file `apps/api/src/modules/memorial/members-app.ts`
(with its OWN member-context helper — `memberCtx` is a closure private to `createMemorialHandlers`, `memorial/handlers.ts:290`).
**Status of every outcome** (MC2/MC5 feed the `null`):

| Outcome | Answer |
|---|---|
| memorial switch off | `200 {familyMemorial: null}` — the module's GET precedent (*"a switch-off GET answers its own empty shape"*, `routes.ts:8`) ⇒ ⛔ no `memorialSwitch` on this route; checked first in the HANDLER, i.e. after `memberSession` ⇒ a bearer-less request answers `401` even with the switch off (the module's GET order, ⛔ not the POSTs' switch-first order, `routes.ts:63,74`) |
| no / invalid bearer | `401 auth.session_required` (the guard) |
| ~~param over 200 chars~~ | ~~`400`~~ — ⚠ CORRECTED 2026-12-20 (`-617` note 14): a token over **100** chars never matches the route (Fastify's default `maxParamLength`) ⇒ the router's own `404 request.not_found`, exactly as on the drive detail; the schema's `.max(200)` is never reached. It reveals nothing about which drives exist |
| a NUL byte, an unknown token, a `spawned` pool, another Pariwar's drive (= the drive is ⛔ not visible to this member) | `404 memorial.not_found` via the exported `memorialNotFound()` — exactly the cases the drive detail's own 404 answers ⇒ it tells a member ⛔ nothing that 404 does not |
| the drive is visible but: no shown version · the shown version's permission does ⛔ not name the app · the Pariwar's publication switch off · take-down · deceased anonymized · a bad envelope / unparsable list · nothing left to show | `200 {familyMemorial: null}` — byte-identical across ALL of them |
| a KMS outage | `500 internal.error` (an unclassified throw, as the public page's API answers — `sahyog-vivran-memorial.spec.ts:236-243`; ⛔ never 503) |

Why (a): (i) the drive-detail contract's header records the hazard and its remedy (*"prefer a NEW contract"*); (ii) a memorial fault then
costs the memorial section only, ⛔ never the whole drive screen with the nominee's bank details on it; (iii) every guarded identifier stays
in already-allowed memorial files (AC8). Cost: a second request per screen open (both started together — MC7); one more OpenAPI path; the
new contract reuses the `.strict()` public schema, so a later field added to `PublicSahyogVivranFamilyMemorial` breaks the parse on installed
older apps (the memorial then silently disappears — MC7) ⇒ the new contract's header says so and names 8-17 AC8's mobile-first order.
(b) Add `familyMemorial` to `MemberDriveDetailResponse` (one request). Cost: the `.strict()` hazard ⇒ 8-17 AC8's written deploy order;
the drive-detail handler would read guarded data ⇒ `member-pool/**` joins the purpose pin's allow-list (a whole money module allowed to read
the family list — the opposite of "used for nothing else"); a memorial fault blanks the bank details.

### MC2 — "v4+ only": a per-version FLAG in the permission registry, read on the version SHOWN
⭐ **(a)** The declared `interface MemorialAuthorisationVersion` (`authorisation-copy.ts:51-64`; the record is typed
`Readonly<Record<string, MemorialAuthorisationVersion>>`) gains a REQUIRED `readonly namesMembersApp: boolean` (a missing one fails typecheck —
⛔ no `satisfies` needed; v1–v3 `false`, v4 `true` — only v4's English AND Hindi name the app: en *"…and to members in the app."*, hi *"…ऐप में
मौजूद अन्य सदस्य भी इसे देख सकते हैं"* :169), plus `memorialVersionNamesMembersApp(copyVersion: unknown): boolean` (an unknown / non-string id ⇒
`false`, fail closed — `memorialAuthorisationVersion` already returns `undefined` for both, :196-201) beside
`memorialVersionCarriesGuardianDeclaration`, under the registry's own rule (`:56-61`, verbatim: *"⭐ The review screen and the family's outcome
key on THIS flag — ⛔ never on a version-id match."*). Precedent for a per-version "names a channel" flag: the claim-contact registry's
`namesWhatsapp` (`packages/domain/src/claim/claim-contact-agreement-copy.ts:21`). `PublicMemorialVersion` gains `authorisationCopyVersion`
(the SHOWN link's `submission.authorisationCopyVersion` — already on the row). The member read returns `familyMemorial: null` when the
SHOWN version's flag is false — even if the head is a v4 still with the Trust, and even when the shown version moved back to an older
approval after a Trust withdraw-approval (`-575` Q2 A) — the version shown governs (`-432`: *"memorials sent earlier … never appear in the
app"*; each version carries its own permission, `-391` Confirm 3). Cost: a v5 author must set the flag deliberately (that is the point —
REQUIRED, ⛔ never optional).
(b) Compare the id against `'2026-10-31.v4-…'` / a date order. Cost: breaks the registry's own rule; a v5 silently inherits.

### MC3 — One decrypt-and-compose rule for both surfaces
⭐ **(a)** Split `resolvePublicFamilyMemorial`: its body from the decrypt onward becomes an exported
`composeFamilyMemorial(log, version: PublicMemorialVersion, input: {pariwarIdStr, encryption, surface: 'sahyog-vivran' | 'members-app'}): Promise<PublicSahyogVivranFamilyMemorial | null>`
in the SAME file (`public-pages/memorial-public-read.ts` — allowed; it needs ⛔ no tx and ⛔ no deps; `pariwarId` is unused by the compose half).
`surface` only labels the log lines (`${surface}: …`), and every line keeps its text after the prefix (the decrypt-failure line at `:60` carries the substring `'family memorial decrypt failed'`,
pinned by `sahyog-vivran-memorial.spec.ts:264` and keyed by a deferred-work trigger; `:71` / `:77` are unchanged). `resolvePublicFamilyMemorial` keeps its switch check + read and
calls it with `surface: 'sahyog-vivran'` (behaviour byte-identical — the existing public specs stay green UNCHANGED; the unit test mocks
`readPublicMemorial` via `vi.mock('@twt/domain')`, `memorial-public-read.test.ts:13-16`, and keeps working). The member handler calls
`composeFamilyMemorial` after its own read, with `encryption: withKmsOutageClassification(deps.encryption)` (`kyc/name-render.ts:123` — the
public page's wrap, `public-pages/handlers.ts:859`; without it an outage is swallowed as a `null` memorial). `memorial/members-app.ts`
importing from `public-pages/` crosses ⛔ no fence (⛔ no ESLint import fence within `apps/api`, `eslint-config-twt/index.js:51-91`;
`memorial-public-read.ts` already imports `memorial/` ⇒ ⛔ no cycle). ⇒ the anonymized sentinel, the one-decrypt rule, omissions, removals,
bidi isolation and the "words empty and no photo ⇒ null" rule are ONE code path. Cost: a refactor of a shipped public function (guarded by its specs).
(b) Copy the body into `members-app.ts`. Cost: two copies of the rule the Panel's cost line says must be *"kept in step"*.

### MC4 — The photo: a member bytes route serving the SAME variant
⭐ **(a)** `GET /api/v1/member/drive-detail/:driveToken/memorial-photo` (registered in `registerMemorialRoutes`, `preHandler: [memberSession]`):
the handler checks the memorial switch first and refuses through an INLINE empty 404 (the public route's `refuse()` shape), then the NUL guard,
then the per-Pariwar publication switch (MC5), then `readMembersAppMemorialPhotoTarget(db, pariwarId, driveToken)` (NEW,
`packages/domain/src/memorial/public-read.ts` — the photo target with `MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES` (imported from
`pool/member-drive-detail.ts`, ⛔ never re-declared) AND the MC2 flag, the anonymized check kept) → `deps.memorialPhotoStorage.getBytes` →
`memorialPhotoVariant` (imported from `public-pages/memorial-photo-variant.ts`) → `image/jpeg`, **`Cache-Control: private, max-age=300`**
(⛔ never `public` — a shared cache must ⛔ never key a member route; 300 s matches the public page's take-down latency), `nosniff`.
**Status of every outcome:** no / invalid bearer ⇒ `401 auth.session_required`; ~~param over 200 chars ⇒ `400`~~ (⚠ CORRECTED 2026-12-20: over 100
chars ⇒ the router's own JSON 404, see MC1; a malformed `?v=` or any other query parameter ⇒ `400`); over the per-member limit ⇒
`429` (the global error envelope; only with (a-rate)); EVERY other refusal (switch off,
NUL byte, not visible, another Pariwar, publication switch off, v1–v3 shown, no shown version, no photo, photo left out, take-down,
anonymized, a missing object, a storage fault, a `sharp` refusal) ⇒ the same EMPTY 404 (the read is wrapped so a throw becomes that 404 —
⛔ never the public route's bare `try/finally`).
**(a-app) The app side.** The URI is built from a base exported by `apps/mobile/lib/member-api.ts` (the same
`EXPO_PUBLIC_API_URL` expression, ⛔ never `lib/public-site.ts`) + `/api/v1/member/drive-detail/${encodeURIComponent(driveToken)}/memorial-photo`
(the `memberDriveDetail` encoding) **+ `?v=<photoVersion>`** (⭐ AMENDED 2026-12-20, `-617` note 11: the read also returns a top-level
`photoVersion` — 16 hex of a SHA-256 over the shown version and its stored object, `null` when ⛔ no photo is shown — because Android caches
images by ADDRESS; ⭐ AMENDED again 2026-12-20, `-617` note 15: the route RECOMPUTES the marker and answers the empty 404 for an absent or stale `v` (fail closed), and its `.strict()` query refuses a malformed `v` or any other parameter with a `400` — checked before the session guard; the `Image`'s parent keys on the
marker, so a new version is a new element and a fresh retry budget; ⛔ no marker ⇒ ⛔ no photo). The bearer goes in RN `ImageSource.headers`:
`<Image key={attempt} source={{ uri, headers: { Authorization: `Bearer ${token}` } }}>` with the token from `await getAccessToken()`
(`apps/mobile/lib/session.ts:122`; render the photo only once the token is in state; a `null` token ⇒ render ⛔ no photo). The app requests
the photo ONLY when the memorial read returned `photo !== null` (⛔ never on its own — the photo route is DECRYPT-FREE and can ⛔ not know the
read dropped the memorial for a bad envelope). **Retry:** ⚠ ⛔ not `MemorialKeptPhoto`'s `photoUrl !== failedUrl` (the member URI never
changes, so that would hide the photo for good): on the FIRST `onError`, re-await `getAccessToken()`, bump `attempt` (re-keying the `Image`
forces a fresh request) and set a ref so it happens once per mount; on a second `onError` render ⛔ nothing for the photo (the words and list
stay; ⛔ no broken-image gap; ⛔ no new copy key). ⛔ Never log the header or the token.
**(a-rate) Rate limit.** ⭐ The read route declares ⛔ none (as the drive detail — `-184` refused a tier there, on enumeration grounds). The photo
route declares a per-member limit in the `CONTRIBUTION_NOTE_RATE` shape (`perMemberKey`, `hook: 'preHandler'`) — `max: 10`, `timeWindow: '1 minute'` (the `CONTRIBUTION_NOTE_RATE` values, `member-pool/routes.ts:37-42`; that const is ⛔ not exported —
declare a new one beside `memberWrite` in `memorial/routes.ts`, which already imports `perMemberKey` from `plugins/rate-limit/index.ts:61`) — on
CPU grounds: every uncached open is a `sharp` re-encode (⛔ no edge cache for a private route; Row 41 (p) is the public one's). Alternative: ⛔ none, accepting the
CPU exposure.
(b) Point the app at the PUBLIC photo URL (`/sahyog-vivran/<token>/memorial-photo`). Cost: couples the member surface to the public site's
availability and its edge cache; an anonymous-cached response then serves a logged-in member.
(c) **Rejected** — the family's signed URL to the STORED object: it carries the ICC profile's description and date tags the public variant
strips (`-400` item 3), and costs one audit line per URL.

### MC5 — The per-Pariwar publication switch gates the member surface too (kept in step)
⭐ **(b)** Both member routes apply `resolveDirectoryPublicationEnabled` (`packages/domain/src/member/directory-publication.ts:74`) for the session's Pariwar (called today only in
`public-pages/handlers.ts:149, 348, 637, 1293`): switch off ⇒ the read answers `200 {familyMemorial: null}` and the photo route the empty 404.
Why: `-432` R1 A's accepted cost says the app memorial is *"kept in step with the public page"*; `-160` cl.4(e) makes the switch an
*"emergency operational control … [that] turns publication off irrespective of the underlying member authorisation"* — when an emergency
pulls the family's material off the public page, the copy beside the member's name goes with it.
Why this is ours: (b) applies two ratified texts AS WRITTEN — `-160` cl.4(e)'s switch *"turns publication off irrespective of the
underlying member authorisation"* and `-432` R1 A's accepted cost *"kept in step with the public page"* — and narrows or extends ⛔ neither
(template §0: narrowing or extending a ratified clause is the Panel's, so "it shows less" is ⛔ not the test). ⚠ If BigDev reads `-155` cl.3
(*"ALL FOUR PUBLIC SURFACES"*) as CONFINING the switch to public surfaces, the two ratified texts conflict and MC5 is the Panel's WHICHEVER
option is built: then build (b) and put the reading to the Panel (the `-574` pattern — *"This entry decides only what the BUILD does while
they are open: on each, the option that MATCHES the ruled words"* — build the matching option, route the reading). ⚠ It does ⛔ not extend the switch to the rest of the member drive screen
(11b.17 never applied it there — a code fact, ⛔ not a recorded decision; that screen is ⛔ not this story's). Cost: a Pariwar whose public
pages are off also loses the memorial in the app.
(a) The switch does ⛔ not gate the member surface — on the reading that `-155` cl.3 (*"THE POSTURE BINDS ALL FOUR PUBLIC SURFACES"*) and
`-159` D3 (*"this Pariwar's public member-data surfaces"*; author-committed, ⛔ not ratified) scope it to PUBLIC surfaces. Cost: the public page
and the app diverge exactly when the emergency control is pulled, against R1 A's *"kept in step"* ⇒ `-155` cl.3 (ratified) against `-432` R1 A
(ratified) ⇒ a Panel question (template §0) BEFORE the build, ⛔ never an author-commit.

### MC6 — Layout: directly under the member's name, mirroring the public section's order
⭐ **(a)** A NEW component `apps/mobile/components/drive-detail/DriveFamilyMemorial.tsx` (props: the `familyMemorial` value, the drive token),
rendered by `DriveDetailBody` **INSIDE the header `YStack`, between the name `</Text>` (:404) and the fact-summary
`<YStack … accessible accessibilityRole="text" accessibilityLabel={screenA11y}>` (:409)** — *"beside the member's name"* (`-432`). ⚠ ⛔ Never
INSIDE that `accessible` YStack (its one announced label would swallow the photo and the words), ⛔ never after the header YStack (that is
after the facts). Order: `<H2 accessibilityRole="header">` `family_memorial.heading` → the photo (when `photo !== null`):
`<Image accessible accessibilityRole="image" accessibilityLabel={alt} resizeMode="contain" style={{width:'100%',height:240}}>` — `accessible`
written BARE (or `{true}`), ⛔ never a computed expression (the a11y walker does ⛔ not treat `Image` as accessible by default);
`alt = photo.altText.trim() !== '' ? photo.altText : t('family_memorial.photo_alt_fallback')` (the public `memorialPhotoAlt` rule exactly —
⛔ not trimmed) → one `<Paragraph>` per word paragraph (RN `Text` keeps `\n`) → when `kinship.length > 0`: `<H3>` `kinship.heading` + one
`<Paragraph>` per row `${label}: ${names.join(', ')}` with `label = t(memorialKinshipLabelKey(relation, names.length))` (the names arrive
bidi-isolated). `null` ⇒ ⛔ nothing rendered (⛔ no heading, ⛔ no "no memorial" line — uniform withholding: a member must ⛔ not learn WHY there is
none). ⛔ No funeral frame (`-420` MV6 (b): an RN frame fires 11a.5 D6(c)'s re-trigger — ⛔ do not touch `tamagui.config.ts`; the preview
stays unframed, so does this). In the new files: ⛔ no `.slice(-N)`, ⛔ no `mask`/`masked`/`masking`, ⛔ no `••` / `XXXX` (the drive-detail
scan). Cost: the memorial sits between the name and the money facts — a member scrolls past it to reach the bank details.
(b) Place it after the facts / before `NomineeAccountsSection`. Cost: it is then ⛔ not beside the name; R1 A's words were *"beside the member's name"*.

### MC7 — The mobile query and its failure
⭐ **(a)** `useMemberDriveMemorialQuery(driveToken)` in `components/drive-detail/useMemberDriveMemorialQuery.ts` — written as
`useQuery<MemberDriveMemorialResponse>({ … })` (the generic form the source pin splits on), `queryKey ['member','drive-memorial', driveToken ?? '']`,
`gcTime: 0`, `staleTime: 0` (the memorial source-pin rule; the client default is 1 h), `retry: false`, enabled on a non-empty token.
⭐ It is CALLED at the top of `MemberDriveDetail`, beside the detail query (≈:114), so both requests start together; its `data` is passed down
through `DriveDetailBody` to `DriveFamilyMemorial` (⚠ a hook inside `DriveFamilyMemorial` would fire only AFTER the detail arrived — a waterfall).
The memorial's own state still lives in its own hook and component (Trap 9). Loading, error, 404 and `familyMemorial: null` ALL render
nothing (⛔ no spinner, ⛔ no error text, ⛔ no retry button — the drive screen owns those; an absent memorial is ⛔ not distinguishable from a
failed one, by design); a memorial error ⛔ never reaches the detail's early returns. api-client: `memberDriveMemorial(driveToken)` via
`call(path, MemberDriveMemorialResponse, undefined, true, 'GET')` (signature `call<T>(path, schema, body, auth = false, method = 'POST', …)`,
`packages/api-client/src/index.ts:314-324`; precedent `memberDriveDetail` :956-964). Cost: a member on a failing network sees the drive
without the memorial and ⛔ no hint.
(b) Show a quiet "could not load the family's words" line. Cost: a new copy key (Hindi review — Row 41 (s)); it distinguishes failure from absence.

### MC8 — Copy: ⛔ no new keys
⭐ **(a)** Reuse `sahyog-vivran` `family_memorial.heading` + `.photo_alt_fallback` and `memorial` `kinship.heading` + labels — the SAME strings the
public page renders (kept in step; ⛔ no new keys for Hindi review). `DriveFamilyMemorial` takes its own `useT()` with
`{ namespace: 'sahyog-vivran' }` for the heading and fallback, and `useMemorialT()` for the kinship labels (all namespaces are bundled — ⛔ nothing
to load). ⚠ The two `sahyog-vivran` strings carry OPEN reviews (heading: tone-review reviewer NONE; fallback: BigDev-only) — Task 9 tells the
Row 41 (s) and tone reviewers that they now also appear in the app, beside the dead member's name. Cost: the heading reads *"In the
family's words"* over a photo and a list too — as on the public page.

### MC9 — The purpose pin and every new identifier
⭐ **(a)** `ALLOWED` gains EXACTLY the new member file by NAME (⛔ never a glob over `drive-detail/**` or `member-pool/**`):
`apps/mobile/components/drive-detail/DriveFamilyMemorial.tsx` (it calls `memorialKinshipLabelKey` — the `memorialKinship` stem) — and ⛔ nothing
else: every other new identifier misses the (case-sensitive) stems — `MemberDriveMemorialResponse`, `MemberDriveMemorialParams`,
`memberDriveMemorial`, `useMemberDriveMemorialQuery`, `readMembersAppMemorial`, `readMembersAppMemorialPhotoTarget`,
`memorialVersionNamesMembersApp`, `namesMembersApp`, `composeFamilyMemorial`, `DriveFamilyMemorial`, `familyMemorial`, the wire field
`kinship` (a dotted `familyMemorial.kinship` is safe); the new API, domain and contract files sit in already-allowed globs; test files are
⛔ not scanned. ⚠ `api-client`, `emit-openapi.ts`, the hook and `MemberDriveDetail.tsx` (which only imports `DriveFamilyMemorial` and passes
data) must ⛔ not name a guarded token: ⛔ never a local `familyMemorialKinship`, ⛔ never a row type `MemorialKinship…` / `…KinshipRow` outside
`DriveFamilyMemorial.tsx`. The pin's header list of readers gains *"the members' app drive screen (row 11b-5c, `-432` R1 A)"* — `-428`'s
first reading ("Used for nothing else") already names *"the member app's memorial"* as one of the memorial's own paths.

### MC10 — Audit: ⛔ no read line for a member viewing the memorial (a named departure)
⭐ **(a)** ⛔ No new auth-audit action. The module's precedent is that every AUTHENTICATED memorial read that decrypts writes one line
(`memorial.member.read` / `.review.read` / `.takedown.read`, MA11) — this route DEPARTS from it, by name: the content is exactly what the
unauthenticated public page shows (which writes none), and a per-member line would build a record of which member viewed whose memorial,
for content any link-holder can read. The KMS `decryptDek` audit lines still fire (up to three per open). The drive detail's own
`member_drive_detail.coordinates_viewed` line is ⛔ not duplicated. Cost: ⛔ no attributed trail of member views of the memorial.
(b) Emit one attributed line per member read (`memorial.members_app.read`, `fields_decrypted: n`) — a new `AuthAuditAction` union member.
Cost: one audit row per member open of every drive with a memorial; a viewing record the public page does ⛔ not create.

### Questions for BigDev (Task 0.2)
1. MC1–MC10 — all as recommended? (⭐ MC5 is (b); every other ⭐ is (a))
2. MC5 — confirm (b): the per-Pariwar publication switch hides the memorial in the app too (kept in step). And the reading: does (b) simply apply `-160` cl.4(e) + `-432` R1 A as written (⛔ no Panel question), or does `-155` cl.3 confine the switch to public surfaces (then (b) is built AND the reading goes to the Panel)? Choosing (a) routes a Panel question first.
3. MC6 — the section between the member's name and the fact summary?
4. MC4 (a-rate) — a per-member rate limit on the photo route (CPU, 10 / minute), ⛔ none on the read?
5. MC10 — ⛔ no audit line for a member's view (a named departure from MA11)?

## Acceptance Criteria

### AC0 — Governance before code
Task 1's author-commit entry (`-617` or the next free id — re-take it) records MC1–MC10 as answered, the Niyamavali grep result, the
§0 call (MC1–MC4 / MC6–MC10: ⛔ no Panel question; MC5: ⛔ no Panel question if BigDev reads (b) as matching both ratified texts — a Panel
question, with (b) built meanwhile, if BigDev reads `-155` cl.3 as confining the switch to public surfaces; (a) always needs one first), and a **Not covered** list naming at least: *a family or
nominee asking to take the memorial off the app but keep it on the public page* (⛔ no ruling covers it; the only after-publication route is
the nominee's whole take-down, `-395` / `-411` PQ1 A / `-412` MP8 (a), which empties both surfaces together). Committed ALONE before any code
([[feedback_governance_commits_precede_implementation]]).

### AC1 — The member read shows the SAME memorial as the public page, v4+ only (MC1, MC2, MC3, MC5)
⚠ SHAPE, once for the whole file (code review round 2, 2026-12-20): wherever this story writes `200 {familyMemorial: null}` it means the FULL wire body `{"familyMemorial":null,"photoVersion":null}` (`-617` note 11); and wherever it says the photo route ignores `?v=` it is superseded by `-617` note 15 (the route recomputes the marker and answers the empty 404 for an absent or stale one).
`GET /api/v1/member/drive-detail/:driveToken/memorial` (member bearer session), for a drive visible on BOTH surfaces, returns
`200 {familyMemorial}` where `familyMemorial` deep-equals what `resolvePublicFamilyMemorial` returns for the same pool at the same instant — words
with the Trust's omissions applied, `photo` null when the Trust left it out, `kinship` grouped with the review's omissions AND the helpline's
removals applied (⛔ no index, count or flag on the wire) — EXCEPT that it is `null` whenever the version SHOWN does ⛔ not name the members'
app (`namesMembersApp === false`). Every `null` case is the same `200 {familyMemorial: null}` body (MC1's table).
Live-DB legs (`apps/api/tests/integration/memorial/members-app.spec.ts`; the viewer is a SECOND member of the same Pariwar, `memberToken(t, randomUUID(), w.pariwarId)`;
each leg asserts the PUBLIC read in the same test as its control; for (xi) the public side is the kept-in-step check and the control is the before-flip read):
- (i) a v4 approved memorial ⇒ the memorial, deep-equal to the public read's;
- (ii) the same with omissions + a kinship omission + a helpline kinship removal ⇒ none of the three appears;
- (iii) a version shown sent under v3 ⇒ `null` while the PUBLIC read still returns it (both halves asserted);
- (iv) a v3 shown version (decided `approved_with_omissions` — after a plain `approved` a second Send is refused, `memorialCanSend`) with a v4 head still with the Trust ⇒ `null`;
- (v) a take-down ⇒ `null`;
- (vi) the deceased anonymized through the REAL scrub (`memberDomain.anonymizeMember` + `projectMemberState(… 'member.rtbf_anonymized' …)`, as
  `public-pages/sahyog-vivran-memorial.spec.ts:278-292`; ⛔ never a bare `UPDATE members SET state` — the words stay readable) ⇒ `null`
  (defence in depth: production refuses the erasure once a death claim is filed, `anonymize.ts:188-191`);
- (vii) ⛔ no shown version ⇒ `null`;
- (viii) a bad kinship envelope (`kinship_ciphertext = 'enc:v1:not-an-envelope'`, `kinship.spec.ts:52-56`) ⇒ `null` (one decrypt rule);
- (ix) `inPhoto` never appears anywhere in the response body (seed an `inPhoto` list, `kinship.spec.ts:37-48`);
- (x) `[A v3 approved_with_omissions, B v4 approved]` ⇒ B; after a Trust withdraw-approval of B the public page shows A and the member read answers `null`;
- (xi) a v4 memorial READ FIRST (member `200` with it, public page `200` with it — the non-vacuity control), then the Pariwar's publication
  switch off (`memberDomain.setDirectoryPublicationEnabled` — `auditId` and `rationale` required — with a system actor inside an `openScopeTx` for that Pariwar, or a service-pool INSERT into
  `pariwar_directory_publication` — FORCE RLS, `0111_directory-publication.sql:41-52`) ⇒ the member read `200 {familyMemorial: null}` AND the
  public page `404` (`public-pages/handlers.ts:637-645` — kept in step, ⛔ not a control); and the memorial switch off — the memorial seeded through the
  switch-ON harness, then read through a SECOND app built with `createTestApp({ env: { MEMORIAL_AUTHORSHIP_ENABLED: '0' } })` against the same
  database (`memorial-gates.spec.ts:29`) ⇒ member `200 {familyMemorial: null}` (⛔ not a 404) and public `familyMemorial: null`.
**Seeding a v1–v3 version:** the real Send accepts ONLY the current copy version (`packages/domain/src/memorial/submission.ts:137-139`,
`authorisation_outdated`) ⇒ send under v4 through the real Send + review, then rewrite the column through the service pool:
`UPDATE memorial_submissions SET authorisation_copy_version = '2026-10-25.v3-pending-hi-review' WHERE submission_id = $1`
(the `kinship.spec.ts:252` precedent). ⛔ Never claim a v3 leg went "through the real Send". The rewrite may run any time after that version's
Send (the Send and the decision read ⛔ no OLDER version's copy id — `memorialCanSend` refuses only a clean `approved`, `status.ts:109-111`;
`decideMemorialSend` reads the chain state and the INCOMING version only, `submission.ts:136-139`); rewrite AFTER its decision, as
`kinship.spec.ts:252` does. Leg (x) first asserts the member read `null` while A (v3) is shown and before B is sent, so its later `B` and
`null` are each against a control.

### AC2 — Who can reach it (MC1)
The read route: memorial switch off ⇒ `200 {familyMemorial: null}`; ⛔ no / invalid bearer ⇒ `401 auth.session_required`; the Pariwar comes from
the session context only; the drive must be visible under `MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES`; a NUL byte (guarded in the handler
BEFORE any DB read), an unknown token, a `spawned` pool and ANOTHER Pariwar's drive all answer the ONE `404 memorial.not_found` — the drive
detail's own 404 set, ⇒ it reveals nothing that 404 does not. Live legs, each NON-VACUOUS (first a `200` with the memorial on a `closed`
pool, then the change, then the 404): no bearer ⇒ 401 (the switch-off leg is AC1 (xi), ⛔ not a 404 leg); another Pariwar's member token ⇒ 404; the pool moved to `spawned` (the
file-local `setPoolState` of `sahyog-vivran-memorial-photo.spec.ts:117-131`, copied) ⇒ 404; `%00` and an embedded `%00` ⇒ 404 (as
`contributions/member-drive-detail.spec.ts:514-540`).

### AC3 — The photo route serves the variant, privately (MC4)
`GET /api/v1/member/drive-detail/:driveToken/memorial-photo` returns the bytes of `memorialPhotoVariant(stored)` for the photo of the version
shown. ⛔ No / invalid bearer ⇒ `401` (⚠ a malformed or extra query is a `400` BEFORE the session check — `-617` note 15); EVERY other refusal (an absent or stale `?v=` marker — fail closed, note 15 —, switch off, NUL byte, not visible, another Pariwar, publication switch off, v1–v3
shown, no shown version, no photo, photo left out, take-down, anonymized, a missing object, a storage fault, a `sharp` refusal) ⇒ the same
EMPTY 404. ⚠ It is DECRYPT-FREE like the public photo route (`-412`'s "Amended 2026-10-28" block, item 5) ⇒ it can ⛔ not know that AC1 dropped
the memorial for a bad envelope; the app requests it ONLY when AC1 returned `photo !== null`. Headers `Content-Type: image/jpeg`,
`Cache-Control: private, max-age=300`, `X-Content-Type-Options: nosniff`; the MC4 (a-rate) limit as BigDev answered (over it ⇒ `429`, the one
refusal that is ⛔ not the empty 404).
Live legs: a v4 photo built with an ICC profile (`sharp({create…}).jpeg().withIccProfile('p3')`, the `sahyog-vivran-memorial-photo.spec.ts:175-188`
pattern) sent through the real Send ⇒ FIRST assert the STORED object's `(await sharp(stored).metadata()).icc` is DEFINED (non-vacuity — the
default fixture photo `jpegWithGps()` has ⛔ no ICC and would let a handler serving the stored object pass), THEN the member route ⇒ 200 JPEG
whose `metadata()` has `icc` and `exif` undefined (optionally the spec's JPEG-marker walk, :62-85); a v3 shown photo ⇒ 404 while the public
photo route ⇒ 200; a left-out photo ⇒ 404; `%00` ⇒ 404 (⛔ never 500); another Pariwar ⇒ 404 after a 200 control.

### AC4 — Audit (MC10)
As MC10 answered. Under (a): ⛔ no new auth-audit action, the departure from MA11 written in the handler's header and the Task 1 entry; the
drive detail's `member_drive_detail.coordinates_viewed` line is ⛔ not duplicated. ⚠ The Tier-1 decrypts (up to three per open: words, alt text
when a photo is shown, list) each fire the KMS `decryptDek` audit hook, as the public page's uncached render does — the Dev Notes' COST line
states it; ⛔ no DEK cache is added here.

### AC5 — The app shows it beside the member's name (MC4 a-app, MC6, MC7, MC8)
`DriveFamilyMemorial` renders inside the header `YStack`, between the name `Text` and the fact-summary `YStack`: heading → photo (alt =
description, else the fallback) → paragraphs → the family list (`kinship.heading` + one line per row); ⛔ nothing at all for `null`, loading,
error or 404. Render tests in a NEW file `apps/mobile/tests/unit/drive-family-memorial-render.test.ts` (jsdom + RTL, COPYING the
`memorial-screens-render.test.ts` harness pattern — ⛔ not that file: its mocks lack `useQuery`, `Separator`, `Linking`, `canGoBack` and drop
`source.headers`; add those, extend the `Image` mock to expose `source.headers`, mock `components/drive-detail/useMemberDriveDetailQuery`,
`useMemberDriveMemorialQuery`, `lib/member-api` and `lib/session` (`getAccessToken`); the REAL `t()` in `hi` AND `en`,
[[feedback_stub_must_call_not_transcribe]]): a full memorial; words only; photo with a blank description ⇒ the fallback label; a family list of
a plural relation ⇒ the `_plural` label; `null` ⇒ the heading text absent; a memorial query error ⇒ the heading absent AND the drive facts
still render; the photo is requested ONLY when `photo !== null`; its source carries `Authorization: Bearer <token>`; one `onError` ⇒ a second
request with a refreshed token; a second `onError` ⇒ ⛔ no image and the words still shown. A source pin (comments stripped) asserts
`<DriveFamilyMemorial` sits after `detail.deceasedMemberName ?? detail.poolLetterCode` and before `accessibilityLabel={screenA11y}` in
`MemberDriveDetail.tsx`, and that the memorial query is called in `MemberDriveDetail` (⛔ not inside `DriveDetailBody`'s children only).

### AC6 — The floor test's four gaps are closed
`member-drive-detail-field-floor.test.ts` learns the member memorial wire through a SECOND map, `MEMBER_MEMORIAL_COUNTERPART`, holding the four
ids (`family_memorial_words → words`, `_photo → photo`, `_photo_alt_text → photo.altText`, `_kinship → kinship`); they LEAVE
`MEMBER_COUNTERPART` (whose loop at :153-163 checks every row against `MemberDriveDetailResponse`'s top-level keys and would go RED). The
`unmapped` and `stale` tests read BOTH maps. The nested check reaches `MemberDriveMemorialResponse.shape.familyMemorial.unwrap().shape`
(zod `^3.23` — `.shape.familyMemorial` is a `ZodNullable` with ⛔ no `.shape`) and, for the alt text,
`….shape.photo.unwrap().shape.altText`; plus `expect(MemberDriveMemorialResponse.shape.familyMemorial.unwrap()).toBe(PublicSahyogVivranFamilyMemorial)`
(schema identity — kept in step by construction). `declaredGaps` 7 → 3 (the three appeal ids only); the 11b.5a "all FOUR ids are declared
GAPS" test (:293-303) is REPLACED by one asserting all four have a non-empty counterpart in the second map; the comments at :76-80, :93-96 and
:273-274 are rewritten to cite `-432` R1 A (⛔ never delete history — keep a dated line saying the gaps were closed by row 11b-5c). The rewritten
comments state that `MEMBER_MEMORIAL_COUNTERPART` proves the member WIRE carries the four fields, ⛔ not that every memorial the public page
shows reaches members: v1–v3 memorials are public-only by `-432` R1 A (*"memorials sent earlier … never appear in the app"*) — a RULED limit,
named here, ⛔ not a gap.

### AC7 — The matrix says where the memorial appears
The four rows' `scope` text names the members' app drive screen under `-428` item 1 (the rider) and `-432` R1 A, **v4+ only**, and the same
publication switch (MC5): the words row's *"⛔ not the member app's drive detail"* is replaced (a dated parenthetical keeps the old reading's
history), and the kinship row's *"(until row 11b-5c adds the members' app surface …)"* becomes present tense. The words row's `description`
*"(the permission names ONE place)"* and the photo row's `description` (public route only) are amended the same way, dated. ⛔ No new surface,
⛔ no new `RULED_TIER1_PUBLIC_EXCEPTIONS` entry, ⛔ no `renders` change — the matrix and the a11y job are the public WEB site's; this is a native
screen (AC11 records why 11b.8's `renders: true` instruction does ⛔ not apply). ⚠ The words row's take-down line reads *"no trace on the public page and none in what the app is told; a photo the phone has ALREADY drawn may stay in its image cache — a recorded cost"* (code review 2026-12-20, `-617` note 15 (d)) — ⛔ never *"no trace on either"*. The matrix parser test and `pnpm pii:check` stay green.

### AC8 — Purpose limitation, mechanically (MC9)
`kinship-purpose-pin.test.ts` `ALLOWED` gains `apps/mobile/components/drive-detail/DriveFamilyMemorial.tsx` by exact path and ⛔ nothing else;
its reader list names the member surface. The pin is green on the committed tree; a mutation that writes `memorialKinshipLabelKey` into
`MemberDriveDetail.tsx` is proven RED, then reverted ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### AC9 — The v4 flag is exhaustive and fail-closed (MC2)
Unit legs (`packages/domain/tests/memorial/`): every registry entry declares `namesMembersApp` (a REQUIRED interface field — a missing one
fails typecheck; domain `tests/**` are in tsc); for EVERY entry, `expect(/\bmembers in the app\b/.test(entry.en)).toBe(entry.namesMembersApp)` AND `expect(/ऐप/.test(entry.hi)).toBe(entry.namesMembersApp)`
(two expects — ⛔ never a chained `===`, which JS reads as `(a === b) === c`)
(⚠ ① is ⛔ not stored separately — the test reads the whole `en`/`hi` strings; a bare `/app/` would hit "approval"; precedent
`expect(v.namesWhatsapp).toBe(id !== v1)`, `apps/api/tests/unit/claim-contact-copy.test.ts:57-61`) — so a v5 cannot set one without the other;
an unknown / non-string id ⇒ `false`. Adding the field breaks ⛔ no existing test (registry tests hash `en`/`hi` only).

### AC10 — Gates
- `memorial-source-pins.test.ts` gains a NEW `it` reading `apps/mobile/components/drive-detail/useMemberDriveMemorialQuery.ts`: `stripComments(src).split('useQuery<').slice(1)` length 1 (the existing test's form, `:38-44`), `gcTime: 0` AND `staleTime: 0`.
- `family13-11b-scan.test.ts` is green with the new file scanned, plus a NEW per-file non-vacuity assertion that the walker sees ≥ 1 labelled element in `DriveFamilyMemorial.tsx` (the `Image` — H2 / H3 / Paragraph carry no label).
- `packages/contracts/tests/member-drive-detail.test.ts`'s drive-detail scan (slice / mask / `••` / `XXXX`) is green over the new files.
- `microcopy.yaml` `scope.code_globs` gains `apps/mobile/components/drive-detail/DriveFamilyMemorial.tsx` and `useMemberDriveMemorialQuery.ts` by name (the 11b.4 AC14 posture — vocabulary, tone and colour-literal rules); `pnpm microcopy:test` green — ⚠ including the comments Task 2 writes in `authorisation-copy.ts` (scanned: ⛔ no `report` / `receipt` / `invoice` / `passbook`, and none of the six tone regexes may match).
- Both new paths in `emit-openapi.ts` (the photo path documented by hand like the public one, `emit-openapi.ts:5469-5487`: binary 200 / 400 / 401 / "empty body" 404 (/ 429 under MC4 (a-rate)); the read path's 200 / 400 / 401 / 404 / 500) and `openapi/v1.yaml` regenerated (`pnpm --filter @twt/contracts contracts:emit-openapi`) and committed WITH the schema (⚠ yaml anchors renumber — review the diff with anchors resolved, [[project_openapi_yaml_anchor_renumbering]]).
- `memorial-gates.spec.ts`'s switch-off leg asserts the two new answers (read ⇒ `200 {"familyMemorial":null,"photoVersion":null}`; photo ⇒ empty 404) — ⚠ as the dark SHAPES only (code review 2026-12-20: that world holds no memorial, so the leg cannot prove the switch); the switch is proven by AC1 (xi), whose mutant (both `memorialAuthorshipEnabled` lines removed) is RED while the gates leg stays green.
- The existing public memorial specs (`sahyog-vivran-memorial.spec.ts`, `sahyog-vivran-memorial-photo.spec.ts`, `memorial-public-read.test.ts`) pass UNCHANGED (MC3's refactor is behaviour-preserving).

### AC11 — Nothing goes live; the records say exactly what moved
`MEMORIAL_AUTHORSHIP_ENABLED` stays off. At LANDING only (⛔ never ahead of the evidence — [[feedback_record_unattested_no_backfill]]):
- Row 41 (r)'s `11b-5c` leg is annotated MET, with (r)'s other limbs re-checked: `-426`/`-428` recorded ✅, 11b-5b `done` ✅, R1–R3 answered ✅ ⇒ (r) as a whole MET only if all four are.
- Rows 73 (f) and 74 (j) stay ⏳ OPEN for this surface, with a dated line naming the routes and `DriveFamilyMemorial.tsx`, and naming the legs that APPLY to a native RN screen: Row 74 (d) the family-13 scan, (e) TalkBack in Hindi, (g) VoiceOver, (h) ≥ 1 visually-impaired or low-vision member-class participant (it is a member surface), (l) equivalence on a device; Row 73 (c) the participant sessions — the author decides (the `-616` item 2 precedent) whether S1–S6 gain a scenario for this screen, and says which. Row 73 (a) (the harness) and (b) (*"in Chrome, on a throttled cellular network"*) are WEB legs and do ⛔ not apply as written to a native screen — the line says so and why. The same line records that 11b.8's *"add the route to the matrix with `renders: true`"* (the row comment and Row 41) does ⛔ not apply — the Playwright harness, axe, keyboard and NVDA legs are the public web site's — and why.
- `deferred-work.md`'s 11b-5b-landing item ("Row `11b-5c` must apply the kinship removals …") is marked DISCHARGED, ⛔ never deleted; RD9 (11b.5a) — 11b-5c's half — is re-read and dispositioned (touched or ⛔ not, said which).

### AC12 — Done means a clean gate on the committed tree
`pnpm turbo run typecheck lint test` + `pnpm microcopy:test` + `pnpm turbo run contracts:check-openapi-determinism` + `pnpm pii:check` +
`pnpm friction:check` green (a "Story 11b.5c disposition" block in `friction-budget.md` — the story changes `apps/mobile/` and `apps/public/`);
the live-DB legs run (`ci:local` or the integration job); the emulator pass run by the dev ([[feedback_run_emulator_pass_without_asking]])
with the switch on and a seeded v4 memorial (screenshots in the evidence); the TalkBack leg is non-blocking ([[feedback_talkback_pass_non_blocking]])
and is recorded as Row 74 (e)/(j)'s, ⛔ not claimed here.

## Tasks / Subtasks

- [x] **Task 0 — Preflight** (AC0)
  - [x] 0.1 `git fetch origin`; re-diff from `e47e1242` (STOP 1); run STOPs 2–6; re-take the numbers (decision id on EVERY branch/worktree — #88 (a); ledger letter); re-run the Niyamavali grep.
  - [x] 0.2 BigDev answers MC1–MC10 + the five questions; record the answers verbatim in the Build-decisions heading (story v1.2). If MC5 (a) is chosen, STOP and write a Panel note from the routing template first; if (b) is chosen with the "`-155` confines" reading, write the Panel note too (non-blocking — (b) is built meanwhile).
- [x] **Task 1 — Governance commit, ALONE** (AC0) — ✅ Decision `2026-12-19-617`, commit `4673a9ab` (additive only, 36 lines) — the author-commit entry (`-617`?) in `.decision-log.md` (MC1–MC10 as answered; the §0 call; the Niyamavali result; Not covered: app-only removal; Consequences: the matrix scope + description rewrite, the floor-test closure, the pin entry, the MA11 departure). Commit before Task 2.
- [x] **Task 2 — The registry flag** (AC9; MC2) — `authorisation-copy.ts`: `namesMembersApp` REQUIRED on the interface and every entry + `memorialVersionNamesMembersApp`; domain unit test. ⚠ This file is scanned by the microcopy gate, comments included.
- [x] **Task 3 — The domain reads** (AC1, AC3; MC2, MC4)
  - [x] 3.1 `PublicMemorialVersion.authorisationCopyVersion` (the SHOWN link's) in `readPublicMemorial`.
  - [x] 3.2 `readMembersAppMemorial(db, {pariwarId, driveToken})`: token → pool under `pariwar_id` + `MEMBER_DRIVE_DETAIL_VISIBLE_POOL_STATES` (imported) → returns **`null` when the drive is ⛔ not visible** (⇒ the 404), else **`{ poolId, version: PublicMemorialVersion | null }`** where `version` is `readPublicMemorial`'s result, set to `null` unless `memorialVersionNamesMembersApp(version.authorisationCopyVersion)` (⇒ `200 null`). ⚠ The words' anonymized case is caught only AFTER decrypt (the sentinel, MC3) — ⛔ not here.
  - [x] 3.3 `readMembersAppMemorialPhotoTarget(db, pariwarId, driveToken)` — `readPublicMemorialPhotoTarget`'s shape with the member tuple + the flag + the anonymized check (`members.state`).
  - [x] 3.4 Domain live-DB legs (`packages/domain/tests/integration/memorial/members-app-read.spec.ts`, `describe.skipIf(!hasDatabase)`, `setupLiveDb()`): the visibility predicate (another Pariwar, `spawned`), the flag on the SHOWN version (incl. the Trust-withdraw fallback to a v3), the photo target's anonymized check (template `takedown.spec.ts:392-400`). Copy a file-local seeder with a `copyVersion` option (`takedown.spec.ts:51-110` hard-codes v3 at :80; `packages/domain/tests/integration/memorial/kinship-removal.spec.ts:42-95` hard-codes v4 at :62 and has the `'T'` Trust-withdraw code).
- [x] **Task 4 — The contract + client** (AC1, AC10; MC1, MC7) — `packages/contracts/src/memorial/members-app.ts`: `MemberDriveMemorialParams` (`driveToken: z.string().min(1).max(200)`, `.strict()` — the drive-detail shape; ⛔ no NUL regex, the handler guards it) and `MemberDriveMemorialResponse` (reusing `PublicSahyogVivranFamilyMemorial`; the header names the shared-schema coupling and 8-17 AC8's mobile-first order); export from the memorial barrel; ⭐ AMENDED (`-617` notes 11 + 15) `photoVersion` on the response, `MEMBER_DRIVE_MEMORIAL_PHOTO_VERSION_PATTERN` and `MemberDriveMemorialPhotoQuery` (`.strict()`, optional `v` — an ABSENT one is the route's empty 404, a malformed one a 400); contract test (`.strict()`, ⛔ no `inPhoto`, schema identity with the public one); api-client `memberDriveMemorial(driveToken)` (`'GET'` as the 5th arg); `emit-openapi.ts` registration of both paths; regenerate and commit `openapi/v1.yaml`.
- [x] **Task 5 — The API** (AC1–AC4; MC1, MC3, MC4, MC5, MC10)
  - [x] 5.1 MC3 split in `public-pages/memorial-public-read.ts` (`composeFamilyMemorial` with the `surface` label; the `'family memorial decrypt failed'` substring kept); the public specs green UNCHANGED.
  - [x] 5.2 `memorial/members-app.ts`: the read handler (`openScopeTx` like the drive detail; the memorial switch ⇒ `{familyMemorial: null}`; the `\u0000` guard ⇒ `memorialNotFound()` BEFORE any DB read; `readMembersAppMemorial` `null` ⇒ `memorialNotFound()`; the publication switch (MC5) ⇒ `null`; `composeFamilyMemorial` with `withKmsOutageClassification(deps.encryption)`, `surface: 'members-app'`; an outage propagates ⇒ `500`); the photo handler (switch ⇒ empty 404; NUL ⇒ empty 404; publication switch; the narrow read wrapped so every throw is the empty 404; variant; headers; MC4 (a-rate) limit). The `members-app.ts` header states the MA11 departure (MC10 (a)) and the KMS-line cost (AC4). Both routes registered INSIDE `registerMemorialRoutes` with `preHandler: [memberSession]`. ⭐ AMENDED (`-617` note 15): the photo handler recomputes the marker (`photoVersionOf(target.submissionId, target.objectKey)`; the domain target also returns `submissionId`) and answers the empty 404 for an absent or stale `?v=`, BEFORE any storage read.
  - [x] 5.3 Live-DB spec `apps/api/tests/integration/memorial/members-app.spec.ts` — AC1 (i)–(xi), AC2, AC3, the public read/route as the CONTROL in the same test. Helpers (all named — most are FILE-LOCAL and must be copied): `seedMemorialWorld` (:64, its own Pariwar per world), `memberToken` (:31), `memberInject` (:35), `send` / `sendFields`, `createReviewHarness` (:432) from `memorial/_fixture.ts`; decide via `h.staff(pariwarId,'trustee_panel')` + `POST …/memorial-reviews/:id/decision` (`kinship.spec.ts:79-82`); `tokenOf` / `sendVersion` / `decide` / `takeDown` (`public-pages/sahyog-vivran-memorial.spec.ts:83-140`); the helpline kinship removal with `helpline_operator` + `MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT` (`apps/api/tests/integration/memorial-takedown/kinship-removal.spec.ts:76-93`); the Trust withdraw-approval (`memorial-takedown/kinship-removal.spec.ts:119-123`); the bad envelope (`kinship.spec.ts:52-56`); the `inPhoto` list (`kinship.spec.ts:37-48`); the v3 rewrite (`kinship.spec.ts:252`); `setPoolState` (`sahyog-vivran-memorial-photo.spec.ts:117-131`); the ICC photo (:175-188); anonymize (`sahyog-vivran-memorial.spec.ts:278-292`); the publication switch (`packages/domain/src/member/directory-publication.ts`, default `true` at :79). Add the routes to `memorial-gates.spec.ts`'s switch-off leg.
- [x] **Task 6 — The app** (AC5; MC4 a-app, MC6, MC7, MC8)
  - [x] 6.1 Export the API base from `lib/member-api.ts`; `useMemberDriveMemorialQuery.ts` (`useQuery<…>(` form); call it at the top of `MemberDriveDetail` and pass `data` down; `DriveFamilyMemorial.tsx` (photo with the bearer header, re-keyed retry once per mount, then ⛔ no photo; bare `accessible`; paragraphs; list); mount it between the name `Text` and the fact-summary `YStack`.
  - [x] 6.2 The NEW render test file and the placement source pin; extend `memorial-source-pins.test.ts` and `family13-11b-scan.test.ts` (non-vacuity); add the two files to `microcopy.yaml` `code_globs`.
- [x] **Task 7 — Floor test, matrix, pin** (AC6, AC7, AC8) — the floor test's second map (7 → 3); the four matrix scope texts + two descriptions; `ALLOWED` + the reader list; the RED mutation for the pin, reverted.
- [x] **Task 8 — Gates + device** (AC10, AC12) — full gate incl. determinism, `pii:check`, `friction:check`; live-DB legs; the emulator pass with the switch on (seed a v4 memorial with an ICC photo, two paragraphs and a plural family row; Hindi AND English; screenshots; ⭐ a VERSION-REPLACEMENT check — approve a newer version with ANOTHER photo (and then a Trust withdraw-approval back to the first) and screenshot which photo the drive screen draws: the address carries `?v=<photoVersion>` (`-617` note 11), so the photo must change with the version. ⚠ A take-down check shows nothing: once the read stops returning a photo the app never asks for it); record the TalkBack leg as Row 74's.
- [x] **Task 9 — Records** (AC11, AC12) — story file, sprint row comment, ledger entry; the `friction-budget.md` "Story 11b.5c disposition" block (re-derive the ground); a line to the Row 41 (s) and tone reviewers that `family_memorial.heading` and `.photo_alt_fallback` now also appear in the app beside the dead member's name; the landing-time annotations (Row 41 (r), Rows 73 (f)/74 (j), `deferred-work.md`) are written AT LANDING, ⛔ never before.

### Review Findings

Code review 2026-12-20 (`bmad-code-review 11b.5c`; code paths only — 30 files, +2,424 / −38, 3,052 diff lines; HEAD `558fb68d`, merge-base `e47e1242`; three layers in parallel, read-only: Blind Hunter, Edge Case Hunter, Acceptance Auditor with the load-bearing-invariant lens). Result: **0 AC violations that make the build wrong; 1 decision, 2 patches, 0 new deferrals, 13 dismissed.** Panel gate (template §0) applied to the one decision: it is the AUTHOR's (an engineering rule on a route + a dated note on an author-commit), ⛔ not the Panel's.

- [x] [Review][Patch] ⭐ APPLIED 2026-12-20 (code `120bb7d2`, records `3734c3357`) — DECIDED 2026-12-20 — BigDev chose **option 1 / A (fail closed)**; the options text below is kept as the record. **The photo route ignores `?v=`, so the version marker can be poisoned by a read-then-photo race — and the 400 the route answers for a malformed `?v=` (plus its `MemberDriveMemorialPhotoQuery` contract) was never recorded in `-617`.** (blind + edge + auditor) The app reads the memorial (version A, marker `mA`), the Trust approves B before the photo request lands, the route serves B's bytes at `…?v=mA` (it ignores `v`; `memorial/members-app.ts` `memorialPhoto`, pinned by `members-app.spec.ts` `?v=0000000000000000` ⇒ 200), and Android caches them under that address. A later Trust withdraw-approval of B (`-575` Q2 A) makes A shown again with marker `mA` ⇒ the app draws B's photo — the one the Trust took back — beside A's words: the exact failure note 11's marker exists to prevent. Needs two rare events (a version change inside the gap, then a withdraw-approval), so LOW likelihood; the consequence if both happen is a withdrawn photo on a member's phone. SEPARATELY (record gap, auditor): `-617` item 4 says *"⛔ no / invalid bearer ⇒ `401`, … every other refusal one empty 404"* and note 11 says *"the photo route ignores it"*; the route declares `querystring: MemberDriveMemorialPhotoQuery` (`.strict()`, optional 16-hex `v`), Fastify validates it BEFORE `memberSession`, so a malformed/extra query answers `400` (bearer-less too, and before the rate-limit hook) — recorded only in this story's MC4 text ("CORRECTED 2026-12-20"), ⛔ not in the ratified entry; the Mints list does not name the Query contract or the pattern constant; AC1 / AC2 / Trap 4 still say `200 {familyMemorial: null}` where the wire body is `{"familyMemorial":null,"photoVersion":null}`; Tasks 4 / 5.2 do not name `photoVersion`, `?v=` or the Query schema. Options — **A (recommended): fail closed.** The photo route recomputes the marker from the shown version's submission id + object key (no decrypt, the same `photoVersionOf`) and answers the empty 404 when `v` is absent or ≠ it; dated note 15 on `-617` supersedes note 11's *"the photo route ignores it"* and records the Query contract, the 400-before-401 order (a bearer-less malformed query is 400 — it names nothing about any drive), the Mints; story AC / Task text propagated. Cost: a domain change (the photo target must also return the submission id), 2–3 new legs + a mutant, a dated note; a stale marker in the race window now shows no photo that open (words and list stay; the next open is right) instead of a possibly-wrong one. **B: accept and record.** Keep ignoring `v`; note 15 records the Query contract, the 400 order AND the race as an accepted cost (the window is the gap between two requests); no code. Cost: a withdrawn photo can be redrawn on the two-rare-events path, and it is now a recorded decision rather than an accident.
- [x] [Review][Patch] APPLIED 2026-12-20 (code `120bb7d2`, records `3734c3357`) — The `memorial-gates.spec.ts` leg for the two new routes cannot fail on the memorial switch [`apps/api/tests/integration/memorial/memorial-gates.spec.ts:51-63`] — it seeds a world on the switch-OFF app, where no memorial can exist, so `{"familyMemorial":null,"photoVersion":null}` and the empty 404 are what a switch-ON app answers for a drive with no memorial too; deleting the memorial-switch lines in `members-app.ts` leaves it green. The real coverage is AC1 (xi) (`members-app.spec.ts`, after a 200 control, via the second switch-off app) — and the story lists the switch-order check as "⛔ Not mutated". Fix: run the mutant (remove the two `memorialAuthorshipEnabled` lines) against (xi), record it RED, restore; and reword the gates leg to say what it proves (the routes exist and a bearer-less read is 401 when dark), ⛔ not that the switch is what produced the `null`. `-617` AC10 *"asserts the two new answers"* is met by (xi), say so.
- [x] [Review][Patch] APPLIED 2026-12-20 (code `120bb7d2`, records `3734c3357`) — The matrix says a take-down *"leaves ⛔ no trace on either"* — false for the app's image cache [`packages/contracts/public-pages/public-vs-private-matrix.yaml` (the `family_memorial` `scope`, edited in this diff); `apps/mobile/components/drive-detail/DriveFamilyMemorial.tsx` header] — the component header (and Dev Notes) record that the on-device image cache keeps the photo's bytes after sign-out / take-down, at the same marker address (up to `max-age=300` where headers are honoured, longer where the pipeline caches by address). `-393` M1's *"no trace"* was ruled for the public page; this diff's *"on either"* extends it to the app, against the code's own recorded cost. Fix: reword to *"leaves ⛔ no trace on the public page or in the app's response (`-393` M1); ⚠ a photo the member's phone already drew may stay in the phone's image cache until the system clears it — a recorded cost (11b.5c)"*; ⛔ no code (RN has no cache-evict call on Android for the default `Image`); name it in the AC7 text. If BigDev reads the cache residue as something the Trust owes the nominee, that is a separate Panel question — ⛔ raised here, not decided.

Dismissed (13, ⛔ written as bullets; kept so a later review does not re-find them): the memorial READ has no rate limit (RULED — `-617` item 4 (a-rate) / `-184`; the 11-reads leg pins it; the cost is AC4's); the photo route serves a photo the read dropped for a bad envelope (by design — decrypt-free, parity with the public photo route; the app asks only when the read returned a photo; the caller is a Pariwar member who can see the Trust-approved photo anyway); a removed / terminated member still signed in reads it (`-617` note 13, the drive detail's own posture); the 429 retry doubling (one retry per mount, 10 a minute across drives; a second failure renders no photo — designed, words stay); a timing difference between hidden cases (theoretical, the content is a Pariwar's own); a bad stored memorial logs on every open (the public page logs per render too; a corrupt envelope SHOULD alert); the dead `catch` around `Promise.allSettled` (harmless, keeps the original's shape); the field-floor test proves contract shape, not reach (the comment says so; the render legs prove reach); a failed photo collapsing the box (`-617` MC6 / component header: reserved until there will be no photo); a `null` bearer is not retried (a signed-out state, by design); old app builds failing on a grown strict schema (documented ship-app-first ordering; ⛔ nothing is live); Hindi headings clipped at font 2.0 (already recorded — `11b.5c-DEV-D1` in `deferred-work.md`, trigger Row 74 (j)); the story's "session first" claim vs the 400 (folded into the decision above).

**Round 2 — over the patch diff** (`558fb68d..3734c3357`, 301 diff lines of code; same three layers, read-only; 2026-12-20): **0 decisions, 5 patches (all APPLIED, ⛔ not yet committed), 1 deferral, 13 dismissed.** The three round-1 patches were faithful and narrow (Auditor: no widening, no contradiction of `-617` items 1/4/5 or notes 11–14). What round 2 caught was in round 1's TEST HELPER and TEXT:

- [x] [Review][Patch] **REAL GAP — the new default `?v=` in the `memberPhoto` helper made four 404 legs unable to fail on the rule they name** [`apps/api/tests/integration/memorial/members-app.spec.ts` `currentMarker` / `memberPhoto`] (blind + edge + auditor). With no marker ever read for a world, the helper sent none, so the route's own missing-marker 404 masked the rule — the left-out photo leg, the `pending` (no shown version) leg, the `wordsOnly` leg and the switch-off leg. FIXED: the helper now sends, in order, the marker the read returns now, the last one seen, else the marker the route would compute for the world's newest photo-bearing version (from the database), else a well-formed dummy where no photo exists at all; the switch-off leg's 404 line is dropped (that world holds no memorial — AC1 (xi) is the switch's proof). Proven RED this round: a members-target mutant that ignores the Trust's left-out ⇒ the left-out leg RED; a mutant that falls back to the HEAD when nothing is shown ⇒ the API-2 `pending` leg RED; both restored, domain rebuilt, 23 / 23 green.
- [x] [Review][Patch] **Spec propagation was incomplete** (auditor) — bare `200 {familyMemorial: null}` still stood in the MC1 table, MC5, AC1, AC2, Task 5.2, Trap 4, and Tasks 4 / 5.2 did not name `photoVersion`, `?v=`, the Query schema or the marker check. FIXED by ONE shape note at the head of AC1 (the bare form means the full `{"familyMemorial":null,"photoVersion":null}` body; "ignores `v`" is superseded by note 15) plus the Task 4 and Task 5.2 additions.
- [x] [Review][Patch] **The "a bearer-less malformed query is 400, not 401" claim (note 15 (b), the handler header, the contract, the OpenAPI text) had no leg** (auditor). ADDED beside the 401 leg: `memberPhoto(w, t, null, …, '?v=not-hex')` ⇒ 400.
- [x] [Review][Patch] The round-1 findings were labelled "APPLIED (not committed)" after they were committed (`120bb7d2`, `3734c3357`) — relabelled.
- [x] [Review][Patch] The matrix's *"(`-393` M1)"* trailing cite read as if the Panel ruled the app half too — now *"(`-393` M1 — ruled for the public page; the app half is this story's reading)"*.
- [x] [Review][Defer] **A stale-marker 404 makes the app retry the SAME address once and then drop the photo for that open** [`apps/mobile/components/drive-detail/DriveFamilyMemorial.tsx` `handleError`] (edge + blind). The retry re-reads the token and re-keys the `Image` but re-sends the same `?v=`, so a version change between the read and the image request costs two guaranteed 404s (against the 10 / minute limit) and the photo stays absent until the screen is reopened (the memorial query has `staleTime: 0`, `gcTime: 0`, so a remount re-reads). The words and the family list stay. This is the cost note 15 (a) states — *"no photo for that open … the next read carries the new marker"* — so it is NOT a defect of the patch, but the app could do better: on the second failure, refetch the memorial query so a new marker re-keys the component. Deferred — deferral reason: the window is the gap between two requests plus a Trust approval, the outcome is an absent photo (never a wrong one), and the fix is an app change with its own render leg and an emulator re-pass; **trigger:** the Row 74 device legs, or the first report of a photo missing after an approval. Written to `deferred-work.md` as `11b.5c-CR2-D1`.

Round-2 dismissed (13, kept so a later review does not re-find them): `v` declared optional in the contract while the route needs it (deliberate — note 15 (b): an absent `v` is the route's 404, not a shape 400; the OpenAPI text says so); no log line for a marker refusal (a normal refusal, like every other non-fault refusal on these routes); the 400 path skips the rate limit and the session (Fastify validates before `preHandler`; recorded in note 15 (b), reveals nothing about any drive); an empty `?v=` is a 400 while an absent one is a 404 (the same recorded departure); the marker is an unkeyed hash (its inputs are unguessable ids; it names nothing); the marker function lives in the API while its inputs come from two domain reads (kept in step by the race leg's 200 control; a domain move is a refactor, ⛔ no consumer yet); the "race" leg is sequential (the invariant is stateless — the route serves exactly the key the marker verified); the helper's extra memorial read disturbing other legs (checked: no leg counts reads, KMS calls or audit lines through `memberPhoto`; the outage and fault spies are `Once` on other calls); the gates leg proving little (decided in round 1); "no server-side remedy" for the phone's image cache stated as a fact (it is — RN's `Image` has no evict call and the pipeline ignores the headers; note 15 (d) leaves the Panel question unasked); the check running after the DB reads (cheap, rate-limited); a long doc-comment line (hand-formatted, ⛔ not enforced); the Edge Hunter's clean traces (marker inputs agree for one shown version in every case it walked: left out, erased, bad kinship envelope).

Checklist lens (load-bearing invariants, touched families only): 2 Concurrency — the one gap is the decision above; 3 Tenant / actor — covered by test; 6 Projection — covered by construction and test; 8 Audit — covered by construction (the MA11 departure is named); 9 Deliberate vs oversight — covered; 10 Closure honesty — covered, with the matrix wording patch; 11 Policy meaning — covered; 12 Cross-member ownership — covered by test; 13 Semantic accessibility — (a) covered by test + mutation, (d) not constructible from source (TalkBack is Row 74's, `-568`).

## Dev Notes

### Traps
1. **The version shown ≠ the head** (11b.5b Trap 2). The v4 check reads the SHOWN submission's copy version — ⛔ never the head's, ⛔ never "the newest v4 approval". A v3 shown + a v4 head under review ⇒ nothing in the app. ⚠ The shown version can also move BACK: a Trust withdraw-approval of the shown v4 falls back to an older un-withdrawn approval (`latestApprovedIndex`, `status.ts:126-132`; `-575` Q2 A) — if that one is v1–v3, the app shows nothing while the public page shows it (AC1 (x)).
2. **⛔ Never hand a member the STORED photo.** Ingest keeps the ICC APP2 (with its description and date tags) and the Adobe APP14 (`-400` item 3; it strips the other APPn, COM and PNG text). Only `memorialPhotoVariant` output leaves the server toward a non-family viewer — and a test of that must start from a photo that HAS a profile (AC3).
3. **The drive-detail contract is `.strict()`** — add nothing to `MemberDriveDetailResponse` (MC1). The floor test must learn the second schema instead.
4. **Two uniform answers, ⛔ never more.** The read route's `404 memorial.not_found` = "this drive is ⛔ not visible to you" (NUL, unknown token, `spawned`, another Pariwar, a pool whose claim row does ⛔ not exist — the INNER join) — exactly the drive detail's own 404 set, so it reveals nothing new. Its `200 {familyMemorial: null}` must be byte-identical across no memorial, v1–v3 shown, the publication switch off, the memorial switch off, take-down, anonymized, a bad envelope and nothing left to show — a member must ⛔ never tell those apart. The app renders the 404, the `null`, loading and errors all as nothing.
4a. **The NUL guard is in the HANDLER** (`member-pool/handlers.ts:748`), ⛔ not the schema or the domain read — both new handlers copy it before any DB read, or `%00` is a 500 (Postgres `22021`). ⛔ Never a tighter param regex (a 400 is an oracle).
4b. **A KMS outage is a 500, and only if classified.** Wrap `deps.encryption` with `withKmsOutageClassification` before `composeFamilyMemorial`; the raw client lets the compose half swallow an outage as `null`.
5. **The purpose pin fires on NAMES in the RAW file text — comments included (it strips ⛔ none).** Write the new identifiers exactly as MC9 lists them; a comment in `MemberDriveDetail.tsx` that spells `memorialKinshipLabelKey` is RED.
6. **`call` defaults to POST** — pass `'GET'` as the 5th arg (the `memberDriveDetail` precedent).
7. **`gcTime: 0` everywhere the memorial is held** — the query cache is persisted to MMKV.
8. **An image request does ⛔ not go through api-client** — the bearer must be fetched with `getAccessToken()` before rendering the `Image` (async; render the photo only once the token is in state) and refreshed on the one retry, which RE-KEYS the `Image` (the URI never changes — `MemorialKeptPhoto`'s `photoUrl !== failedUrl` would hide it for good). ⛔ Never log the header.
9. **`MemberDriveDetail.tsx` is 776 lines with its own memo/`useT()` traps** ([[project_uset_fresh_closure_memo_trap]]) — keep the memorial's render in its own component; only the query CALL sits at the top of `MemberDriveDetail` (so it starts with the detail — MC7), and its `data` is passed down.
9a. **The header `YStack` contains the fact summary.** "After the header" is after the facts; "inside the `accessible` fact block" folds the photo and words into one spoken label. The section goes between the name `Text` and that block — nowhere else (MC6).
9b. **`Image` is ⛔ not accessible by default to the a11y walker** — write `accessible` bare on the photo, or `family13-11b-scan` is RED.
10. **A Hindi relation label for a plural** — `memorialKinshipLabelKey(relation, names.length)`; the server's `names` is already grouped (one row per relation).
11. **RD19 (an RTL first name reverses a row, re-owned as `11b.8-D7`)** applies here as on the preview — the names arrive isolated per name; ⛔ do not re-isolate them, ⛔ nor join them differently from the preview.

### Architecture compliance
Member routes are bearer-session API calls (⛔ no browser member surface — [[project_no_browser_member_token_surface]] is unaffected: this is
the RN app). Every read runs as `twt_app` under `openScopeTx`. Contracts import ⛔ no `@twt/domain` ([[project_contracts_domain_bundle_boundary]]).
`architecture.md` has ⛔ no 11b-5c section; Row 41 (t)'s amendment (`:1839-1846`, minors) is ⛔ not this story's.

### Library / framework
No new dependency. Expo ~55, RN 0.83.6, Tamagui ^2.1, TanStack Query ^5.101, zod ^3.23, `sharp` (already in `apps/api`). RN `Image`
`source.headers` is documented ("An object representing the HTTP headers to send along with the request for a remote image").

### File structure (NEW / UPDATE — verify each path at Task 0.1)
NEW: `packages/contracts/src/memorial/members-app.ts` · `apps/api/src/modules/memorial/members-app.ts` ·
`apps/api/tests/integration/memorial/members-app.spec.ts` · `apps/mobile/components/drive-detail/{DriveFamilyMemorial.tsx,useMemberDriveMemorialQuery.ts}` ·
`apps/mobile/tests/unit/drive-family-memorial-render.test.ts` · `packages/domain/tests/memorial/` (the flag) ·
`packages/domain/tests/integration/memorial/members-app-read.spec.ts`.
UPDATE: `packages/domain/src/memorial/{authorisation-copy.ts,public-read.ts}` · `packages/contracts/src/memorial/index.ts` ·
`packages/api-client/src/index.ts` · `packages/contracts/scripts/emit-openapi.ts` · `apps/api/src/modules/public-pages/memorial-public-read.ts` ·
`apps/api/src/modules/memorial/routes.ts` · `apps/mobile/components/drive-detail/MemberDriveDetail.tsx` ·
`apps/public/tests/member-drive-detail-field-floor.test.ts` · `packages/contracts/public-pages/public-vs-private-matrix.yaml` ·
`packages/domain/tests/memorial/kinship-purpose-pin.test.ts` · `apps/mobile/tests/unit/memorial-source-pins.test.ts` ·
`apps/mobile/tests/unit/family13-11b-scan.test.ts` · `apps/mobile/lib/member-api.ts` (export the base) · `microcopy.yaml` (`code_globs`) ·
`openapi/v1.yaml` (regenerated) · `friction-budget.md` (the disposition) · `apps/api/tests/integration/memorial/memorial-gates.spec.ts`.
⛔ NOT touched: `apps/public/**` source, `MemberDriveDetailResponse`, `member-pool/**`, any migration.

### Testing standards
Mobile: vitest; ⛔ no RN mount harness — jsdom + RTL with RN/tamagui/mmkv mocked, COPYING the `memorial-screens-render.test.ts` pattern into
a new file (AC5 lists the mocks it lacks), real catalogs. API: live-DB specs `describe.skipIf(!hasDatabase)`, `createTestApp()`, a member bearer
via `memberToken(t, randomUUID(), w.pariwarId)` (`memorial/_fixture.ts:31` — the guard does ⛔ no DB lookup), fixtures through the real Send +
review EXCEPT the v1–v3 copy version, which is rewritten afterwards through the service pool (AC1); helpers named in Task 5.3 (most are
file-local — copy them); every visibility / refusal leg starts from a 200 control; integration concurrency 1. Name each "proven RED" only for a leg actually mutated. Read `today` from the DB where a date matters ([[project_ist_vs_utc_test_date_window]]).

### COST (footgun 18 — BUILT? / SCOPE? / COST?)
Per member open of a drive with a v4 memorial: one chain read + one removals read + up to three Tier-1 decrypts (each a KMS `decryptDek`
audit line under the deployment-wide audit advisory lock — the same per-render cost the public page pays on a cache miss, ⛔ not cached here)
+ one photo fetch with a `sharp` re-encode (`Cache-Control: private, max-age=300`; ⚠ RN's `cache` source option is iOS-only and Android's
image pipeline keeps its own disk cache by URI — hence the `?v=` marker, so a changed photo is a NEW address; ⚠ the image cache still
holds the photo's bytes on the phone after sign-out, OUTSIDE the persisted query cache's `gcTime: 0` rule — a recorded cost). `gcTime: 0`
⇒ every screen mount pays the read. ⛔ No audit line per open (MC10 (a)); the KMS lines remain.

### Previous story intelligence (11b.5b, done; 11b.5a, done; 11b.17, done)
11b.5b built `kinshipRemovedIndexes` into `readPublicMemorial` precisely so this story inherits removals for free (KR5) — ⛔ never re-derive them.
11b.5a's KL10 put bidi isolation on the SERVER and grouping in the API; the app renders rows as given. 11b.17 chose a NEW route + contract
over widening a `.strict()` one, collapsed five 404 cases on purpose and kept the NUL guard in the handler; it never applied the publication
switch (a code fact, ⛔ not a recorded decision). The memorial's mobile screens pin `gcTime: 0` everywhere.

### Git intelligence (last 5 commits on `main`)
All five are Story 11b.8's landing and review records (a11y gate + Real Data Test) — ⛔ no code this story touches, except the Row 73/74 legs
it must leave OPEN and the family-13 scan that will now include `DriveFamilyMemorial.tsx`.

### References
`-428` item 1 + rider + dated note (1) · `-432` R1 A + Consequence 1 + Not covered · `-431` KL7, KL10, KL13, KL15 · `-574` KR5 · `-575` ·
`-391` item 2, Confirm 3 · `-411` PC4 A, item 7 · `-412` §3 item 3 (superseded in part), "Amended 2026-10-28" item 5 · `-420` MV1, MV6 (b) ·
`-400` item 3 · `-615` · `-155` cl.3 · `-159` item 5 (D3) · `-160` cl.4(e) · `-184` · MA11 (`audit-sink.ts:807-822`) ·
`trustee-panel-routing-note-2026-10-31-11b5a-confirms-r1-r3.md` · `docs/launch-gate-inventory/inventory-roster.md` Rows 41 (r), 73 (f), 74 (j) ·
`11b-5a-…md` AC7, AC10, Task 1.2 (iv-b) · `11b-5b-…md` KR5, KR8, Trap 2 · `11b-17-…md` · sprint row `11b-5c-member-app-shows-the-memorial`.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 11b.5c`, 2026-12-19 → 2026-12-20.

### Debug Log References

- Live-DB runs on a FRESH throwaway Postgres `twt-11b5c-pg` (`postgres:16.16-alpine`, :5489, DB `twt_dev`, 240 migrations).
- ⚠ A token over 100 characters never matches either route (Fastify's default `maxParamLength`) — probed at 100 / 101 / 150 / 201 on the
  drive detail and the memorial route: 101+ ⇒ `404 request.not_found`. MC1's "> 200 ⇒ 400" row is unreachable (`-617` note 14;
  the drive detail's own OpenAPI `400` is the same, pre-existing — deferred `11b.5c-V2-D2`).
- ⚠ Running the memorial + take-down integration files back-to-back on one DB within 15 minutes tripped the GLOBAL OTP send cap
  (`otp_rate_buckets` `__global__`: 5 × 200 = 1000 per 15-minute bucket; 1209 seen) ⇒ 429s in `memorial-takedown/*` — a LOCAL
  artifact of repeated runs (each file passes alone; the take-down file passes after this story's spec). The buckets of the throwaway
  DB were cleared between runs. ⚠ Headroom risk for a single CI run, ⛔ observed there.
- The first no-DB gate (`turbo run typecheck lint test`) stopped at 65 / 77 on ONE 5 s timeout in `@twt/platform-adapters`
  (`identity-document-storage/adapters.test.ts`, a package this story does ⛔ not touch); it passes 8 / 8 alone. Superseded by `ci:local`.
- ⭐ **`ci:local` 44 / 44 green on the FIRST run** at `fba555e0` (2026-12-20), `DATABASE_URL` = the throwaway `twt-11b5c-pg` (:5489),
  OTP buckets cleared before the run — `integration-tests` and `a11y-axe` included.

### Completion Notes List
- Ultimate context engine analysis completed — comprehensive developer guide created (bmad-create-story, 2026-12-19, at `e47e1242`).
- **Task 0.1 (2026-12-19), all clean:** `git fetch origin` — `origin/main` still `e47e1242`. STOP 1: ⛔ no change to any listed path. STOP 2:
  the copy version is `'2026-10-31.v4-pending-hi-review'`, ⛔ no v5 entry (the one "v5" hit is the `:45` header comment), and v4's JOINED
  English carries *"and to members in the app"*. STOP 3: ⛔ no decision line added since `e47e1242`. STOP 4: `MEMORIAL_AUTHORSHIP_ENABLED` is
  set by ⛔ no deploy / env / infra file in the repo (default off, `config.ts:419`; a real environment's settings are ⛔ not visible from here).
  STOP 5: ⛔ none of the new identifiers exists. STOP 6: row `11b-6-…` is `backlog`. Numbers: highest decision id `-616` on `main`, `origin/main`,
  the 11b-8 and this branch; `-613` on the 3.14b branch (its note unruled) ⇒ `-617` taken. Niyamavali re-run: same result as the Policy
  meaning records (the Hindi terms are in `niyamavali.hi.md`; both files unchanged, sha256 `f9174635…`).
- **Task 1 (2026-12-19):** Decision `2026-12-19-617` (author-commit, MC1–MC10 as answered, the §0 call, Not covered: app-only removal) committed
  ALONE as `4673a9ab`, before any code.
- **Tasks 2–7 (2026-12-19/20), red → green:** the registry flag (AC9, 4 unit legs); the domain reads (`readMembersAppMemorial`,
  `readMembersAppMemorialPhotoTarget`, the shared `shownPhotoOfLiveDeceased`; 12 live-DB legs); the contract + client + OpenAPI; the API
  (`memorial/members-app.ts`, the MC3 split `composeFamilyMemorial`, two routes; 25 live-DB legs + the switch-off leg in
  `memorial-gates.spec.ts`); the app (`DriveFamilyMemorial.tsx`, `useMemberDriveMemorialQuery.ts`, the mount; 19 render legs + the
  placement pin); the floor test (7 → 3), the matrix, the purpose pin.
- **Second validation (2026-12-20, BigDev: *"validate 11b.5c on worktree — consolidate verifier findings"*, then *"ok apply the findings
  and carry on"*):** four read-only verifiers (API · domain/contracts · app/gates · governance) over the story AND the code; 26
  findings consolidated to 15, ⛔ none ruled-text or Panel; ALL applied:
  - (1) CRITICAL — the photo's address was constant per drive and Android caches images by address ⇒ a replaced or Trust-withdrawn photo
    could stay drawn ⇒ `photoVersion` beside `familyMemorial`, `?v=` on the address, `.strict()` query; governance FIRST: `-617` dated
    notes 11–14 committed ALONE as `6338a72f`;
  - (2) numbers re-taken (`-618` = 3.14b's ruling ⇒ next `-619`; ledger dated `2026-12-20`); Status `in-progress`;
  - (3) `-617` note 12 (the `-428` rider as MC5's strongest ground; D3 extended at the author's level; deferred `11b.5c-V2-D1` the admin
    switch copy) and note 13 (Not covered: a removed member still signed in);
  - (4) AC11's device legs corrected (Row 74 (h) added; Row 73 (a)/(b) are web legs); (5) §0 sentence, MC1/MC4 "400" rows, AC1 (xi)'s
    function name, Trap 4 (+ a claimless pool), Task 8 (a version-replacement check, ⛔ not a take-down check), COST (the image disk cache);
  - (6)–(11) test legs: the KMS outage ⇒ 500; every photo refusal incl. storage fault / missing object / `sharp` refusal / a failing
    read ⇒ the empty 404; nothing left to show (seeded around the review, which refuses it — `nothing_left`); an invalid bearer; the
    cross-Pariwar legs re-run as superuser (RLS hid the predicate); a claimless pool; the photo's Trust-withdraw fallback; the pin's exact
    path; the client's ZodError + 404; Retry refetches the memorial too; the photo box reserved while the token loads; the render test
    asserts the facts still render;
  - (12)–(14) comments (the `rate_limit.exceeded` line on a 429; three file headers; the glyph rule for quotes).
- **Proven RED by mutation (each reverted, `cmp` against a saved copy):** drop the v4 filter (3 domain + 2 API legs); bypass the
  publication switch (API (xi)); a constant photo marker (the marker leg); drop `eq(pools.pariwarId, …)` (the superuser leg); drop the
  claims join (the claimless-pool leg); drop the alt `.trim()` (2 render legs); drop the retry (1 render leg); drop the photo's bare
  `accessible` (2 family-13 legs); `memorialKinshipLabelKey` written into `MemberDriveDetail.tsx` (the purpose pin, AC8); a planted
  `receipt` in `DriveFamilyMemorial.tsx` (the microcopy gate reaches it). The purpose pin was also RED before its allow-list entry.
  ⛔ Not mutated: the switch-off order, the rate limit's per-member key, the KMS wrapper (the outage leg is green-only).

- **Task 8 — ANDROID EMULATOR PASS (2026-12-20, run by a fork; `Pixel_9`, cold boot; the dev client built from this worktree, `expo prebuild`
  + `run:android --no-bundler`, against local Metro and the REAL dev API on `twt-11b5c-pg` with `MEMORIAL_AUTHORSHIP_ENABLED=1`).** Seeded
  through the REAL Send + review by an env-guarded UNTRACKED spec (deleted afterwards): drive 1 — v4, a red ICC JPEG with a description,
  three paragraphs (the third left out), a wife and two sons; drive 2 — v4 then rewritten to v3 after its decision. The viewer signed in
  through the real mobile + OTP flow. **Bundle proof:** the served `entry.bundle` carries `drive-family-memorial` (3×) and
  `memorial-photo?v=` (1×). Screenshots `_bmad-output/research/epic-11b-validation-gates-evidence/emulator/11b5c-01…08-*.png`.

  | Leg | Result | Seen |
  |---|---|---|
  | 1 Hindi | **PASS** | name → "परिवार के शब्द" → the red photo (its accessible name = the description) → two paragraphs (the left-out one absent) → "शोकाकुल परिवार", "पत्नी: …", "पुत्र: परीक्षा-पुत्र एक, परीक्षा-पुत्र दो" → THEN the fact block and the bank section. The API log: `…/memorial-photo?v=10f76c4be0b4c6e0` 200. |
  | 2 English | **PASS** | "In the family's words", "Mourned by", "Wife:", "Sons:" (the plural); the same order. |
  | 3 Version replacement (`-617` note 11) | **PASS** | a newer version approved ⇒ the BLUE photo and the new words, a NEW request `?v=f795b74110ffb451`; a Trust withdraw-approval ⇒ the RED original again (served from the phone's cache at ITS original address — correct: that address only ever meant the red photo). Centre pixel (200,30,30) → (30,61,211) → (200,30,30). |
  | 4 v3 drive | **PASS** | the name, then straight to the facts: ⛔ no heading, words, list or photo. |
  | 5 Hindi, font 2.0 | **PARTIAL** | the paragraphs and list rows wrap, nothing clipped at the sides, the facts follow — ⚠ BUT the H2 / H3 headings are CLIPPED at the top (the ि / ो matras cut flat; whole at 1.0) — deferred `11b.5c-DEV-D1` (probably shared with the preview screen's headings). Font reset to 1.0. |
  | 6 TalkBack | **NOT RUN** | non-blocking (`-568`); recorded as Row 74 (e)/(j)'s. |

  SEEN, cosmetic (for the reviewers): the section heading renders LARGER than the dead member's name above it. Outside this story, noted
  only: the language screen said it "could not record it on your account yet" for this pending-fee member (not investigated).
  ⛔ NOT run: TalkBack, English at 2.0, iOS / VoiceOver, a cold-relaunch cache check. Cleanup: AVD font 1.0, accessibility off, emulator
  shut down; API / Metro stopped; the copied `.env` files and the seed spec removed; `git status` showed only the records files and the
  eight screenshots. The DB container keeps the pass seed (throwaway).
- **Task 9 — records (2026-12-20):** this story (Status → `review`, v1.4); the sprint row → `review` with the ledger entry `2026-12-20a`;
  `deferred-work.md` `11b.5c-DEV-D1`, `-V2-D1`, `-V2-D2`; a NOTICE row in `docs/tone-review-checklist.md` (2026-12-20) to the reviewers owed
  by the 2026-10-27 row (1) and Row 41 (s) that `family_memorial.heading` / `.photo_alt_fallback` now also appear in the app beside the dead
  member's name. ⛔ NOT written (landing-time only, AC11): Row 41 (r), Rows 73 (f) / 74 (j), the 11b-5b-landing item, RD9.

### File List

NEW: `apps/api/src/modules/memorial/members-app.ts` · `apps/api/tests/integration/memorial/members-app.spec.ts` ·
`apps/mobile/components/drive-detail/DriveFamilyMemorial.tsx` · `apps/mobile/components/drive-detail/useMemberDriveMemorialQuery.ts` ·
`apps/mobile/tests/unit/drive-family-memorial-render.test.ts` · `packages/api-client/tests/member-drive-memorial-client.test.ts` ·
`packages/contracts/src/memorial/members-app.ts` · `packages/contracts/tests/memorial-members-app.test.ts` ·
`packages/domain/tests/integration/memorial/members-app-read.spec.ts` · `packages/domain/tests/memorial/memorial-members-app-flag.test.ts`.
UPDATE: `apps/api/src/modules/memorial/routes.ts` · `apps/api/src/modules/public-pages/memorial-public-read.ts` ·
`apps/api/tests/integration/memorial/memorial-gates.spec.ts` · `apps/mobile/components/drive-detail/MemberDriveDetail.tsx` ·
`apps/mobile/lib/member-api.ts` · `apps/mobile/tests/unit/family13-11b-scan.test.ts` · `apps/mobile/tests/unit/memorial-source-pins.test.ts` ·
`apps/public/tests/member-drive-detail-field-floor.test.ts` · `friction-budget.md` · `microcopy.yaml` · `openapi/v1.yaml` ·
`packages/api-client/src/index.ts` · `packages/contracts/public-pages/public-vs-private-matrix.yaml` · `packages/contracts/scripts/emit-openapi.ts` ·
`packages/contracts/src/memorial/index.ts` · `packages/domain/src/memorial/authorisation-copy.ts` · `packages/domain/src/memorial/public-read.ts` ·
`packages/domain/src/pool/member-drive-detail.ts` (a comment) · `packages/domain/tests/memorial/kinship-purpose-pin.test.ts`.
RECORDS: `.decision-log.md` (`-617`, `4673a9ab`; dated notes 11–14, `6338a72f`) · this story file · `_bmad-output/implementation-artifacts/sprint-status.yaml` ·
`_bmad-output/implementation-artifacts/deferred-work.md` (`11b.5c-V2-D1`, `-V2-D2`, `-DEV-D1`) · `docs/tone-review-checklist.md` (the 2026-12-20 notice row) ·
`_bmad-output/research/epic-11b-validation-gates-evidence/emulator/11b5c-01…08-*.png` (8 screenshots).

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-19 | 1.0 | Created (`bmad-create-story 11b.5c`), baseline `e47e1242`, worktree `story/11b-5c-member-app-shows-the-memorial`. MC1–MC9 await BigDev at Task 0.2; ⛔ no Panel question (§0). Row backlog → ready-for-dev; ledger `2026-12-19r`. |
| 2026-12-19 | 1.1 | Validated (`bmad-create-story validate 11b.5c`, BigDev: "all"; four read-only traces at `e47e1242`). MC5 re-ranked to (b) — the publication switch keeps the app in step with the public page (`-432` R1 A); (a) now needs a Panel question; the `-160` cl.4(e) quote corrected and `-155` cl.3 / `-159` D3 added. MC10 (audit — a named departure from MA11) added; MC4 (a-rate) limit added. MC1/MC4 carry a status table: read route switch-off ⇒ `200 null`, not-visible ⇒ `404 memorial.not_found`, every hidden memorial ⇒ the same `200 null`; photo route 401 / 400 / one empty 404; KMS outage ⇒ 500 with `withKmsOutageClassification`. NUL guard in both handlers. Task 3.2 returns `null` (⇒ 404) or `{poolId, version|null}`. v1–v3 legs seeded by the service-pool column rewrite; leg (iv) needs `approved_with_omissions`; leg (x) the Trust-withdraw fallback; leg (xi) the switches; the ICC leg made non-vacuous. Placement: between the name `Text` and the fact-summary block (the header `YStack` holds both); the query called at the top of `MemberDriveDetail`; bare `accessible` on the `Image`; a re-keyed retry. Floor test via a second map + `.unwrap().shape`; matrix descriptions too; a new render-test file; source-pin, a11y non-vacuity and microcopy `code_globs` legs; `openapi/v1.yaml`, `pii:check`, `friction:check` + a friction-budget disposition in the gate. STOP 3 rewritten to a since-baseline diff (the old grep hit 38 entries); STOP 1 widened. AC11 names the device legs that apply to an RN screen. Not covered: app-only removal. Cite fixes. Then a review of this pass's own patch (1 HIGH / 5 MEDIUM / 8 LOW, all applied): MC5's §0 line no longer rests on "it only shows less" (template §0 gives narrowing to the Panel) — (b) applies `-160` cl.4(e) + `-432` R1 A as written, and if `-155` cl.3 is read as confining the switch, (b) is built and the reading goes to the Panel; `-159` marked author-committed; AC9's chained `===` split into two expects; leg (xi) given a before-flip control and a seeding route; AC6's comments name v1–v3 as a ruled limit; duplicate `kinship-removal.spec.ts` paths qualified; 429 + `max: 10` on the photo route; switch-off-after-session order stated; seeding order for (iv)/(x); OpenAPI response lists. Row stays ready-for-dev; ledger `2026-12-19s`. |
| 2026-12-19 | 1.2 | Task 0.2: BigDev answered MC1–MC10, every recommendation chosen (MC5 (b) read as applying `-160` cl.4(e) + `-432` R1 A as written ⇒ ⛔ no Panel question; MC4 (a-rate) 10/min on the photo route; MC10 (a) no audit line). Answers recorded verbatim under the Build-decisions heading. Task 0.1 (fetch, STOPs, numbers, Niyamavali re-run) and Task 1 (the author-commit entry, `-617` or next free) remain the dev's. Ledger `2026-12-19t`. |
| 2026-12-19 | 1.3 | Task 0.1 run, all STOPs clean (`origin/main` unmoved at `e47e1242`); Task 1: Decision `2026-12-19-617` committed ALONE as `4673a9ab`. Next: Task 2 (the registry flag). Ledger `2026-12-19u`. |
| 2026-12-20 | 1.4 | Dev (`bmad-dev-story 11b.5c`): Tasks 2–9 built and recorded. Second validation (`bmad-create-story validate 11b.5c` over story + code; four verifiers; 15 consolidated findings, ALL applied — the photo's `?v=` version marker (`-617` dated notes 11–14, `6338a72f`), 17 new test legs, story corrections incl. MC1/MC4's unreachable 400, AC11's device legs, Task 8's version-replacement check). Code `fba555e0`. `ci:local` 44 / 44 on the first run. Emulator pass: legs 1–4 PASS, font 2.0 PARTIAL (Hindi headings clipped — `11b.5c-DEV-D1`), TalkBack not run (`-568`). Numbers re-taken: next decision `-619`. Row in-progress → review; ledger `2026-12-20a`. |
| 2026-12-20 | 1.5 | LANDED on `main` by fast-forward (PR #407, `e47e1242a..23466be50`, `scripts/land.sh 407`); `ci.yml` on the PR tip 44 / 44 on the first attempt; `main`'s run attempt 1 RED (test: apps/mobile field-worker-people-render.test.ts, Story 13.3f - the page still showed Loading when the assertion ran; a file this branch does not touch, a diff read and not a root cause, recorded 11b.5c-CF1; 43/44), re-ran only that job: attempt 2 GREEN 44/44. Review rounds 1 and 2 recorded under Review Findings. Landing-time records (AC11) written: Row 41 (r) MET, Rows 73 (f) / 74 (j) annotated (stay OPEN), the 11b-5b-landing item discharged, RD9 dispositioned. Row review → done. Ledger `2026-12-20e`. |
