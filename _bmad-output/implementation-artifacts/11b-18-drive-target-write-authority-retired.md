---
baseline_commit: 9cf423bae
---

# Story 11b.18: Nobody sets a drive's target by hand any more `[GOVERNANCE]`

Status: done

<!--
v1.0 (2026-12-28) - CREATED by bmad-create-story 11b-18 at 9cf423bae (= origin/main, fetched), worktree
.claude/worktrees/11b-18-drive-target-write-authority-retired, branch story/11b-18-drive-target-write-authority-retired-v2.
The branch tracks origin/main: push the first time with an explicit refspec. Packages are installed in the worktree (2026-12-28).

v1.1 (2026-12-28) - DL1-DL4 ANSWERED by BigDev ("yes to all"), all as recommended: Decision 2026-12-28-702, committed alone 63cc93185.

v1.2 (2026-12-28) - VALIDATED against the code at 9cf423bae (one inline pass): 4 must-fix and 7 smaller findings, all applied (BigDev: "all").
Decision 2026-12-28-703, committed alone 16586b24b. Findings 1 and 2 (a lost answer, an offline save) were run in a throwaway page test, before and after a trial of the fix in Tasks 4.3a to 4.6 (reverted); the rest was read.

It REPLACES the draft of 2026-09-07 (99e18142a, local branch story/11b-18-drive-target-write-authority-retired, never merged). That branch is left as
it is. What changed since is in "What the September draft got wrong or missed".

NUMBERS: migration: NONE | permission key: ONE REMOVED | feature flag: NONE | ADR: NONE | roster row: NONE.
Decision ids: 2026-12-28-702, 2026-12-28-703 (re-check on any rebase).

No test suite was run. Line numbers drift: re-read the FUNCTION they name.
-->

## Story

As the **Trust**,
I want the power to type in a drive's target removed, now that the system works the target out by itself,
so that the list of permissions shows only powers that exist, and no administrator is given a form that changes nothing.

## What is wrong today

A drive's target (लक्ष्य, "Expected") is **assigned members × the pool's fixed amount**. The system calculates it for each drive. The Panel ruled this on
2026-09-07. Story 11b.13 had already shipped a form where a Pariwar Admin types in one target for the whole Pariwar.

1. **The form does nothing.** A Pariwar Admin can open `/p/<id>/drive-target`, type an amount, give a reason and save. It is stored, versioned and
   audited. No screen reads it.
2. **The permission controls nothing real.** `pariwar.manage_drive_target` is still in the catalog and still given to `pariwar_admin`.
3. **The page tells a Super Admin something false.** Under the two reveal switches it says *"no page displays this target yet, in any state of these
   switches"*. Three screens do: the public drive list, the app's drive list and the app's drive page. Recorded 2026-09-13; its trigger is the next
   story that edits this folder, which is this one.

**The other half of the page is live and stays.** Only a Super Admin may switch the target on for members or for the public
(`pariwar.manage_drive_target_visibility`). This story removes the *setting* half only.

**Source:** `2026-09-07-204` cl.10; Epic 11b retrospective, action **AI-11b-10**. **Done when:** `pariwar.manage_drive_target` is gone from the catalog.

## Rulings this story relies on (quoted; do not re-open)

- **`2026-09-07-204`** (Trustee-ratified):
  - cl.2 *"Use the derived total."* *"there is ⛔ NO setter. The figure is not set; it is derived."* This supersedes `2026-09-04-190` cl.7(a).
  - cl.3: `-190` cl.7(b) and (c) stand. The target is hidden by default; only a Super Admin reveals it, separately for members and for the public.
  - cl.10: the key is *"RULED RETIRED — REMOVED, not deprecated"*, with **this story** as its vehicle. `pariwar_drive_target_schedule` is *"KEPT — no
    migration, no drop"*. Nothing without a consumer *"may be described as a live control on any Trustee-facing material"*.
- **Routing note 2026-09-07 (11b.14) §19** (BigDev): retire the key. §19.3 lists what goes, *"`setDriveTargetSchedule` itself"* and the form included.
- **`2026-09-04-189`** cl.3: the public is never shown more than members. Unchanged.
- **`2026-09-06-203`** cl.5: the reveal has no version check. The last save wins, by ruling. Unchanged.
- **`2026-09-05-201`** cl.2-3: an optional `Idempotency-Key`, checked first.

**Two boundaries set by BigDev on 2026-09-07:** do not edit Story 11b.13's file or its decision entries (it was right when it shipped), and do not fold
this into 11b.14.

**No Panel question.** The Panel has already ruled. What is left is how to remove it. One departure, stated in `-702` and grounded in `-703` item 4: `-204`
cl.10 is headed *"RETAINED, NOT DELETED"* and lists the setter and the form. They go because the same clause removes the key they need. Nobody sees or is
owed anything different. The table and its readers stay, as cl.10 says.

## Decisions for BigDev - ANSWERED 2026-12-28, all as recommended (`2026-12-28-702`)

*BigDev: "yes to all".* The table is kept as it was put. **`2026-12-28-703` amends DL2 and DL4:** the sentence for a lost answer is a new one, and the page
does three things differently after a save that fails (AC 11).

| | Question | Recommended | Cost of the recommendation |
|---|---|---|---|
| **DL1** | How much code goes with the key? **(A)** The writer, its two routes, the form and everything only they use; keep the table and the two functions that read it. **(B)** Those two readers as well. **(C)** The table as well. | **A.** It is the list in §19.3. `-204` cl.10 names the reader as kept. | Two functions stay that can only ever answer "nothing", because no code can write a row. Their comments will say so. |
| **DL2** | The page keeps its address, `/p/<id>/drive-target`, and gets the words in "Words on the screen". | **Yes.** | The address says "drive-target" for a page that decides who may see it. |
| **DL3** | Three error codes can no longer happen: `pariwar.drive_target_invalid`, `…_effective_from_skew`, `…_version_conflict`. Remove them? | **Remove.** Nothing is deployed, and only our own admin page reads them. | None found. |
| **DL4** | Repair the reveal save at the same time? Two recorded defects name this story as their trigger: a failed commit leaves an audit line for a change that was never made, and a repeated `Idempotency-Key` header is accepted. Story 11b.24 built the fix for the bank-masking page; this uses the same one. | **Yes.** About 30 lines, in the function this story already edits. | A slightly larger review. |

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. In a member's terms: what I owe, whether I am in a drive and what my family
receives are the same before and after. Not checked against the Niyamavali, because no such predicate exists here.

## Acceptance Criteria

1. **The key is gone.** `isCatalogKey('pariwar.manage_drive_target')` is false. `hasPermission` with that key denies **every** seeded role, `super_admin`
   included, at a grant scope that allows the same role a key it does hold. The catalog version goes up by one and the key count down by one, both from
   the numbers on `main` when this lands (80 and 120 on 2026-12-28).
2. **Nothing else in the catalog moves.** The key set after the change equals the set on `main` minus this one key (compared once, result in the Debug
   Log). `pariwar_admin` loses this key and no
   other. `pariwar.manage_drive_target_visibility` is still held by `super_admin` only.
3. **The setting routes are gone.** `GET` and `PUT /api/v1/p/{pariwarId}/admin/drive-target` answer 404 for a Super Admin of that Pariwar and are not in
   `openapi/v1.yaml`.
4. **The reveal works as before.** `GET` and `PUT …/drive-target/visibility` keep their path, body, answer, key and refusals: 400 blank reason, 401 no
   session, 403 `pariwar_admin`, 404 another Pariwar, 409 no display name, 422 public without members. Each is proved **on the visibility route**. Today
   some are proved only on the route that goes away.
5. **The derived target does not change.** With the public switch on, the public drive list still shows assigned members × fixed amount. The members' switch
   still controls both app screens. No file under `apps/mobile` or `apps/public/src` changes, and in `packages/domain/src/pool` the files `public-read.ts`,
   `member-drive-list.ts` and `member-drive-detail.ts` change in comments only, if at all.
6. **The table stays, and says what it is.** `pariwar_drive_target_schedule` keeps its columns, checks, indexes, RLS and grants; there is no migration.
   Its schema file and the two kept readers say: nothing writes this table and nothing reads it, since 2026-09-07, because the target is calculated.
7. **The page tells the truth.** A Super Admin sees where the target appears and the two switches. A Pariwar Admin sees one sentence saying a Super Admin
   decides this, with no form, no error and no retry button. The words are the ones below. No sentence says that someone sets a target, or that no page
   shows it.
8. **(DL4) A failed commit is not recorded as done.** If the reveal's COMMIT fails, the answer is an error, no row changed, and the audit log has
   `pariwar.drive_target_visibility.changed_rolled_back`. The same request then succeeds.
9. **(DL4) Keys.** A blank or over-long `Idempotency-Key`, or one containing a comma, is a 400 with no audit line. The same key and body returns the
   first answer, with one audit line. On the page, changing a switch or the reason makes a new key; pressing Save again without a change does not.
10. **The stored audit id is real.** After a reveal, `pariwar_drive_target_visibility.audit_id` equals the id of its own `audit_log_entries` line.
    The leg that proves this today is on the target, and goes with it.
11. **(`-703`) A save that fails is described truthfully.** On the page:
    - No answer, or a 502, 503 or 504: the `error.noConnection` sentence. Never "nothing has been saved".
    - A save made while offline is tried at once and shows that sentence. It does not stay on "Saving…" and is not sent later by itself.
    - A failed save does not reload the switches. The chosen switches and the typed reason stay.
    - "Someone else changed the reveal switches…" is shown only while the saved switches differ from the chosen ones.
    - Pressing Save again unchanged sends the same key, and the server answers with the first result.

## Tasks / Subtasks

- [x] **Task 0 - Governance first, no code** (AC 1)
  - [x] 0.1 `git fetch`. Read the live version (`PERMISSION_CATALOG_VERSION`) and the key count in `permissions.test.ts`. Note both in the Debug Log.
  - [x] 0.2 Check who else moves the catalog or these files. On 2026-12-28 the worktrees for 13.6a and 13.9 carried versions 79 and 78, both older than
        `main`; 7.17 adds to `client.ts` and `hooks.ts`, elsewhere in each file. Whoever lands second re-reads the numbers.
  - [x] 0.3 BigDev's answers to DL1-DL4: Decision `2026-12-28-702`, committed alone `63cc93185`. It also records the two departures (the setter and the
        form go although `-204` cl.10's table lists them as kept; one removal from a catalog ADR-0008 calls append-only). Do not write a second entry.
  - [x] 0.4 Row `ready-for-dev` → `in-progress`.
- [x] **Task 1 - The catalog and the role** (AC 1, 2) `packages/domain/src/rbac/`
  - [x] 1.1 `permissions.ts`: remove the key and its own comment block from `SEED_PERMISSION_KEYS`. In the visibility key's block, reword the lines that
        point at the key "immediately above".
  - [x] 1.2 Add a version note at the end of the version history (below 6.39c's): live number → +1, keys −1, first removal, why, which decision. Leave
        the older notes as they are, including 11b.13's and the two that say this removal is pending.
  - [x] 1.3 Three comments call the catalog append-only: `permissions.ts` (the file header and the `PermissionCatalog` doc) and
        `packages/contracts/src/rbac/permissions.ts`. Add to each that a key may be removed by a recorded decision, and that 11b.18 did it once.
  - [x] 1.4 `roles.ts`: remove `PARIWAR_MANAGE_DRIVE_TARGET`, its comment block and the bundle line. Keep the fact that the visibility key is absent from
        this file on purpose: one line.
  - [x] 1.5 `permissions.test.ts`: move both numbers to the live ones, add this story's note, and turn the 11b.13 "PAIR" test into: the
        setting key is not in the catalog, the visibility key is. `roles.test.ts`: delete the setting key's test, drop the last assertion of the
        visibility test (it says `pariwar_admin` holds the setting key), and add AC 1's denial for every role with a positive control.
- [x] **Task 2 - The domain** (AC 5, 6; DL1, DL3) `packages/domain/src/pool/`
  - [x] 2.1 `drive-target-policy.ts`: remove `DRIVE_TARGET_PERMISSION_KEY`, `getDriveTargetHead`, `SetDriveTargetInput`, `setDriveTargetSchedule` and
        imports left unused. Keep `resolveEffectiveDriveTargetRow` and `…Inr` with AC 6's statement; keep everything about visibility. `isUuid` is used
        by the visibility setter: keep it. Rewrite the header: it describes two setters and `-201`'s version check.
  - [x] 2.2 `drive-target.ts`: remove `isValidDriveTargetInr` and `MAX_DRIVE_TARGET_CLOCK_SKEW_MS`. **Keep `MAX_DRIVE_TARGET_INR`**: the table's
        CHECK is built from it. Its comment names a wire bound that no longer exists.
  - [x] 2.3 `errors.ts` and `packages/domain/src/index.ts`: remove `DriveTargetInvalidError`, `DriveTargetEffectiveFromSkewError`,
        `DriveTargetVersionConflictError`, their three code constants and `isDriveTargetScheduleUniqueViolation`. **Keep**
        `UngovernedDriveTargetChangeError` (the reveal throws it; its message talks about recording a target, so reword it) and
        `DriveTargetVisibilityInvalidError`.
  - [x] 2.4 `schema/pariwar_drive_target_schedule.ts`: AC 6's statement in the header, comments only. Check the comments in the visibility schema,
        `schema/index.ts` and `pool/index.ts` that name the setter or the key. ⛔ Do not touch migration `0115`.
  - [x] 2.5 Comments elsewhere that name what goes: `claim/nominee-bank-masking-policy.ts` (the 23505 note: "`setDriveTargetSchedule`'s backstop"),
        `packages/domain/src/index.ts` (the error exports) and `packages/i18n/src/currency.ts` ("the admin-typed one"). Comments only.
- [x] **Task 3 - The API and the contract** (AC 3, 4, 8, 9)
  - [x] 3.1 `apps/api/src/modules/drive-target/routes.ts` and `handlers.ts`: remove `targetChain`, the two target routes, `getTarget`, `setTarget`,
        `toTargetDto`, `MANAGE_DRIVE_TARGET_KEY` and the target audit action. Rewrite both headers and `index.ts`: each says the module governs nothing that
        renders, which is false.
  - [x] 3.2 (DL4) `setVisibility`: replace the private `withIdempotency` with `withOptionalIdempotency` (`apps/api/src/lib/optional-idempotency.ts`) and
        move the COMMIT inside `mutate`, exactly as `setSchedule` does in `nominee-bank-masking/handlers.ts`: build the answer, then
        `await closeScopeTx(scopeTx, true)`, then return it, with nothing after the commit that can throw. Keep the namespace
        `drive-target:visibility:<pariwarId>` and both codes, `pariwar.drive_target_idempotency_key_invalid` and `…_in_progress`. Correct the
        helper's header in three places: who uses it; the remark that the drive-target helper records before its commit; and the two sentences that say a
        second run "is refused by the version check: nothing is saved twice". The reveal has no version check: there, a second run saves the same values again.
  - [x] 3.3 `error-mapping/index.ts`: remove the three arms (DL3). Keep the visibility and ungoverned arms, and the `IdempotencyKeyNotClaimedError`
        arm, which `data-protection` uses. The comment above the arms lists five errors, explains the statuses and points to "the drive target's" version
        conflict: bring it in line. `server.ts`: reword the registration comment.
  - [x] 3.4 `packages/contracts/src/drive-target/`: remove `MAX_DRIVE_TARGET_INR`, `DriveTargetInr`, `DriveTargetResponse`, `SetDriveTargetRequest`. Keep
        `GovernanceRationale`. Fix the headers here and the comment in `src/index.ts`.
  - [x] 3.5 `scripts/emit-openapi.ts`: remove the two paths, two components and `driveTargetForbidden`. Reword the visibility texts that mention the target
        write key. In the visibility PUT, the 422 text points to "the target PUT"; say it in place. With DL4 the 503 can no longer be answered: remove
        it, and name the comma in the 400. Two comment blocks speak of four shapes and of nothing rendering the target: reword both. Then run `pnpm contracts:emit-openapi`. ⛔ Never edit `openapi/v1.yaml` by hand.
- [x] **Task 4 - The admin page** (AC 7, 9, 11; DL2) `apps/admin/src/`
  - [x] 4.1 Delete `modules/drive-target/DriveTargetForm.tsx`.
  - [x] 4.2 `DriveTargetPage.tsx`: remove the status section, the target form, their state, refs and effects, `formatInr` and the error branches for the
        removed codes and the 503. Rewrite the header: it says the target is shown nowhere. **Keep** the visibility states: loading, offline, 403, 404, failed load with retry, stale, and the switches. Keep
        clearing the saved line and the mutation error on a change of Pariwar.
  - [x] 4.3 Use `attemptKey(ref, body)` from `api/hooks.ts` for the key, in place of a key held until success. Set the ref to `null` after a success and on a
        change of Pariwar.
  - [x] 4.3a (AC 11) In `errorMessage`, ask `isOutcomeUnknown(error)` (`api/client.ts`) **first** and return `error.noConnection`. It covers no answer and
        502 / 503 / 504, so the old 503 branch and the last line's `error.unreachable` both go.
  - [x] 4.4 `RevealSwitchesForm.tsx`: replace the false note with `driveTarget.reveal.where`, still tied to both checkboxes by `aria-describedby`.
        Rename the id and the test id, which say "no-consumer". Two comments point to `DriveTargetForm` for their reason (no dirty check; `aria-disabled` rather
        than `disabled`): bring each reason here before that file goes.
        (AC 11) Show `reveal.changedUnderEdit` only while `current` differs from the two switches as chosen: decide it when drawing, not once in the effect.
        Today a person's own saved change, read back after a lost answer, is called somebody else's.
  - [x] 4.5 `i18n-en.ts`: the words below. Rewrite the header: it says nothing renders the target and forbids naming a delay; both are now wrong. Remove every
        key nothing uses. ⚠ The reveal form uses three `driveTarget.form.*` keys
        (`blockedNeedsRationale`, `rationaleRequired`, `rationaleTooLong`): keep those.
  - [x] 4.6 `api/client.ts` and `api/hooks.ts`: remove `getDriveTarget`, `setDriveTarget`, `useDriveTarget`, `useSetDriveTarget`, `driveTargetKey` and
        their types. ⚠ `newIdempotencyKey` and `attemptKey` sit among them and are used by other pages: keep them.
        (AC 11) `useSetDriveTargetVisibility`: add `networkMode: 'always'` and remove its `onError` reload, as `useSetNomineeBankMaskingSchedule` does.
        ⚠ `directory-publication-terminology.test.ts` scans a slice of both files that includes these blocks. It fails on three words, in comments too:
        "immediately", "instantly", "right away". Do not write them there and do not narrow the scan. Keep the note in `hooks.ts` that says this.
  - [x] 4.7 Comments in `DriveTargetRoute.tsx` and `router.tsx`. The path does not change.
- [x] **Task 5 - Tests** (all ACs)
  - [x] 5.1 The table in "Tests: what goes, what moves, what stays". Before deleting a leg, check that it does not also prove something about the reveal,
        the readers or what a member owes. If it does, keep that half.
  - [x] 5.2 Run the search for removed names in "Safe by design" and clear what it finds.
- [x] **Task 6 - Look at it in a browser** (AC 7): the headless recipe, as `super_admin` and as `pariwar_admin`. Save one reveal, and check the public
      list shows the target for a drive that is collecting.
- [x] **Task 7 - Records**
  - [x] 7.1 `deferred-work.md`, a dated line under each; the old text stays. **Closed by this story:** `11b.24-V1` (the form is gone) and, with DL4,
        `11b.24-V2` and the drive-target remainder of the "both commit before the caller's scope tx" item; item (a) of the 11b.17 list (the false note).
        **No longer reachable, the code is gone:** the 2026-09-06 items on the unique-violation predicate and on `23505` and the version check sharing one
        error; with DL4 also the one on `release()` after `run()`. The two on a handle that is not in a transaction and on the shared lock key: this writer is
        gone, the other writers they name are not. The one on a background reload that wipes typed text: that form is gone, and the reveal form keeps
        what is typed. The one on a malformed Pariwar id: its sentence about the amount no longer exists.
        **Narrowed by DL4:** a key held for 24 hours after a crash (and its "softening" note): the shared helper holds it for 5 minutes.
        **Still open:** a key is not tied to its body or its actor; `UPDATE` on the schedule table; a finished key past 24 hours answers "still being saved";
        and *"a failed `_rolled_back` line is swallowed with no log entry"* (11b.24): AC 8 now rests on it for the reveal too, so add that to the item.
  - [x] 7.2 `epics.md`: add a section `### Story 11b.18` before 11b.23's, in the shape of 11b.24's, so sprint planning cannot drop it. Leave the older
        annotations as they are.
  - [x] 7.3 `friction-budget.md`: a `**Story 11b.18 disposition (declaration affirmed, no new row; …):**` block. The gate counts any change under
        `apps/public/`, and Task 5 edits a test there. It reads committed history: commit, then run `pnpm friction:check`.
  - [x] 7.4 After landing: row → `done`, action AI-11b-10 → done.

### Review Findings

Reviewed `f2c87d4a7..f787e8669` on 2026-12-28. The key-set comparison found exactly one removed key. The generated OpenAPI matched the committed file.
All 38 focused admin tests, 196 domain unit tests, 53 API integration tests and 58 domain integration tests passed. The integration tests used a fresh
PostgreSQL 16 container. Four additional interaction checks reproduced the draft and status failures below. Audit and idempotency failure paths were
traced in source. Screen-reader behavior was reviewed in source.

BigDev asked to record and commit all seven findings as open action items. The story returns to `in-progress`.

- [x] [Review][Patch] **High, AC 9 and 11 — A retry can reapply a disclosure decision.** The pending claim expires after five minutes even if the write is
  still running. A retry can then take over while the original request is still active. The disclosure and replay result also commit separately, so a failure
  between them can let the same key write again and replace an intervening decision to hide the target. Make the write and its replay result settle together
  within the retry window, and verify one write and one audit entry with two live connections. [Optional idempotency](../../apps/api/src/lib/optional-idempotency.ts#L83)
- [x] [Review][Patch] **High, AC 8 and 10 — A lost COMMIT acknowledgement can create a false rollback audit entry.** The handler compensates for every
  COMMIT exception. A connection failure can occur after PostgreSQL has committed, leaving the reveal row in place beside a false `_rolled_back` entry.
  Recognize a definite rollback separately from an unknown outcome, and reconcile the latter against durable evidence before compensating or freeing
  the key. Cover both outcomes in the commit test. [Reveal handler](../../apps/api/src/modules/drive-target/handlers.ts#L203)
- [x] [Review][Patch] **Medium, AC 11 — A session refresh can discard an active draft.** A transient 503 on a background session read redirects the route
  to sign-in while a valid session is cached. That unmounts the form and discards the switches, reason and retry key. Use the existing `isSessionOver`
  guard and cover the route with a regression test. [Drive target route](../../apps/admin/src/routes/DriveTargetRoute.tsx#L33)
- [x] [Review][Patch] **Medium, AC 11 — A rejected retry can imply that the earlier save never happened.** After a lost answer, a 401 on the same-key retry
  produces “nothing was saved” even though the first attempt may have committed. Keep the unknown outcome attached to the attempt until it is resolved.
  [Drive target page](../../apps/admin/src/modules/drive-target/DriveTargetPage.tsx#L43)
- [x] [Review][Patch] **Medium, AC 7 and 11 — A historical reply is shown as the current decision.** An unchanged retry correctly returns the first save's
  response. The page uses that response to show “This is now the reveal decision of record,” and the message stays even after the next read shows a newer
  decision. Tie the status to the authoritative current record. [Drive target page](../../apps/admin/src/modules/drive-target/DriveTargetPage.tsx#L242)
- [x] [Review][Patch] **Medium, AC 11 — The form can hide a colleague's change.** Matching the last submitted switches does not establish who saved them.
  After a refused save and a further edit, a colleague's change to the previously submitted values suppresses the warning. Establish provenance before
  attributing the change. [Reveal form](../../apps/admin/src/modules/drive-target/RevealSwitchesForm.tsx#L92)
- [x] [Review][Patch] **Medium, AC 7 and 11 — The permission and concurrent-edit messages can go unannounced.** The asynchronous 403 result has no live
  region, and the concurrent-edit live region is inserted with its message already present. Use persistent live regions and verify the transitions with
  a screen reader. [Drive target page](../../apps/admin/src/modules/drive-target/DriveTargetPage.tsx#L162) · [Reveal form](../../apps/admin/src/modules/drive-target/RevealSwitchesForm.tsx#L214)

Invariant checklist verdicts for the touched families:

- **2, concurrency and redelivery — REAL GAP.** Same-key replay is tested sequentially. The five-minute takeover and the interval between commit and result persistence can produce a second write.
- **3, tenant and actor boundaries — covered by test.** The visibility API tests cover unauthenticated requests, Pariwar Admin denial and a Super Admin from another Pariwar.
- **5, database backstops — covered by construction.** Both tables retain their DDL, grants and RLS. The direct policy regression tests passed.
- **6, projection and snapshots — covered by construction.** The reveal response selects its fields explicitly and uses stored attribution. The member and public target readers are unchanged.
- **8, audit and attribution — REAL GAP.** The audit ID, missing-name refusal and definite rollback tests pass. They leave an ambiguous COMMIT acknowledgement untested and incorrectly classified.
- **9, deliberate bypasses — covered by construction.** The reveal still goes through the session, scope and permission hooks and passes the verified actor and grants to the domain write.
- **10, closure honesty — covered by construction.** The story records the known replay and compensation limits, the scope of prior verification and the outstanding landing task.
- **13, semantic accessibility — REAL GAP.** The 403 and concurrent-edit transitions lack reliable announcement. The branch record discloses that a screen reader was not used.

## Words on the screen (English only, as every admin page; DL2)

| Key | Words |
|---|---|
| `header.title` | Drive target: who may see it |
| `header.subtitle` | The system works out each drive's target: the number of members assigned to it, times the amount each member gives. Nobody types it in. This page decides who may see it. |
| `notice.heading` | Hidden until it is turned on |
| `notice.body` | Members and the public do not see the target unless a Super Admin turns it on here. It is shown only while a drive is collecting. |
| `reveal.heading` | Who may see the target |
| `reveal.intro` | The two switches are separate. You can show the target to members without showing it to the public. |
| `reveal.unconfigured` | No decision has been recorded for this Pariwar, so the target is hidden from everyone. |
| `reveal.where` (replaces `reveal.noConsumerNote`) | Members see it in the app, in the list of drives and on each drive's page. The public sees it in the list of drives on the website. A change can take a few minutes to show on the website. |
| `reveal.notHeld` | Only a Super Admin can decide who may see the target, so there is nothing for you to change here. |
| `error.forbidden` | Your account cannot change this. Only a Super Admin can decide who may see the target. |
| `error.idempotencyInProgress` | Your last save is still being processed. Wait a few seconds and press Save again. |
| `error.noConnection` (replaces `error.unreachable` and `error.retryable`; `-703`) | We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice. |
| `error.invalid` | Nothing was saved. Check that you gave a reason and that it is under 2000 characters. |

Every other word on the reveal half stays: the two switch labels, the order rule, the reason field, the saved line, the offline, stale and
changed-while-editing lines, and the errors for another Pariwar, an expired session, a missing name, a bad key and an unexpected fault. The words above pass
`microcopy:check` (run 2026-12-28).

"Only while a drive is collecting" was checked in all three readers: each gives the target to a `live` pool only. "A few minutes": the public list is cached
for up to five (`s-maxage=300`).

## Dev Notes

### Main risk: cutting too much

Almost every file here holds both halves. The setting half goes and the reveal half is live. Delete by name, not by file. Only three files go whole:
`DriveTargetForm.tsx`, `drive-target-concurrency.spec.ts` and `drive-target-ceiling-sync.test.ts`.

| Looks unused after the cut | Why it stays |
|---|---|
| `MAX_DRIVE_TARGET_INR` (domain) | the table's CHECK is built from it, and a live-database test compares the two |
| `MAX_DERIVED_DRIVE_TARGET_INR` | bounds the calculated target; a different number for a different thing |
| `UngovernedDriveTargetChangeError`, `isUuid` | the visibility setter uses both |
| `GovernanceRationale` (contracts) | the visibility request uses it |
| `newIdempotencyKey`, `attemptKey` (admin hooks) | other pages use them |
| the schedule table's RLS policy file | the table stays |

### What the September draft got wrong or missed

- **"Orphaned `role_grants` rows" do not exist.** A grant stores a **role**, never a key (`role_grants.role`), and roles get their keys from code. There is no
  data to clean up. §19.2 of the routing note says the same wrong thing; it is a sent paper, so leave it.
- **"The visibility half is byte-untouched" cannot be met.** Its comments, two of its texts and its false note all refer to the half that goes. AC 4 asks
  for the same behaviour instead.
- **Three wire codes become unreachable, not two.** It missed `…_version_conflict`.
- **The ceiling test needs no re-scoping.** It compares the contract with the domain, and the contract side goes. Domain against database is already
  tested on the live database in `drive-target-policy-regression.spec.ts` ("THE DB CEILING IS `MAX_DRIVE_TARGET_INR`"). Delete the file.
- **A "removed keys" list is not needed.** The version note and the test in AC 1 do that job. Do not build one.
- Its numbers (41 / 49), its line numbers and its "6.18 has not landed" are out of date.

### Safe by design

An unknown key is refused: `check.ts` denies any key that is not in the catalog, so a route left behind by mistake would refuse everyone. `permissionKey()`
checks only the **shape** of a string. A leftover constant would therefore compile and would not throw; AC 2's set comparison and a search for the string
are what catch it. After the cut, `git grep "manage_drive_target'"` over `apps` and `packages` should find only the tests that say it is gone.

Search for the other removed names too. This should find nothing, comments included:

```
git grep -nwE "setDriveTargetSchedule|getDriveTargetHead|isValidDriveTargetInr|MAX_DRIVE_TARGET_CLOCK_SKEW_MS|DRIVE_TARGET_PERMISSION_KEY|DriveTargetInvalidError|DriveTargetEffectiveFromSkewError|DriveTargetVersionConflictError|isDriveTargetScheduleUniqueViolation|DriveTargetResponse|SetDriveTargetRequest|DriveTargetForm|getDriveTarget|setDriveTarget|useDriveTarget|useSetDriveTarget" -- apps packages scripts openapi
```

### DL4: what changes for the reveal

- The key's answer is now recorded **after** the commit. If only the recording fails, the change is saved, the real answer is returned and the key is
  freed. A second press then saves the same values again and writes a second audit line. For masking the version check stops that; the reveal has none, by
  ruling (`-203` cl.5). Usually that changes nothing. In one rare case it does: the answer is lost, the recording also failed, another Super Admin decides
  differently, and the first person presses Save again. Their older choice then replaces the newer one. The ruling accepts that (the last save wins) and both
  are in the audit log. ⛔ Do not add a version check, and do not write that a repeat is harmless.
- The page needs no `sameAttemptBody` and no `noteAttemptOutcome`: both exist for a version in the body, and the reveal has none.
- A 422 (public without members) is thrown inside `mutate` and still gets its `_rolled_back` line, as today.
- `closeScopeTx` does nothing the second time, so the `onSend` hook needs no change.

### Tests: what goes, what moves, what stays

| File | Do |
|---|---|
| `apps/api/tests/integration/drive-target/admin.spec.ts` | Delete the target legs, and "the target appears in NO public drive…" (its real proof is in `sahyog-drive.spec.ts`). **Split, keep the reveal half:** "BOTH GETs return the CONFIGURED shape" and "the REVEAL route is idempotency-wrapped too" (drop its last step, on the target route). **Move to the visibility PUT:** 400 blank reason, 401, 404 with no grant, 409 no display name, 403 for a role inside the Pariwar, blank key, and the audit id equal to its line (AC 10). **New:** a key with a comma (`a, b`) and one of 256 characters, each 400 with no audit line; the blank-key leg's comment says a repeated header cannot be tested here, and it can. The cross-Pariwar leg must use a real Super Admin grant on A that does not reach B, with a success on A as control. Today it uses `pariwar_admin`, who would now get 403 on A and prove nothing. ⚠ A `global` Super Admin grant is filtered by RLS on `role_grants`; the file already has a leg for that. Add AC 3's two 404s, with the visibility GET answering 200 in the same test. Delete the leg that reads 11b.14's story file for the text `D3`; keep the member-surface source scan. |
| `apps/api/tests/integration/settings/failed-commit.spec.ts` (11b.24) | Add the reveal as a third case (AC 8), and its table to the clean-up list. Every case uses a fresh Pariwar, so "no row" holds for an upsert too. |
| `apps/api/tests/unit/audit-id-minting-fence.test.ts` | Nothing: its header names `drive-target/admin.spec.ts` as live proof, which stays true once AC 10's leg has moved. |
| `packages/domain/tests/integration/pool/drive-target.spec.ts` | Delete the setter's legs. Keep the raw-insert CHECK and open-head legs, every reveal leg, tenant isolation, and **"the resolver returns the row IN FORCE at asOf"**: it is the proof of the reader that stays (insert a closed and an open row). **Split, keep the reveal half:** "`super_admin` can do BOTH" and "district_admin / state_trustee can do NEITHER". Legs that needed a target row insert one directly; `twt_app` may INSERT. Two kept legs call `getDriveTargetHead`: read the row instead. |
| `…/pool/drive-target-concurrency.spec.ts` | Delete: the lock it proves is gone. |
| `…/pool/drive-target-obligation-isolation.spec.ts` | Keep **all three** source checks: `fixed-amount.ts`, `assign.ts`, and the `it.each` over the seven files that decide what a member has paid. Keep the unset-target leg. Keep "what a member owes is identical", with rows inserted directly. Delete the reverse direction, which has no writer left. |
| `…/rls/drive-target-policy-regression.spec.ts` | Keep. Reword the two comments that explain a rule by `getDriveTargetHead`. |
| `packages/domain/tests/pool/drive-target.test.ts` | Delete the validator and the 23505 legs. In "are REAL CATALOG KEYS" keep the line on the visibility key; delete "two DISTINCT keys". Keep reveal, default and frozen. Keep "the ceiling is distinct from the pool amount's". |
| `packages/contracts/tests/drive-target-ceiling-sync.test.ts` | Delete, for the reason above. |
| `packages/contracts/tests/member-drive-detail.test.ts` | Nothing: it checks that the app's drive page never calls the schedule reader. |
| `apps/api/tests/integration/public-pages/sahyog-drive.spec.ts` | Nothing: it inserts a typed target directly and proves it never appears. It is the best proof of AC 5. |
| `apps/admin/tests/drive-target-page.test.tsx` | Rewrite for one resource. Keep the reveal legs. **Move to the reveal form; today only the target form proves them:** 409 no display name; 409 still being saved; a save shows "Saved" and clears the reason; a change of Pariwar clears the last save's error and "Saved". **AC 11:** a lost answer whose change was saved (the next read returns it) shows the new sentence and no "Someone else…" line; a 504 shows the same sentence; an offline save shows it, and coming back online sends nothing; a real change by somebody else still shows the line. Also add: a Pariwar Admin sees one sentence, no form and no alert; an unchanged retry keeps its key and an edit makes a new one; every key the two files pass to `t()` resolves (a missing one only warns in the console). |
| `apps/public/tests/web-audit/admin-web-audit.pw.ts` | The `drive-target` entry signs in as `pariwar_admin`, waits for `#dt-amount` and types an amount. Change it to `super_admin`, `ready: '#dt-reveal-rationale'`, and a journey over the switches. Not run in CI; it needs the seeded launcher. ⛔ Do not edit the stored evidence. |

Rules that have bitten here before:

- Run database tests with an explicit scope: `env -u DATABASE_URL …`, then the throwaway database. The shell's `DATABASE_URL` points at the working one.
- `vitest -t` takes a pattern: a name with `(c)` in it matches nothing and still exits 0. Read the count.
- Assert on this test's own Pariwar, never on table totals.
- Say "proved red" only for a leg you broke on purpose and saw fail. Do that for AC 1 (put the key back), AC 8 (move the commit back), AC 10 and AC 11 (put the `onError` reload and the old rule for the line back).
- A removed export breaks other packages: run `pnpm typecheck` and `pnpm lint` at the root, then `pnpm test`, before the PR. Also
  `pnpm contracts:check-openapi-determinism` and `pnpm microcopy:check`.
- Check `uptime` first; other sessions may be running the full suite.

### Previous story (11b.24) and recent work

11b.24 landed 2026-12-27. It built the shared key helper, put the commit inside `mutate` for masking and the directory switch, and left the drive target
for this story by name. Its review found that a key held across an edit loses the edit, which is why Task 4.3 uses `attemptKey`. It also found AC 11's faults on its own two pages;
this page has them still (run 2026-12-28). No new library is
needed.

### Not in this story

Showing the target anywhere new · a version check on the reveal · dropping or changing the table · `pools.fixed_amount` or anything a member owes · tying
a key to its body or its person · the bank-masking and directory pages · Story 11b.13's file and decision entries · a menu link to this page (no
sibling page has one).

### Files

**Delete:** `apps/admin/src/modules/drive-target/DriveTargetForm.tsx`, `packages/contracts/tests/drive-target-ceiling-sync.test.ts`,
`packages/domain/tests/integration/pool/drive-target-concurrency.spec.ts`.
**New:** none. **Generated:** `openapi/v1.yaml`. **Update:** the files named in Tasks 1 to 5 and 7.

### References

- `.decision-log.md`: `2026-12-28-703` (validation) · `2026-12-28-702` (DL1-DL4) · `2026-09-07-204` cl.2, 3, 10 · `2026-09-06-203` cl.5 · `2026-09-05-201` cl.2-3 · `2026-09-04-190` cl.4, 7 · `2026-09-04-189` cl.3
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-09-07-11b14-drive-target-reveal-and-the-unwritten-headline.md` §18.4, §19
- `_bmad-output/implementation-artifacts/epic-11b-retro-2026-12-25.md`, AI-11b-10
- `_bmad-output/implementation-artifacts/deferred-work.md`: `11b.24-V1`, `11b.24-V2`; item (a) of "implementation of 11b-17 … Task 1"; the three
  "code review of 11b-13" sections
- `docs/adr/ADR-0008-rbac-permission-model.md` items 6 and 8
- `apps/api/src/modules/nominee-bank-masking/handlers.ts` `setSchedule`: the pattern for DL4
- `apps/admin/src/modules/nominee-bank-masking/MaskingSchedulePage.tsx` `saveErrorMessage`, and its test file's "offline" and "lost answer" legs: the pattern for AC 11
- `packages/domain/src/pool/public-read.ts` `resolveDriveTargetForPublic`, and the member version beside it: how the target is calculated

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), Claude Code, 2026-12-28.

### Debug Log References

- **Start, 2026-12-28.** Rebased on `f2c87d4a7` (Story 7.17 landed after this story was written). Only the two record files conflicted, both by
  additions; both sides kept. New commit ids: `-702` is `f3258f8d6` (was `63cc93185`), `-703` is `2e8902b74` (was `16586b24b`). The frontmatter's
  `baseline_commit` is left as it was written; **review this story against `f2c87d4a7`**, or 7.17's changes show up in the diff.
- **Live numbers at the start (0.1):** catalog version 80, 120 keys, on `f2c87d4a7`. No unlanded branch is above 80 (0.2): 13.6a carries 79, 13.9
  carries 78, 7.20 carries 80 unchanged.

- **The key sets, compared once (AC 2),** `f2c87d4a7` against this branch: version 80 → 81; 120 → 119 keys; removed `pariwar.manage_drive_target`, added
  nothing, the order of the rest unchanged. Only `super_admin` and `pariwar_admin` changed, each by this one key.
- **Proved red, by breaking the code and seeing the named leg fail:** AC 1 (seven legs failed before the key was removed); AC 8 (the commit moved back to
  `onSend`); AC 9 (a comma accepted; one key kept across edits); AC 10 (a made-up audit id); AC 11 (the `onError` reload put back; `networkMode` removed; the
  unknown outcome not asked first; the old rule for the "Someone else…" line; a person's own change not recognised; the untouched form).
- **Checks on the finished code:** typecheck and lint, all 22 packages. 34 root gates, the OpenAPI determinism and microcopy gates among them, and the friction
  gate. Unit suites of every package. The live-database suites of `@twt/domain` (706 files, 11,057 passed, 1 skipped) and `@twt/api` (356 files, two shards).
- **Reds on the way, none from this story.** Unit: two time limits in `bank-parsers` and one screen test in `mobile`, on a machine another session was testing on
  (load 23); alone they pass, 301 of 301 and 55 of 55. Live API: `approval-warnings-every-approver.spec.ts` timed out under the same load; alone it passes, 51 of
  51. The three bank-statement journeys failed on an extra log line because this run set `NODE_ENV=development`, which CI does not; without it they pass, twice.
- **Not run:** the live-database suites of the other packages (this story changes none of their code), and `ci:local` in one piece.
- **Browser pass (Task 6),** headless, on a throwaway database: the real admin page and the real public site. 33 checks. Before a decision the public list shows no
  target; after it, *"Expected: ₹ 3 lakh"* for a collecting drive of three members at ₹1,00,000; hidden again when the switch is turned off. A lost answer (the
  server saved, the reply was dropped), an offline save, and two Super Admins at once were run for real. axe: no violation. One check failed at first because the
  script sent the "back to the tab" event to the wrong object; run again correctly, it passes. The changed `drive-target` web-audit entry was run once and its
  evidence files restored. **Not looked at:** the app's two screens on a device (no file of the app changes), and a screen reader.

- **Rebased again on `121023b2f` before the PR (2026-12-28);** only the ledger conflicted, both sides kept. The ids above are the old ones: `-702` is now `bebe6a2c7`, `-703` is
  `e9a7aff1f`, `-704` is `3cfdc29ca`; the build is `2c5f59512`; the reviewed tip `f787e8669` is `540a6ad28`; the two fix commits are `9b096e552` and `9875fcdd4`.

**After the code review (2026-12-28, second dev-story run):**

- **Proved red, by breaking the fix and seeing a leg fail:** no lock on the key's row; the answer not recorded in the write's transaction; every failed COMMIT
  called a rollback; any failed session read signs out; the earlier unknown save forgotten; the replayed answer drawn as current; "of record" always said; the same
  switches taken as one's own; a refused save kept as open; each live region added together with its words.
- **Checks:** build, typecheck and lint, all 22 packages. 28 root gates, their own tests, the OpenAPI determinism, PII, crypto, theme and schema checks. Live database: `@twt/domain`
  11,060 passed, `@twt/api` 4,936 passed in two shards, `@twt/jobs` 2,747 passed. Unit suites of every package.
- **Reds on the way, none from this story; each passes run alone.** One live API leg (`identity-checks.spec.ts`, "the queue over HTTP") forbids `1234` anywhere in an answer, and a random
  member id contained it. In the unit run, on a machine short of memory with another session testing, two time limits in `bank-parsers` and four test files that could not be loaded in
  time (`events` one, `domain` three).
- **Not run:** `ci:local` in one piece, and the live suites of the packages this story does not touch.
- **Browser pass again,** headless, on a throwaway database, two Super Admins and a Pariwar Admin: 24 of 24 checks. A lost answer, a different decision by the other
  Super Admin, and the retry were run for real: one audit line per save, and the newer decision stands. A 503 on the session read kept the form. axe: no violation.
- **⚠ No screen reader was used.** The review asked for one on the live regions. What was checked instead: in Chromium's accessibility tree each region is there as a
  polite `status` BEFORE its words arrive, and the same element then holds them. Whether a screen reader reads them out is not proved.

### Completion Notes List

- **The setting half is gone:** the key and its grant, the setter, the two routes, the form, three error codes, and everything only they used. The table and its two
  readers stay, and say that nothing writes or reads the table, and why. No migration. `public-read.ts`, `member-drive-list.ts`, `member-drive-detail.ts`,
  `apps/mobile`, `apps/public/src` and the migrations are not changed at all.
- **The reveal** commits inside its audited step and uses the shared optional key. Its path, body, answer, key and refusals are as before, each now proved on its
  own route.
- **The page** has the words of the table above, one resource, and AC 11's behaviour.
- **Found and fixed, not in the story's text:** a form nobody was editing did not follow somebody else's change. It kept the old switches and said "Someone else
  changed the reveal switches while you were editing". The old rule compared the choices with the NEW saved switches, so any change looked like an edit. It is in
  the lines Task 4.4 rewrites, and AC 11 needs that sentence to be true.
- **One step past Task 4.4:** the form also remembers the switches it last sent. With the "only while they differ" rule alone, a person whose lost save had
  landed, and who then chose something else, was again told that somebody else had changed them.
- **Code review, all seven findings fixed (2026-12-28):**
  - ✅ Resolved review finding [High]: a retry can reapply a disclosure decision. The key's row is locked in the reveal's own transaction, and its answer is recorded there. Both
    commit together or not at all. A retry after the five minutes waits, then gets the first answer (`withIdempotencyInTx`; `holdClaimInTx` and `recordResultInTx` in the domain).
  - ✅ Resolved review finding [High]: a lost COMMIT answer writes a false rollback line. Postgres is asked what became of the transaction (`settled-commit.ts`). Saved: a normal
    answer. Undone: the `_rolled_back` line and an error, as before. Cannot tell: a 503 `pariwar.drive_target_outcome_unknown`, no rollback line, and the key is not freed.
  - ✅ Resolved review finding [Medium]: a session refresh discards the draft. The route uses `isSessionOver`, and a `key` per Pariwar like the bank-masking route.
  - ✅ Resolved review finding [Medium]: a refused retry says nothing was saved. While an earlier save is open, the message starts by saying so, and no sentence claims otherwise.
  - ✅ Resolved review finding [Medium]: a replayed answer shown as current. It is not drawn on the page, and "of record" is said only of the record that was read.
  - ✅ Resolved review finding [Medium]: a colleague's change hidden. "Own" now means a save of this page with no answer yet, with the same switches AND the same reason.
  - ✅ Resolved review finding [Medium]: messages go unannounced. Three live regions are always in the page and only their words change. Not heard with a screen reader: see the Debug Log.
- **Five new sentences on the page,** confirmed by BigDev (`2026-12-28-704` item 1).
- **What this changes in the text above, which is left as written:** in "DL4: what changes for the reveal", a second press after a failed recording can no longer save again. In Task
  3.5, the 503 is back in the API description, with a new meaning.
- **`11b.18-CR-W1` closed too** (`2026-12-28-704` item 2): the bank-masking schedule, the directory switch and the contribution amount settle a lost COMMIT answer the same way. The first
  two wrote a false `_rolled_back` line; the contribution amount wrote no event and sent no notification for a change that stood. Proved red with the old rule put back, and with the key freed.
- **Second review round, by an agent that had not written the code: 5 findings, all fixed (2026-12-28).**
  - **A connection that broke during a query ended the API process** before anybody could ask what became of the COMMIT, so the fix for the lost answer would not have run in the case it is
    for. The earlier tests only pretended to break it. Fixed in `createDb`; the new test cuts a real connection.
  - After a retry the form went back to the OLD switches until the next read, and could call the person's own change somebody else's. The save now stays pending until the record is read.
  - "Saved" disappeared when a read brought other switches, so *"a newer decision has been recorded since"* was often not seen. Only a real edit takes the line away now.
  - Bank masking and the contribution amount could say "your change was not saved" of a change that was. Their answer is now recorded in the write's own transaction too, and the
    older helper, `withOptionalIdempotency`, is gone.
  - "In progress" and an unknown transaction had no test. They have.
- **⚠ PR #433 landed before its last fixes had an independent review** (BigDev: *"we didn't run independent review to the code fixes"*). The review of `9875fcdd4`, by two agents, then found 15
  items; `2026-12-28-705`; fixed on the branch `story/11b-18-review-fixes`:
  - A confirmed retry whose next read failed left the OLD switches in the form, and the next save undid the decision. The form now keeps the newest decision the page knows of, and the page
    does not wait for that read, which could hang on "Saving…".
  - A colleague who put the switches back after this person's lost save was not announced. The time of the record counts now, while a save is open.
  - The page no longer guesses whose change it was. It names whoever the record names.
  - The fields are closed while a save is on its way. "Saved" is said also when the next read answers 403.
  - The contribution amount answered 500 for a saved change when every connection broke together: the request's own unused transaction was committed afterwards. It is ended first.
  - Asking Postgres takes four seconds at most, and freeing a key two. In a bad outage they took 50 seconds, or for ever.
  - Tests the review showed could not fail now can.
- **The final code was reviewed before landing** (`-705` item 3), by an agent that had not written it, in two passes. The first found three items on the page (a sentence shown for one drawing to
  a person who was not editing; "hidden from everyone" after a confirmed first reveal; a late answer over a newer decision) and nothing in the server code; all three are fixed in
  `f9d4ef68c`. The second pass read that commit, ran 9,000 random steps on the page and a check in Chromium, and found nothing that blocks. One rare item is `11b.18-CR-W6`. No code changed after it.
  Page tests 73, browser pass 28 of 28 (before `f9d4ef68c`), the real-connection legs 5.
- **The story does not wait for a screen reader** (`-704` item 3). It was not used; nothing here says it was.
  - *Dated 2026-12-28, after `done`:* **BigDev listened to the page with VoiceOver on a Mac:** *"all heard"*. A seeded test setup on the code of `story/11b-18-open-items`; the steps named five things to hear: the two
    switches and their state; "The target cannot be public while it is hidden from members…"; the reason field; "Saved. This is now the reveal decision of record."; and, as a Pariwar Admin,
    "Only a Super Admin can decide…". The three messages were to be heard without moving. The browser was not asked. **Not in the steps:** "The saved switches have changed since you
    started…" and the messages after a lost answer; the regions they use are built the same way.
- **Left for later** (`deferred-work.md`): `11b.18-CR-W2`, nothing repairs an audit line whose outcome stayed unknown.

### File List

Against `f2c87d4a7`.

**Deleted**
- `apps/admin/src/modules/drive-target/DriveTargetForm.tsx`
- `packages/contracts/tests/drive-target-ceiling-sync.test.ts`
- `packages/domain/tests/integration/pool/drive-target-concurrency.spec.ts`

**Changed**
- `.decision-log.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/drive-target/DriveTargetPage.tsx`
- `apps/admin/src/modules/drive-target/RevealSwitchesForm.tsx`
- `apps/admin/src/modules/drive-target/i18n-en.ts`
- `apps/admin/src/router.tsx`
- `apps/admin/src/routes/DriveTargetRoute.tsx`
- `apps/admin/tests/drive-target-page.test.tsx`
- `apps/api/src/lib/optional-idempotency.ts`
- `apps/api/src/middleware/error-mapping/index.ts`
- `apps/api/src/modules/drive-target/handlers.ts`
- `apps/api/src/modules/drive-target/index.ts`
- `apps/api/src/modules/drive-target/routes.ts`
- `apps/api/src/server.ts`
- `apps/api/tests/integration/drive-target/admin.spec.ts`
- `apps/api/tests/integration/settings/failed-commit.spec.ts`
- `apps/public/tests/web-audit/admin-web-audit.pw.ts`
- `friction-budget.md`
- `openapi/v1.yaml` (generated)
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/contracts/src/drive-target/drive-target.ts`
- `packages/contracts/src/drive-target/index.ts`
- `packages/contracts/src/index.ts`
- `packages/contracts/src/rbac/permissions.ts`
- `packages/domain/src/claim/nominee-bank-masking-policy.ts`
- `packages/domain/src/index.ts`
- `packages/domain/src/pool/drive-target-policy.ts`
- `packages/domain/src/pool/drive-target.ts`
- `packages/domain/src/pool/errors.ts`
- `packages/domain/src/pool/index.ts`
- `packages/domain/src/rbac/permissions.ts`
- `packages/domain/src/rbac/roles.ts`
- `packages/domain/src/schema/index.ts`
- `packages/domain/src/schema/pariwar_drive_target_schedule.ts`
- `packages/domain/src/schema/pariwar_drive_target_visibility.ts`
- `packages/domain/tests/integration/pool/drive-target-obligation-isolation.spec.ts`
- `packages/domain/tests/integration/pool/drive-target.spec.ts`
- `packages/domain/tests/integration/rls/drive-target-policy-regression.spec.ts`
- `packages/domain/tests/pool/drive-target.test.ts`
- `packages/domain/tests/rbac/permissions.test.ts`
- `packages/domain/tests/rbac/roles.test.ts`
- `packages/i18n/src/currency.ts`

**New at first:** this story file only.

**After the code review** (against `f787e8669`)
- New: `apps/api/src/lib/settled-commit.ts`, `apps/admin/tests/drive-target-route.test.tsx`
- Changed, not in the list above: `packages/domain/src/idempotency/keyed-store.ts`, `packages/domain/src/idempotency/index.ts`,
  `packages/domain/tests/integration/idempotency/keyed-store.spec.ts`, `apps/api/tests/unit/optional-idempotency.test.ts`
- Changed again: `apps/admin/src/api/hooks.ts`, `DriveTargetPage.tsx`, `RevealSwitchesForm.tsx`, `i18n-en.ts`, `DriveTargetRoute.tsx`, `drive-target-page.test.tsx`;
  `apps/api/src/lib/optional-idempotency.ts`, `drive-target/handlers.ts`, `drive-target/admin.spec.ts`, `settings/failed-commit.spec.ts`;
  `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml` (generated); `deferred-work.md`, `sprint-status.yaml`
- For `11b.18-CR-W1`: `apps/api/src/modules/nominee-bank-masking/handlers.ts`, `directory-publication/handlers.ts`, `pool-fixed-amount/handlers.ts`,
  `apps/api/tests/integration/pool-fixed-amount/fixed-amount.spec.ts`; `.decision-log.md` (`-704`)
- Second review round: `packages/domain/src/db.ts`; new `apps/api/tests/integration/settings/lost-commit-answer.spec.ts`
- After the review of the landed fixes (`33bdfa9fc..`): the same page, route, hook and server files again, with their tests; `packages/domain/src/idempotency/keyed-store.ts`;
  `apps/api/src/middleware/error-mapping/index.ts` (a comment)

## Change Log

| Date | Version | Description |
|---|---|---|
| 2026-12-28 | 1.0 | Created on today's `main`. Replaces the unmerged draft of 2026-09-07. Four decisions open for BigDev. Not validated. |
| 2026-12-28 | 1.1 | DL1-DL4 answered, all as recommended (`2026-12-28-702`). Not validated. |
| 2026-12-28 | 1.2 | Validated: 11 findings, all applied (`2026-12-28-703`). New AC 11 (a save that fails is described truthfully). Tests to split or move are named. |
| 2026-12-28 | 1.3 | Built (dev-story): `ready-for-dev` → `in-progress` → `review`. All tasks but 7.4 (after landing). Rebased on `f2c87d4a7` first. |
| 2026-12-28 | 1.4 | Code review recorded seven open findings, two high and five medium. Story and sprint row moved from `review` to `in-progress`. |
| 2026-12-28 | 1.5 | Addressed code review findings: 7 items resolved. `in-progress` → `review`. Five new sentences wait for BigDev; no screen reader was used. |
| 2026-12-28 | 1.6 | `2026-12-28-704` (BigDev): the five sentences confirmed; three more settings settle a lost COMMIT answer; no screen-reader check. Second review round: 5 findings, all fixed. |
| 2026-12-28 | 1.7 | PR #433 LANDED (`121023b2f..33bdfa9fc`; PR run `52297819677` 52/52; `main`'s run `52300276135` 51/52, twice, on a 7.17 timing test: `11b.18-CR-W5`). Independent review of the landed fixes: 15 items, fixed on a new branch (`-705`). The row stays `review`. |
| 2026-12-28 | 1.8 | Final code reviewed independently before landing: three page items fixed (`f9d4ef68c`), then nothing that blocks. `11b.18-CR-W6` recorded. |
| 2026-12-28 | 1.9 | PR #434's first run `52319952732`: 51/52, a timing test of `bank-parsers`. That package gets its own CI job (`.github/workflows/ci.yml`; BigDev: *"ok"*). No product code changed. |
| 2026-12-28 | 2.0 | LANDED on `main`: PR #434, `33bdfa9fc..f8fd8dda8`, fast-forward, 7 commits, `scripts/land.sh 434`; `ci.yml` on the PR tip run `52324655202`, 53/53 on attempt 2; `main`'s own run `52329998359`, 53/53 on attempt 1. Row → `done`, AI-11b-10 → done |
| 2026-12-28 | 2.1 | After `done`: what was left open (`2026-12-28-706`). `11b.18-CR-W3`, `-W6`, `-W7` closed; `-W2`, `-W4` accepted; `-W5` is row `7-27`. Branch `story/11b-18-open-items`. |
| 2026-12-28 | 2.2 | BigDev listened to the page with VoiceOver: all heard (`2026-12-28-706` item 5). |
| 2026-12-28 | 2.3 | Independent review of `story/11b-18-open-items`: no code defect that blocks. The runbook's note corrected, a log text made neutral, one test added. One item is not reachable: a save under way when the Pariwar changes (the routes give each Pariwar a new page). |
| 2026-12-28 | 2.4 | The open items LANDED on `main`: PR #435, `9961f02d2..0f1c21bd5`, fast-forward, 7 commits; PR run `52339664120`, 53/53 on attempt 2 (attempt 1: two made-up pools with one name, `11b.18-CR-W8`, and a hung checkout); `main`'s own run `52345354965`, 53/53 on attempt 1. |
