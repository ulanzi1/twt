---
baseline_commit: 488072619
---

# Story 11b.24: A stale settings change is refused, and every stored audit id is real `[CORRECTIVE]`

Status: review

<!--
v1.0 (2026-12-26) - CREATED by bmad-create-story 11b.24 at 7afcfc473 (= origin/main, fetched), worktree
.claude/worktrees/11b-24-settings-change-conflicts-and-audit-links, branch story/11b-24-settings-change-conflicts-and-audit-links.
Upstream is origin/main: push the first time with an explicit refspec. No node_modules yet: run `pnpm install` in the worktree first.

v1.1 (2026-12-26) - DL1-DL3 ANSWERED by BigDev ("yes to all"): Decision 2026-12-26-668, committed alone a727facbb.

v1.2 (2026-12-26) - VALIDATED by bmad-create-story validate at 7afcfc473 (still origin/main): 13 findings (5 must fix), BigDev "all", all applied.
One pass by one session, by reading, plus two small probes (a repeated header in Node 22; a failed refetch in query-core 5.101.0).

v1.3 (2026-12-26) - REBASED onto origin/main 488072619 (Story 7.14 landed). Every file's changed lines equal the pre-rebase ones. 7.14 moved none of the
code this story describes: it only added to client.ts, hooks.ts, router.tsx and audit-sink.ts. The two probes and the reading stand as made at 7afcfc473.
Commit map, old -> new (records written before the rebase cite the old ids; backup branch backup/11b-24-pre-rebase-2026-12-26):
a727facbb -> a96c0f779, f0d2988f3 -> c7030d298, a7633aa85 -> d59c6611a, 98f58e2f0 -> 558436d42, 98dab3f5d -> 9805e2e5a, ede80fcf0 -> b6a390bc5,
604ec58d8 -> a547b3e34, 37944ba0f -> 6fdb5909d, 74ab04615 -> d6e883789, cccbae193 -> 541bdc208, c73ebb1bb -> 1d3a93d45

NUMBERS: decision id: 2026-12-26-668 (re-check on any rebase) | migration: NONE | permission key: NONE | feature flag: NONE | ADR: NONE | roster row: NONE
No test was run for this story: everything about the code was found by reading at 7afcfc473, except the two probes named above.
Line numbers will drift: re-read the FUNCTION they name.
-->

## Story

As a **trustee or administrator who changes a Pariwar's settings**,
I want my change refused when someone has changed the same setting since I opened the page, and every recorded change to lead to its audit line,
so that nobody's decision is replaced without a warning and any change can be traced.

## The three defects

**1. A stale change wins without a warning.** Two people open the page at version 3. The first saves version 4. The second, still looking at
version 3, saves version 5. Both succeed. The first person's decision is replaced and nobody is told. Both versions stay in the history.

| Setting | Write path | Today |
|---|---|---|
| Contribution amount, standard change | `scheduleStandardChange` → `insertNewHead`, `packages/domain/src/pool/fixed-amount.ts` | lock only, no version check |
| Contribution amount, emergency override | `applyEmergencyOverride`, same file | lock only, no version check |
| Nominee-bank masking | `setNomineeBankMaskingSchedule`, `packages/domain/src/claim/nominee-bank-masking-policy.ts` | lock only, no version check |

The advisory lock is the cause as well as a cure. It turned a collision, which at least failed, into a queue, where both writers succeed
(`-201`, "the finding that decides it"). The lock stays; the version check goes beside it.

**2. A retry makes a second version.** None of these routes accepts an `Idempotency-Key`. A double press, or a second press after a lost answer,
writes a second version. For the contribution amount it also writes a second audit line and calls the notification hook twice.

**3. Two stored audit ids point at nothing.** `nominee-bank-masking/handlers.ts` and `directory-publication/handlers.ts` make up an id with
`randomUUID()` and store it in the row's `audit_id`. `withCompensatingAudit` writes the real audit line under a different id and hands that id
to `mutate`, where both handlers ignore it. No foreign key and no test notices. The made-up id also goes into `requestPayloadHash`, so that hash
can never be recomputed from the request.

**A fourth, from the same retrospective row ("Audit timing remains → AI-11b-3"):** for masking and directory publication the transaction commits
in the `onSend` hook, after the audit line is final. If that COMMIT fails, the audit log says a change was made that was not, and no
`_rolled_back` line follows.

**Source:** Epic 11b retrospective, section 5 items 3 and 4, action **AI-11b-3**. **Done when:** a stale save is refused with a clear message, and
each id finds its audit line.

**How much this matters today.** The contribution amount is the live half: it decides what each pool collects per member. The masking setting has
had no visible effect since Story 11b.11 took bank details off the public page (`-190` cl.1). It is kept on purpose (`-190` cl.4) and its fix is
already ruled, so it is built here, but do not describe it as protecting anything now. Nothing is in production.

## Rulings this story relies on (quoted; do not re-open)

- **`2026-09-05-201`** (author-commit), masking:
  - cl.1 *"BOTH, ⛔ NOT EITHER"*: a version check and an idempotency key.
  - cl.2 *"IDEMPOTENCY IS EVALUATED FIRST, `expectedVersion` SECOND"*, *"and say so at the call site"*. Reversed, a person's own retry is refused
    as somebody else's change.
  - cl.3 the key is **opt-in**; reuse `idempotency.createKeyedStore`; namespace by route + scope + `pariwarId`.
  - cl.4 `expectedVersion` is **required**, `number | null`; `null` means *"I believe this Pariwar has no schedule yet"*. A mismatch is a **409**
    with its own code, `nominee_bank_masking.version_conflict`, **registered** in the error-mapping registry.
  - cl.5 the version stays on screen.
  - cl.6 the advisory lock stays.
  - cl.7 names `pool/fixed-amount.ts` as *"the same lock on the same shape"*, *"recorded as an observation, ⛔ not ruled here"*. That is why
    `2026-12-26-668` was written: it applies cl.1-4 to the contribution amount, on both paths.
- **`2026-09-06-203`** cl.7: the drive target shipped both controls from day one. It is the pattern to copy, with the corrections below.
- **`2026-08-16-124`** cl.6 as clarified by `-125`: an emergency change may not start before the amount now in force did. Unchanged.
- **`2026-08-16-123`** cl.2: who may attest an emergency change. Unchanged, and still checked first.
- **`2026-09-02-178`**: only a `super_admin` changes masking. Unchanged.

## Decisions for BigDev (none is the Panel's) - ANSWERED 2026-12-26, all as recommended

*BigDev: "yes to all"* → Decision `2026-12-26-668`, committed alone `a727facbb`. The table is kept as it was put.

Checked against the §0 gate in `trustee-panel-routing-note-TEMPLATE.md`: nothing here changes who may set an amount, what a member pays, the notice
period or who is told. It is a save-conflict mechanism, the ground on which `-201` was author-committed.

| | Question | Recommended |
|---|---|---|
| **DL1** | Give the contribution amount the same two controls as `-201`, on **both** its paths? An emergency override made from an out-of-date page would then be refused, and the trustee reloads and does it again. | **Yes, both.** The emergency record can never be edited afterwards, so a wrong one is worse than a minute's delay. |
| **DL2** | The staff words in "Words on the screens" below. | Approve or edit. English only, as every admin page. |
| **DL3** | Leave the directory-publication switch **without** a version check? | **Yes, leave it out.** It is the switch that takes members' names off the public list. Turning it off must never be refused because the page is old. Only its audit id and its commit timing change. |

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. The amount, its notice period and who may set it stay as they are; the
only new refusal is to staff, for a page that is out of date.

## Acceptance Criteria

1. **Masking, stale save refused.** `PUT …/admin/nominee-bank-masking/schedule` requires `expectedVersion` (positive integer or `null`). If it is not
   the open head's version: 409 `nominee_bank_masking.version_conflict`, and no row is added or closed. Leaving the field out is a 400.
2. **Contribution amount, stale save refused, on both routes.** `POST …/pool-fixed-amount/schedule` and `…/emergency` require `expected_version`,
   the **newest version in the schedule**, or `null` when there is none. A mismatch is 409 `pool.fixed_amount_version_conflict` (the existing code):
   no schedule row, no attestation row, no notification, and one `admin_pool_fixed_amount.rejected` audit event.
3. **The first save is safe too.** Two people saving on a Pariwar with no schedule, both sending `null`: one succeeds, the other gets the 409.
4. **It holds in a real race.** With two database connections, the second writer waits for the first, then gets the conflict, and the error carries
   the version the first writer created. Shown for masking and for both amount paths.
5. **A retry is not a second change.** With the same `Idempotency-Key`, all three write routes return the first answer (same status, same body), and
   there is still one version. For masking there is one `pariwar.nominee_bank_masking.changed` line. For the amount there is one success audit event
   and one notification, and for an emergency one attestation. The key is checked **before** the version, so a retry that carries the old version
   gets the recorded answer, not a 409. Without the header the routes work as they do today.
6. **Bad and busy keys.** A blank or over-255-character key, or one containing a comma, is a 400. (Node joins a repeated header into one string,
   `"a, b"`, so the comma is how a repeated key is seen.) A key whose first attempt has not finished is a 409 with its own code, different from the
   version conflict. A failed attempt frees its key. A refused key writes no audit line: nothing was attempted.
7. **Every stored audit id is real.** After two changes through the route, each `pariwar_nominee_bank_masking_schedule.audit_id` equals the `audit_id`
   of its own `audit_log_entries` line, and the two differ. The same for `pariwar_directory_publication.audit_id` after each flip.
   `requestPayloadHash` no longer contains an audit id, on either route.
8. **A failed commit is not recorded as done.** For masking and directory publication the COMMIT happens inside `mutate`. If it fails: the answer is
   an error, no row was changed, and the audit log has the `…_rolled_back` line. For masking the same key can then be used again (the directory
   switch takes no key).
9. **The screens send the version the person saw.** Both pages send the version shown when the person began editing, not the newest one loaded since.
   If the setting changes under an edit, the typed text stays and the page says so. If the person then undoes the edit, the form shows the newest
   setting **and** carries its version, never one without the other. A version conflict shows its own words; on the masking page it no longer reads
   as "your user record has no display name set". Each form shows one message at a time, and a lost connection never hides the forms or its own words
   (screen rules S1-S7).
10. **Saving twice in a row works.** After a successful save the whole form is reset, dates included, and the next save carries the version from that
    save's own answer, even if the reload after it failed. The person is not refused because of their own last change.
11. **A guard against defect 3 coming back.** A unit test fails if a file under `apps/api/src/modules` that calls `withCompensatingAudit` also makes
    an audit id with `randomUUID()`. It has a planted violation it must catch, and a case with an allowed `randomUUID()` it must not flag.
12. **Nothing else moves.** No migration, permission, role, notice period, panel rule, step-up rule, cache header or member-facing text changes. The
    directory switch still accepts every save in both directions. The drive-target module is not edited.
13. **No comment is left false.** Those in Task 6 are true after the change.
14. **Seen on a screen.** Both conflict messages, and a save that succeeds after a reload, seen in a browser with two sessions. What was not seen is
    recorded as not seen.

## Tasks / Subtasks

- [x] **Task 0 - Before code**
  - [x] 0.1 `git fetch origin`; re-read the functions named here if `main` moved past `488072619`. `pnpm install`. Absolute paths; never `cd` to the
        main checkout. Check whether `11b-18` (drive target) has started.
  - [x] 0.2 *(Done 2026-12-26: `-668`, `a727facbb`.)* BigDev answers DL1-DL3. Write **one** author-commit entry in `.decision-log.md` and commit it **alone**, before any code. It applies
        `-201` cl.1-4 to the contribution amount, records DL3, and carries the approved words. It supersedes nothing.
  - [x] 0.3 Peer on 2026-12-26: `6-39c` edits `apps/admin/src/api/client.ts` and `hooks.ts`, and
        `packages/domain/src/claim/errors.ts`. Expect small conflicts; keep the new error class out of `claim/errors.ts` (Task 1.1).

- [x] **Task 1 - Domain: the version check (AC 1-4)**
  - [x] 1.1 `nominee-bank-masking-policy.ts`: add `NomineeBankMaskingVersionConflictError` beside the existing error class, modelled on
        `DriveTargetVersionConflictError` (`pool/errors.ts`): fields `pariwarId`, `expectedVersion`, `actualVersion`, a `code` and `toErrorResponse`.
        The message must not say "somebody else": it can be the same person in another tab.
  - [x] 1.2 `SetNomineeBankMaskingInput.expectedVersion: number | null`, **required**. In `setNomineeBankMaskingSchedule`, after the lock, compare it
        with the open head already read there (`head?.version ?? null`) and throw before the close step.
  - [x] 1.3 Turn a `23505` from the close/insert pair into the same error, as `setDriveTargetSchedule` does. `actualVersion` is then the version
        already read under the lock. Do not query again: after a `23505` the transaction is aborted and every statement fails.
  - [x] 1.4 `fixed-amount.ts`: `expectedVersion: number | null`, **required** on `ScheduleStandardChangeInput` and `ApplyEmergencyOverrideInput`. One
        helper takes the lock, reads `latestScheduleVersion` (0 means none: compare as `null`) and throws. Call it in the emergency path right after
        its lock and **before** the start-date check, or a stale page gets the wrong refusal. Call it in the standard path before `insertNewHead`.
        `insertNewHead` keeps its own lock.
  - [x] 1.5 `PoolFixedAmountVersionConflictError` gains `expectedVersion` and `actualVersion`; the two existing `23505` throws pass them (the
        version read under the lock, as in 1.3, so `insertNewHead` must be given both). Same code.
  - [x] 1.6 `seedGenesisFixedAmount` is not changed: it writes only when no row exists.

- [x] **Task 2 - Contracts (AC 1, 2)**
  - [x] 2.1 `SetNomineeBankMaskingRequest.expectedVersion` and `expected_version` on both amount requests: `z.number().int().positive().nullable()`.
        **Not** `.optional()`. Keep `.strict()`. Amount fields are snake_case, masking camelCase.
  - [x] 2.2 `packages/contracts/scripts/emit-openapi.ts`: the masking PUT's new field, the header and the two new 409s. Then
        `pnpm contracts:emit-openapi` and commit `openapi/v1.yaml`. The amount routes are not in the OpenAPI file; do not add them.

- [x] **Task 3 - API: the key, the ids, the commit (AC 5-8)**
  - [x] 3.1 New `apps/api/src/lib/optional-idempotency.ts`: one small helper used by masking and the amount. Header absent → run. Header blank,
        over 255 characters or containing a comma → 400; `Array.isArray` alone never fires for this header (AC 6).
        Claimed with a result → return it. Claimed without → 409. Its contract, in its header: **`run` has committed when it resolves**.
        If `run` throws, release the key. If only `recordResult` fails, the change **is** saved: log it, release the key, return the result.
        Do not copy the drive-target version: it records before the commit. Do not move other modules onto the helper.
  - [x] 3.2 Codes: `nominee_bank_masking.idempotency_key_invalid` / `.idempotency_in_progress`; `pool.fixed_amount_idempotency_key_invalid` /
        `pool.fixed_amount_idempotency_in_progress`. Namespaces: `nominee-bank-masking:set:{pariwarId}`,
        `pool-fixed-amount:schedule:{pariwarId}`, `pool-fixed-amount:emergency:{pariwarId}`. TTL 24 h.
  - [x] 3.3 `nominee-bank-masking/handlers.ts`: wrap the write in the helper, with `-201` cl.2's reason stated at the call site. Delete the
        `randomUUID()`; use `mutate: async ({ auditId }) => …`. Inside `mutate`, in this order: the domain call; build the response
        (`toScheduleDto` can throw); `await closeScopeTx(request.scopeTx, true)`; return the response. Nothing that can throw may follow the commit,
        or a saved change gets a `_rolled_back` line. Otherwise the `field-worker/undo-handlers.ts` shape.
        `onSend` then does nothing, because `scopeSet` is already false.
        The hash drops `audit_id` and gains `expected_version`.
  - [x] 3.4 `directory-publication/handlers.ts`: the same id fix, hash fix and commit inside `mutate`, in the same order. **No key, no version check** (DL3).
  - [x] 3.5 `pool-fixed-amount/handlers.ts`: pass `expected_version` through. The helper wraps from `openScopeTx` to the audit event and the hook, so a
        replay repeats neither. Its transaction already commits before the audit event: keep that order. `reply.status(201)` stays **outside**
        the wrapper, so a replay is also a 201.
  - [x] 3.6 Register the masking conflict in `middleware/error-mapping/index.ts` → 409, beside the drive-target block. The amount conflict is already
        mapped by `translateFixedAmountError`.

- [x] **Task 4 - Admin screens (AC 9, 10)** - build to "Screen rules" S1-S7 below; they are the only copy
  - [x] 4.1 `client.ts` / `hooks.ts`: the three write calls take an `idempotencyKey` and send `idempotency-key`. On error, each hook refetches **only** for its
        version-conflict code (S5), without returning that promise. The amount hooks' `onSuccess` must keep **returning** the refetch
        promise. No key is made inside a hook.
  - [x] 4.2 Pages hold the key in a ref through the existing `attemptKey(ref, body)` (same body, same key; edited body, new key); clear it on success.
        Do not copy `DriveTargetPage`'s `??= newIdempotencyKey()`: it keeps the key after an edit, and the server would replay the old answer.
  - [x] 4.3 `MaskingScheduleForm`: take `currentVersion`; hand back the version seen when editing began. Take the idea from `DriveTargetForm`
        (`seededVersionRef`, a form being edited is not wiped), **not its effects**. When an edit is undone, that form takes the newest version but keeps
        showing the old value, so the next save replaces the newer setting without a refusal: defect 1 again. Here one effect re-seeds mode, days and
        version together (S2). **Trap:** the mode radio is a separate `useState`, so react-hook-form's `isDirty` misses it (S1).
  - [x] 4.4 `MaskingSchedulePage`: `errorMessage` treats **every** 409 as "no display name". Branch on `error.code`; an unknown 409 gets the
        `unexpected` words. That function also serves the **load** error: give saves their own, so a failed load never says "we do not know whether
        your change was saved" (S7). On a Pariwar change, reset the
        mutation and the key. Keep the focus move after Save (Story 11b.8).
  - [x] 4.5 `FixedAmountPage`: the version to send is `schedule[0]?.version ?? null`. **Not** `effective_version`: when a change is scheduled ahead, the
        newest version is the scheduled one, and `effective_version` would be refused every time. Each form follows S1-S3 on its own.
        The step-up resend sends the same body, so the same version and key.
  - [x] 4.6 After a successful amount save, reset that whole form (S3). Today everything stays. A date left behind would count as an edit and keep the
        old version, and the person's own next change would be refused.
  - [x] 4.6a The page shows `view.error` **instead of** the forms whenever `view.isError`. A failed refetch sets `isError` while the data is still held
        (probed), so one lost connection would hide both forms and the "could not reach the server" words. Hide the forms only when there is no data (S6).
  - [x] 4.7 `FixedAmountRoute`: render `<FixedAmountPage key={pariwarId} …>`. Today typed values survive a move to another Pariwar, and a version
        number from one Pariwar can match the other's.
  - [x] 4.8 The words below go in each module's `i18n-en.ts`.

- [x] **Task 5 - Tests** (see "Building the tests")
  - [x] 5.1 Write the AC 1, 2, 5, 7 legs first and watch them fail.
  - [x] 5.2 Update every existing caller (list below).
  - [x] 5.3 Run the mutants. Call a leg proven only if its mutant was run and went red.
  - [x] 5.4 `turbo run lint typecheck test`, the live-database suites for `domain` and `api`, the root gates in `scripts/ci-local.sh`, `a11y-axe`. Check
        the machine's load first; one heavy run at a time.
  - [x] 5.5 The browser pass (AC 14).

- [x] **Task 6 - Comments and records (AC 13)**
  - [x] 6.1 "pre-generated" audit anchor → the audit line's own id: `nominee-bank-masking-policy.ts` (header and `auditId`),
        `member/directory-publication.ts` (header and `auditId`), `schema/pariwar_nominee_bank_masking_schedule.ts`.
  - [x] 6.2 `fixed-amount.ts`, two `auditId?` doc-lines: *"The audit line id (written FIRST by the route)"* is false. The route passes nothing and the
        column stays NULL, as the schema file says.
  - [x] 6.3 The rejection lists in the headers of `nominee-bank-masking/handlers.ts` and `routes.ts`. In `error-mapping/index.ts` the drive-target
        block calls masking the counter-example: still true for `UngovernedNomineeBankMaskingChangeError`, no longer for the conflict.
  - [x] 6.4 `deferred-work.md`, dated lines, nothing deleted: the masking idempotency item promoted by `-201`; the 10.30 item on
        `requestPayloadHash`; the drive-target item on commit order (closed for masking and directory publication only; the drive target itself
        stays open).
  - [x] 6.5 Story 11b.3a, the `-201` review item: a dated line pointing here. Its other open boxes belong to AI-11b-5.
  - [x] 6.6 `epics.md`: a short section for 11b.24, so a sprint-planning run cannot drop it.
  - [x] 6.7 `sprint-status.yaml`: row and ledger entry; re-take the letter just before writing. AI-11b-3 becomes `done` only when this lands.

## Screen rules (both pages; each amount form on its own)

- **S1 - Being edited.** Masking: `isDirty || mode !== seededMode`. Amount, standard: the amount is not empty, or the date differs from the one the form
  started with. Amount, emergency: the amount or the reason is not empty, anyone is ticked, or the date differs from the one it started with.
- **S2 - Follow or freeze, both halves together.** Not being edited: the form shows the newest setting and holds the newest version. Being edited: what is
  typed and the version both stay as they were. When an edit is undone, the form goes back to following, value and version in the same step.
- **S3 - After a successful save** the whole form is reset: masking to the new setting with an empty reason; standard amount and date; emergency amount,
  date, reason and names. The version is the higher of the one loaded and the one in the save's own answer (`entry.version`; masking already writes its
  answer into the cache). `null` only when neither exists.
- **S4 - One message per form**, the first that applies: no connection; version conflict; any other save error; changed while editing. "Changed while
  editing" is never shown while a save is in progress, or it appears after the person's own save. After a lost answer it would also say "cannot be saved"
  beside "try again without changing anything", when trying again is right: the same key returns the first answer.
- **S5 - Reload after an error** only for a version conflict.
- **S6 - The forms stay on the page while there is data**, with a load error shown above them.
- **S7 - "No connection" words are for saves only:** when no answer came or it could not be read, and for a 502, 503 or 504 from a gateway, where the
  result is just as unknown. A failed load keeps today's words.

## Words on the screens (approved by BigDev 2026-12-26, `-668` item 2; use them exactly)

| Where | Words |
|---|---|
| Masking, conflict | This setting has changed since you started, so your change was not saved. Reload the page to see the current setting, then make your change again if you still want it. |
| Masking, changed while editing | This setting changed while you were editing. Your text is still here, but it cannot be saved over the newer setting. Reload the page to start from the current one. |
| Masking, under the version | If this number changes before you save, your change is refused instead of replacing the newer setting. |
| Amount, conflict | The contribution amount has changed since you started, so your change was not saved. Reload the page to see the current amount and any scheduled change, then enter yours again if you still want it. |
| Amount, changed while editing | The contribution amount changed while you were editing. What you typed is still here, but it cannot be saved over the newer change. Reload the page to start from the current one. |
| Both, still saving | This change is already being saved. Wait a few seconds and try again. If this message stays, reload the page. |
| Both, no connection | We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice. |

"Somebody else" is avoided on purpose: the other change may be the person's own, in another tab or in the page's other form.
Two gates read these files: the masking and directory copy may not use the adverbs listed in `nominee-bank-masking-terminology.test.ts` (it scans comments
too, and part of `hooks.ts`), and the microcopy gate refuses "receipt", "report" and "invoice" in admin code.

## Dev Notes

### Current state of each file, and what must survive

| File | Today | Keep |
|---|---|---|
| `packages/domain/src/claim/nominee-bank-masking-policy.ts` | validate → lock → read head → clamp start time → close head → `max(version)+1` → insert | the lock, the clamp, every governance check, "no head" meaning never set |
| `packages/domain/src/pool/fixed-amount.ts` | standard: 90-day check, then `insertNewHead`. Emergency: lock → start-date check → `insertNewHead` → attestation | the notice floor, the emergency start-date rule, `closeOpenHead`'s two cases, schedule and attestation written together |
| `apps/api/…/nominee-bank-masking/handlers.ts` | made-up id; commit in `onSend` | display name resolved on the server before the write; no bank field anywhere |
| `apps/api/…/directory-publication/handlers.ts` | the same | both directions always possible |
| `apps/api/…/pool-fixed-amount/handlers.ts` | opens its own transaction; commit → audit event → hook | eligibility checked **before** display names (a test pins it); rejected attempts audited |
| `apps/admin/…/pool-fixed-amount/FixedAmountPage.tsx` | two forms in one component's state | the step-up loop, the attestor list and its pruning, the Scheduled region |
| `apps/admin/…/nominee-bank-masking/*` | form re-seeds on every change of the setting | opens on the setting in force; `0` days is a real value; reason never pre-filled |

### Design notes

- **Pattern to copy:** Story 11b.13's drive target (`pool/drive-target-policy.ts`, `drive-target/handlers.ts`, `DriveTargetForm.tsx`), **except** its
  key helper (records before the commit; its repeated-header check never fires), its page's key handling, its form's re-seeding effects (Task 4.3), and
  its *"Somebody else"* wording.
- **Why the amount needs the key as well as the version.** With only a version check, a trustee whose first press worked but whose answer was lost
  presses again and is told the amount changed, when they changed it (`-201` cl.2).
- **A COMMIT whose answer is lost** can land and still look failed. The key is freed, the retry is refused with the conflict, and nothing is saved
  twice. For masking and the directory switch the audit log then also has a `_rolled_back` line for a change that is there.
  This is why the words say "has changed", not "somebody changed it". Known house-wide limit, recorded under other stories; not solved here.
- **A refused masking save leaves two audit lines**, the intent and its `_rolled_back`. That is how `withCompensatingAudit` works (ADR-0030) and how
  the drive target behaves. Do not add a pre-check outside the lock to avoid it.
- **Connections.** Claim the key before `openScopeTx` and record it after the commit, never inside the transaction. The amount routes already hold two
  connections (the scope hook's and their own).
- **The amount's `audit_id` stays NULL.** Its audit line is written after the commit, by design, as `schema/pool_fixed_amount_schedule.ts` records.
  NULL claims nothing; the defect is an id that points nowhere. Changing it means moving that module to another audit method: not this story.
- **Checked and not a defect:** four claim-intake handlers also make an id with `randomUUID()`. It is not stored in any table: `projectClaimState` only
  returns it, and the audit event only hashes it. Those files call `emitAuthAudit`, not `withCompensatingAudit`, so AC 11 does not flag them.
- **No new library.** Fastify, Drizzle, Zod, TanStack Query and react-hook-form are used only in ways already in these files.

### Building the tests

**Existing callers that will stop compiling or fail:**

- `packages/domain/tests/integration/claim/nominee-bank-masking-concurrency.spec.ts`: its main test asserts that **both** writers succeed as versions 1
  and 2. That is the defect. Rewrite it: B is refused with `actualVersion === 1`; one row, and it is A's.
- `…/claim/nominee-bank-masking-schedule.spec.ts`, `…/rls/nominee-bank-masking-schedule-policy-regression.spec.ts`
- `packages/domain/tests/pool/fixed-amount.test.ts`, `…/integration/pool/pool-fixed-amount.spec.ts`, `…/integration/pool/contribution-binding.spec.ts`
- `packages/contracts/tests/pools-fixed-amount.test.ts` (vitest does not type-check it: run it). Masking has no contract test: add one.
- `apps/api/tests/integration/pool-fixed-amount/fixed-amount.spec.ts`, `…/nominee-bank-masking/admin.spec.ts`,
  `…/public-pages/sahyog-vivran.spec.ts` (`setNomineeBankMaskingSchedule`)
- `apps/admin/tests/fixed-amount-page.test.tsx`, `apps/admin/tests/nominee-bank-masking-page.test.tsx`
- `apps/public/tests/web-audit/admin-web-audit.pw.ts` makes a real masking save from the page. No CI workflow runs it: run it by hand in the browser
  pass, or record it as not run.

**Existing "must be refused" tests that would pass for the wrong reason.** Once the version is required, a request without it is a 400 whatever else is
wrong with it. Give each of these a valid version, and check that it is refused for its own reason:

- masking `admin.spec.ts`: blank reason; day count out of range; the caller-supplied `effectiveFrom` / `changedByDisplay`. They check only for a 400:
  also assert the field named in the error.
- `pools-fixed-amount.test.ts`: every "rejects …" case of both request schemas. They check only `success === false`: also assert the issue's path.
- The 401, 403 and 404 cases on the three write routes also need a valid body: the body is checked before the session.

**New legs worth naming:**

- *Race* (AC 4): copy `drive-target-concurrency.spec.ts`. Assert `actualVersion`, because without the lock the `23505` path throws the same class with
  the same code, and the test would pass for the wrong reason.
- *Amount with a change scheduled ahead:* newest version 2, in force version 1. Sending 2 works; sending 1 is refused. At the route and on the page.
- *Stale emergency that would also fail the start-date rule:* gets the conflict, not `…backdated_before_head`.
- *Audit ids* (AC 7): compare the stored id with the id read from `audit_log_entries`. A "looks like a UUID" check passes on the defect.
- *Failed commit* (AC 8): wrap `closeScopeTx` with `vi.mock('…/multi-tenant/scope-tx.js')` so that one commit really rolls
  back (call the real `closeScopeTx(tx, false)`) and then throws. A mock that only throws leaves
  the rollback to `onSend`, so it would not test the commit inside `mutate`. Then read the row,
  the `_rolled_back` line, and a second try with the same key. `code-read.spec.ts` shows how to wrap a real module.
- *Display name missing* on the masking PUT: still its own 409 and its own words (no test exists today).
- *Pages:* a refetch with a newer version during an edit still sends the older one; a radio-only edit counts as an edit; two saves in a row send N and
  then N+1, also when the date was changed and when the reload after the first save fails; the same key on an unchanged retry and a new one after an edit.
- *Undone edit* (S2): start editing, a newer setting arrives, undo the edit. The form shows the newer setting, and the next save sends that setting's
  value and version.
- *Lost connection* (S4, S6, S7): the save and every load after it fail. The forms, the typed text and the "could not reach the server" words are all
  still there, and "changed while editing" is not. A failed first load does not show those words.

**Mutants**

| | Break | Must go red |
|---|---|---|
| M1 | the version check removed, in each of the three domain paths | AC 1 / AC 2 stale legs |
| M2 | the lock removed, masking and amount (for the amount, both the helper's and `insertNewHead`'s) | AC 4, through `actualVersion` |
| M3 | `randomUUID()` put back, each handler | AC 7 and the AC 11 fence |
| M4 | the commit moved back out of `mutate`, each handler | AC 8 |
| M5 | the page sends the newest loaded version | AC 9 |
| M6 | the page sends `effective_version` | the scheduled-ahead leg |
| M7 | the amount form's date not reset after a save | AC 10 |
| M8 | the page's 409 branch by code removed | AC 9, the wrong-words leg |
| M9 | an undone edit takes the version but not the value | AC 9, the undone-edit leg |
| M10 | the amount page hides the forms on any `view.isError` | AC 9, the lost-connection leg |
| M11 | the version after a save taken from the loaded schedule only | AC 10, the failed-reload leg |

Commands: always `env -u DATABASE_URL …` for a run that should not touch a database. The live suites use their own container and fresh database.
Read `packages/domain/tests` integration notes before adding an own-committing test: fresh Pariwar per test, no counts on shared tables.

### Previous story (11b.23) and recent work

- Its fixture repeated the reader's mistake, so every test was green. Here the equivalent is a test that checks the audit id's shape, not the line.
- Its fence was first a text search and missed two forms; it was rewritten to read parsed code. Do the same for AC 11.
- Both reviews found comments left false by the fix. Task 6 lists the ones known now; search again after the build.
- `closeScopeTx` has rethrown a failed COMMIT since 2026-10-15 (6.36a). The retrospective asked for the audit half; that is AC 8.

### Not in this story

- The drive target's own commit order, and its page's key handling (`11b-18` is about to change that module's authority). Dated line in Task 6.4.
- Two more drive-target defects found by the validation, recorded in `deferred-work.md`: `11b.24-V1` (an undone edit saves the old value over a newer
  one) and `11b.24-V2` (the repeated-key check never fires).
- `UngovernedNomineeBankMaskingChangeError` having no registered status, the masking start-time clamp and its hash, the day count missing from the audit
  locator: open 11b.3a review items, AI-11b-5.
- An idempotency key on the directory switch (10.30's deferred item keeps its trigger).
- Real member notifications for an amount change. The hook is still a placeholder.
- **Whether a second person must approve a change to the amount.** Today one person can make it alone. That is the Panel's question; the note, sent 2026-12-26 and not ruled yet, is
  `trustee-panel-routing-note-2026-12-26-second-approval-for-the-contribution-amount.md`. Do not build any part of it here.

### References

- `_bmad-output/implementation-artifacts/epic-11b-retro-2026-12-25.md` §5 items 3-4, §6, §7 (AI-11b-3)
- `.decision-log.md`: `2026-12-26-668`, `2026-09-05-201`, `2026-09-06-203`, `2026-08-16-123`, `-124`, `-125`, `2026-09-02-178`, `2026-09-04-190`
- `docs/adr/ADR-0030-compensating-audit-mechanization.md`; `packages/domain/src/audit/compensating.ts`
- `apps/api/src/modules/multi-tenant/index.ts` (`onSend`), `scope-tx.ts`; `packages/domain/src/idempotency/keyed-store.ts`
- `apps/api/tests/integration/drive-target/admin.spec.ts`: the audit-id, stale and replay legs to copy
- `_bmad-output/implementation-artifacts/11b-13-per-pariwar-drive-target-substrate.md`, `11b-3a-…md`

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), one session, 2026-12-27, worktree of this story, from `693b471f9`.

### Debug Log References

**Seen failing first.** The seven new domain legs (Tasks 1.1-1.5) were written first and failed, nothing else did. The API and page legs were written
together with their code, so they were ⛔ not watched failing first; the mutants below are their proof.

**Mutants: every one run, every one red, each on the legs named, files restored after each.**

| | Broken | Red |
|---|---|---|
| M1 | version check removed: masking; amount standard; amount emergency | stale legs and the race, each path on its own |
| M2 | lock removed: masking; amount (helper and `insertNewHead`) | the race legs, on `actualVersion` only |
| M3 | made-up audit id, both handlers | both audit-id legs and the fence |
| M4 | commit back in `onSend`, both handlers | both failed-commit legs: the `_rolled_back` line is missing |
| M5 | page sends the newest loaded version, each page | 2 masking legs, 7 amount legs |
| M6 | page sends `effective_version` | scheduled-ahead leg, both forms |
| M7 | dates not reset after a save | two-saves leg, both forms |
| M8 | conflict words by code removed, each page | words legs |
| M9 | an undone edit takes the version, not the value | undone-edit legs, text and radio |
| M10 | amount forms hidden on any load error | lost-connection leg, both forms |
| M11 | version after a save from the loaded schedule only | two-saves leg with a failed reload, both pages |
| more | radio not an edit; "changed" said while saving or over an error; key kept after an edit; error kept on a move to another Pariwar; route `key` removed; offline save held; reload after every error; key ignored by the server; failed attempt keeps its key; version optional on the wire | one or more legs each |

**Runs (all on this machine; not pushed, no CI run).** `turbo run lint typecheck`: 42/42. Root gates of `scripts/ci-local.sh`: 36/36. Live database, each on
its own fresh `postgres:16.16-alpine` database: `domain` 10,851 passed, 1 skipped; `api` 4,827 passed, 2 skipped. `a11y-axe` passed. Build 21/21; both
determinism jobs passed. Unit suites without a database: every package passed except `mobile`, which failed twice in the full run, one test each time and a
different one, both in `field-worker-people-render.test.ts` (its fixed wait ends while the page still says "Loading", with the machine at load 37 because
the gates ran beside it). That file passed 3 times alone, and the whole mobile suite passed with nothing else running (4,064). This story changes nothing in
`apps/mobile`. Dated line under `11b.5c-CF1`.
The two live suites ran on the final code. Lint, typecheck, the gates and the unit suites ran before one last change, to a comment in `pool/errors.ts`; the build ran after it.
Live suites of the other packages (`jobs`, `events`, `queue`, `channels`, `niyamavali-engine`, `validity-service`) were ⛔ not run.

**A deadlock in the tests (40P01), fixed.** `pool-fixed-amount.spec.ts` seeded its first version without the Pariwar's lock and then called a write path that
takes it; `contribution-binding.spec.ts`, beside it on the same shared Pariwar, takes them the other way round. Possible before this story. The seed now takes
the lock first.

**Browser pass (AC 14), 2026-12-27.** Real API, real admin app (Vite), headless Chromium, two signed-in sessions of two people, synthetic data on a throwaway
database. Seen, with the approved words: the masking conflict and the save after a reload; the amount conflict and the save after a reload; a stale emergency
refused after the step-up code, then accepted after a reload; "changed while editing" on both pages, the typed text still there; an undone edit showing the
newest setting; two saves in a row without a reload, both pages; a lost answer on masking (the server saved, the browser was cut off), its words, and one version
after pressing again. Every stored masking audit id matched its line. No page errors. The return to the tab was simulated with an event.
`admin-web-audit.pw.ts` was run by hand for the masking page: save 200, focus on the heading, axe 0 violations. The 11b.8 evidence files it rewrites were put back.
⛔ Not seen in a browser: "already being saved", a lost answer on the amount page, a failed first load, a production build, a phone. Those words are covered by
page tests only.

### Completion Notes List

- **AC 1-4.** Both settings compare the version the person saw with the newest one, inside the existing lock. A mismatch is a 409 with its own code; nothing is
  written. `expectedVersion` / `expected_version` is required and may be `null`.
- **AC 5-6.** New `apps/api/src/lib/optional-idempotency.ts`, used by the three writes. It records the answer after the commit, unlike the drive target's.
- **AC 7-8.** Masking and the directory switch store the audit line's own id and commit inside `mutate`.
- **AC 9-10.** Both pages follow S1-S7. The masking form has ONE effect that fills value and version together. The amount forms hold their version in
  `useSeenVersion`. The saved line on the masking page moved inside the form, so the form shows one message at a time.
- **AC 11.** `audit-id-minting-fence.test.ts` reads parsed code: 10 planted violations, 4 allowed cases. Its limits are in its header.
- **AC 12.** No migration, permission, role, notice period, panel rule or member-facing text. The drive-target module is not edited; one comment about it in
  `pool/errors.ts` said masking has no version check, and now says since when it does.
- **One choice the story does not name.** The three saves use `networkMode: 'always'`. By default the query library holds a save made offline, silently, until the
  connection returns, so the approved "could not reach the server" words would never have been shown in the case they were written for.
- **Found, not fixed: `11b.24-B1`** (`deferred-work.md`). Both suggested dates on the amount page are 5 hours 30 minutes early in India. Older than this story.
- **Since this story was written,** the Panel ruled the second approval (`2026-12-27-673`, row `7-21`). The line in "Not in this story" that says "not ruled yet" is
  out of date. Nothing of it is built here.
- **`main` moved to `d2744a477`** (6.39c landed) during the work; this branch is not rebased. A trial merge conflicts only in `.decision-log.md`,
  `deferred-work.md` and `sprint-status.yaml`. `AI-11b-3` stays open until this lands.

### File List

- `_bmad-output/implementation-artifacts/11b-3a-nominee-bank-public-presentation-and-masking-schedule.md` (changed)
- `_bmad-output/implementation-artifacts/deferred-work.md` (changed)
- `_bmad-output/planning-artifacts/epics.md` (changed)
- `apps/admin/src/api/client.ts` (changed)
- `apps/admin/src/api/hooks.ts` (changed)
- `apps/admin/src/modules/nominee-bank-masking/MaskingScheduleForm.tsx` (changed)
- `apps/admin/src/modules/nominee-bank-masking/MaskingSchedulePage.tsx` (changed)
- `apps/admin/src/modules/nominee-bank-masking/i18n-en.ts` (changed)
- `apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx` (changed)
- `apps/admin/src/modules/pool-fixed-amount/i18n-en.ts` (changed)
- `apps/admin/src/routes/FixedAmountRoute.tsx` (changed)
- `apps/admin/tests/fixed-amount-page.test.tsx` (changed)
- `apps/admin/tests/fixed-amount-route.test.tsx` (new)
- `apps/admin/tests/nominee-bank-masking-page.test.tsx` (changed)
- `apps/api/src/lib/optional-idempotency.ts` (new)
- `apps/api/src/middleware/error-mapping/index.ts` (changed)
- `apps/api/src/modules/directory-publication/handlers.ts` (changed)
- `apps/api/src/modules/nominee-bank-masking/handlers.ts` (changed)
- `apps/api/src/modules/nominee-bank-masking/routes.ts` (changed)
- `apps/api/src/modules/pool-fixed-amount/handlers.ts` (changed)
- `apps/api/tests/integration/directory-publication/admin.spec.ts` (changed)
- `apps/api/tests/integration/nominee-bank-masking/admin.spec.ts` (changed)
- `apps/api/tests/integration/pool-fixed-amount/fixed-amount.spec.ts` (changed)
- `apps/api/tests/integration/public-pages/sahyog-vivran.spec.ts` (changed)
- `apps/api/tests/integration/settings/failed-commit.spec.ts` (new)
- `apps/api/tests/unit/audit-id-minting-fence.test.ts` (new)
- `apps/api/tests/unit/optional-idempotency.test.ts` (new)
- `openapi/v1.yaml` (changed)
- `packages/contracts/scripts/emit-openapi.ts` (changed)
- `packages/contracts/src/nominee-bank-masking/masking.ts` (changed)
- `packages/contracts/src/pools/fixed-amount.ts` (changed)
- `packages/contracts/tests/nominee-bank-masking.test.ts` (new)
- `packages/contracts/tests/pools-fixed-amount.test.ts` (changed)
- `packages/domain/src/claim/nominee-bank-masking-policy.ts` (changed)
- `packages/domain/src/member/directory-publication.ts` (changed)
- `packages/domain/src/pool/errors.ts` (changed)
- `packages/domain/src/pool/fixed-amount.ts` (changed)
- `packages/domain/src/schema/pariwar_nominee_bank_masking_schedule.ts` (changed)
- `packages/domain/tests/integration/claim/nominee-bank-masking-concurrency.spec.ts` (changed)
- `packages/domain/tests/integration/claim/nominee-bank-masking-schedule.spec.ts` (changed)
- `packages/domain/tests/integration/pool/contribution-binding.spec.ts` (changed)
- `packages/domain/tests/integration/pool/pool-fixed-amount-concurrency.spec.ts` (new)
- `packages/domain/tests/integration/pool/pool-fixed-amount.spec.ts` (changed)
- `packages/domain/tests/integration/rls/nominee-bank-masking-schedule-policy-regression.spec.ts` (changed)
- `packages/domain/tests/pool/fixed-amount.test.ts` (changed)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (changed)
- this story file (changed)

## Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-26 | Created by `bmad-create-story 11b.24` at `7afcfc473`. DL1-DL3 open. Not validated by a second pass. |
| v1.1 | 2026-12-26 | DL1-DL3 answered, all as recommended (`-668`, `a727facbb`). Words approved. Task 0.2 done. The second-approval question named as out of scope. |
| v1.2 | 2026-12-26 | Validated by `bmad-create-story validate`: 13 findings, BigDev *"all"*. **Must fix:** the form named as the pattern repeats defect 1 when an edit is undone; a reload after a lost connection hides the amount forms; two approved messages could contradict each other; a date left in the form refused the person's own next save; existing refusal tests would pass because the version is missing. **Also:** repeated keys, load and save words separated, no false "changed" message after one's own save, response built before the commit, gateway errors, no audit line for a refused key, the version carried by a `23505`, three test notes. New section "Screen rules". No decision, wording or scope changed; `-668` stands. |
| v1.3 | 2026-12-26 | Rebased onto `main` `488072619` (7.14 landed). Baseline and commit map updated; no requirement changed. |
| v1.4 | 2026-12-27 | Built by `bmad-dev-story 11b.24`: Tasks 0-6 done, status `review`. Every mutant red, browser pass done, `11b.24-B1` deferred. Not pushed, not rebased onto `d2744a477`. |
