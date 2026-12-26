---
baseline_commit: e34e308eb
---

# Story 11b.23: The nominee's name shows on both drive lists `[CORRECTIVE]`

Status: done

**Landed (2026-12-26; BigDev: *"once Github ci run is success, land it, push the records and pull main"*).** PR #425, `305baea30..70929d787`, fast-forward, 12 commits, SHAs unchanged, `scripts/land.sh 425`; `ci.yml` on the PR tip run `51950460564`, 52/52; `main` run `51952166375` on the landed tip: attempt 1 51/52, attempt 2 52/52. The one red job on
attempt 1 was `integration-tests (domain)`: `packages/domain/tests/integration/claim/peer-mesh-request-concurrency.spec.ts` (Story 6.27c), a
two-connection race test this story does not touch; it passed on the PR run of the same commit and in this branch's own live run. Only that
job was re-run. It is recorded as `11b.23-CF1` in `deferred-work.md`. `code-escrow-mirror` was red on the push as on the ones before it
(`MIRROR_DESTINATION_URL` unset, Story 0.3 Task 8). This supersedes "Not pushed" and "until this lands" in the lines below.
**`/sahyog` and the members' drive list now show nominee names from real claims for the first time** (`-205` cl.1, `-206` cl.2, `-190` cl.3).
Each uncached list page writes one key-use audit row per drive with bank details, up to 50 (AC 7). Merged is not live: nothing is in
production, `D5-subject` (i) stays OPEN, and deferred item `11b.23-CR2-W1` is owed before any public page goes live. AI-11b-1 is `done`.

<!--
v1.0 (2026-12-26) - CREATED by bmad-create-story 11b.23 at e34e308eb (= origin/main), worktree
.claude/worktrees/11b-23-nominee-name-read-under-the-wrong-encryption-class, branch
story/11b-23-nominee-name-read-under-the-wrong-encryption-class. Upstream is origin/main: push the first time with an explicit refspec.
The worktree has no node_modules yet: run `pnpm install` in it first.

NUMBERS: decision id: NONE needed | migration: NONE | permission key: NONE | feature flag: NONE | ADR: NONE | roster row: NONE (a dated line on Row 73)
v1.1 (2026-12-26) - VALIDATED by reading (bmad-create-story validate, fresh context); eight changes, listed in the Change Log. No test was run.
Ledger letter: re-take it immediately before writing; three other sessions were writing entries on 2026-12-26.
Code pointers (file:line) were read at e34e308eb and will drift: re-read the FUNCTION they name.
[run] = executed at create-story. Everything else about the code was found by reading, not by running it.
-->

## Story

As a **member or a visitor looking at the list of Sahyog Drives**,
I want each drive to show the name of the nominee it is for,
so that the list says who the money goes to, as the Trustee Panel ruled it should.

## The defect

The nominee's name is stored encrypted, and part of the encryption is a label (the *field class*). It is written with the label
`claim_nominee_bank`. Two lists read it with the label `member_kyc`. A wrong label makes decryption fail, every time.

| | Where | Label |
|---|---|---|
| The only writer | `encryptNomineeBankField`, `apps/api/src/modules/claims/nominee-bank-crypto.ts` | `claim_nominee_bank` |
| **Public list - broken** | `sahyogDrive` handler, `apps/api/src/modules/public-pages/handlers.ts:453` (`encryption.decryptKycField`) | `member_kyc` |
| **Members' list - broken** | `resolveDriveList`, `apps/api/src/modules/member-pool/handlers.ts:668` (`decryptKycField`) | `member_kyc` |
| Single-drive pages, pay screen, staff name check - correct | `decryptNomineeBankField` / `decryptNomineeBankFieldSoft` | `claim_nominee_bank` |

[run] On the built domain package with the fake KMS, a value encrypted as `claim_nominee_bank` reads back with that class, and
`decryptKycField` throws `Unsupported state or unable to authenticate data`.

Both lists catch the error, log it, and show no name. That looks the same as "no bank details collected", so nobody noticed.

**Why every test is green:** the fixture makes the same mistake as the reader. `seedDrives` (`tests/integration/public-pages/_fixture.ts:195`)
writes the name with `encryptKycField`, a value production can never hold. The members' list has no live-database test with a nominee at all;
its one nominee test (`tests/unit/member-drive-list-handler.test.ts`) mocks `decryptKycField` and asserts that the **wrong** helper is called.

**Source:** Epic 11b retrospective, action **AI-11b-1**. First recorded 2026-09-14 (`deferred-work.md`, "GROUP B re-review" of 11b-17).

**Done when:** a name written by the real writer shows on both lists.

## Rulings this story relies on (quoted; do not re-open)

- **`2026-09-07-205` cl.1** (Trustee-ratified): *"The public Sahyog Drive INDEX row carries the nominee's name"*, full form, under the label
  **"Nominee Name"**. cl.3: up to fifty names on one public page was put to the Panel *"and ACCEPTED"*.
- **`-205` cl.4 and cl.9:** no foreign key, no match rule, no `member_nominees` join; no other bank value reaches the list; no hiding by claim outcome.
- **`-205` cl.5:** *"OMIT THE NAME, KEEP THE ROW"* when a name cannot be decrypted.
- **`2026-09-07-206` cl.2** (Trustee-ratified): the name shows on **Live, Closed and Verified** rows.
- **`2026-09-13-215`:** the two accounts may carry two different holder names. The list shows the first account's; decrypting only one stays correct.
- **`2026-09-04-190` cl.3** (Trustee-ratified; *added 2026-12-26 by the second code review, CR2-P6: the clauses above rule the PUBLIC list only*): *"A
  LOGGED-IN MEMBER SEES THE COMPLETE BANKING INFORMATION"*, *"**member > public**, ⛔ never less"*. This is the clause the members' list rests on;
  its contract (`packages/contracts/src/contributions/member-drive-list.ts`, `nomineeName`) says so: the name is on the public index, so cl.3 makes it a floor.

This story makes a ruled disclosure work. It decides nothing new, so it needs no decision entry and no Panel note.

**Say it plainly in the landing record:** once this lands, `/sahyog` and the members' list show nominee names from real claims for the first time.
Nothing is in production. `D5-subject` (i), the open question of whose consent covers the account holder's name, stays **OPEN** and is not touched here.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. Which drives are listed, and who may see them, stay as they are.

## Acceptance Criteria

1. **Public list.** `GET /api/v1/p/:pariwarId/public-pages/sahyog-drive` returns `nomineeName` equal to the first account's holder name, for a
   name written with `encryptNomineeBankField`.
2. **Members' list.** `GET /api/v1/member/drive-list` returns the same `nomineeName` for the same drive.
3. **Real writer, end to end.** One live-database test records the two accounts through the real route
   (`POST /api/v1/member/claims/:claimCaseId/nominee-bank`) with **two different** holder names, then reads the drive on four surfaces: both lists
   and both single-drive routes. All four give the first account's name. The second name appears on neither list. The field is `nomineeName` on both
   lists and on `GET /api/v1/member/drive-detail/:driveToken`; on the public single-drive route it is
   `drive.nomineeBankAccounts[0].accountHolderName`.
4. **A bad value still costs only the name.** On **each** list, for (a) a corrupt value and (b) a value encrypted as `member_kyc`: status 200, the
   row is present, `nomineeName` is `null`, and the text of `NOMINEE_BANK_DECRYPT_FAILED_SENTINEL` is not in the body. A drive with no bank
   details also gives `null`.
5. **Fixtures use the writer's helper.** Every API test fixture that stores a readable holder name encrypts it with `encryptNomineeBankField`. None
   spells the class by hand, and none uses `encryptKycField` for it, with **one** deliberate exception: the wrong-class value AC 4(b) needs, written
   only through the `seedDrives` option `nomineeNameWrongClass`.
6. **A fence.** A unit test fails if any file under `apps/api/src`, `apps/jobs/src` or `packages/domain/src` passes a nominee-bank ciphertext
   property to a decrypt helper other than
   `decryptNomineeBankField` or `decryptNomineeBankFieldSoft`. It has a planted violation that it must catch.
7. **Nothing else moves.** No change to contracts, page copy, SQL, migrations, permissions, cache headers, rate limits, decrypt concurrency or the
   number of decrypts per row. The single-drive handlers change in comments only. **One side effect is expected and stays:** each nominee decrypt now
   succeeds, so it writes one key-use row to the audit chain (see "What will look different"). The KMS audit hook is not removed, skipped or batched.
   *Dated note, 2026-12-26 (second code review, CR2-P6) - the AC above is as written and is not edited:* ONE exception to *"The single-drive
   handlers change in comments only"* was approved by BigDev after the first code review (11b.23-CR-W1). The public single-drive handler,
   `sahyogVivran`, now uses the lower-case Pariwar id for everything (`04b7c34a3`). Nothing else in AC 7 moved. See "Review Findings".
8. **No comment is left false.** The comments listed in Task 4 are true after the fix.
9. **Seen on a screen.** The name is seen on `/sahyog` in a browser (Live and Closed rows, 360 and 1280 px, English and Hindi) and on the drive list
   in the Android emulator. What was not seen is recorded as not seen.

## Tasks / Subtasks

- [x] **Task 0 - Before code**
  - [x] 0.1 `git fetch origin`. Re-read the two readers and `_fixture.ts` if `main` moved past `e34e308eb`.
  - [x] 0.2 `pnpm install` in the worktree. Use absolute paths inside it; never `cd` to the main checkout.
  - [x] 0.3 Check whether `11b-18` or `11b-24` has started. `11b-18` edits the drive target, near these handlers.

- [x] **Task 1 - Make the tests able to see the bug (AC 3, 4, 5). Do this FIRST and watch it fail.**
  - [x] 1.1 `apps/api/tests/integration/public-pages/_fixture.ts`: encrypt the holder name with `encryptNomineeBankField`. Update the header line and
        the `nomineeName` doc-block to say which class it uses. Add the option `nomineeNameWrongClass?: boolean`, which encrypts the same name with
        `encryptKycField`; its doc-block says it exists only for AC 4(b).
  - [x] 1.2 `apps/api/tests/real-data-test/real-data-world.test.ts:670` (memorial drives): the same change. This is the second wrong-class seeder.
        Add `encryptNomineeBankField` to the file's `realWriters` list (near line 889). CI skips this file and only type-checks it; the posture `ii` run in
        Task 5.2 is what exercises this change.
  - [x] 1.3 `apps/api/tests/integration/contributions/member-drive-detail.spec.ts` and `public-pages/sahyog-vivran.spec.ts`: replace the local `enc`
        helper that spells `fieldClass: 'claim_nominee_bank'` with `encryptNomineeBankField`. The stored values are equivalent.
  - [x] 1.4 New `apps/api/tests/integration/contributions/nominee-name-on-drive-lists.spec.ts` with the AC 3 and AC 4 legs (see "Building the test").
  - [x] 1.5 Run the changed specs **before** touching the handlers. Expected red: the two name legs in `sahyog-drive.spec.ts` (the decrypt leg and
        the p95 leg's `nomineeName !== null` check), the list legs of AC 3, and the AC 4(b) legs on **both** lists (today's readers decrypt the wrong-class
        value and show it). Expected green before and after, as controls: the corrupt-value and no-bank-details legs, and both single-drive legs.
        Record the output.

- [x] **Task 2 - The fix (AC 1, 2, 4, 7)**
  - [x] 2.1 Public list: call `decryptNomineeBankField(row.nomineeAccountHolderNameCiphertext, pariwarId, deps.encryption)`.
  - [x] 2.2 Members' list: the same call.
  - [x] 2.3 Keep both `catch` blocks, both log lines and `.trim() || null` as they are.
  - [x] 2.4 `tests/unit/member-drive-list-handler.test.ts`: mock `../../src/modules/claims/nominee-bank-crypto.js` with `importActual` plus an override of
        `decryptNomineeBankField`. The nominee leg asserts the new helper was called with `'ct-nominee'` and `decryptKycField` was **not** called.
        Add a success leg.

- [x] **Task 3 - The fence (AC 6)**
  - [x] 3.1 New `apps/api/tests/unit/nominee-bank-field-class-fence.test.ts`. Take the property names from the schema, not a typed list: the keys of
        `schema.claimNomineeBankAccounts` whose `piiColumn` class is `claim_nominee_bank` (see `piiConfigOf` in
        `packages/domain/tests/schema/claim-nominee-bank-vpa.test.ts`). Match any property or variable whose
        name **ends in** one of those keys, ignoring case. That covers the alias `nomineeAccountHolderNameCiphertext`, and later aliases, with no typed list.
  - [x] 3.2 Scan `apps/api/src`, `apps/jobs/src` and `packages/domain/src` (`decryptKycField` is callable from all three; the last two have no
        nominee-bank decrypt today) with `stripComments` from `tests/unit/_strip-comments.ts`. Match a decrypt helper whose **first argument** ends in one of
        those names, including when the call is split over lines, as both broken calls are.
  - [x] 3.3 Controls: a planted `encryption.decryptKycField(\n row.nomineeAccountHolderNameCiphertext,` must be caught, and the scan must find at least
        the known correct calls (an empty scan must fail).
  - [x] 3.4 *(3.2's `stripComments` text scan was replaced by a parse of the code at `d9db53db1`, CR-P1; more limits added to the header by CR2-P5.)*
        State its limit in the header: it reads text. A value passed through a plain variable escapes it, as the public single-drive `soft(...)`
        helper already does, and so does a direct `decryptTier1(parseEnvelope(x), ...)`. AC 3 is the real proof.

- [x] **Task 4 - Comments that are, or become, false (AC 8)**
  - [x] 4.1 `member-pool/handlers.ts`, in `resolveDriveDetail` above `nomineeName:`: the block "THE SURFACES ARE NOT SYMMETRIC TODAY". After the fix
        they are. Replace it with the current fact and one dated line naming this story.
  - [x] 4.2 The wrong reason *"EQUAL destinations for the SAME nominee"*, corrected by `-215` on the member side only, still stands at:
        `public-pages/handlers.ts:431`, `packages/domain/src/pool/public-read.ts:678`,
        `packages/domain/tests/integration/pool/sahyog-drive-public-read.spec.ts:65` and `:240`, `sahyog-drive.spec.ts:825`. The same false reason is in
        `apps/api/tests/integration/contributions/member-drive-detail.spec.ts:55` (*"the SAME nominee" twice*), beside a sentence that contradicts it.
        The true reason: the row has room for one name; the accounts are a payment channel for the claim and may name two people. **Comments only. The one-decrypt behaviour is right.**
  - [x] 4.3 Search `apps packages` for other text that says the list name is always `null` or is read as KYC. Include `packages/contracts/src`.
  - [x] 4.4 `packages/i18n/locales/{en,hi}/sahyog-shared.json`, `$comment.index_line`: *"RENDERED NOWHERE YET"* and *"BOTH dark"* have been false since
        11b.14. Correct that sentence with a dated note, in both files. **Only the `$comment` changes; no copy string does.** Then run the i18n suite.

- [x] **Task 5 - Prove it**
  - [x] 5.1 Mutants, each run and recorded: (M1) public reader back to `decryptKycField`; (M2) member reader back; (M3) both readers **and** `_fixture.ts`
        back. M3 is today's `main`: AC 3 and AC 4(b) must go red. Say "proven RED" only for legs that were run against their mutant.
  - [x] 5.2 Browser pass and emulator pass (AC 9). Seed with the Real Data Test world, which after Task 1 uses the right class: `REAL_DATA_TEST=1
        REAL_DATA_POSTURE=i DATABASE_URL=<a THROWAWAY database> pnpm --filter @twt/api exec vitest run tests/real-data-test/real-data-world.test.ts`
        (the file's header has the rest). It keeps listening while you look. Run it again with posture `ii`, the only one that seeds the memorial drives
        of Task 1.2. For the emulator add `REAL_DATA_PORT=3000` (the sign-in code is then at `GET /otp` on port 3001).
        **The run deletes and rewrites tracked Row 73 evidence** in `_bmad-output/research/epic-11b-validation-gates-evidence/real-data/`. This is a look
        at the pages, not the Row 73 (a) re-run: afterwards `git restore` that folder, delete any new `done-*` file in it, and do not record the leg as run.
        In the app, check that the row's spoken label includes the name.
  - [x] 5.3 Before a PR: `turbo lint typecheck test`, then the live-database suites, then the root gates.

- [x] **Task 6 - Records**
  - [x] 6.1 `deferred-work.md`: mark the wrong-class item closed by this story's edit, except its last sentence (see "Out of scope"). Mark the
        "`-215`'s correction is landed in the MEMBER path and NOT in the PUBLIC one" item closed by Task 4.2.
  - [x] 6.2 `inventory-roster.md` Row 73: a dated line. The 2026-12-19 harness runs showed the nominee's name only because the seed used the reader's
        class; the real application would have shown none. The re-run already owed under (a) must use the corrected seed. No leg changes state.
  - [x] 6.3 `epics.md`: a short Story 11b.23 section after 11b.22, so AI-11b-7's backlog does not grow.
  - [x] 6.4 `sprint-status.yaml`: the row, and AI-11b-1 -> `done` when it lands. *(Ticked for the row only. The AI-11b-1 half is owed at
        landing and is NOT done: it is still `open`.)*

### Review Findings

Reviewed `e705b7e3e..73c0e964f` on 2026-12-26. Both list handlers use the writer's field class and preserve the existing guards, per-field failure handling and audit hook. The two focused unit suites passed 20 tests and the five affected API integration suites passed 113 on a fresh PostgreSQL 16 database. The review relied on the recorded browser and emulator observations for AC 9.

- [x] [Review][Patch] **11b.23-CR-P1 · Medium · AC 6** — Detect direct reads through indexed accounts and literal property access. The scan missed both `decryptKycField(accounts[0]!.accountHolderNameCiphertext, p, enc)` and `decryptKycField(row['accountHolderNameCiphertext'], p, enc)` in review tests. It can also count quoted examples as calls. Add controls for these forms and check that each list's holder-name call is detected. The member detail calls alone can satisfy the current file check. [apps/api/tests/unit/nominee-bank-field-class-fence.test.ts:48–51,80–104]
- [x] [Review][Patch] **11b.23-CR-P2 · Medium · AC 3** — Confirm the second holder exists before relying on its absence from the lists. Assert that the public detail response returns both names in rank order. Writing the first name twice still passes the current checks. [apps/api/tests/integration/contributions/nominee-name-on-drive-lists.spec.ts:120–142]
- [x] [Review][Patch] **11b.23-CR-P3 · Medium · AC 2 and 4** — Add readable Closed and Verified drives alongside the Live control and assert their names on both lists. Both Closed rows currently expect null. Suppressing all non-Live names on the members' list passes. [apps/api/tests/integration/contributions/nominee-name-on-drive-lists.spec.ts:158–183]
- [x] [Review][Patch] **11b.23-CR-P4 · Low · AC 4** — Verify that the corrupt fixture contains a bank row with the deliberately corrupt value. Skipping its insert produces the same result as the no-details case and passes both checks. Use the claim IDs returned by `seedDrives` to distinguish the two cases. [apps/api/tests/integration/contributions/nominee-name-on-drive-lists.spec.ts:158–169,185–200]
- [x] [Review][Patch] **11b.23-CR-P5 · Low · AC 7** — Exercise both decrypt helpers in the invalid-row guard tests. Give each malformed row a nominee ciphertext and assert that neither helper ran. The current row defaults to a null nominee and the guard test checks only the KYC mock. [apps/api/tests/unit/member-drive-list-handler.test.ts:191–218]
- [x] [Review][Patch] **11b.23-CR-P6 · Low · AC 8** — Correct the remaining description of both names as KYC fields in the member handler and unit test. Document the fixture's two failure flags, which can create a bank row even when the name is omitted, and qualify the “never encryptKycField” statement. [apps/api/src/modules/member-pool/handlers.ts:318, apps/api/tests/unit/member-drive-list-handler.test.ts:11,199, apps/api/tests/integration/public-pages/_fixture.ts:6,56–80]
- [x] [Review][Defer] **11b.23-CR-W1 · Medium** — An uppercase Pariwar UUID gives the first holder's name on the public list and null on the public detail route. The detail reader uses the raw URL value. AC 7 limits detail-handler edits to comments. [apps/api/src/modules/public-pages/handlers.ts:1116–1119] — deferred, pre-existing. **CLOSED 2026-12-26** by `04b7c34a3`, on BigDev's approval ("yes"), as an exception to AC 7

**Additional review checks.** A temporary Vitest transform applied the three changes described in P2–P4 together. All 12 tests in `nominee-name-on-drive-lists.spec.ts` and all 7 in `member-drive-list-handler.test.ts` still passed. Separate probes confirmed P1 and W1 and verified the two distinct names on the unchanged detail route with a lowercase ID. No transform was saved in the repository.

#### Second review (2026-12-26, `e705b7e3e..8e31da34e`)

Three layers, in parallel, by reading only: no test was run and no file was changed by them. Weight was put on the 528 lines written after the
first review (`d9db53db1`, `04b7c34a3`), which had not been reviewed. Both list readers and the lower-case change in `sahyogVivran` were found
correct; AC 1-6 and AC 8 (Task 4's list) are met at the tip; P1-P6 and W1 are resolved. No decision is needed. Six patches, three deferred, fifteen dismissed.

- [x] [Review][Patch] **11b.23-CR2-P1 · Medium · Task 5.3** — Rebase, re-letter, and run the full checks on the rebased tip. `origin/main` is at `b36f5c8fe` (6.22c), 45 commits past this branch's base. A trial merge conflicts only in `sprint-status.yaml`; the code merges cleanly. Ledger letter `2026-12-26aw` is now used by both this branch (`0935bc728`) and 6.22c, so this branch's entry needs a new letter. The runtime change `04b7c34a3` has had no full run (the 4,744-test run was on `d9db53db1`), and the other packages' suites, the live suites outside the API and `a11y-axe` have not been run since the build. [_bmad-output/implementation-artifacts/sprint-status.yaml]
- [x] [Review][Patch] **11b.23-CR2-P2 · Medium · checklist family 13 (d), AC 9** — The members' app row has no automated test with a nominee name. `apps/mobile/tests/unit/drive-list-render.test.ts` never renders one, so the line *"{district} · Nominee: {name}"* and the spoken label that carries it rest on the one emulator pass. This story is what makes that line reachable on real data. Add a leg with a name (the line and the row's `accessibilityLabel` include it) and one without (district only). "What will look different" says render tests already cover rows with names; that is true of the public site only, so correct the sentence. [apps/mobile/components/drive-list/MemberDriveList.tsx:571, apps/mobile/tests/unit/drive-list-render.test.ts]
- [x] [Review][Patch] **11b.23-CR2-P3 · Low · AC 5 side effect** — Nothing now pins the class label apart from the helper. Task 1.3 replaced the two fixtures that spelled `fieldClass: 'claim_nominee_bank'` by hand; they were the only tests that would fail if `CLAIM_NOMINEE_BANK_FIELD_CLASS` changed. Today a change to that constant moves the writer, all readers and every fixture together: every stored value becomes unreadable and every test stays green. AC 4(b) proves only that the class is not `member_kyc`. Add one assertion that the constant equals the class the schema declares for the table's columns. [apps/api/src/context.ts:201, apps/api/tests/unit/nominee-bank-field-class-fence.test.ts:31]
- [x] [Review][Patch] **11b.23-CR2-P4 · Low · AC 8** — Two comments are still false. (a) `member-pool/handlers.ts:528`, a sentence this branch re-worded, still says a decrypt failure is *"an external system's transient fault that self-heals on retry"*; this story is the counter-example (a wrong class fails for ever). (b) `packages/i18n/tests/sahyog-shared-dark-copy.test.ts:11` still says of `{amount}` and `{nominee_name}` *"NEITHER is on a public wire today"*, false since 11b.14 and the twin of the sentence Task 4.4 corrected. [apps/api/src/modules/member-pool/handlers.ts:528, packages/i18n/tests/sahyog-shared-dark-copy.test.ts:11]
- [x] [Review][Patch] **11b.23-CR2-P5 · Low · AC 6, Task 3.4** — The fence's header leaves out limits it has. It does not see: a helper imported under another name or one whose name does not start with `decrypt`; a ciphertext passed inside an object or array, or not as the first argument; `await row.x` as the argument. It checks the class only, never the Pariwar id passed with it. And it can flag correct code: a later table with a column of the same name (another `ifscCiphertext`) would be reported, and the header should say that the answer then is to narrow the fence, never to move that reader to the nominee helper. Header text only. [apps/api/tests/unit/nominee-bank-field-class-fence.test.ts:14]
- [x] [Review][Patch] **11b.23-CR2-P6 · Low · checklist family 10** — Record sentences the review fixes left behind, in this file: AC 7 still reads *"The single-drive handlers change in comments only"* with no note of the W1 exception beside it (add a dated note, do not rewrite the AC); *"The fix is two calls"* and the Files table row for `public-pages/handlers.ts` leave out `04b7c34a3`; *"It reads text and covers one table"* (also in the `deferred-work.md` append) is no longer true of the fence, which parses code; Task 3.2 still names `stripComments`; the File List does not mark `sahyog-vivran.spec.ts` as carrying a CR-W1 test; the "Not seen" line leaves out English Live rows on the emulator, and that the Verified row and the memorial drive's name in the browser were read from page text; "Rulings this story relies on" quotes no clause for the members' list (`2026-09-04-190` cl.3, *"member > public, never less"*, is the one the contract cites).
- [x] [Review][Defer] **11b.23-CR2-W1 · High at go-live** — On the three other public routes a Pariwar id typed in capitals can write an audit row that can never be verified. `memberDirectory`, `sahyogDrive` and `inMemoriam` pass the id as typed to the abuse check, which writes it into the audit chain; the chain's hash is computed over the id as typed and Postgres stores it lower-case. One anonymous request with a capital-letters id and `page=40` is enough (`deep_page_access` fires on a single request), and the table is append-only. Traced by reading, not run. `04b7c34a3` fixed the same fault for `sahyogVivran`'s line only. The record `R13.3a-8` says *"No live defect: every current caller passes a DB-sourced, token-signed or branded id"*; these three callers show that sentence is wrong. [apps/api/src/modules/public-pages/handlers.ts:184, :378, :621; packages/domain/src/audit/write.ts:156] — deferred, pre-existing
- [x] [Review][Defer] **11b.23-CR2-W2 · Low** — A key-service outage shows on both lists as "no nominee name", and `/sahyog` caches that page for five minutes. Both lists turn every decrypt failure into `null`; the single-drive pages, In Memoriam and the contributor reads tell an outage from one bad value and fail the request instead. The code is old (the deceased member's name on the same lists behaves the same way) but it could not be seen while the name was always `null`. [apps/api/src/modules/public-pages/handlers.ts:455, apps/api/src/modules/member-pool/handlers.ts:668] — deferred, pre-existing
- [x] [Review][Defer] **11b.23-CR2-W3 · Low** — The memorial writer encrypts with the Pariwar id from the member's session, not a branded one. If that id ever carried capitals (the one source found by reading is `DEFAULT_SIGNUP_PARIWAR_ID` set that way), the public page can no longer read such a memorial from any address; before `04b7c34a3` a direct API call with the same capitals could. Not traced to a real deployment value. [apps/api/src/modules/memorial/handlers.ts:644] — deferred, pre-existing

**Dismissed, with the reason (15).** The page calling the first account's holder *"nominee of"* a name nothing has verified, and showing it while `D5-subject` (i) is open: both ruled, `-205` cl.4 (*"the Panel ruled the exposure **knowing** the value is unverified"*) and cl.3 (*"PUT TO THE PANEL AND ACCEPTED"*). The key-use audit rows per list page: stated in AC 7, and the same posture the public member directory has had since 11a.3. `ids.pariwarId` does lower-case (`branded-ids.test.ts:33`). The "no failure text" assertion can fail (the sentinel has no character JSON escapes). The detail page cannot show the second holder (`resolveSummaryNomineeName` reads the first only). The other ten were checked in the code and found handled or not real.

## Dev Notes

### Choices made here (the author's; change them if the code says otherwise)

| | Choice | Why |
|---|---|---|
| C1 | Use `decryptNomineeBankField`, which throws, not `...Soft` | Both lists already catch, log with the pool or component, and return `null`. `Soft` returns a **text** on failure, `[unavailable — could not be shown]`, which would be published as a person's name unless every caller remembers to filter it |
| C2 | Pass the branded `pariwarId`, as today | `ids.pariwarId()` lower-cases, and the Pariwar id is part of the encryption context. `pariwarIdStr` is the raw URL text on the public route |
| C3 | Keep `.trim() \|\| null` | Intake accepts English-script names only (`EnglishScriptName`), so an invisible-only name cannot be entered. The single-drive half of that question is a separate deferred item |
| C4 | A narrow fence for this one table | It catches this exact mistake. A check over every encrypted column is a bigger design (see "Out of scope") |

### What will look different

- **Live rows:** the "Nominee Name" cell fills in.
- **Closed and Verified rows:** the cell fills in, and the summary sentence changes. No family name is published today (no clause is pinned), so with no
  nominee either, `selectIndexLineVariant` returned `null` and **no sentence showed**. Now the `no_family` sentence does:
  *"{amount} contributed by colleagues for {nominee_name}."*
- **Audit chain:** `decryptTier1` calls the KMS audit hook only after the key service accepts the value, and each call is one row under the
  deployment-wide audit lock. A wrong-class read is refused first, so today these reads write **nothing**. After the fix each uncached `/sahyog` page and
  each members' list page adds one row per drive with bank details, up to 50. The write does not hold up the response. The Panel accepted the extra
  decrypts (`-205` cl.5), and `driveDetail`'s doc-block already explains why the hook stays. State this in the landing record.
- **Members' app:** the district line becomes *"{district} · Nominee: {name}"*, and the spoken label includes it.

All of this copy is ratified and already built; no page code changes. Render tests and the `a11y-axe` job already cover rows with names, including
200-character ones.
*Corrected 2026-12-26 (second code review, CR2-P2):* that sentence was true of the PUBLIC site only. The members' app had no test with a
nominee name at all; `apps/mobile/tests/unit/drive-list-render.test.ts` has one now (the line, the spoken label, both languages, a 200-character name).

### Building the test (Task 1.4)

- `tests/integration/claims/nominee-bank.spec.ts` has the whole real path: `seedMember`, `declareNominee`, `establishHandoverTrust`, `setupClaim`
  (to `intake_converged`), then the POST. Those helpers are private to that file. Move them to a shared `_` helper file; **never import from a spec**.
- Bank details can be recorded only in the collectable states, so `seedDrives` (an `approved` claim) cannot be used for the AC 3 leg. Record the bank
  details first, then insert the `live` pool row for that claim, as `seedDrives` does (`app.pool_state_writer`). Say in the test that the pool row is
  seeded. If the claim's state has to move, use `projectClaimState`, never an `UPDATE`.
- Read the members' list with a **second** member's session in the same Pariwar (`signAccessToken`, as in `member-name-form-parity.spec.ts`).
- Find the row by its identifier, never `items[0]`. Never assert a global count.
- For AC 4, a separate drive per case, all in one Pariwar through `seedDrives` (`nomineeCiphertextCorrupt`, `nomineeNameWrongClass`, and neither), so
  one seed serves both lists.
- AC 4(b) is the leg that matters most for the future: it goes red if someone reverts the reader **and** the fixture together.

### Traps

1. **Fixing the reader alone turns `sahyog-drive.spec.ts` red**, which invites reverting the right change. The fixture is what is wrong.
2. **Do not "align" the single-drive pages to the lists.** They are the correct ones.
3. **Do not touch `decryptKycField` on the deceased member's name.** It is in the same two functions, a few lines away, and is correct.
4. **A shell `DATABASE_URL` points at :5432.** Unit runs: `env -u DATABASE_URL ...`. Live runs use the :5433 test container
   (`docs/runbooks/test-runbook.md`). Live specs skip silently without a URL: check the count of tests that ran.
5. Test files are type-checked by `apps/api`'s `tsc`, not by vitest. Run `typecheck` after writing them.

### Files

| File | Change |
|---|---|
| `apps/api/src/modules/public-pages/handlers.ts` | One call, one import, one comment. **Keep:** kill switch first, one bounded map, basis check before the deceased name's decrypt. *Later, CR-W1 (`04b7c34a3`): `sahyogVivran` uses the lower-case Pariwar id* |
| `apps/api/src/modules/member-pool/handlers.ts` | One call, one import, one comment. **Keep:** the live-row check before any decrypt, halved concurrency, `catch` around the decrypt only |
| `packages/domain/src/pool/public-read.ts` | Comment only |
| `apps/api/tests/integration/public-pages/_fixture.ts`, `sahyog-vivran.spec.ts`, `sahyog-drive.spec.ts` | Seed helper, the `nomineeNameWrongClass` option; comment |
| `apps/api/tests/integration/contributions/member-drive-detail.spec.ts` | Seed helper; comment |
| `apps/api/tests/real-data-test/real-data-world.test.ts` | Seed helper; `realWriters` list |
| `packages/i18n/locales/{en,hi}/sahyog-shared.json` | `$comment.index_line` only |
| `apps/api/tests/integration/claims/nominee-bank.spec.ts` | Helpers moved out, behaviour unchanged |
| `apps/api/tests/unit/member-drive-list-handler.test.ts` | Mock the right helper |
| `packages/domain/tests/integration/pool/sahyog-drive-public-read.spec.ts` | Comments only |
| NEW `apps/api/tests/integration/contributions/nominee-name-on-drive-lists.spec.ts` | AC 3, AC 4 |
| NEW `apps/api/tests/unit/nominee-bank-field-class-fence.test.ts` | AC 6 |

Domain specs that store placeholder text such as `'enc:v1:holder-1'` never decrypt it. Leave them.

No new library and no version change, so no outside research was needed.

### Out of scope

- **A repo-wide check that every reader uses its writer's class.** The deferred item calls this *"the durable fix"*. At create-story every
  `decryptKycField` call in the source of `apps` and `packages` was read by argument name, and only these two were given nominee data. Calls whose argument is just
  `ct` or `ciphertext` were not traced to their column. Keep this sentence open in `deferred-work.md` with a trigger: the next new encrypted column.
- An account number shown without its IFSC when one field fails (single-drive page); the holder name not passing through `normalisePublicName` there; the
  *"A family may choose"* sentence (AI-11b-8). Each has its own record.

### Lessons applied from earlier 11b stories

- A fixture that repeats the reader's mistake is the costliest kind of vacuous test (retrospective, section 4): hence Task 1 before Task 2.
- A pattern fix is tested in both directions (AI-11b-6): the right class reads, the wrong class does not.
- `done` was recorded too early in at least six stories: tick a box only when its evidence is in the record below.

### References

- `_bmad-output/implementation-artifacts/epic-11b-retro-2026-12-25.md` sections 4, 5 (item 1) and 7 (AI-11b-1)
- `_bmad-output/implementation-artifacts/deferred-work.md`, code review of 11b-17, GROUP B re-review and the item before it
- `.decision-log.md`: `2026-09-04-190` cl.2, `2026-09-07-205`, `2026-09-07-206` cl.2, `2026-09-13-215`
- `packages/domain/src/encryption/envelope.ts` (the class is bound with `setAAD` on both sides), `field-classes.ts`, `member-fields.ts`
- `packages/domain/src/claim/nominee-bank-persist.ts` (the sole writer of the table; collectable states)

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story 11b.23`, 2026-12-26.

### Debug Log References

**Task 0.** At the start `main` was `e34e308eb`, the baseline. `11b-18` and `11b-24` had not started. While this was being built 13.7a landed; the
branch was rebased onto `fb6a7a114` BEFORE the full checks, and after them onto `e705b7e3e` (one records-only commit). The only conflicts were
newest-first lines in `sprint-status.yaml`; both sides kept.

**Task 1.5 - red before the fix** (fixtures and new spec in place, handlers untouched; 5 files, 113 tests): **8 failed, 105 passed.**
Failed: AC 3 public list and members' list; AC 4(b) on both lists; "the readable name in the same Pariwar does show" on both lists (two legs added
here so the `null` legs mean something); and in `sahyog-drive.spec.ts` the decrypt leg and the p95 leg. Green as controls: the corrupt-value and
no-bank-details legs on both lists, and both single-drive legs. After the fix the same files, with the rest of `contributions/`: 143 passed.

**Task 5.1 - mutants, each run** (live: the new spec + `sahyog-drive.spec.ts`; DB-free: the fence + `member-drive-list-handler.test.ts`):

| | Mutant | Legs that went RED |
|---|---|---|
| M1 | public reader back to `decryptKycField` | AC 3 public list; AC 4(b) public; readable-name public; the decrypt leg and the p95 leg of `sahyog-drive.spec.ts`; the fence |
| M2 | members' reader back | AC 3 members' list; AC 4(b) members; readable-name members; both nominee legs of the handler unit test; the fence |
| M3 | both readers AND `_fixture.ts` back (the old `main`) | AC 3 on both lists; AC 4(b) on both lists; both nominee legs of the unit test; the fence. `sahyog-drive.spec.ts` stays GREEN, which is how the defect hid |

Not run against a mutant, so not called proven: the corrupt-value, no-bank-details and single-drive legs (controls, green before and after).

**Task 5.2 - seen on a screen (AC 9)**, Real Data Test world, both postures, on a throwaway database:

- **Browser** (Chromium through Playwright, the built public server), `/sahyog` page 1, 6 Live + 19 Closed rows, at 360 and 1280 px, in English and
  Hindi: every row's nominee name is on the page, no sideways page scroll. Looked at in screenshots: the "Nominee Name" cell on Live and Closed rows, and
  the sentence *"{amount} contributed by colleagues for {nominee_name}."* in both languages on Closed rows. At 360 px the table scrolls inside its
  own box and the name column starts off-screen; it was scrolled to and seen.
- Posture ii: the full four-clause sentence on a Verified row, and a memorial drive's name (Task 1.2's seeder). Read from the page's text, not from a
  screenshot. Through the API, all 328 drives of that world gave the seeded name.
- **Android emulator** (`Pixel_9`), members' drive list: Live and Closed rows in Hindi (screenshots), Closed rows in English (from the screen's
  accessibility tree). The line reads *"{district} · नॉमिनी: {name}"* / *"… · Nominee: {name}"*, a 200-character name wraps in full, and
  the row's spoken label includes the name.
- **Not seen:** a real phone; TalkBack speaking the label (non-blocking, `-568`; the label was read from the accessibility tree); a Verified row in the app.
  *Added 2026-12-26 (second code review, CR2-P6), from the bullets above, so the list is whole:* English **Live** rows on the emulator were not
  looked at (English was read for Closed rows only, from the accessibility tree, not seen on the screen); in the browser the Verified row and the
  memorial drive's name were read from the page's text, not seen in a screenshot. Which of the width and language combinations each screenshot
  covered was not written down, and the screenshots were not kept.
- `real-data/` was restored with `git restore` and the `done-*` files deleted. The Row 73 harness was not run.

**Task 5.3 - full checks**, on the tree rebased onto `fb6a7a114`, in parts, not as one `ci:local` run:

- `turbo run lint typecheck test`: 81 of 81 tasks.
- Live database (own container, a fresh database per lane): domain 10,683 passed; api 2,322 + 2,409; jobs 2,723; events 60; queue 13;
  niyamavali-engine 144; validity-service 299; channels 468; public 923. No failure. Skipped: 3 (domain 1, api 2).
- All root gates of `scripts/ci-local.sh` green, and `a11y-axe` (1 passed). `crypto-check` first showed exit 137: a clean-up command of this
  session had killed it. Run again, it passed.

**Review follow-ups P1-P6** (2026-12-26, `d9db53db1`; own PostgreSQL 16.16 container, removed afterwards).

| | Broken on purpose | Legs that went RED |
|---|---|---|
| P1 | each list's value passed through a plain variable | the new per-list control, for both lists |
| P1 | the fence without its `row['x']` and `x!` reading | the literal-key and non-null plants |
| P2 | the real route given the first name twice | the public single-drive control (both names, in rank order) |
| P3 | names shown on Live rows only, on both lists | the Closed and Verified legs, on both lists |
| P4 | the corrupt row's insert skipped; then, alone, the wrong-class row's | the "really three cases" control, each time |
| P5 | the nominee decrypt, then the KYC decrypt, moved above the row guard | both malformed-row tests, each time |

The old regex, run on the two forms P1 names, found neither, and it counted a quoted example as a call.

Checks on `d9db53db1`: API suite with a live database, two halves on separate fresh databases: 2,327 + 2,417 = **4,744 passed**, 2 skipped, no failure (13 more
than the build's run: the 13 tests added here). `turbo run lint typecheck`: 42 of 42. The root gates of `scripts/ci-local.sh`: green.
The other packages' tests, the live-database suites outside the API and `a11y-axe` were
**not re-run**: nothing outside `apps/api` changed. No new browser or emulator pass: no runtime code changed.

**Second review follow-ups CR2-P1..P6** (2026-12-26; BigDev chose option 1, apply every patch).

| | Broken on purpose | Legs that went RED |
|---|---|---|
| CR2-P2 | `districtLine` taken out of the row's spoken label | the new members'-row test |
| CR2-P2 | the English copy without `{nominee}` | the same test |
| CR2-P2 | the "no name" arm removed | the same test |
| CR2-P2 | the line clamped to one line (`numberOfLines={1}`) | the same test |
| CR2-P2 | the visible `<Text>` removed, the string kept only as a prop | the same test |
| CR2-P2 | one param mis-keyed in the component (`nomineeLabel`) | the same test |
| CR2-P3 | `CLAIM_NOMINEE_BANK_FIELD_CLASS` changed (to another label, then to `member_kyc`) | both new class-label tests, each time |

Each was run and each file put back. Not broken on purpose, so not called proven: CR2-P4 (two comments) and CR2-P5 (header text).

**The patches were reviewed before they were committed:** one independent pass over the patch diff, by reading. No blocker. It found eight
weaknesses in the new tests and all were taken: the label slice had no check on its end and could pass with the line gone from the label; the
200-character leg could not fail by itself (the row's markup is now checked for a line clamp); `{districtLine}` could match a prop; only one of
the three copy params was checked in the component; the wrong-class control used a hand-spelled label only (the real member reader is called
too); the read helper the fence trusts by name was not exercised; one date in a corrected comment was a day out; four header phrases were loose.

**CR2-P1 - the rebase.** `origin/main` had moved twice, to `305baea30` (6.22c landed, PR #424). Ten commits replayed with one stop, in
`sprint-status.yaml`'s newest-first lines; both sides kept, this branch on top. Checked afterwards: for each of the 25 files, the changed lines
against `origin/main` are the same set as against the old base, and the sprint file parses (362 rows). Local backup:
`backup/11b-23-pre-rebase-2026-12-26b`. Ledger entry `2026-12-26aw` is re-lettered `2026-12-26bb`: 6.22c holds `aw` on `main`. The second
ledger's `2026-12-26at` is also held by the unmerged `story/13-9-...`; not re-lettered here, whichever lands second yields.

**Commit ids written above this line are the ids BEFORE this rebase.** The map:

| Before | After | Commit |
|---|---|---|
| `8f052498f` | `22674e4e0` | story: created and validated |
| `aca6e09cc` | `ce8e7f8cb` | fix: the nominee's name shows on both drive lists |
| `73c0e964f` | `e7769fb1a` | records: built |
| `dd5a5c542` | `3a740170e` | records: first review, six actions left open |
| `d9db53db1` | `8fa4021d7` | test: first review P1-P6 |
| `0935bc728` | `6eeaf16d2` | records: P1-P6 resolved |
| `04b7c34a3` | `6c5c72e05` | fix: 11b.23-CR-W1 |
| `8e31da34e` | `80ca41da3` | records: CR-W1 closed |
| `67bf2e979` | `c5c5c218b` | test: second review CR2-P2..P5 |
| `23bb51e10` | `09beb4104` | records: second review findings |

`dea94ae16` (the friction-budget disposition) was made after the rebase and has one id.

**Full checks on the rebased branch**, in parts, not as one `ci:local` run; own PostgreSQL 16.16 container, a fresh database per lane, removed
afterwards. Run on `09beb4104`, except the last line, which ran on `dea94ae16` (one paragraph of `friction-budget.md` later):

- `turbo run build lint typecheck`: 63 of 63 tasks.
- Live database: domain 10,808 passed, 1 skipped; api 2,369 + 2,397 = **4,766 passed**, 2 skipped; jobs 2,723; events 60; queue 13;
  niyamavali-engine 144; validity-service 299; channels 468; public 923. No failure.
- Without a database, `turbo run test`: 39 of 39 tasks (21 of them from turbo's cache).
- The root gates of `scripts/ci-local.sh`: 36 run. **`friction-budget` FAILED the first time:** the new test file sits under `apps/mobile` and
  no disposition had been written. One was added (`dea94ae16`) and the gate then passed. The other 35 passed the first time.
- `determinism-replay`, `channels-determinism` and `a11y-axe` (1 passed): green, on `dea94ae16`.
- No new browser or emulator pass: no page code and no runtime behaviour changed in this pass (one comment in `member-pool/handlers.ts`).

### Completion Notes List

- ✅ Resolved review finding [Medium]: **P1** - the fence now parses the TypeScript instead of matching text (this replaces Task 3.2's `stripComments`), so an
  indexed account and a literal key are caught and a quoted example is not a call. Each list's own holder-name call must be seen. Limits, in its
  header: a plain variable, a computed key, or an argument that is itself an expression still escapes it.
- ✅ Resolved review finding [Medium]: **P2** - the public single-drive route must return both names, in rank order.
- ✅ Resolved review finding [Medium]: **P3** - readable Live, Closed and Verified rows are asserted on both lists, with their status.
- ✅ Resolved review finding [Low]: **P4** - the stored values are read back by claim id. The wrong-class row had the same gap and is checked too.
- ✅ Resolved review finding [Low]: **P5** - both malformed rows carry both ciphertexts, and neither helper may run.
- ✅ Resolved review finding [Low]: **P6** - the member handler's and unit test's wording, and the fixture's three options.
- **11b.23-CR-W1 is closed** (`04b7c34a3`). It was deferred because AC 7 allows only comment changes in the single-drive handlers. BigDev approved an
  **exception to AC 7** on 2026-12-26 for the public one. The handler now uses the lower-case Pariwar id throughout. The same fault also hid the
  family memorial and put the id as typed into the appeal-disclosure audit line; both are fixed by the same change. The public website
  already lower-cases the id, so only direct callers of the API were affected. The comment on `uuidBrand` (`packages/domain/src/ids/index.ts`) said ids are
  not lower-cased; they are, and it now says so.
- **CR-W1 evidence:** two tests, both red before the fix (names, memorial); the audit-line check red with only that line put back. After it: the 20
  live specs that touch the public pages, 349 passed; the 50 API unit files that read source or name these pages, 710 passed;
  `turbo run lint typecheck` 42 of 42; eight root gates that scan these files. The full 4,744-test run above was on `d9db53db1`, before this
  change, and was not repeated.

- ✅ Resolved second-review finding [Medium]: **CR2-P1** - rebased onto `origin/main` `305baea30`, ledger `aw` re-lettered `bb`, full checks
  run on the rebased branch (above).
- ✅ Resolved second-review finding [Medium]: **CR2-P2** - the members' app row is tested with a nominee's name: the visible line, the spoken
  label, both languages. The sentence that said render tests already covered it is corrected.
- ✅ Resolved second-review finding [Low]: **CR2-P3** - the class label is pinned apart from the helper, in the fence file.
- ✅ Resolved second-review finding [Low]: **CR2-P4** - two comments corrected with dated notes.
- ✅ Resolved second-review finding [Low]: **CR2-P5** - the fence header states four more limits.
- ✅ Resolved second-review finding [Low]: **CR2-P6** - the record sentences corrected in place, each with a dated note.
- **Deferred by the second review, not built here:** 11b.23-CR2-W1 (a capital-letters Pariwar id on three other public routes can write an
  audit row that can never be verified; **before any public page goes live**), CR2-W2, CR2-W3. All three are in `deferred-work.md`.

- **The fix is two calls.** *(True of the build. Since the first review there is one more runtime change, CR-W1 above: the public single-drive
  handler uses the lower-case Pariwar id, `04b7c34a3`.)* Both lists now use `decryptNomineeBankField`. The `catch` blocks, log lines, `.trim() || null`, concurrency, SQL and
  contracts are as they were.
- **Say it in the landing record:** once this lands, `/sahyog` and the members' list show nominee names from real claims for the first time, as `-205`
  and `-206` ruled. Nothing is in production. `D5-subject` (i) stays OPEN.
- **And this:** each uncached list page now adds one key-use row to the audit chain per drive with bank details, up to 50. Expected (AC 7); the hook is
  untouched.
- The fence has one catch per call shape and is shown to flag both old calls. It reads text and covers one table; its limits are in its header.
  *(Corrected 2026-12-26: since `d9db53db1` it reads the PARSED code, not text. It still covers one table.)*
- `nominee-bank.spec.ts`'s helpers moved to `claims/_nominee-bank-fixture.ts`. One option was added: `seedMember` can join an existing Pariwar.
- Task 4.3 also corrected two phrases in `member-pool/handlers.ts` that called both name decrypts "KYC".
- Task 6.4: the row is `review`. **AI-11b-1 stays `open` until this lands**, as the task says.
- **Noticed, not changed (no page code changes here):** in Hindi at 360 px the progress bar on `/sahyog`'s Live rows has zero width; the percentage still
  shows. It is the same with the names removed, so this story did not cause it. No owner yet.

### File List

- `apps/api/src/modules/public-pages/handlers.ts` (also CR-W1)
- `apps/api/src/modules/member-pool/handlers.ts`
- `packages/domain/src/pool/public-read.ts` (comment)
- `packages/domain/src/ids/index.ts` (comment; CR-W1)
- `packages/i18n/locales/en/sahyog-shared.json`, `packages/i18n/locales/hi/sahyog-shared.json` (`$comment.index_line`)
- `apps/api/tests/integration/contributions/nominee-name-on-drive-lists.spec.ts` (new)
- `apps/api/tests/unit/nominee-bank-field-class-fence.test.ts` (new)
- `apps/api/tests/integration/claims/_nominee-bank-fixture.ts` (new; moved out of `nominee-bank.spec.ts`)
- `apps/api/tests/integration/claims/nominee-bank.spec.ts`
- `apps/api/tests/integration/contributions/member-drive-detail.spec.ts`
- `apps/api/tests/integration/public-pages/_fixture.ts`
- `apps/api/tests/integration/public-pages/sahyog-drive.spec.ts` (comment)
- `apps/api/tests/integration/public-pages/sahyog-vivran.spec.ts` (also CR-W1)
- `apps/api/tests/integration/public-pages/sahyog-vivran-memorial.spec.ts` (CR-W1)
- `apps/api/tests/real-data-test/real-data-world.test.ts`
- `apps/api/tests/unit/member-drive-list-handler.test.ts`
- `packages/domain/tests/integration/pool/sahyog-drive-public-read.spec.ts` (comments)
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `apps/mobile/tests/unit/drive-list-render.test.ts` (second review, CR2-P2)
- `packages/i18n/tests/sahyog-shared-dark-copy.test.ts` (comment; second review, CR2-P4)
- `friction-budget.md` (a disposition: one test file under `apps/mobile`, no new row)
- this file

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-26 | 1.0 | Created by `bmad-create-story`. Ultimate context engine analysis completed - comprehensive developer guide created. No code written |
| 2026-12-26 | 1.1 | Validated in a fresh context, by reading; no test run. Audit-chain growth stated (AC 7, "What will look different"); AC 5 allows the one wrong-class value AC 4(b) needs, through a named fixture option; fence matches by name ending and scans three source roots; Task 1.5 lists the AC 4(b) legs as expected red, and the controls; two more false comments (`member-drive-detail.spec.ts:55`, `sahyog-shared.json`); browser-pass seed named; AC 3 names the response fields |
| 2026-12-26 | 1.2 | Built via `bmad-dev-story`: all tasks done, status review. Both lists read the name with the writer's class; fixtures, a live test through the real route, a fence, comments and records. Three mutants red. Seen in a browser and on the emulator |
| 2026-12-26 | 1.3 | Code review of `e705b7e3e..73c0e964f`. BigDev chose option 2. P1–P6 remain open and W1 is deferred. Story and sprint moved from review to in-progress. No implementation changes. |
| 2026-12-26 | 1.4 | Addressed code review findings - 6 items resolved (P1-P6), each new check seen to fail when what it guards is broken. Tests and comments only; no runtime change. W1 stays deferred. Status in-progress -> review |
| 2026-12-26 | 1.5 | 11b.23-CR-W1 closed (`04b7c34a3`): the public single-drive page uses the lower-case Pariwar id. BigDev approved the exception to AC 7. Status stays review |
| 2026-12-26 | 1.6 | Second code review of `e705b7e3e..8e31da34e` (three layers, by reading): 0 decisions, 6 patches, 3 deferred (11b.23-CR2-W1..W3), 15 dismissed. Findings written; no code |
| 2026-12-26 | 1.7 | Second-review patches CR2-P1..P6 applied (BigDev: option 1): tests and comments only, no runtime change; each new test seen to fail when what it guards is broken; the patch diff reviewed before the commit. Rebased onto `origin/main` `305baea30` (commit map in the Dev Agent Record); full checks green in parts. Status stays review |
| 2026-12-26 | 1.8 | LANDED on `main` (PR #425, `305baea30..70929d787`; CI 52/52 on the PR tip; `main` 52/52 on attempt 2, one unrelated race test red on attempt 1). `review` -> `done`; AI-11b-1 `done`. Records only |
