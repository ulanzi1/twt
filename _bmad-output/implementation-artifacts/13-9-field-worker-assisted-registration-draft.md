---
baseline_commit: 3dc7b5ffe
---

<!--
v1.0 - created 2026-12-25 by bmad-create-story, on branch `story/13-9-field-worker-assisted-registration-draft` in its own worktree
(`.claude/worktrees/13-9-assisted-registration-draft`), cut from `origin/main` `59edbdc04` after `git fetch origin`.

v1.1 - 2026-12-25, `bmad-create-story validate 13.9`: three fresh-context read-only verifiers (server; governance; apps) plus the author's own
pass; BigDev: "all". The branch was moved forward to `origin/main` `7ed130ad4` first (Story 3.20 landed DURING the pass).

v1.2 - 2026-12-26, `bmad-create-story 13.9` run again: the file already existed, so it was REFRESHED, not rewritten. Rebased onto `origin/main`
`e34e308eb` (158 commits: 6.22f, 13.7, 3.17a, 7.12). See "Re-check at e34e308eb". No QE or PQ was answered in between.

v1.3 - 2026-12-26: BigDev answered the build questions ("all" = option A for each) => decision `2026-12-26-661`. Row `13-9a` minted, roster Row 78
appended, the Panel note written (NOT sent). The text message's words are still open. (v1.4-v1.6, same day: the short text and its Hindi approved, DLT
27-28 on the sheet, the Panel note SENT.)

v2.0 - 2026-12-29, `bmad-create-story validate 13.9 and rebase`: rebased onto `origin/main` `3dc7b5ffe` (393 commits), then validated by three fresh-context
read-only verifiers (server; apps; governance) and the author; BigDev: "apply all, recommendaion accepted". See "Re-check at 3dc7b5ffe" and the SHA map.

v2.2 - 2026-12-29: the Panel RULED PQ1-PQ14 => decision `2026-12-29-709`: all A, Q7 widened (the officer is told the person's name). Q12 A and Q7 change Part 1 (AC4, AC8,
AC12-AC14, Tasks 1, 2, 4-6, 9). The confirm (the mobile number; day 30) is RULED too => `2026-12-29-710`, A and A.

TWO FACTS, KEPT APART: (1) the pin `3dc7b5ffe` is an ancestor of HEAD (durable); (2) the code claims below were re-checked by function there on 2026-12-29
(perishable - re-check each F at Task 0.1 after `git diff --name-only 3dc7b5ffe..origin/main -- packages apps scripts`).

ADDRESSING RULE: never cite a line number into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or the roster. Decisions by id
and item, deferred work by item id, the ledger by row key, the roster by row and leg. Code is cited by function; a `:line` is a hint.

NUMBER FLOORS (2026-12-29, over every local branch, remote ref AND the files of every worktree - re-take before each commit; the later
lander renumbers):
- decision >= `-711` (`-706` on main, `-707` / `-708` on 7-21; `-661`, `-709` and `-710` are this story's)
- migration >= `0264` (`0263` on main)
- roster row 78 is this story's (free on main, held by the text of Row 79); the next free one is 82
- `PERMISSION_CATALOG_VERSION` is 81 with 119 keys on main: this story's is >= 82 (13-6a, not landed, also adds worker keys)
- ADR >= `0053` (`0052` is the last)
- DLT templates 27 (hi) / 28 (en) are this story's; rows `6-41` / `6-42` will need numbers after 28
- ledger letter after `2026-12-29e` (this story's; `b`, `c`, `d` are on other branches or worktrees)
-->

# Story 13.9: A Field Worker Starts a Registration; the Person Reviews and Submits It `[SURFACE]`

Status: done

> **Part 1 may be BUILT.** The build questions are answered (`2026-12-26-661`, all option A, and its three dated lines). Still open: BigDev's words for the
> screens (Task 0.2; the text itself is approved). **PQ1-PQ14 are RULED (`2026-12-29-709`, all A, Q7 widened).** The confirm on the mobile number and the 30 days is ruled too
> (`-710`, A and A). **No Panel question is open.** This row is Part 1;
> **Part 2 (photos: AC10, Tasks 10-13, I11) is row `13-9a`** and gets its own create-story.

## What this story is, in one paragraph

A signed-in field worker, sitting with a teacher, types the teacher's mobile number and fills in their name, date of birth, workplace,
designation and nominees, and photographs their PAN card, masked Aadhaar and face. That is saved as a **draft**. A draft is not a member and
grants nothing. The teacher gets one text naming the worker. When they sign in on their own phone, with their own code, they see who started
the draft and either continue or press **"This wasn't me"**, which deletes it at once and tells the District Admin. If they continue, the
joining screens they already have open filled in, with "This wasn't me" on every joining step; they check or change each one, answer the health
questions themselves, tick every agreement themselves, and press Submit. A draft nobody finishes is deleted 30 days after it was started.

## Read first: where the epic text is out of date

`epics.md` Story 13.9 keeps its original criteria "as written", with rulings placed above them. **Follow the rulings:**

| The epic's criteria say | Build this instead | Why |
|---|---|---|
| The worker enters "health answers" | The worker's app has no health question, field or endpoint | `-516` Q1 C and consequence 2 |
| (nothing about a text) | One text to the person when a draft is started | `-522` D2 A, homed here by `-523` item 3 |
| (nothing about refusing it) | "This wasn't me" deletes at once and tells the District Admin | `-522` D2 A |
| "a fixed period (the Panel's; proposed 30 days)" | 30 days | `-516` Q2 A |
| "if Story 3.17's switch is on" | "while the joining fee is optional" (`joining_fee_required` is OFF) | the epic's own 2026-11-28 note |
| "Needs Story 13.3" | Needs `13-3a` and `13-3b` - both landed | `-554` |
| (nothing about designation) | The draft asks designation, REQUIRED, in the words 3.20 shipped (landed, `7ed130ad4`) | `-633` Q2 A and its dated line (Q4 B); `-634` |
| "the worker sees only the qualification status (FR-53)" | The existing people list and its joining checklist, unchanged. Never the first contribution | `-579` Q1 A (widens Q3 A), `-578` Q2 C |
| "only Submit makes them a member" | True of **membership**. The `members` ROW exists from sign-in (F1) | code |

## Names at a glance

| Name | Meaning |
|---|---|
| **draft** | One `registration_drafts` row and its photos. Never a `members` row |
| **undecided** | Started by the worker; the person has not yet continued or refused |
| **accepted** | The person pressed Continue on their own phone. The worker can no longer change it. The person can still press "This wasn't me" until Submit |
| **stopped** | The worker stopped it after a text went, or may have gone, to the person. Name, contents and photos are deleted; a bare row (worker, number, dates) stays until the person ends it or day 30, so "This wasn't me" still works (QE6) |
| **expired** | `expires_at` has passed but the hourly job has not run yet. Every read and lock treats it as gone (AC12) |
| **gone** | Deleted: refused, purged, submitted, erased, or stopped before its text went out. No draft is ever kept closed WITH contents |
| **section** | `details` (name, date of birth), `workplace`, `designation`, `nominees`, and the photos `pan_card`, `aadhaar_masked`, `selfie` |
| **adopt** | The person's own act that turns a drafted section into their real data, through the route self-signup already uses |
| **the switch** | `REGISTRATION_DRAFTS_ENABLED`, off by default (QE12) |

## Story

As a **field worker**,
I want **to fill in a person's registration with them and photograph their documents**,
so that **they only have to check it, answer the health questions, agree, pay (or not, while the fee is optional) and press Submit on their
own phone.**

As a **person someone has started a registration for**,
I want **to be told who started it and to be able to end it at once**,
so that **nobody can put my details into the Trust without my knowing.**

## Policy meaning (AI-10-1)

**This story introduces no predicate that gates a member's access to a benefit.** Who may join, who is covered and from when are unchanged:
the lock-in gate, the fee rule and the identity check are the ones self-signup uses. Four new predicates gate the TOOL, not a benefit:

- *May this worker start a draft?* In the person's terms: *"A field worker who is not currently active cannot start a registration for you."*
- *May a draft be started for this number?* In the person's terms: *"If your number is already a member's or a field worker's, or another field worker has already started one
  for you, nobody can start a new registration on it; you sign in yourself."* (Also anyone who has signed in once and not finished - PQ10.)
- *Is this Pariwar open?* In the person's terms: *"A field worker can start a registration only in the Pariwar this app signs people up to."*
- *Has the worker reached the limit?* In the person's terms: *"A field worker can start only a set number of registrations a day; you can
  always join by yourself."*

The disclosure, in the person's terms (from `-516`, `-522`): *"A field worker may fill in your registration - your details, workplace,
designation, nominees and photos of your ID cards - but never your health answers. You get one text naming them. Nothing is final until you
check it, agree and press Submit on your own phone. If you press Continue, the field worker is recorded as having helped you and can see your name and
how your joining is going. Until you press Submit you can press "This wasn't me": whatever they filled in that you have not sent yourself is deleted at
once, and the District Admin is told which worker and which day, the name the worker typed and your mobile number, which are both deleted on day 30. If you had pressed Continue, that worker is then not
credited for you and no longer sees you. If you never finish, what they filled in is deleted after 30 days."*
The first screen itself says only that the worker is recorded as having helped (PQ11); that they can then see the name and progress is not said there.
What the person has themselves sent but not submitted is theirs and is NOT covered by that sentence: it stays, with no end date (`-709` Q2 A, Q8 A).

**Niyamavali:** CHECKED 2026-12-25 (English and Hindi, by a verifier of this pass). It is SILENT on field workers, on who may fill in the form and
on who signs it; no conflict found. Section 2.1 (*"Registration alone does not constitute membership"*) and 2.4 (one or two nominees) agree
with this story. The Terms, section 3.1, make the person *"responsible for the accuracy of the information"* - the reason AC9 marks every
filled-in screen "Please check it". It is a rulebook, not a spec.

## The decisions this story builds on (quoted - re-quote at Task 0.1 by decision id)

- **`2026-11-27-516` (Trustee-ratified, DR + KB).** Verbatim: *"Q1 C, but person doesn't share any OTP to field worker. Field workers should
  ask for document and start , no OTP required. / Q2 A, Q3 A"*.
  - Q1 C as put: *"**As B, except the health answers**, which the person always gives themselves on their own phone."*
  - Q2 A as put: *"**30 days**, then it and its photos are deleted for good"*.
  - Q3 A as put: *"**The person sees the worker's name** (*"Started for you by …"*); **once submitted, the worker sees only how far the person
    has got** (identity checked, fee paid, first contribution) — never the documents or answers again"*. ⚠ `-578` Q2 C supersedes *"first
    contribution"* by name for the worker's app: and `-579` Q1 A widens *"how far"* to the joining checklist.
  - Told, no objection, not ratified: the worker can never submit; every agreement is the person's own tick; photos are taken in the app with
    no copy left on the worker's phone and *"an Aadhaar photo shows only its last four digits"*; the person can change anything before
    submitting.
- **`2026-11-27-522` (Trustee-ratified).** D1 A: the person still logs in with their own code on their own phone. D2 A as put: *"**One text to
  the person when a registration is started for them**, naming the worker and saying it is deleted in 30 days unless they finish it; in the app,
  a **"This wasn't me"** button deletes it at once and tells the District Admin, for information"*. Cost accepted: *"the worker's name goes in a
  text."* The words are BigDev's; the Hindi is reviewed before use.
- **`2026-11-27-523` item 3 (author-commit).** The text goes out when a draft is created; *"the button sits on the person's
  review screen"* - this story reads that as every filled-in screen, not only the first one (AC8); the telecom-registry template is filed at
  create-story (varied by `-661`: it is on the request sheet since 2026-12-26, not submitted).
- **`2026-12-06-554` item 3 (author-commit).** Worker sign-in is ONE factor, and *"Story 13.9's create-story must RE-OPEN the factor before
  other people's PAN, masked Aadhaar or selfie travel over it."* **Re-opened here as QE3.**
- **`2026-12-06-555`, `2026-12-07-556`, `2026-12-10-579` (Trustee-ratified).** What the worker's PEOPLE LIST shows once a person's code is
  recorded: name for four months, joining checklist, never phone, ID, document, nominee or health answer. `2026-12-11-580` and `-581` (Trustee-ratified) add two lines to it: *"the Trust could not
  confirm it yet"* and *"no longer a member"*. Unchanged by this story.
- **`2026-12-07-559`, `2026-12-09-571` Q1 A (Trustee-ratified).** One number, one role. "A member's number" is any membership, ever, in any
  Pariwar. The disclosure accepted there is to an OFFICER, not to a field worker (PQ1).
- **`2026-11-29-531` Q2 A (Trustee-ratified).** Self-signup ID photos are deleted 30 days after the last photo was sent, or after Submit if
  joining was not finished.
- **`2026-11-22-493` A (Trustee-ratified).** The code of a suspended, ended or never-approved worker is *"accepted like any other"* and the person
  is told nothing about the worker's state. Governs AC7 and QE9.
- **Credit, already ruled (PQ5 and PQ12 must not re-ask it):** under review - held, given if cleared; at the worker's own request - none (`-454`
  Q6 C); ended - held, given only if the ending is undone (`-465` Q1 B); before activation - never (`-441` Q2 A). `-628` item 3: no throttle on a
  CODE (see QE7).
- **`2026-12-24-633`, `2026-12-25-634`, `2026-12-25-636` (Trustee-ratified; LANDED with 3.20).** Designation is required, the same
  in every Pariwar, "The Trust uses this to confirm who you are."; a refused entry says why, one message per reason. **`-633` Q4 B: "The same words
  are used in a field worker's draft"** - so the designation form keeps its shipped words in the worker's app too (Task 0.2).
- **`2026-12-29-709` (Trustee-ratified, DR + KB).** Verbatim: *"Q1 A, Q2 A, Q3 A, Q4 A, Q5 A, Q6 A, Q7 A + tells the person name, Q8 A, Q9 A, Q10 A, Q11 A, Q12 A, Q13 A"* and
  *"Q14 A"*. BigDev on Q7, not the Panel's words: *"Officer sees name and mobile"*, *"Until the draft's day 30"*. It supersedes in part `-516` Q2 A and Q3 A, and `-522` D2 A's "at once" for the
  typed name.
- **`2026-12-29-710` (Trustee-ratified, DR + KB).** The officer may also see the mobile number of the person who refused (Q1 A); the name and number are deleted 30 days after the start (Q2 A).
- **`2026-11-22-494` DL13 (author-commit).** The draft's code is recorded through Story 3.15's one writer.
- **`2026-12-09-568` (author-commit).** The TalkBack pass is non-blocking.

### Whose decision is each edge (template section 0, run for this row)

| Edge | Whose | Where |
|---|---|---|
| Split, storage shape, how a draft reaches the screens, limits, switch, when the code is written | BigDev | QE1, QE2, QE4, QE7, QE12, QE14 |
| The worker's sign-in strength | BigDev (as `-554` item 3 was) | QE3 |
| Whether the worker can read back what they stored (NARROWER than Q3 A assumes) | Panel, confirm | PQ4 |
| The worker losing the draft at Continue (STRICTER than Q3 A's "once submitted") | Panel, confirm | PQ4 |
| What a worker learns when a number cannot be used | Panel - a disclosure about a person | PQ1 |
| Whether a worker may help someone who has begun but not submitted (NARROWER than Q1 C) | Panel | PQ10 |
| What happens at day 30 to sections the person confirmed but never submitted | Panel - what is held; suggested answer NARROWS `-516` Q2 A | PQ2 |
| What stays held about someone who pressed "This wasn't me" | Panel - what is held | PQ8 |
| The worker being able to guess that the person refused | Panel - a disclosure | PQ9 |
| What the person is told Continue does | Panel - what a person is told | PQ11 |
| Credit, and what the worker still sees, when the person refuses after Continue | Panel - who is paid; a disclosure | PQ12 |
| Showing the drafted name to whoever holds the number | Panel - a disclosure about a person | PQ13 |
| A draft whose text could not be sent | Panel - departs from `-522` D2 A's one text | PQ14 |
| The new permission key | Panel, confirm (`-059` B(3)) | PQ3 |
| Which day counts for the worker's credit | Panel (`-454` Q6 and `-465` Q1 are its rulings on credit) | PQ5 |
| The photo-consent sentence that becomes untrue | Panel - what a person is told | PQ6 |
| WHICH District Admin is told, and who when there is none | Panel - to whom | PQ7 |
| The words of the text and screens | BigDev; Hindi read by BigDev first | Task 0.2 |
| Data-processor contract, storage basis, erasing a draft | Counsel | Row 78 legs |

## Re-check at `3dc7b5ffe` (v2.0, 2026-12-29)

**No fact fell.** None of the signup, sign-in, worker-app, session, workplace, designation, identity-document or `modules/field-workers` admin files changed on
main. No ruling since the old pin (`-651` to `-706`) changes the draft. What moved, and what the build should copy:

- **Home (13.7a).** `InviteTeachersEntry` watches a third read. Its rule, new on main (`useKnownPeopleQueries.ts`): TanStack keeps the LONGEST `gcTime` among a
  query's watchers, so one watcher with a default undoes `gcTime: 0` (AC17).
- **A newer precedent for the purge and its grants:** `0261_statement-file-passwords.sql` (`twt_service` SELECT, DELETE and a one-column UPDATE),
  `apps/jobs/src/statement-password-sweep.ts` and its live test, which runs under a role holding only the `twt_service` privileges.
- **`0263` gives `twt_service` SELECT on `pariwar_passport`.** Nothing gives it `field_workers` (F28, Task 1).
- **Idempotency:** `holdClaimInTx` / `recordResultInTx` now exist. `tenantWrite` does not use them; F19 stands and the draft's UNIQUE key covers it.
- **New fence:** `audit-id-minting-fence.test.ts` - a file that calls `withCompensatingAudit` may not mint an `...auditId` with `randomUUID()`; take it from
  `mutate({ auditId })`.
- **Erasure:** `rtbf-anonymize.test.ts` pins the number of statements and tables and refuses an unlisted read (Task 9a).
- **Other branches on the same files:** 13-6a (not landed: worker-app files, the worker's exact key bundle, `me/members`). 13-7a and 6-22c have landed.

### SHA map (rebase of 2026-12-29; the old commits are kept only on the local branch `backup/13-9-pre-rebase-2026-12-29`)

| Old | New | What |
|---|---|---|
| `a4598aab9` | `cbbecbc86` | story v1.0, v1.1 |
| `d7b3f4d2b` | `51fa21c14` | v1.2 |
| `322df6372` | `5f3e725e6` | decision `-661` |
| `96994fc20` | `efae3e5cd` | Panel note written |
| `da988efd2` | `324221a4f` | v1.3, Row 78, row `13-9a` |
| `f713d3ea7` | `f29e8b686` | `-661` first dated line |
| `05ecd47f5` | `159cc229f` | v1.4 |
| `408e9a34d` | `39bcf716c` | `-661` second dated line |
| `9ecff5959` | `2558d0a48` | v1.5, DLT 27-28 |
| `30888cc07` | `68024d1f7` | Panel note ready (the version sent 2026-12-26) |
| `fa3f747ca` | `a68544bd4` | ledger |
| `e3c7e5464` | `9c7557c3a` | note SENT |
| `c7b38bb06` | `5fc8a1463` | v1.6 |

Every commit's own changed lines are the same before and after. Records written before 2026-12-29 cite the OLD ids and stay as written.

## Re-check at `e34e308eb` (v1.2, 2026-12-26; kept as written)

The files this story touches were compared `7ed130ad4..e34e308eb`, and the diffs of those that changed were read (not the whole files). Facts about
unchanged files were not re-read. **No fact fell.** The rulings on main since the old pin say nothing about drafts; their one mention of a field worker
is that `-650` does not cover a worker's own code message. What moved:

- **Home (3.17a, 13.7).** `JoiningFeeHomeCard` now asks `useFeeHomeCards`; card (b), "Continue joining", is unchanged, and so is AC6. New:
  `InviteTeachersEntry` WATCHES the next-step answer through `useJoiningNextStepAnswer` (`enabled: false`). The card is the one active reader of
  that query: the draft check on Home must use its OWN key and must not become a second reader.
- **Account changes (13.7).** `session-context.tsx` has FOUR clear sites (sign-in, sign-out, two refresh handlers). `clearInviteLinkCache` and
  `invite-link-cache.ts` (its own file, `gcTime: 0`, keyed per account) are the closest precedent for the person's draft query (AC17).
- **Paying (3.17a).** `enterLockIn` itself did not change and still has two callers (F32). It returns "entered" from THREE places (already
  entered, the normal end, the lost-race backstop): see AC11.
- **Erasure, censor list, catalog, audit union, `boot.ts`, `server.ts`, `emit-openapi.ts` (6.22f, 13.7, 3.17a, 7.12).** Additions, or prose, in the places
  this story edits; same shapes.
- **Active branches that touch the same files:** 13-7a (`(tabs)/index.tsx`, the invite entry) and 6-22c (`anonymize.ts`, `permissions.ts`,
  `roles.ts`, `censor-keys.ts`). Expect rebase conflicts there, not design ones.

## Facts verified for this row (F) - at `59edbdc04`, 2026-12-25; the 3.20 surfaces at `7ed130ad4`

"Hand" = re-read by the author in this session. "Trace" = reported by a read-only agent with file and line, not re-read by the author. No test
was run and no database was opened. "V" = confirmed or corrected in the v1.1 validation.

**Signup**
- **F1 (hand).** OTP verify for a new number creates no member. `signupCreate` (`apps/api/src/modules/auth/member/signup.handlers.ts`), called
  at once by `(auth)/otp.tsx`, creates the `members` row in `pending-kyc` and the `member_identities` row in one transaction, under
  `lockNumberRole`, then the app goes to `/(signup)/tc`. Submit (`vyawastha-shulk/enter-lock-in.ts`, trace) moves `pending-fee` to `lock-in`.
- **F2 (hand).** The Pariwar is `deps.config.defaultSignupPariwarId`; the person never chooses. Unset gives 503. **A draft in any other Pariwar
  could never be found by the person.**
- **F3 (hand).** A returning person with an unfinished joining lands on `/(tabs)`, not in the wizard. The Home card's "Continue joining" uses
  `getJoiningNextStep` and `FINISH_JOINING_HREFS`. A step counts as done when its ROW exists. There is no notion of "filled in, not yet checked".
- **F4 (trace).** Submitting identity (typed or photos) moves the state to `pending-fee`; after that both routes refuse with
  `kyc.not_pending`. **Applying a drafted identity on the server would end the person's right to edit it.**
- **F5 (trace).** Signup screens keep fields in `useState` only. `NomineeForm` (`initialForms`) accepts prefill. **`WorkplacePicker`
  (props `submitLabel`, `onSaved`, `onCancel` - hand) and `IdentityDocumentsFlow` do not.** V: `WorkplacePicker` also owns its SAVE
  (`lifeEventsUpdatePosting`) and its queries wait for a member session, so a worker would see "loading" for ever; `NomineeForm` reads
  `initialForms` once, at mount; 3.20's `DesignationForm` loads and saves by itself (`lifeEventsDesignation` / `lifeEventsUpdateDesignation`)
  and prefills only an untouched field. The signup workplace, nominee and identity screens do NOT load what the person already sent.
  **Hand, 2026-12-29: `(signup)/nominees.tsx` does not scroll** (a plain `YStack`; only the Life Events caller wraps the form in a `ScrollView`): on a Pixel 9 in
  Hindi the submit button could not be reached (`deferred-work.md`, Story 3.15a, V5).
- **F6 (hand).** Contracts to reuse: `NomineeDeclareRequest` (1-2 entries; `name` is `EnglishScriptName`; `memberLink` is refused at signup)
  and `WorkplacePostingRequest` (four `choice` arms).

**Attribution**
- **F7 (hand).** `insertMemberAttribution` takes `memberId`, `pariwarId`, code. `captured_at` is the database default. `UNIQUE(member_id)`.
  `attempt()` in `modules/member-attribution/handlers.ts` is private and takes the member from the session. V: it opens its OWN scope
  transaction, recovers from a duplicate (23505) only by running again in a fresh one, and THROWS 409 `attribution.not_signing_up`, 409
  `attribution.already_recorded` and 422 `attribution.code_not_found`. It cannot be called inside another transaction as it stands. **It inserts FIRST and
  resolves after (the resolver takes the new row's id); a code nobody holds disappears only because the throw rolls the transaction back** (hand, 2026-12-29).
- **F8 (trace).** The app role may only SELECT and INSERT on `member_attribution`: **a recorded code can never be removed.** So it must not be
  recorded before the person has decided, or "This wasn't me" would leave the worker credited.
- **F9 (trace).** `member-attribution-one-writer.test.ts` allows exactly one `apps/api/src` file to name `insertMemberAttribution`.

**ID photos**
- **F10 (hand / trace).** `CaptureStep` takes `upload` as a prop, so it works outside signup. The Aadhaar gate is automatic, on-device and
  **Android only**: elsewhere the port throws and capture answers `check_failed`.
- **F11 (trace).** Photo bytes are stored as uploaded after metadata stripping; only the object KEY is envelope-encrypted. Both member tables
  have `member_id` NOT NULL, FK, and frozen by trigger. **They cannot hold a draft and cannot be re-parented.**
- **F12 (hand).** `captured_at` on `member_identity_documents` has a default but the app role may insert a value. The 30-day sweep counts from
  the NEWEST `captured_at` of an unsubmitted set, so every retake restarts it. **A draft must not copy that clock.** V: `storeIdentityDocumentCopy` leaves the default, so an adopted photo is dated the moment the
  person adopts it with nothing to set.
- **F13 (hand).** The storage port has `put`, `signedReadUrl`, `delete`, `getBytes`, and no copy. The object key is built from ids and appears
  in signed links (`crypto.ts`, the R24 comment).
- **F14 (trace).** Upload requires the person's own open `identity_document_storage` consent. **A worker's upload has none, and must never
  create one.**
- **F15 (hand).** The consent screen says *"Only the District Admin for your district and the Pariwar Admin see them."* That is untrue of photos
  a field worker took (PQ6).

**The worker's session**
- **F16 (trace).** Access token 15 minutes, refresh 90 days, absolute 180 days. `requireFieldWorkerSession` re-reads the worker's state on
  every request and answers 403 `field_worker.not_active`. It opens a scope transaction for the whole request.
- **F17 (trace).** No PIN, biometric or passkey exists in the mobile app (`expo-secure-store` only). Member step-up is another SMS to the same
  SIM, so it does not help against a SIM takeover.
- **F18 (hand / trace).** Worker keys are `field_worker.self_read`, `.self_read_members`, `.self_plan`. `roles.test.ts` pins the exact
  three-key bundle and the `field_worker.self_` prefix.
- **F19 (trace).** The write pattern is `field-worker-self/visits.ts` with `field-worker/write-support.ts` `tenantWrite`: Idempotency-Key,
  release the hook transaction, `prepare` with no transaction open, a new scope transaction, refusals before the audit wrapper,
  `withCompensatingAudit`. If `recordResult` fails after COMMIT a retry can write twice, so a draft needs a natural unique key. V: `recordResult` stores the RESPONSE as plain `jsonb` in `idempotency_keys` for 24 hours, and
  deleting the draft does not touch it. The house order locks the WORKER first (`lockFieldWorkerRow`, `FOR UPDATE`), then the child row.
- **F20 (trace).** Nothing closes a worker's work when they are suspended or ended.
- **F21 (trace).** The 13.6 sweep counts `member_attribution` rows only: unfinished drafts are invisible to it.
- **F22 (hand).** `lockNumberRole` is keyed by the MEMBER blind index. `memberNumberHeld` answers for any membership, any state, any Pariwar.
  `numberHeldByCurrentWorker` is keyed by the LOGIN index (a different hash) and covers `pending_kyc`, `active`, `suspended`.
- **F23 (hand).** The workplace search and district-list routes a picker needs are member- or admin-guarded; a worker token cannot call them.
  V: `GET /api/v1/member/life-events/workplaces` and `…/workplaces/districts`.

**Text, notice, purge**
- **F24 (hand / trace).** Precedent for texting a non-member: `field_worker_code_sms_sends` (migration `0202`) and
  `scheduler/field-worker-code-sms.ts` - ids only, one row per subject, at most once, decrypt at send, language = the Pariwar's default.
  An unset template id ends the row `error`; it never sends later.
- **F25 (trace).** `checkAndConsumeSmsBudget` has no production caller. Nothing caps texts to strangers today.
- **F26 (hand).** `field_worker_notices` cannot take a new one-district kind: the kind CHECK, the `request_pair` CHECK and `districts_check`
  (`from_district <> to_district`) all refuse it. `districtAdminsOf` needs an exact district grant; no recipient means no row. V: `districtAdminsOf` works in the member's transaction (`role_grants` policy is by Pariwar; pass `actorId: null`),
  so that Task 0.1 question is closed.
- **F27 (V, hand).** Every notice kind is emailed automatically. **ADR-0045 (ratified) fixes that email: one template per kind, seven kinds, the ONLY
  variable the link `…/p/<pariwar>/field-workers/requests`.** That page is the only one that mounts the officer's notices (`NoticeList`), and the
  sign-in return list (`login-next.ts`) allows no other field-worker link. A worker's record has NO URL: it is panel state in
  `FindWorkerPage`. (v1.0 called the link "wrong here"; that was wrong.)
- **F28 (trace).** Deletes for real: `marketplace/partner-form.ts` with the `0217` grants (`twt_app` DELETE; `twt_service` SELECT, DELETE). V: that shape CANNOT take a row lock - `partner-form.ts` records *"a row lock needs an
  UPDATE privilege on some column … so the locking form was 42501 on every production tick"*. A draft's jobs need locks, so they need more
  (Task 1). `0202` grants `twt_service` nothing, and **`field_workers` is granted to `twt_app` only (`0200`; hand, 2026-12-29): the text sweep cannot read the
  worker's name without a new grant.**
  The identity-document sweep marks rows and never deletes them.
- **F29 (trace).** `twt_service` production grants are roster Row 26's open gap. Dev and CI log in as superuser, so a missing grant shows only
  in production.
- **F30 (V, hand).** 3.20 (designation) is LANDED at `7ed130ad4`: `member_designations` (`0248`), `isValidDesignationText` /
  `normaliseDesignationText` in `packages/domain/src/member/designation.ts`, the `designation` signup step and next-step value, and
  `designationGiven` on the worker's people list. Its replay fix (CR1-P1) is the precedent for AC1: the saved response holds only an id,
  because *"a copy of the text there would outlive an erasure"*.
- **F31 (V, hand).** The provider's dehydrate rule saves every SUCCESSFUL query to plaintext phone storage for 7 days unless its `gcTime` is 0
  (`PEER_REQUEST_DEHYDRATE_OPTIONS`); a PAUSED mutation is saved with its variables unless `meta.persist` is `false`. `persist: false` on a QUERY
  does nothing. Member caches are cleared one by one at each account change in `session-context.tsx`.
- **F32 (V, hand).** `enterLockIn` takes the `member_joining:<id>` advisory lock first and already uses a SAVEPOINT. It has two callers: Submit
  and a payer's Confirm.
- **F33 (V, hand).** Erasing an unfinished registration has no code path: `anonymizeMember` serves withdrawn or removed members, and nominee
  versions and events cannot be deleted by the app role. Bears on PQ2 and PQ8.
- **F34 (V, hand).** `KycManualSubmitRequest.name` and the photo flow's details use `EnglishScriptName`; `dob` is free text (1-40 characters).
  `kyc.tsx` opens on a CHOICE with DigiLocker first; name and date of birth appear only in the typed and photo branches.

## Build decisions QE1-QE16 (ANSWERED: option A for every one, `2026-12-26-661`)

The table is kept as it was put. (A) is what to build; the other options are not.

| # | Question | Options | Cost of the recommendation |
|---|---|---|---|
| **QE1** | One landing or two? | **(A) Two.** Part 1 (this row): draft, text, review, "This wasn't me", deletion, everything except photos. Part 2 (a new row `13-9a`): the three photos. / (B) One landing. | Until Part 2 lands a worker cannot photograph documents; the person does it. In return the riskiest half (ID photos of non-members, their consent words, the Android-only gate) does not hold up the useful half. Neither goes live before its own legs. |
| **QE2** | How does a draft become the person's data? | **(A) Prefill.** The screens open filled in; the person sends each through today's routes. / (B) The server applies the draft at sign-in. | The person taps through every step. (B) breaks two rulings: identity locks on apply (F4), and "Continue joining" would treat unchecked sections as done (F3). |
| **QE3** | The worker's sign-in, re-opened (`-554` item 3) | **(A) Keep one factor and make the draft WRITE-ONLY for the worker:** the API never returns a stored date of birth, number, workplace, designation, nominee or photo to a worker's session, only the person's name and which sections are filled. / (B) (A) plus a device key: a second factor bound to one phone, with an officer reset. New mechanism, own story. / (C) Passkeys: a new native library, the same reset problem. / (D) Keep one factor and allow read-back. | Whoever takes over a worker's SIM can still start drafts in that worker's name and see the names of people in open drafts, but cannot read anyone's ID, nominees or date of birth. To fix a typo in a saved section the worker types that whole section again (both nominees, to fix one digit). A second SMS step adds nothing (F17). |
| **QE4** | Storage | **(A) Own tables,** contents in a new encryption class bound to the draft (`rowKey = draft_id`), rows really DELETED. / (B) Make `member_id` nullable on the member tables. | One migration with two or three tables. (B) weakens constraints that five modules rely on (F11). |
| **QE5** | May the worker change a draft after the person pressed Continue? | **(A) No.** From then on it is the person's. / (B) Yes, until Submit. | If the person signs in while the worker is still typing, the worker is locked out part-way and the person fills in the rest; the worker's app says so. (B) lets details change under a person who has already checked them. ⚠ Stricter than `-516` Q3 A (*"once submitted"*): PQ4 confirms it. |
| **QE6** | A mistyped number, or a draft the worker gives up | **(A)** The app shows the number back, large, for confirmation before anything is saved or sent. The worker may **Stop** an undecided draft. If its text was certainly not sent (still `due`, or ended not sent) the draft is really deleted. If a text went, or may have gone, name, contents and photos are deleted at once and a bare row stays until day 30, so the person can still press "This wasn't me" and the District Admin is still told. The same worker starting that number again re-opens the bare row: no second text, same day 30. (If its text turns out never to have been sent, the row is replaced by a new draft with its own text.) / (B) A real delete at any time. / (C) No stop. | A mistyped number is blocked for other workers until day 30. **(B) would let a worker who starts drafts without asking remove the trace before the person looks, and text the same person again and again.** What the owner of a wrong number can see is PQ13. |
| **QE7** | Limits | **(A)** At most **15 drafts started per worker in 24 hours**, counted from the text outbox so ending a draft does not reset it, and **40 live undecided drafts at once** (stopped ones not counted), as named constants; **and a route limit of 10 START ATTEMPTS per worker per hour, counting refused ones.** / (B) No limit. | The numbers are guesses, nothing measured. A worker at a large school may meet the cap. It limits texts and drafts, not a code: `-628` item 3 (no throttle on a CODE) is untouched. ⚠ The route limiter counts in memory, per API instance, and resets on restart: a brake, not a guarantee. A worker can still test roughly 10 numbers an hour for "something is held here" (PQ1). |
| **QE8** | The clock | **(A)** `expires_at = started_at + 30 days`, fixed at the start, never moved by an edit, a retake or Continue. / (B) From the last change. | Someone helped again on day 29 has one day. (B) would make the text's "30 days" untrue. |
| **QE9** | The worker is suspended or ended while a draft is open | **(A)** The draft stays: the person was told by text that they can finish it. Nothing tells the person about the worker's state (`-493` A). The worker cannot open or change it. / (B) Delete it. | A person may finish a draft started by someone since removed for conduct. They still check every line, and see the name. |
| **QE10** | How the District Admin is told (WHO is told is PQ7) | **(A)** A new kind in `field_worker_notices`, `registration_not_recognised`: the worker (by record), the day, no word about the person (**changed by `-709` Q7: the officer can open the name and number; the notice and its email still carry neither**). Emailed by the existing sweep with its UNCHANGED link to the notices page; there the notice has a "View worker" that opens the worker's panel in place. **Needs a NEW ADR amending ADR-0045**, which fixes seven kinds and whose email texts `-519` says need one (*"a change to any needs a new ADR"*; drafted in Task 9). / (B) The same notice in the console only, never emailed: a carve-out in a sweep that emails every kind. | One more ADR for the trustees to ratify before go-live. The officer cannot tell who pressed the button. (An audit line alone is NOT an option: `-522` D2 A says the District Admin is told.) |
| **QE11** | The text's language | **(A)** The Pariwar's default, as the code text (`-450` Q-1). / (B) The worker picks. | A person who reads only the other language gets a text they cannot read. |
| **QE12** | The go-live hold | **(A)** An environment switch, off by default (`IN_MEMORIAM_ENABLED` is the model). Off: worker routes answer 404 and the entry is hidden. / (B) A feature flag, which is a capability-bar entry needing Trustee attestation. | On or off for the whole system, not per Pariwar. Drafts already started stay readable, refusable and deletable while it is off. |
| **QE13** | A worker of a Pariwar people cannot join (F2) | **(A)** Refuse at the start: 409 `registration_draft.pariwar_not_open`; the entry is hidden. / (B) Accept it. | Only workers of the one signup Pariwar can use this until signup lets people choose. (B) would text people about a draft they can never find. |
| **QE14** | When is the worker's code written? | **(A) At Continue**, as typing a code does today. / (B) At Submit, inside the joining transaction. | A close call. (A): someone who continues and then presses "This wasn't me" leaves the code recorded for ever (F8), so the worker still sees them and PQ12 must be ruled. **(B) makes PQ12 fall away**, but the person is missing from the worker's checklist until Submit, the "Did someone help you?" step and `getJoiningNextStep` need a new rule, and a failed write at Submit would lose the worker's credit. |
| **QE15** | (Moved in v1.1: it is a disclosure, so the Panel's) | PQ13 | - |
| **QE16** | How a text that could not be sent is shown | **(A)** The worker's list says *"We could not send the text. Please ask the person to sign in to the app."*, and a jobs alarm fires. **Widened 2026-12-29 (`-661` third dated line): when we cannot tell whether it arrived, *"The text may not have arrived. Please ask the person to sign in to the app."*** / (B) Alarm only. | Whether the draft may stay at all is PQ14. |

> **RULED 2026-12-29 (`2026-12-29-709`): A for every one.** The list is kept as it was put; where a line says "built until ruled" and the ruling differs, the ruling wins. Three change the build:
> - **PQ7 - A, widened:** the officer also sees the person's name (the one the worker typed) and the mobile number of whoever pressed the button, both deleted on day 30
>   (`2026-12-29-710` Q1 A, Q2 A, confirming BigDev's choice).
> - **PQ12 - A, not the B that was built until ruled:** a worker the person disowns is not credited and no longer sees them. The mark and the filter are Part 1.
> - **PQ2 - A:** nothing beyond the draft is deleted on day 30; no extra work.

## Panel questions PQ1-PQ14 (Task 0.4 - ONE note, from `trustee-panel-routing-note-TEMPLATE.md`, committed alone; BigDev sends)

"Blocks" = go-live waits on the answer (Row 78). Building does not, except where a line says so. Section 0 was run on each.

- **PQ1 (blocks) - what a worker is told when a number cannot be used.** Saying "already a member" tells a recruiter something about a person.
  (A, suggested) one line for every cause: *"A registration cannot be started for this number. Please ask the person to sign in to the TWT app
  themselves."* (B) say which cause. (C) pretend it worked and send nothing. *Cost of A:* the worker still learns that SOMETHING is held on the
  number, at up to about 10 tries an hour (QE7); and for a number held by a field worker who is waiting or suspended, "sign in to the TWT app" does not
  help - joining refuses them (`-559`). **Built until ruled: A.**
- **PQ2 (blocks) - sections the person confirmed but never submitted, at day 30.** Your ruling was *"30 days, then it and its photos are deleted for
  good"* (`-516` Q2 A).
  (A, suggested) **this NARROWS that ruling:** the draft is deleted on day 30; what the person confirmed on their own phone is then their own unfinished
  joining, treated like anyone else's. (B) your ruling as written: everything goes on day 30, confirmed or not. *Cost of A:* the confirmed name,
  workplace, designation and nominees have NO deletion date today; photos go 30 days after the last one was sent (`-531` Q2 A), and every retake
  starts that count again, so there is no fixed end. *Cost of B:* deleting an unfinished registration is a new piece of work (F33), and someone on
  day 29 loses what they checked. **Not built either way until ruled:** Part 1 deletes the DRAFT on day 30, which both answers need; the switch
  stays off; if B, that work is scoped before go-live.
- **PQ3 (blocks, confirm)** - a new permission held by field workers only, for their own drafts: `field_worker.self_register`.
- **PQ4 (confirm)** - two ways this is stricter than your ruling, which hides things from the worker only *"once submitted"*: the worker never sees
  stored details again, even before Submit (QE3 A), and cannot change the draft once the person presses Continue (QE5 A). The worker still sees "The person is finishing it" and, when their code is the one recorded, the
  joining steps, and can help on the person's own phone (note, version 2).
- **PQ5 (blocks) - which day counts for the worker's credit?** (A, suggested) the day the person pressed Continue, the same rule as typing a code
  today. (B) the day the worker started the draft. **Continue alone earns nothing:** a person counts only once they pressed Submit, their identity is confirmed and the fee is paid within 30
  days (`-578` Q1 A). They differ only if the worker was suspended or ended in between. *Cost of A:* a worker
  suspended at their own request the day after helping gets nothing. *Cost of B:* a worker ended for fraud before the person even looked would
  count as active on the day. Your rulings on held and lost credit (listed above) stand either way. It blocks
  because the start day is deleted with the draft: once people have joined, B could no longer be applied to them. **Built until ruled: A.**
- **PQ6 (blocks Part 2) - the photo-consent sentence.** *"Only the District Admin for your district and the Pariwar Admin see them."* is untrue
  when a field worker took the photos. New sentence for a draft, for approval:
  - en: *"The field worker who took these photos saw your cards. From now on, only the District Admin for your district and the Pariwar Admin see
    the photos."*
  - hi (draft, BigDev reads first): *"जिस फील्ड वर्कर ने ये फोटो ली हैं, उन्होंने आपके कार्ड देखे हैं। अब से इन फोटो को केवल आपके ज़िले के ज़िला एडमिन और परिवार एडमिन देखेंगे।"*

  The draft holds photos before this tick (accepted in `-516` Q1); this asks only about the words.
- **PQ7 (blocks) - WHICH District Admin is told, and who when there is none.** Your ruling says *"tells the District Admin"*. (A, suggested) the
  District Admins of the WORKER's district; if there is none, the Pariwar Admins. (B) the District Admin of the PERSON's workplace district, when the draft
  has one. (C) as A, but nobody when there is none. *Cost of A:* in a district with no District Admin a more senior officer is told. *Cost of B:* an
  officer who does not manage the worker is told, and it points at the person. *Cost of C:* falls short of your ruling. Nearest record: `-441` Q1 A,
  *"if District Admin is unable to discharge his duties for any reason, including District Admin is yet to be Join, Pariwar Admin will fill in"* - about adding workers, not this.
  **Built until ruled: A.**
- **PQ8 (blocks) - what stays held about a person who pressed "This wasn't me".** To press it they must sign in, and signing in creates an unfinished
  registration of their own: their number and, **if they had pressed Continue, every section they had already sent on, although the worker typed it** (note, version 2). It has no deletion date today; while it exists nobody can start a new draft on
  that number and it cannot be registered as a field worker's (`-571` Q1 A). (A, suggested) keep it, and say so plainly on the screen. (B) delete it when they
  press the button. *Cost of A:* the Trust holds the number of someone who refused, and after Continue the sections they sent, nominees included. *Cost of B:* new work (F33), and the same number could be drafted,
  and texted, again the next day. **Built until ruled: A, with the honest words of AC8.**
- **PQ9 (confirm) - the worker can guess that the person refused.** The line disappears from the worker's list of STARTED registrations with no reason given; before day 30
  a refusal is one of few causes. (A, suggested) leave it so. (B) show *"Ended"* until day 30 for every cause. *Cost of A:* a worker may confront someone
  who refused. *Cost of B:* a bare record is kept for 30 days, and "Ended" on day 3 says much the same. **Built until ruled: A.**
- **PQ10 (blocks) - may a worker help someone who has begun joining but not finished?** The app creates a record the first time a person signs in, so
  someone who installed the app, got stuck and asks a worker for help is refused. Your ruling (`-516` Q1) did not make that exception.
  (A, suggested for now) no: they finish themselves, the worker beside them. (B) yes, until they press Submit. *Cost of A:* the people who most need help
  cannot be helped this way. *Cost of B:* a worker could learn that someone has begun, and a draft would meet details the person already typed.
  **Built until ruled: A.**
- **PQ11 (blocks, the words) - what Continue does.** It records the worker as the person's helper, which can earn the worker money only under `-578` Q1 A's conditions, and lets the worker see
  what your rulings already allow for anyone who types a code: the person's name for a time, and the joining checklist - steps done, joining day, whether
  the fee is paid and days left (`-556`, `-579`). The "Did someone help you?" question is then skipped. Proposed line on the first screen, above the two buttons
  (left out when the person already recorded someone else's code, because then nothing changes):
  - en: *"If you continue, {name} is recorded as having helped you register."*
  - hi (read by BigDev as part of the longer line): *"आगे बढ़ने पर दर्ज होगा कि {name} ने रजिस्ट्रेशन में आपकी मदद की।"*

  **BigDev, 2026-12-29: "I want to keeo this only"** - the second sentence (what the worker will see) is dropped, so an "A" given to the note's FIRST version means the longer line.
  (A, suggested) this line. (B) the line plus *"The Trust may pay them for this."* (hi draft: *"इसके लिए ट्रस्ट उन्हें भुगतान कर सकता है।"*). *Cost of A:* the person is not
  told that the worker will see their name and progress, or may earn from it. *Cost of B:* a person may hesitate over someone who really helped. (Options added in v1.3; v1.2 offered only the line.)
  **Built until ruled: A.** Note, version 2: another worker's code already recorded stays, and the drafting worker is not credited (AC7).
- **PQ12 (blocks; QE14 is A, so it stands) - the person refuses AFTER Continue.** The recorded code cannot be taken back. (a) Does the worker get credit for that
  person if they later join alone? (b) Does the worker still see that person's name and steps? (A, suggested) no to both. (B) yes to both, as for any code. *Cost of
  A:* a small new record that the person disowned the code, read by the worker's list and by Story 13.5. *Cost of B:* a worker is paid for, and keeps watching,
  someone who said they did not ask. **Built until ruled: B in effect,** because an unmarked code counts like any other - which is why this blocks. If A, the mark
  and the list's filter are added to Part 1 before go-live.
- **PQ13 (blocks) - what the owner of a mistyped number sees.** You removed the code that proved the number is the person's (`-516` Q1), so a wrong number reaches a
  stranger. If that stranger presses Continue they see everything typed for someone else: name, date of birth, workplace, nominees, and in Part 2 the ID photos.
  (A, suggested) show the name the worker typed on the first screen, before Continue: *"Name filled in: {personName}"*. (B) show no name there. (C) ask the
  person to type their own name before anything is shown, and show the draft only if it matches. *Cost of A:* the stranger learns one name; an honest one stops
  there, a dishonest one does not. *Cost of B:* an honest stranger finds out only after everything is on their screen. *Cost of C:* a real person whose name was
  spelt differently is locked out of their own draft. **Built until ruled: A.**
- **PQ14 (blocks) - the text could not be sent.** Your ruling is one text to the person when a draft is started. Sometimes the gateway will refuse it.
  (A, suggested) the draft stays, the worker is asked to tell the person, we are alarmed. (B) the draft ends. *Cost of A:* a worker acting in bad faith is the only
  one who knows the person was not told, though the person still sees everything when they sign in. *Cost of B:* honest work is lost whenever the gateway fails.
  Note, version 2: the answer also covers a text that was not delivered or whose outcome is unknown. **Built until ruled: A.**

**Told, not asked (in the note):** the text is 3 SMS parts, 4 with a very long worker's name; 15 drafts a day and 40 open; the 30 days run from the start; Stop keeps "This wasn't me";
nothing is said about a suspended worker; photos come second.

## Invariants (I) - each has a test that fails when it is broken

- **I1.** No worker route, contract, screen or draft column carries a health question or answer.
- **I2.** Nothing the worker does creates a `members`, `consent_records`, `member_attribution` or any other `member_*` row.
- **I3.** Only the person's own session accepts, refuses, adopts or submits. No consent is ever recorded on a worker's act.
- **I4.** The worker's code is recorded at Continue, never before, through the one writer.
- **I5.** A worker's session never receives stored contents: only `personName`, section flags, dates and the text's state (`waiting` / `sent` / `not_sent` / `unsure`; QE3 A, QE16). `personName`
  comes from the GET alone; no WRITE response carries it (I15).
- **I6.** A worker reaches only their own drafts. Another worker's draft answers the same 404 as one that does not exist.
- **I7.** At most one draft per (Pariwar, number), enforced by the database.
- **I8.** `expires_at` is set once and never changes.
- **I9.** At most one text per draft, and never two that went out to one number inside 30 days: a
  stopped draft whose text went, or may have gone, is re-opened, not replaced. Never sent for a
  draft that was gone, accepted or stopped when the sweep re-read it (a refusal between that read and the gateway call cannot recall it).
- **I10.** When a draft is gone its contents are gone: the row is DELETED. The ONE exception is a refusal's record (I19). A photo's encrypted key outlives it only until the object is deleted.
- **I11.** An object has one owner. Adopting a photo and releasing it from the draft happen in one transaction, so the draft's cleanup can
  never delete a member's photo.
- **I12.** No mobile, name, hash, date of birth, nominee or object key in a log line, audit payload, notice, or `requestPayloadHash` (an unsalted
  SHA-256 of a mobile or a date of birth can be reversed): hash ids and the act only, as `visits.ts` does. The notice row and its email still hold none (I19).
- **I13.** Every refusal for a number that cannot be used is byte-identical, whatever the cause (PQ1 A), and a worker at
  a cap gets the same answer for a held number and a free one (their own drafts excepted: they know those).
- **I14.** All agreements start unticked, including on prefilled screens.
- **I15.** Nothing about the person is kept outside the draft and a refusal's record (I19): no `idempotency_keys.result` holds a name or any content, and neither phone writes a
  draft query or mutation to its storage (F19, F31).
- **I16.** While ANY live draft row exists for the person's number (undecided, accepted or stopped), the first screen, EVERY joining step and Home show it until Submit,
  whatever the worker has done since: with "This wasn't me" itself once accepted, and with a button to the first screen while undecided or stopped.
- **I17.** An expired draft behaves as a missing one everywhere, before the purge has run.
- **I18.** Every path that deletes a draft goes through ONE domain function, which marks its photos in the same transaction (the photo table has no foreign key,
  so nothing else would).

- **I19.** A refusal's record holds the typed name and the number and nothing else, is read only by an officer the refusal was told to, one recorded press at a time, and does not exist after
  the draft's own `expires_at`, before the purge has run as well.
- **I20.** A disowned person is on no list and in no count a field worker sees, and is never counted for the worker's credit.

## Acceptance Criteria

**AC1 - Starting a draft.** *Given* an `active` worker of the signup Pariwar with the switch on, *when* they enter a mobile number and the
person's name (`EnglishScriptName`, the rule the identity step uses - F34) and confirm the number shown back, *then* one transaction creates the
draft (`expires_at` = start + 30 days) and one text-outbox row in state `due`. A repeat by the same worker for the same number answers with their
own undecided draft (re-opening a stopped one, with the name just typed), sends no second text and moves no date - also when the person has signed in
but not yet decided, so the repeat never reveals that, and also when the worker is at a cap. A repeat on a LIVE draft with a different name changes nothing;
the answer says `existing: true` and the app says *"You already started this one. To correct the name, open Details."* A RE-OPENED draft answers
`existing: false`, because its new name WAS taken. Every worker WRITE answers only
`{ draftId, startedAt, expiresAt, sections, existing }`; the name comes from the GET (I15).
**One exception (`2026-12-26-661`, fourth dated line):** a stopped draft whose text certainly never went is not re-opened. Starting its number again is a NEW start (the caps, then AC2 step 8), so for a number now held the worker reads `number_unavailable` and the bare row stays.

**AC2 - Refusals at the start, IN THIS ORDER.** (1) 404 with the switch off, answered by a hook placed BEFORE the worker guard; (2) 403
`field_worker.not_active` (the guard); (3) 429 `rate_limit.exceeded`, the attempt limit (the plugin's own code; `preHandler`); (4) 409
`registration_draft.pariwar_not_open` (QE13); (5) 503 `registration_draft.text_unavailable` (AC5); (6) the worker's OWN undecided or stopped draft answers as
AC1; (7) 429 `registration_draft.limit_reached`, the two caps; (8) one identical 409 `registration_draft.number_unavailable` for: a number with any membership
(including a person who has signed in once and not finished - PQ10), a current worker's number, the worker's own number, another worker's draft (stopped ones
too), and an accepted draft. **Step 7 comes before step 8 so that a worker at a cap cannot use the difference to test numbers;** step 6 tells them only
about their own drafts. Inside the transaction: `lockNumberRole`, then `memberNumberHeld` and `numberHeldByCurrentWorker` on the service pool, then the worker
row, then the draft row (TR8; `-570` item 1); all reads are made before the first refusal is chosen. The caps are counted under the worker-row lock: two starts
on different numbers share no other lock. An EXPIRED draft on the number is deleted in the same transaction (I18) and replaced.

**AC3 - Filling it in.** The worker saves `details` (date of birth), `workplace`, `designation` and `nominees` separately, in any order,
replacing a section by sending it again; changing the name is part of `details`, and there is ONE stored name. Each is checked by the SAME contract or
domain rule self-signup uses (F6; `normaliseDesignationText` + `isValidDesignationText`; `memberLink` refused). The date of birth must also be a real
date - the shared contract takes any text (F34), and an unreadable one would reach the person. **Designation is REQUIRED (`-633`):** the
worker's app marks it required and shows it as missing until filled; it does not block saving other sections, and the person cannot finish joining in
the app without it. Nothing drafted is written to the phone's storage; leaving a screen loses what was not saved, and the app says so. A save
is refused (409 `registration_draft.already_accepted`) once the draft is accepted or the number's member is past signing up, and answers 404 on a stopped or
expired draft.

**AC4 - What the worker sees.** A "Registrations you started" list: the person's name, day started, day it will be deleted, which sections are
filled, which required ones are missing, the text's line (AC5) while the draft is undecided only, and "The person is finishing it" once accepted. No other content (I5). The list is paged (1 to 25 a page) and each page is one audit line.
**A filled section opens empty and says so:** *"Saved. For the person's privacy these details cannot be shown again. Saving here replaces all of them."*
(`details` shows the name; correcting it means typing the date of birth again, and the screen says so.) A draft that is gone is not listed; a stopped one is
listed by its dates only, as *"Stopped"* - its name is deleted. After Continue the person also appears in the existing people list under its own rules and
flag; this story changes one thing there: a person who has disowned the worker leaves the list and the home counts (I20). The worker may Stop an undecided draft (QE6).

**AC5 - The text.** One text through a new outbox and sweep on the 13.1b pattern, naming the worker, in the approved words. When it claims a row,
the sweep re-reads the draft under a lock; if it is gone, expired, accepted or stopped the row ends `skipped_draft_gone`. **The sweep does NOT look at the worker's
state** (the 13.1b sweep does, and ends `skipped_not_active` with no alarm: do not copy that): a worker suspended after starting still has the text sent, because
QE9 keeps the draft on the ground that the person was told. The send decrypts TWO
values under two classes (the worker's name, the person's number), each audited. A worker name too long for the two boxes even when shortened
ends the row `name_too_long`. **One pure function reads (outcome, detail, delivery report) and is used by the worker's list AND by Stop:** `due` and `attempting` = `waiting`;
`rejected_*`, or `error` whose detail does not start with `exhausted:outcome_unknown` = `not_sent` (QE16's first line, and an alarm); outcome-unknown = `unsure`
(*"The text may not have arrived. ..."*, and an alarm); `skipped_draft_gone` = `not_sent` with no alarm (nothing went out, so a stopped row is replaced, QE6);
`accepted` with a report that it was not delivered = `unsure`, no alarm of its own; `accepted` with no report `SMS_SILENCE_WINDOW` after it was accepted = `unsure` (the existing
silence check is the alarm); other `accepted` = `sent`, no line. The function also takes the row's `updated_at` and the current time.
**"Certainly not sent" (QE6) is `due` or `not_sent` only;** `attempting`, `accepted` and `unsure` may have gone, so Stop keeps the bare row. A draft must not start if nobody can be told:
starting is refused while the API's readiness setting for this template is unset (`REGISTRATION_DRAFT_SMS_READY`, turned on with the ids). The API's
setting and the jobs' template ids can disagree, so the jobs side alarms when a row is due and its id is unset. The outbox stores `draft_id` with no
foreign key.

**AC6 - The person signs in.** *When* a person signs in on their own phone (for the first time, or again before deciding) and an undecided draft
exists for their number, *then* before any other joining step they see *"Started for you by {name}"*, the day, *"Name filled in: {personName}"* (`-709` Q13 A),
which sections were filled in, that nothing {name} filled in is final until they Submit, what Continue does (PQ11's line), and two choices of equal weight:
**Continue** and **This wasn't me**. No other contents are sent to the phone before Continue. **A stopped draft has its own screen:** *"{name} started a registration for you on {day} and then stopped it. What they filled in is already
deleted."*, with **This wasn't me** (tells the District Admin) and **Join by myself** (tells nobody). Both are server acts that delete the bare row, so the screen does
not come back. "Continue joining" on Home leads here too until they decide. PQ11's line is left out when the read says `otherCodeRecorded`. The screen never strands
anyone: opened with nothing left to decide (`none`, `accepted`) it goes to the next step at once; when its read fails it shows "Try again" and "Continue joining". The read has a time limit (5 seconds, as the
`assisted` step's); on failure or timeout sign-in goes on as today, and the draft is offered again on every joining step and on Home (AC8). The read sits in its OWN `try` in
`otp.tsx`: inside the `signupCreate` one, a failure would show "signup failed" to someone already signed in.

**AC7 - Continue.** Marks the draft accepted by this member and records the worker's code through the one writer, in one transaction. If this
member already has a different code recorded, that code stays and Continue still succeeds; a code nobody holds any more (`code_not_found`) records nothing and
Continue still succeeds. The person then goes to the step `getJoiningNextStep`
names - `tc` for a new person - asked for directly (`memberAuth.memberJoiningNextStep()`, bounded), never through the shared query; on failure or no answer, to Home.
A Continue that times out is an UNKNOWN outcome: read the draft again before showing an error. A person past signing up gets `none` from the read and cannot Continue.

**AC8 - "This wasn't me".** Offered until Submit (`-522` D2 A sets no earlier end; I16), in three places:
- **The first screen** (AC6).
- **EVERY joining step,** by one line in the signup layout, so steps that are never filled in (terms, health, payment) carry it too. Draft ACCEPTED: *"Started for you by
  {name}"* with the button. Draft UNDECIDED or STOPPED (the sign-in read failed, so the person went straight into the steps): *"{name} started a registration for you"*
  with one button that opens the first screen. Never shown on the first screen itself.
- **Home,** as its own component beside the "Continue joining" card, driven by the draft read ALONE: that card returns nothing while its own read runs, fails or is
  paused, and the button must not go with it. The card's button waits for the draft read (at most 5 seconds) before choosing where to go. A refusal from Home stays on Home.

It asks once. *"Anything {name} filled in that you have not sent yourself, except the name, will be deleted now."* (without *"except the name"* when nobody is told), then who is told, then *"Your sign-in stays, and so does anything you have
already sent."* (PQ8 A). **Who is told, and what, is true in each case:** the read answers `told: district_admin | pariwar_admin | none`, and the middle sentence is *"The District
Admin will be told. They can see the name {name} typed, and your mobile number, until {date}."*, the same with *"The Pariwar Admin"*, or left out. For a stopped draft, whose name is already deleted, it names
the mobile number only. The STOPPED screen has its own question, without the deletion sentence (its
contents are already gone). After Continue, and only when THIS worker's code is the one recorded (the accepted read says so), add: *"{name} will no longer see your name or how your joining is going."* (`-709` Q12 A)

Then in ONE transaction it: writes the refusal's record (typed name and number, kept until the draft's `expires_at`; only when somebody is told) and the notices; if the draft was ACCEPTED and this
worker's code is the one recorded, writes the disowned mark; deletes the draft and its contents; marks its photos (I18). The record's key is the `draft_id`, so the database allows one refusal per draft
even though `field_worker_notices_once_per_act_uq` does not cover rows with no request. Before Continue no code is ever recorded; after it the recorded code stays (F8), marked. A refusal BEFORE Continue
writes no mark, even if the person had typed that worker's code themselves: Q12 rules only on a change of mind after Continue. Photo objects are deleted right after the commit and retried by the sweep. The person goes to the next joining step, all empty, and can still join by themselves.
The answer is `deleted` or `nothing_to_delete` (a repeat, an expired draft, one deleted by Submit); the second shows *"There is nothing left to delete."* and never claims
anyone was told. **After a refusal, a "Join by myself" and a Submit, the line is gone at once** (Task 8).

**AC9 - Checking and changing.** The screens open filled in from the draft, fully editable, marked *"Filled in by {name}. Please check it."*, and the
person sends each through today's route. That mark shows only on a step whose fields really came from the draft, never beside the person's own designation.
- **No step waits for ever.** Every step's draft read ends within 5 seconds (`withTimeout`, `networkMode: 'always'` - the api-client has no timeout and an offline query
  only pauses). `NomineeForm` and `WorkplacePicker` wait for it; on `none`, `undecided`, `stopped`, failure or timeout the step opens EMPTY, exactly as today. A draft that
  arrives later never replaces a form already shown. A step uses only an answer fetched AFTER it mounted (`isFetchedAfterMount` and `fetchStatus === 'idle'`, as
  `JoiningFeeHomeCard` does), never the cached one: the layout keeps the query alive, so an old `undecided` would open a step empty after Continue, and an old
  `accepted` would offer again a section the person has since sent.
- **A section the person already sent is never replaced by the draft.** The SERVER decides: the accepted read leaves out every section whose real row
  exists (a posting, a designation with a value, any nominee, an identity already submitted). The designation screen shows the person's own value first; the other
  steps open empty for a section already sent, as today (F5).
- **Workplace:** the read returns the stored request AND the workplace's current summary (`WorkplaceSummaryWire`, or null), because the picker cannot
  draw a listed workplace from an id. The picker is mounted after the read, and chooses where to open once its own districts read has answered: summary null (delisted) - the
  DISTRICT list, date kept; `district_only` when a list now exists - the DISTRICT list; any other arm when no list exists - the free-text district box, prefilled when the arm
  has a district; `not_listed` or `retired` in a district no longer listed - the DISTRICT list; `district_only` when no list exists (the ordinary case for a Pariwar without one) - the free-text district box, prefilled, with no extra line; otherwise the date
  step. (The search itself cannot be opened: it needs a
  district AND a kind, and the stored `workplace` arm has neither.) In the four cases where the drafted choice no longer fits, one line says why. A district press must KEEP a prefilled date: today it resets the whole answer to
  `EMPTY_ANSWER`. Life Events and the ordinary signup caller behave as today. All four `choice` arms prefill.
- **Identity:** the choice screen stays first, DigiLocker still the primary button. The drafted name and date of birth fill BOTH the typed form and the
  photo flow's details (Part 1; `IdentityDocumentsFlow` gains `initialDetails`, used when signing up only, never when sending photos again), and only while both are
  untouched. With DigiLocker its own name and date of birth are used and the drafted ones are ignored.
- **Designation:** `DesignationForm` keeps its own read; the draft fills the field only when that read answers null and the field is untouched.
- **Nominees:** the form is mounted only once the draft has loaded (or re-mounted by `key`): it reads its initial value once.
- Each screen reads the draft itself; none relies on the previous screen (a resume opens a step directly).
- The health form is always empty. Terms, declaration, health declaration and WhatsApp start unticked.

**AC10 - Photos (Part 2).** The worker takes the three photos with `CaptureStep`; the Aadhaar gate runs on the worker's phone; no gallery copy;
temporary files are removed on upload, retake, exit, app start and sign-out. On an unsupported phone the app says, before opening the camera,
that this phone cannot take the Aadhaar photo. The person, after ticking the storage consent themselves, sees each photo through a short-lived
audited link and either uses all three or retakes any. **The draft's photos are marked for deletion when the person's identity is submitted by any other
route** (DigiLocker or typing): that act, on the server, is the trigger; nothing on the consent screen says "no".

**AC11 - Submit.** When joining is submitted (BOTH callers of `enterLockIn`: Submit, and a payer's Confirm), the same transaction deletes the draft
found by the member's own stored blind index, **decided or not**, and marks unadopted photos for deletion. The worker then sees only the people list's
progress. The clean-up runs inside a SAVEPOINT: if it fails it is rolled back alone, Submit still commits, and the hourly job (AC12) deletes the draft at
the latest on day 30. Tested by making the clean-up throw. It runs on every path of `enterLockIn` that answers "entered", so a repeated Submit
also clears a draft an earlier failure left behind. A person can reach Submit with the draft UNDECIDED (AC6's read failed every time), so
"the draft is accepted" is not what stops the worker: AC3's check on the member's state is.

**AC12 - Deletion after 30 days.** An hourly job deletes every draft past `expires_at`, whatever its state, and its photos: row deleted and photos
marked in one transaction; object deleted after commit; photo row deleted only after its object is gone; retried without limit; an alarm when an
object is still there a day later. The same job deletes every refusal's record past its date; every read of one requires the date to be ahead. It refuses to run on a connection that cannot see all rows (the `rls_bound_role` guard). **Between `expires_at` and
the job, the draft does not exist:** every read and every lock, the worker's and the person's, requires `expires_at > clock_timestamp()`. What the person
confirmed but never submitted is their own unfinished joining and is not touched (`-709` Q2 A).

**AC13 - The District Admin is told.** One notice per District Admin of the worker's current district, or per Pariwar Admin when there is none (PQ7 A):
the worker's record, the day, and *"A person said they did not ask for a registration this field worker started."* **The name and the number are not in the notice row, the list or the email (I19).** In the console the notice has
**Show name and number**: one press, one audited read, *"Name the worker typed: {name}"* and *"Mobile number of the person who said this: {number}"* - in those words, because with a mistyped
number they are two different people. For a stopped draft: *"The name was already deleted."* After day 30: *"The name and number are no longer kept."* With the role gone: *"You no longer have the role needed to see this."* Only an officer who received that notice and still
holds the role may press. Also in the console, where the notice has **View worker**, opening the worker's panel in place (District Admins hold `field_worker.view`; if the worker has moved since, the panel says
*"This worker is no longer in your district."*); and by the existing
email, **whose link does not change** (F27). Information only: no action for the officer, no effect on the worker's status. A refusal after Continue does remove the worker's credit for that person (I20), and the notice does not say so.

**AC14 - Erasure.** Erasing a member (`anonymizeMember`) also deletes any draft they accepted AND any draft on their number (found by the retained
blind index, whatever its state), photos marked (I18), and any refusal's record on their number, in the same transaction. The disowned mark holds ids only and stays.

**AC15 - The worker changes.** Suspended or ended: refused at the next request; drafts stay finishable by the person and still expire (QE9), and nothing
tells the person about the worker's state (`-493` A). Sign-out clears every draft query and temporary photo from the phone.

**AC16 - Records.** New key `field_worker.self_register`; new tables under forced row security with explicit grants for both database roles; the
breach runbook appendix, the DLT sheet, roster Row 78 and dated lines on Rows 26, 30, 48 (i), 49 (a), 51, 53 and 64 updated.

**AC17 - Nothing left on a phone.** Every draft query, the worker's and the person's, runs with `gcTime: 0`, `staleTime: 0` (the app's default is one hour) and `retry: false`, from ONE shared options object used by
every reader, `enabled: false` watchers included (TanStack keeps the longest `gcTime` of a query's watchers); every draft write uses the
`FIELD_WORKER_VISIT_MUTATION_OPTIONS` shape (`networkMode: 'always'`, `gcTime: 0`, `meta: { persist: false }`). The person's draft query is cleared at
EVERY account-change site in `session-context.tsx` where the other member caches are. A test dehydrates the client with a loaded draft and a failed save
and finds neither - run again after the "gone" write of Task 8.

## Tasks / Subtasks

### Task 0 - Governance and words FIRST

- [x] **0.1** `git fetch`; re-take every number floor over all refs AND worktrees; re-check each F by function; re-quote the decisions by id. (Closed in
  v1.1: the Niyamavali check; `districtAdminsOf` in the member's transaction; 3.20 landed.)
- [ ] **0.2** (QE1-QE16 ANSWERED 2026-12-26. TEXT: BigDev chose the SHORT one, `-661` dated lines; its HINDI is APPROVED (*"Hindi is fine"*). Still open: the SCREEN words, whose Hindi BigDev reads with the build. v2.0 adds the lines listed under "Screens".)
  **2026-12-29:** the HINDI of the screens and of the officer's email is APPROVED (*"hindi is ok"*, `-661` fifth dated line). Left unticked: the officer's console lines (English only) have had no answer.
  - **BUILD THESE, not the long drafts below:**
    - 28 en (CHOSEN): `TWT: field worker {#var#}{#var#} started a registration for you. Open the TWT app with this number to finish or refuse it. Deleted in 30 days if not finished.`
    - 27 hi (APPROVED): `TWT: फील्ड वर्कर {#var#}{#var#} ने आपका रजिस्ट्रेशन शुरू किया है। इसे पूरा करने या मना करने के लिए इसी नंबर से TWT ऐप खोलें। 30 दिन में पूरा न होने पर हटा दिया जाएगा।`
    - Fixed words: 144 (en) and 152 (hi) characters, Unicode: 3 SMS parts with a name up to 30 letters, 4 with one of 60.

  Kept as it was put: **The DLT request was due at create-story (`-523` item 3) and is NOT filed:** the
  words are BigDev's to approve, and that sheet is what gets copied into the registry portal, so unapproved words do not go on it. Nothing is
  lost meanwhile: the sheet records that the Trust is not yet registered and no template can be submitted. **Draft words, NOT approved:**
  - 27 hi: `TWT: फील्ड वर्कर {#var#}{#var#} ने आपका रजिस्ट्रेशन शुरू किया है। इसे पूरा करने के लिए इसी नंबर से TWT ऐप में लॉग इन करें। 30 दिन में पूरा न होने पर यह हटा दिया जाएगा। यह आपने नहीं करवाया? ऐप में "यह मैंने नहीं करवाया" दबाएँ।`
  - 28 en: `TWT: field worker {#var#}{#var#} has started a registration for you. To finish it, log in to the TWT app with this number. If it is not finished in 30 days, it will be deleted. Not you? Press "This wasn't me" in the app.`
  - **What a text costs:** the fixed words are 211 characters (hi) and 206 (en), both Unicode, so 4 SMS parts with a usual name and 5 (hi) with a
    60-letter one; the last pair registered (25-26) is far shorter. The Panel accepted *"one paid text per registration"*, not a number of parts. Offer BigDev a
    shorter pair beside these, e.g. en: `TWT: field worker {#var#}{#var#} started a registration for you. Open the TWT app with this number to finish or refuse it.
    Deleted in 30 days if not finished.` It must keep the worker's name and the 30 days (`-522` D2 A).
  - Screens: *"Started for you by {name}"* / *"{name} ने आपके लिए शुरू किया"*; *"This wasn't me"* / *"यह मैंने नहीं करवाया"*; *"Filled in by
    {name}. Please check it."* / *"{name} ने भरा है। कृपया जाँच लें।"*; plus the new lines of AC1, AC4, AC6 (PQ11, and the stopped screen), AC8 (the undecided line, the three "who is told" endings, the stopped screen's own question, what stays after Continue), AC9 (the workplace line), AC5's *"may not have
    arrived"* and AC13's panel line, whose Hindi is drafted with
    the build and read by BigDev before use. Run every line through the microcopy tone rules first.
  - Copy for a WORKER filling in for someone else is its own set of keys, because the shared words speak to the person themselves. Nominees: `nominees.intro`,
    `nominees.changes_stop_notice` and the *"Relationship to you"* labels. Workplace: `workplace.step_title`, `step_intro`, `kind_prompt`, `search_label_*`, `chosen_label`,
    `retired_label`, `no_list_*` and the *"When did you start working here?"* line. **EXCEPT designation:** `-633` Q4 B rules the SAME words in a worker's draft, so the title,
    body, retired hint, purpose and the `-636` refusal lines are used unchanged. Different words there would need a new Panel question.
- [x] **0.3** (DONE: `2026-12-26-661`. The ADR moved to Task 9: its email words are not approved and its recipients wait on PQ7.) Record the answers as ONE author-commit decision, committed ALONE before any code. It names what it varies: the epic's criteria; `-523` item 3
  (the template *"filed AT CREATE-STORY"*: not done, and why); the reading of *"the person's review screen"* as every filled-in screen; and, as a
  difference and not a variance, that `-450` AD9's *"No name, no link"* governs the code text only. **The eighth notice kind** (QE10 A) is a NEW ADR amending
  ADR-0045, drafted here, ratified by the trustees before go-live (Row 78 (k)), not before the build - the way ADR-0045 itself went (Row 51 (e)).
- [x] **0.4** (SENT 2026-12-26, BigDev: "note sent"; NOT ruled: `trustee-panel-routing-note-2026-12-26-13-9-registration-drafts.md`; its Q numbers are these PQ numbers. BigDev has read its Hindi: "yes fine".) Write the Panel note (PQ1-PQ14) from the template; group PQ3, PQ4 and PQ9 as confirms; BigDev reads the Hindi; commit alone; BigDev sends.
- [x] **0.4a** The note's VERSION 2: SENT 2026-12-29 (as committed at `b018ac2d6`), RULED the same day (`2026-12-29-709`).
- [x] **0.4b** The confirm on PQ7: SENT 2026-12-29 (as committed at `d8b2f3a7d`), RULED the same day: A and A (`2026-12-29-710`). AC8, AC12, AC13 and I19 stand as written.
- [x] **0.5** (DONE 2026-12-26: on the sheet, NOT submitted. Slots `worker1` / `worker2`; config keys `sms.dlt.template_id.field_worker.registration_started.<locale>`; the segment cost is
  computed, so Task 6 pins it in `sms-segment-cost.test.ts`.) On approval of the words, file 27-28 in `docs/launch-gate-inventory/dlt-template-requests-6-19.md` at every place a pair touches
  (dated note, MSG91 step, main table, wording section, cost line, rejection row, Record row). Both Unicode, because a name may be Devanagari.
  Record the DLT category as an open question, not a fact (Row 49 (a)): the person has no relationship with the Trust yet.
- [x] **0.6** (DONE 2026-12-26; row `13-9a` minted.) Append roster **Row 78** `field-worker-registration-drafts-live`: (a) PQ1, PQ2, PQ3, PQ5, PQ7, PQ8 and PQ10-PQ14 ruled and built as ruled, and
  PQ6 for Part 2; (b) counsel: the worker as data processor (DPDP s.8(2)), the basis for holding a non-member's data, texting someone who never consented and a
  text to a wrong number, erasing a draft (s.8(7)), and for Part 2 the masked copy and storage consent (reg 16A(3)); (c) privacy policy names field
  workers and drafts; (d) Rows 30 and 49 (a) (the Trust registered, a sender id), templates 27-28 approved, ids set in BOTH the jobs and the API setting,
  one real text received; (e) Hindi reviewed; (f) production grants proven (Row 26); (g) the deletion job seen running; (h) for Part 2, Row 61 met in
  full and a real-card Aadhaar pass on a device; (i) 3.20's Row 77 met; (j) Rows 48 and 64 met (workers registered, their app live); (k) the new ADR amending
  ADR-0045 ratified. Row `13-9a` minted.

### Part 1 - everything except photos

- [x] **Task 1 - Schema (AC1, 5, 13, 16; I7, I8, I10).** Migration >= `0264` (re-take the floor):
  - [ ] `registration_drafts`: `draft_id` PK, `pariwar_id`, `field_worker_id` (composite FK), `mobile_ciphertext`, `mobile_blind_index` (the
    member index - F22), `person_name_ciphertext`, `details_ciphertext`, `workplace_ciphertext`, `designation_ciphertext`,
    `nominees_ciphertext`, `started_at`, `expires_at`, `accepted_at`, `accepted_member_id` (pair CHECK), `stopped_at` (CHECK: name and contents all
    NULL, never with `accepted_at`; and a row that is NOT stopped must have a name), `updated_at`. UNIQUE
    (`pariwar_id`, `mobile_blind_index`). Trigger: worker, number, `started_at` and `expires_at` frozen; `accepted_*` written once; sections
    cannot change after acceptance. The NAME is not frozen: `details` may correct it.
  - [ ] `registration_draft_sms_sends`, shaped on `0202`, plus outcome `skipped_draft_gone`; `draft_id` UNIQUE with no FK; `field_worker_id` for
    the cap; the detail vocabulary CHECK gains `name_too_long`; the two correlation-kind CHECKs widened.
  - [ ] `registration_draft_refusals` (I19): `draft_id` PK (no FK: the draft is deleted), `pariwar_id`, `field_worker_id`, `person_name_ciphertext` (NULL for a stopped draft),
    `mobile_ciphertext`, `mobile_blind_index` (for erasure), `delete_after` (= the draft's `expires_at`), `created_at`. The two ciphertexts are COPIED from the draft row: same class, same
    `rowKey` (`draft_id`), so refusing needs no KMS call. `twt_app` SELECT, INSERT, DELETE (erasure); `twt_service` SELECT, DELETE. A plain `DELETE ... WHERE delete_after <= now()` takes no lock grant.
  - [ ] `member_attribution_disowned` (I20): `attribution_id` PK and FK, `pariwar_id`, `disowned_at`; insert-only for `twt_app`. `member_attribution` itself is never changed.
  - [ ] `field_worker_notices`: a nullable `draft_id` for the new kind only (CHECK both ways; no FK) - its insert grant is column by column, so grant that column; kind list; `request_pair` and `districts_check` relaxed for the new kind ONLY (from = to = the one district; `move_request_id` must be NULL).
  - [ ] Forced RLS, policies, `twt_app` grants including DELETE. **`twt_service`: drafts SELECT, DELETE and UPDATE (`updated_at`) - without an UPDATE
    column a `FOR UPDATE` is 42501 in production only (F28); outbox SELECT and UPDATE of the claim and outcome columns; photos (Part 2) SELECT,
    DELETE, UPDATE (`doomed_at`, `object_deleted_at`); and `field_workers` SELECT on (`pariwar_id`, `field_worker_id`, `name_ciphertext`) ONLY, for the
    text's worker name - keep the sweep's read to those columns.** Run the claim and purge specs under a role holding EXACTLY these (precedent:
    `lead-handoff-commands.spec.ts`); journal entry; policy files and
    RLS regression spec.
- [x] **Task 2 - Domain (AC1-3, 6-9, 11, 12, 14).** New `packages/domain/src/registration-draft/`: start, save section, list for worker, read for
  member, accept, refuse, dismiss (Join by myself), stop, re-open, delete on submit (by blind index), all deletes through ONE function (I18; it takes a drizzle `Db`, because erasure has no `PoolClient`), purge select and delete, outbox enqueue. A fourth predicate `mayStartRegistrations`, not an
  alias of the existing three. New encryption class `registration_draft` with `rowKey = draft_id`. Hook `anonymizeMember` (AC14). The text-state function (AC5). Refuse writes the refusal's record and the mark (AC8).
  **The disowned filter (I20)** goes into `pageAttributedForCode` and `countAttributedForCode` (`member-attribution/read.ts`), as its own predicate, NOT into the shared `lineFilterSql`: that one also feeds
  13.6's patterns, which keep counting a disowned person (a reason to look, not credit). The officers' "Members brought in" leaves them out too, lines and counts: the same predicate goes in the `lines`
  CTE of `judgedCtes` (`brought-in.ts`), beside `lineFilterSql`. No new standing: that page shows names to officers who were never told of the refusal, with no end date.
- [x] **Task 3 - Contracts and permission (AC16).** Strict schemas under `packages/contracts/src/registration-drafts/`; the worker response has
  no content field by construction (I5), and the write response no name (I15). The person's accepted read carries `workplace` as
  `{ request, summary: WorkplaceSummaryWire | null }` and omits sections already sent (AC9). Key appended at the END of the catalog; version and count bumped; `permissions.test.ts`,
  `roles.test.ts`.
- [x] **Task 4 - Worker API (AC1-5, 15).** The people list and home counts leave out a disowned person (I20). Settings first, in `apps/api/src/config.ts` (the `inMemoriamEnabled` shape, `=== '1'`, off by default, a leg for each unset):
  `REGISTRATION_DRAFTS_ENABLED` and `REGISTRATION_DRAFT_SMS_READY`. New file in `field-worker-self/` (`visits.ts` is pinned to five routes):
  `POST /api/v1/field-worker/me/registrations`, `GET` list, `PUT …/:draftId/{details,workplace,designation,nominees}`, `POST …/:draftId/stop`; plus
  worker-guarded workplace search and district list calling the existing domain reads (F23). Use `tenantWrite`; do all KMS work in `prepare`. Idempotency
  namespaces include the draft id and the section (the store keeps no body fingerprint). Start gets its own route limiter (QE7), hook `preHandler`,
  keyed on the worker; the switch's 404 hook runs before the worker guard (AC2).
  The list is `GET .../registrations?cursor=&limit=` (1-25, keyset), in the order of `people.ts`: the page in the scope transaction, `releaseHookTx`, one
  `withCompensatingAudit` line naming the draft ids, then the decrypts, bounded; one failed decrypt fails the page. (`forced-pagination.spec.ts` refuses a list without a limit.)
  `/me` gains the required key `canStartRegistrations`: `FieldWorkerSelfHome` is `.strict()`, so its fixtures change by name (Task 9a), as 13.3b, c and f did; the worker app is
  not live, so no older app has to read it. Do NOT copy it into the offline snapshot: the entry shows only from the live answer.
- [x] **Task 5 - Person's API (AC6-9, 11).** New `modules/registration-draft/`, member session: `GET /api/v1/member/registration-draft`
  answers `none`; `undecided` (worker name, `personName`, start and end dates, section flags, `otherCodeRecorded`, `told`; no contents); `stopped` (worker name, day, end date, `told`);
  or `accepted` (worker name, end date, contents, `told`, and whether this worker's code is the one recorded). The last three write ONE audit line before their decrypts and hold no transaction during
  KMS. Then `POST …/accept`, `POST …/not-me`,
  `POST …/dismiss` (a stopped draft only). Found by the session member's
  own blind index, never by an id from the client. Export a shared record function from `member-attribution/handlers.ts` that takes the caller's
  `scopeTx` and RETURNS `created | existing | different | not_signing_up | code_not_found` instead of throwing. **The SAVEPOINT covers the insert AND the resolve:** on
  `code_not_found` it does `ROLLBACK TO SAVEPOINT` before returning (the insert comes first, and the app role can never delete a recorded code); on a duplicate it rolls back
  to it, re-reads the row and returns `existing` or `different`. The code comes from `readAttributionCodeForRequest`, by the draft's worker. `attempt()` becomes a caller
  that maps those to today's 200/201/409/422 (its tests unedited). Continue emits
  `member_attribution.captured` after COMMIT when `created`. Keep the one-writer test unedited. Hook the joining in `enter-lock-in.ts`, after its
  member lock (F32), so both callers are covered. Add the new actions to the emit union in `audit-sink.ts`.
- [x] **Task 6 - Jobs (AC5, 12).** The purge also deletes refusal records past `delete_after`. Text sweep and template registry (`REGISTRY_FILES`, `sms-member-name` pinned callers, new slot names - the
  shared labels say "deceased member name"); a new SMS correlation kind, in ALL its places (Task 9a); hourly purge, on the pattern of `statement-password-sweep.ts`. Wire queue names, cron, own pool and BOTH shutdown sites in
  `boot.ts`; `sms-delivery-silence.ts`.
- [x] **Task 7 - Worker app (AC1-4, 15).** Screens under `(field-worker)/field-worker/`: list, start with number confirmation, sections. Queries
  `gcTime: 0`, `persist: false`, no MMKV. `forgetWorker` already clears `["field-worker", ...]` keys: use that prefix, and add only the
  temporary photos (Part 2). Inject into `WorkplacePicker`, `NomineeForm` and `DesignationForm` instead of forking them: the LOAD, the SAVE, the query
  keys, what enables the queries, and the copy (worker wording for `WorkplacePicker` and `NomineeForm` only; `DesignationForm` keeps its ruled words, Task 0.2). The
  injected save owns its own invalidations and its error-to-words mapping (today `WorkplacePicker.save` clears member queries, and `DesignationForm` calls
  `designationErrorKey`). The worker's nominee screen scrolls. Options in AC17.
  Copy in `field_worker_app`, hi and en.
- [x] **Task 8 - Person's app (AC6, 8, 9).** `(signup)/started-for-you.tsx`, opened from `otp.tsx` after `signupCreate` and from the Home card
  before its step mapping. After Continue, and after "This wasn't me", go to the step `getJoiningNextStep` names. It is NOT a wizard step and not a `MEMBER_JOINING_NEXT_STEPS` value. Prefill props on `WorkplacePicker` (a district press keeps a prefilled `dateText`), the
  designation step, `NomineeForm`, typed identity AND `IdentityDocumentsFlow`'s details; the "This wasn't me" line in `(signup)/_layout` and on the Home card
  (AC8); the cache clear at
  all FOUR account-change sites, from a cache file of its own on the `invite-link-cache.ts` pattern (AC17); the Home check on its own query key,
  never a second reader of the next-step query. It shows no "Step N of M" line, on purpose.
  - **The line goes at once.** The layout stays mounted across steps, so its reader keeps an old answer. After a refusal, a dismiss, or "entered" (in `goHomeJoined`, BEFORE its
    wait) call `cancelQueries` on the draft key, then write `{ status: 'none' }` into it (a read in flight must not put the old answer back); removing it alone is not enough. Home reads it again on focus. Leave `invalidateJoiningReads` alone:
    `invalidate-joining-reads.test.ts` pins its calls. After Continue, read the draft again (at most 5 seconds) before opening the next step.
  - **Scrolling (closes `deferred-work.md` 3.15a V5; `-661` third dated line).** Wrap the signup `nominees.tsx` and `medical.tsx`, the views `kyc.tsx` draws itself (choose, typed,
    confirm, done; NOT the documents view, whose consent step scrolls already and which holds the camera), and the details and review steps in `DetailsAndReview.tsx`, in a `ScrollView` (`flexGrow: 1`, `keyboardShouldPersistTaps="handled"`), as `(life-events)/nominees.tsx` does. Emulator:
    two nominees, Hindi, font scale 1.0 and 2.0, the button reached and pressed.
- [x] **Task 9 - Admin (AC13).** First draft the new ADR (>= `0053`) amending ADR-0045 for the eighth kind, with its row and recount in
  `docs/knowledge-transfer/adr-index.md`; its email words are BigDev's to approve. The kind's text in `derive.ts` and `i18n-en.ts`; `NoticeList` gains **View worker** for this kind, mounting `WorkerDetail` in
  place with a NEW `Surface` value: its own 403 line (AC13), its own hidden label (`viewFor` would read "Patna to Patna"), `aria-expanded` / `aria-controls` like the
  existing View, and focus back to the button on close. The wire already carries `field_worker_id`.
  **Show name and number (AC13, I19):** `POST /api/v1/p/:pariwarId/field-workers/notices/:noticeId/person`, registered with the other static notice routes; the actor must be that notice's recipient and still a
  District or Pariwar Admin (the email sweep's eligibility rule); 404 when the notice is not theirs, 403 when it is theirs but the role is gone, and 200 `{ status: 'no_longer_kept' }` after the date or an erasure; one audit line naming the draft id before the decrypts; `Cache-Control: no-store`; the page keeps the answer
  in component state only. Email: subject and body in `packages/i18n/locales/{en,hi}/field_worker.json`, the link UNCHANGED (F27).
- [x] **Task 9a - The pinned lists.** Each goes red, or silently misses the new code, unless changed in the same commit as its cause:
  - `packages/logger/src/censor-keys.ts`: `person_name` in `CENSOR_KEYS`; `details`, `workplace` and `nominees` in `CENSOR_STORED_FORM_STEMS` with a `stored-form-only`
    exception (as bare keys they would blank ordinary log fields); `censor-derivation.test.ts` scans every `piiColumn`. `designation` is there since 3.20.
  - `FIELD_WORKER_NOTICE_KINDS` in BOTH `packages/domain/src/schema/field_worker_notices.ts` and `packages/contracts/src/field-workers/enums.ts`: the notices
    page is parsed strictly, so a kind missing from contracts fails an officer's WHOLE page.
  - `field-worker-notice-email-templates.test.ts` (exact kinds and keys, both languages).
  - `emit-openapi.ts` and `openapi/v1.yaml`; `packages/api-client/src/index.ts`; `audit-sink.ts`.
  - `microcopy.yaml`: mobile screens are listed one by one; a new screen is unscanned until added.
  - `field-worker-identity-query-path.test.ts`: its domain directories are a hand list; add `registration-draft/`.
  - `fee-status-cache-clear.test.ts` and `identity-check-notice-copy.test.ts`: they pin the order and count of the cache clears.
    Seed a draft for member A in the first, as 13.7 did for the invite link, and expect it gone at all four sites.
  - `identity-documents-consent-pin.test.ts` (Part 2): new consent words need a new consent version.
  - `permissions.test.ts` (81 -> 82, 119 -> 120 keys on today's main), `roles.test.ts` (the exact worker bundle).
  - **The eighth notice kind:** `apps/jobs/tests/field-worker-notice-emails-live.test.ts` and `packages/domain/tests/integration/field-worker/notice-emails.spec.ts` (real acts must
    produce EXACTLY the listed kinds); `apps/admin/tests/field-worker-derive.test.ts` (every kind's text must contain "Patna"; every kind but one opens its request);
    `packages/contracts/tests/field-workers.test.ts` and `field-worker-move-requests-policy-regression.spec.ts` (both lists, and the CHECK, in the same order).
  - **The SMS correlation kind:** `packages/domain/src/sms-delivery/correlation.ts` (list AND pattern), `SMS_SEND_KINDS` and its CHECK in `schema/sms_send_deliveries.ts`,
    `sms-delivery/reports.ts` (the lookup and `countSilentSmsSends`); tests `sms-delivery/correlation.test.ts`, `packages/channels/tests/sms.test.ts`,
    `sms-delivery-correlator.test.ts` and its `-live` twin, the two RLS specs.
  - **Disowned people:** the people-page and counts specs of 13.3b / 13.3f (their keyset EXPLAIN proof captures the statement as run), 13.4's counts and lines, and 13.6's
    pattern specs, which must NOT change.
  - **Erasure:** `packages/domain/tests/member/rtbf-anonymize.test.ts` - its statement counts (46 and 42) and table count (43), and its mock, which throws on an unlisted read.
  - **`/me`:** `packages/contracts/tests/field-worker-self.test.ts` and every fixture parsed by `FieldWorkerSelfHome` (api-client people client, the mobile worker screens and
    visits suites, the API worker-self suites).
  - **Signup screens rendered with no `QueryClientProvider`** and a `memberAuth` mock without the draft read: `kyc-manual-render.test.ts`, `designation-step-render.test.ts`.
  - `audit-id-minting-fence.test.ts`, if the outbox keeps an audit id.

### Part 2 - photos (row `13-9a`)

- [ ] **Task 10 - Schema and domain (AC10; I10, I11).** `registration_draft_photos`: `photo_id`, `pariwar_id` (RLS and the decrypt context outlive the draft), `draft_id` (no FK, so a marked photo outlives its
  draft), kind, encrypted key, `byte_size` (`member_identity_documents` requires it), `captured_at`, `doomed_at`, `object_deleted_at`; one live photo per draft and kind. Object path
  `pariwar/<pariwar>/registration-drafts/<photo_id>`: a random id, no draft or member id. Adopt = `kyc.storeIdentityDocumentCopy` for each photo, pointing at the
  SAME object, and delete the draft's photo row, in one transaction; `identity-documents-fence` allows that writer only. The key is RE-ENCRYPTED for the
  member class BEFORE the transaction (the draft class is bound to the draft, the member class is not). Leave `captured_at` to its default (F12).
- [ ] **Task 11 - API (AC10).** Worker upload: `stripPhotoMetadata`, JPEG and 10 MiB limits, no transaction open during the body read or the
  storage put (F16). Person: audited signed link, and adopt, only after their own consent row exists. Identity
  submitted by any other route marks the draft's photos (AC10).
- [ ] **Task 12 - Apps (AC10).** `CaptureStep` in the worker group; add the screen to the seeds of `identity-documents-import-fence.test.ts`; the
  person's view and retake inside `IdentityDocumentsFlow`; the PQ6 sentence for drafts only, under a new
  consent version.
- [ ] **Task 13 - Purge photos (AC12).** Object first, then row; retry; alarm.

### Both parts

- [x] **Task 14 - Prove it.** The tests below; mutate the code for each invariant and record only the legs actually mutated. Before a PR:
  `pnpm turbo lint test typecheck`, `pnpm microcopy:test`, live database suites. Emulator pass in Hindi of the whole path: worker starts, text
  row, person continues, edits, submits; refuses before and after Continue; the worker stops one; a mistyped number. TalkBack is non-blocking (`-568`).
- [x] **Task 15 - Records and landing.** Breach runbook appendix (tables, decrypt sites, MSG91 receives the worker's name and the person's
  number); dated roster lines (AC16's list; Row 26 names the new `field_workers` read and the drafts' jobs); `deferred-work.md`; `epics.md` line; ledger; land by fast-forward.

### Review Findings

Code review 2026-12-29, **chunk A of 3 (database and domain)**, `3dc7b5ffe..efd64bd92`: Blind Hunter, Edge Case Hunter, Acceptance Auditor.
Chunks B (API, jobs, contracts) and C (apps, copy) are NOT reviewed yet.

- [x] [Review][Patch] MEDIUM - a re-open racing the text's sweep leaves a live draft whose text is never sent. The sweep's `FOR UPDATE` filters on `stopped_at IS NULL`, so it neither waits for nor locks a stopped row that a re-open is changing; it settles `skipped_draft_gone`. Lock by id, then test the state on the locked row; add a two-connection leg where the re-open is still uncommitted [packages/domain/src/registration-draft/sms.ts:91]
- [x] [Review][Patch] MEDIUM - replacing the worker's own stopped draft (text certainly not sent) returns before the caps and before "is this number a member's or a worker's", so a NEW draft and text can be made for someone who has begun joining (`-709` Q10 A). Fixed by BigDev's "A" (`-661`, fourth dated line): the replacement is a new start, so the caps and the one refusal apply [packages/domain/src/registration-draft/commands.ts]. The first fix (re-open when held) was withdrawn before commit: the two answers told the worker apart.
- [x] [Review][Patch] LOW - the officer's "Show name and number" does not require an active user (Task 9: the email sweep's eligibility rule) [packages/domain/src/registration-draft/read.ts:232]
- [x] [Review][Patch] LOW - no test goes red if the outbox's guard trigger is dropped (I9; checklist 1, 2, 5): `jobs.spec.ts`'s "a finished row never moves again" passes on the `WHERE` clause alone [packages/domain/migrations/0265_registration-drafts.sql:130]
- [x] [Review][Patch] LOW - no test races refusal or Continue against Submit, or the purge against Submit (TR8; Testing standards; checklist 2) [packages/domain/src/registration-draft/commands.ts:344] - fixed for refusal and Continue against Submit (red with the joining lock removed); the purge against Submit is left covered by construction (two plain DELETEs of one row cannot fail)
- [x] [Review][Patch] LOW - the policy regression spec leaves out cross-Pariwar writes on drafts, refusals and the disowned mark, the foreign keys, the indexes and several outbox CHECKs (checklist 3, 5) [packages/domain/tests/integration/rls/registration-drafts-policy-regression.spec.ts]
- [x] [Review][Patch] LOW - `purgeExpiredRefusals` deletes across every Pariwar with no DELIBERATE block (checklist 9) [packages/domain/src/registration-draft/erase.ts:71]
- [x] [Review][Patch] LOW - a comment names `one-remover.test.ts`; the fence is in `fences.test.ts` [packages/domain/src/registration-draft/remove.ts:2]

**Chunk B (API, jobs, contracts, client)**, `3dc7b5ffe..a114572f4`, same three layers. No functional breach of an AC or of `-661`, `-709`, `-710`.
Resolved 2026-12-29 (`8c7e43072`).

- [x] [Review][Defer] LOW - a number with a draft on it is then registered as a field worker: the text still goes, sign-up refuses that number so the person can neither see nor refuse the draft, and it stays to day 30. Leave it as a known limit, or remove the draft when the number is registered [apps/jobs/src/scheduler/registration-draft-sms.ts] - deferred by BigDev ("A", 2026-12-29): very rare, and the draft goes at day 30
- [x] [Review][Patch] LOW - the "start races sign-up" test passes with `lockNumberRole` removed, and the new path is not in the order pin (Testing standards; checklist 2) [apps/api/tests/integration/registration-draft/worker.spec.ts:141] [apps/api/tests/unit/number-role-order.test.ts]
- [x] [Review][Patch] LOW - no test runs two text sweeps at once ("at most one text under two sweepers", Testing standards) [apps/jobs/tests/registration-draft-live.test.ts]
- [x] [Review][Patch] LOW - the `registration_draft.refused` and `.dismissed` audit lines have no test (checklist 8) [apps/api/src/modules/registration-draft/handlers.ts:152]
- [x] [Review][Patch] LOW - no API test reaches `limit_reached`, `mobile_invalid`, `decrypt_unavailable` or `changed_meanwhile` (AC2; the Errors table) [apps/api/src/modules/registration-draft/errors.ts]
- [x] [Review][Patch] LOW - the officer's press route has its reason for no permission key but no DELIBERATE mark or re-examination trigger (checklist 9) [apps/api/src/modules/field-worker/routes.ts:286]
- [x] [Review][Patch] LOW - a draft clean-up that fails at joining logs no Pariwar or member id, so nobody can tell which one stayed [apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts]
- [x] [Review][Patch] LOW - `RegistrationSectionBodies` sits between the 13.3c comment and the type it describes [packages/api-client/src/index.ts:1374]

**Chunk C (apps and words)**, `3dc7b5ffe..25b02c656`, same three layers. All 17 applied 2026-12-29; a fresh review of the patch found 3 more LOW faults (the mark over emptied fields, a line spoken twice, an empty date of birth at review), also fixed. BigDev approved the Hindi of the two main lines; the other changed Hindi is still a draft.

- [x] [Review][Patch] HIGH - the worker's line for a number that cannot be used is not the Panel's ratified line (`-709` Q1 A: "... Please ask the person to sign in to the TWT app themselves."); the shipped sentence says the person can join, which is false for a field worker's number [packages/i18n/locales/en/field_worker_app.json `registration.error_number`; hi]
- [x] [Review][Patch] MEDIUM - a second tap on Save says "Saved." and leaves the form while the first write is still out; its failure is then never shown [apps/mobile/app/(field-worker)/field-worker/registrations/section.tsx `save`]
- [x] [Review][Patch] MEDIUM - a date typed for "retired" is offered as the date they started work after Back and another choice (and the reverse) [apps/mobile/components/workplace/WorkplacePicker.tsx `dateStillMeans`]
- [x] [Review][Patch] MEDIUM - both first-screen buttons come back while Continue's or a failed refusal's re-read is still running; "This wasn't me" can open there with old sentences and then be navigated away from [apps/mobile/components/registration-draft/useRegistrationDraft.ts `useDraftActs`]
- [x] [Review][Patch] MEDIUM - a stopped registration tells the worker that only the dates stay; the person's mobile number stays too (QE6) [`registrations.stopped_kept`, `registration.stop_confirm`, en and hi]
- [x] [Review][Patch] MEDIUM - states shown but never announced (accepted and stopped parts, the accepted registration, "Please wait", "Saving" outside details), and no test asserts any person-side announcement (checklist 13d) [apps/mobile/app/(field-worker)/field-worker/registrations/section.tsx, apps/mobile/app/(field-worker)/field-worker/registrations/draft.tsx, apps/mobile/app/(signup)/started-for-you.tsx]
- [x] [Review][Patch] LOW - the phone's Back during a save or Stop pops a second screen when the answer lands [apps/mobile/app/(field-worker)/field-worker/registrations/draft.tsx `stop`; WorkplacePicker `save`]
- [x] [Review][Patch] LOW - after "This wasn't me" from the identity step, an edited field keeps the other field's value that the worker typed [apps/mobile/app/(signup)/kyc.tsx; components/identity-documents/IdentityDocumentsFlow.tsx]
- [x] [Review][Patch] LOW - "Continue joining" can open a screen up to 5 s later, over wherever the person has gone [useRegistrationDraft.ts `useOpenDraftOr`]
- [x] [Review][Patch] LOW - a part opened before the list is re-read starts from the old name; saving the date of birth writes it back [apps/mobile/app/(field-worker)/field-worker/registrations/section.tsx]
- [x] [Review][Patch] LOW - Continue ignores a "stopped" answer when the re-read fails, and goes on as accepted [useRegistrationDraft.ts `accept`]
- [x] [Review][Patch] LOW - the "Filled in by" mark is missing on the typed-workplace screen and shown on an emptied district list (AC9) [WorkplacePicker.tsx]
- [x] [Review][Patch] LOW - a loading or gone registration is headed "Start a registration" [apps/mobile/app/(field-worker)/field-worker/registrations/draft.tsx, section.tsx]
- [x] [Review][Patch] LOW - if the one draft read fails, the steps that read nothing themselves never ask again, so "This wasn't me" is missing there (AC6, AC8) [apps/mobile/components/registration-draft/DraftNotices.tsx `DraftLine`]
- [x] [Review][Patch] LOW - the Hindi "This wasn't me" question says "submitted" (जमा) where the English says "sent" [`started_for_you.ask_*` hi]
- [x] [Review][Patch] LOW - "Join by myself" after the worker restarted the draft says "This did not work" on the new screen [useRegistrationDraft.ts `end`]
- [x] [Review][Patch] LOW - "Show more" pressed during a re-read announces that more were added when none were [apps/mobile/app/(field-worker)/field-worker/registrations/index.tsx]

## Dev Notes

### Current state, what changes, what must be preserved

| File | Today | Change | Preserve |
|---|---|---|---|
| `auth/member/signup.handlers.ts` | Creates the member under the number lock | None expected; the draft is read after sign-in | Refusal order; the single-use token |
| `member-attribution/handlers.ts` | The one writer, private `attempt()` | Export a shared function that takes the caller's transaction and returns an outcome | Same-code 200, different-code 409 for the person's own step |
| `(auth)/otp.tsx`, `JoiningFeeHomeCard.tsx` | New person to `tc`; returning person to Home | Check for an undecided draft first | Link-target handling; sign-in must work if the draft read FAILS - go on as today |
| `WorkplacePicker` | Loads AND saves through member APIs itself; no prefill | Injected load, save, keys, copy; initial value | Life Events and signup callers unchanged |
| `DesignationForm` (3.20) | Loads and saves itself; prefills an untouched field | Injected load and save, never its words; the draft as second choice after the person's own value | Its announce and focus rules; the replay key per text |
| `(signup)/nominees.tsx`, `medical.tsx` | Do not scroll | A `ScrollView` around them | The forms' own behaviour |
| `(signup)/kyc.tsx` | Opens on a choice, DigiLocker first | Prefill the typed and photo branches; scroll | The choice, its order, the English-name rule |
| `session-context.tsx` | Clears each member cache at every account change | One more clear at each site | Order and count pinned by two tests |
| `field_worker_notices` and its email | Move-request kinds only | One new kind; "View worker" in `NoticeList` | Every CHECK still holds for the old kinds; the email link |
| `enter-lock-in.ts` | Gate, then events; two callers | Delete the draft, decided or not | Idempotent replay; Submit never fails because of a draft |
| `member/anonymize.ts` | Erases member tables | Delete any draft on the member's number | One transaction |

### Errors

| Code | Status | When |
|---|---|---|
| `registration_draft.number_unavailable` | 409 | every number-based refusal, identical body (I13) |
| `registration_draft.pariwar_not_open` | 409 | QE13 |
| `registration_draft.limit_reached` | 429 | QE7; checked before the number |
| `registration_draft.text_unavailable` | 503 | AC5 |
| `registration_draft.not_found` | 404 | not theirs, gone, expired, stopped (on a save), or never existed (I6) |
| `rate_limit.exceeded` | 429 | the attempt limit (the plugin's code) |
| `registration_draft.already_accepted` | 409 | worker edits or stops after Continue, or once the person is past signing up |
| `registration_draft.decrypt_unavailable` | 503 | KMS down on the person's read, or the officer's press |
| `registration_draft.refusal_not_found` | 404 | the officer's press: not their notice, or no such notice |
| `registration_draft.refusal_not_allowed` | 403 | their notice, but they no longer hold the role for that district or Pariwar |
| `field_worker.not_active` | 403 | existing |

### Traps (TR)

- **TR1 - crediting on sign-in.** Recording the code when the draft is FOUND credits the worker even if the person then refuses, for ever (F8).
- **TR2 - skipping the review.** Writing any member row from the draft on the server makes "Continue joining" skip that step (F3).
- **TR3 - telling through timing or shape.** The number refusals must share status, code, body, audit-visible shape and idempotency replay (I13).
  Run the same reads whichever cause is found first. And the ORDER of refusals: a cap checked after the number is a free test of any number (AC2).
- **TR4 - two different hashes.** The number lock and `memberNumberHeld` use the member index; the worker check uses the login index (F22).
- **TR5 - the photo clock.** Do not reuse the self-signup sweep's "newest photo" rule for a draft (F12).
- **TR6 - deleting a member's photo.** If adopt leaves a draft photo row behind, the purge deletes a joined member's document (I11).
- **TR7 - FK on the outbox.** An FK to the draft makes deletion fail; deleting the outbox row early loses its delivery report.
- **TR8 - races and lock order.** "This wasn't me", Continue, Submit, a worker's save, the text sweep and the purge can meet. One order for all: the
  number lock (start only), then the member's `member_joining` lock (the person's Continue, refusal and Submit), then the WORKER row (worker routes
  only), then the draft row `FOR UPDATE`; re-read, then act. The text sweep takes its OUTBOX row, then the draft; Stop and re-open therefore only READ the outbox while
  holding the draft, never lock it. Erasure takes its own locks, then the draft (its members are past signing up, so it does not meet Continue). The worker's routes lock the worker row `FOR NO KEY UPDATE`, **not** through
  `lockFieldWorkerRow` (`FOR UPDATE`): refusing holds the draft and then inserts a notice whose foreign key takes `KEY SHARE` on the worker row, which
  waits behind `FOR UPDATE` and deadlocks with a save waiting for the draft. Reasoned from Postgres's lock rules, not run: prove it with two connections.
- **TR9 - a draft hidden by the switch.** Turning the switch off must stop only NEW drafts; the person's read, refusal and the purge keep working.
- **TR10 - a mocked grant.** Tests run as superuser; assert the grants themselves in the RLS spec (F29) and run the jobs' statements under the exact role
  (F28): every hourly purge failing with 42501 would leave CI green.
- **TR11 - `accepted` is not `submitted`.** Purge applies to accepted drafts too (AC12).
- **TR12 - names.** Show a name whole; in the text use `smsMemberName`'s shortening, never your own.
- **TR13 - KMS under a lock.** Each HMAC writes an audit row under a global lock: compute hashes before opening the write transaction.
- **TR14 - microcopy gates** scan admin code, test ids and comments; the worker namespace has a money scan ("payment", "credit" fail in
  `field-worker-self`).
- **TR15 - the saved response.** The Idempotency-Key store keeps what the handler returns. Returning the draft on start leaves a name behind after "This
  wasn't me" (I15).
- **TR16 - the phone's cache.** `persist: false` on a query looks right and does nothing; only `gcTime: 0` keeps a draft off the disk (F31).
- **TR17 - a query gated on the wrong session.** A picker reused in the worker's app without injecting `enabled` loads for ever, with no error.
- **TR19 - a returned refusal that commits.** Today's code writer relies on the throw to undo its insert. Returning an outcome without `ROLLBACK TO SAVEPOINT` stores a code
  nobody holds, for ever (Task 5).
- **TR21 - two people behind one notice.** The typed name and the number can belong to different people. Never write "{name} said they did not ask" (AC13).
- **TR22 - the worker's saved list.** The people list has an offline copy on the worker's phone; a disowned person can stay in it until its same-day rule drops it, as an erased person does. Do not promise
  "at once" in the words.
- **TR20 - copying the code sweep whole.** It skips a worker who is not active, silently (AC5).
- **TR18 - one name, two rules.** Accepting a Devanagari name at the start and refusing it at the identity step strands the person (AC1).

### Carried to other owners (KD)

- **KD1** - `13-1e` (eight-year removal): the outbox holds a worker id only; nothing to scrub. Confirm there.
- **KD2** - a person's data download does not list an open draft. Not addressed; ask counsel with Row 78 (b).
- **KD3** - unfinished self-signup data other than photos has no deletion date (PQ2). Pre-existing; no owner row.
- **KD4** - counting drafts in 13.6's patterns: not built; QE7's cap is the only brake.
- **KD5** - iPhone Aadhaar capture: no iOS gate exists. Pre-existing.
- **KD6** - signup in more than one Pariwar: QE13 falls away when it exists.
- **KD7** - `deferred-work.md`, Story 3.15d (`useAnnounceOnChange` under another screen), names Story 13.9 as a reopening trigger. `started-for-you` REPLACES
  the route, so no signup step is mounted under it; check on the emulator with a language switch and add a dated line there.
- **KD8** - `3.16-DL11e` (no PDF or gallery pick of a masked e-Aadhaar) names row `13-9` as a trigger. Not needed by the ruled design (photos are taken in
  the app); the item stays open with a dated line, at Part 2.
- **KD9** - `13.3d-KD4`: a draft on a number must take the number lock and the same check. Built by AC2; close it at landing.
- **KD10** - PRD FR-1's fixed list of who may join: neither used nor changed; the draft asks what self-signup asks.
- **KD11** - Story 13.5 counts by the day of Continue (`captured_at`, `-709` Q5 A) and must leave out every row in `member_attribution_disowned` (Q12 A). Dated line on its row at landing.
- **KD14** - a person's data download shows the recorded code but not the mark. Not addressed; with KD2.
- **KD12** - 11b.23's open item (every reader of an encrypted column uses its writer's class; *"Trigger: the next new encrypted column"*) triggers here. Add a source fence for
  `registration_drafts` on the pattern of `nominee-bank-field-class-fence.test.ts`; the repo-wide gate stays open with a dated line.
- **KD13** - 3.15a V5 (the signup nominee step does not scroll) is owned by this row since 2026-12-29; close it with the emulator evidence of Task 8.

### Testing standards

- **New in v2.2:** a refusal after Continue - the worker's list and all home counts lose the person, "Members brought in" loses them too, lines and counts, also after a later Submit, and the worker's home counts still equal the officers'; the patterns do not move; a refusal before Continue writes
  no mark; when another worker's code is the recorded one, no mark; the officer's press: the recipient, another officer, a recipient who lost the role, a stopped draft, past the date but
  before the purge (a recipient who moved district gets 403, never "no longer kept"); the name is in no notice row, email, audit line, log or idempotency result; erasure removes the record; nobody to tell means no record.
- **New in v2.0:** a Continue whose code nobody holds leaves the draft accepted and NO `member_attribution` row; a worker suspended between the start and the tick still has the
  text sent; every text state, in the list and at Stop; `told` in all three cases; a hung draft read on each step opens it empty; the line on every step while undecided, and gone
  after a refusal, a dismiss and Submit; two refusals racing write one set of notices; the FIRST step after Continue is prefilled; a Stop whose
  text was then skipped, started again, gets a new draft and one text; `district_only` with no list; a delisted workplace keeps its date after a district press.
- **Domain and API, live database:** each refusal of AC2 with byte-identical bodies; two workers racing for one number; start racing signup under
  the number lock; at the cap, a held and a free number answer identically, and refused attempts count; the repeat after the person signed in; Continue racing "This wasn't me"; "This wasn't me" racing a worker's save (TR8); refusing AFTER Continue;
  Submit with an UNDECIDED draft; purge racing Submit; an expired, unpurged draft on every route; a deleted draft leaves no row; the cap survives deletion; stop
  before and after the text is claimed, then start again (one text, one day 30); Stop between the claim and the sweep's
  re-read, then start again (the person IS texted once); a save on a stopped draft is 404; a repeat start at the cap; no name in any `idempotency_keys.result`; `expires_at`
  unmoved by edits.
- **Fixtures write through the real writer:** a new encryption class is written by one module and read by two others. A test that encrypts its own
  fixture passes while production cannot decrypt (Epic 11b retrospective, AI-11b-1: the nominee name never showed on two lists).
- **Fences:** a schema test that the worker response has no content key; a source scan for health terms in draft and worker files; the
  attribution one-writer test unedited; `identity-documents-fence`, `number-role-order`, `login-wall`, `field-worker-identity-query-path`
  updated by name.
- **Jobs:** all of it under the exact `twt_service` privileges; at most one text under two sweepers; `skipped_draft_gone`; unset template; purge retry with `fail.delete`; the bound-role guard.
- **Mobile:** both choices reachable and equal; the refusal line on every step and the Home card after Continue, and gone after Submit; the stopped screen does not
  return after either button; nothing prefilled in health or consents; sign-out clears; a draft read that fails OR hangs does not
  block sign-in; the dehydrated cache holds no draft (AC17); the person's own posting beats the draft's; a Devanagari name is refused at the start; a delisted
  workplace opens the district list; each step opened directly prefills.
- Typecheck after writing tests; never import from a `*.test.ts`; `-t` is a regex.

### Previous-story intelligence

- **13.6** needed three review rounds, mostly on fences that a CTE, a comment or an interpolated name slipped past. Write scans against the parsed
  shape where possible.
- **13.3b / 13.3c:** the switch must clear the phone's copy when it goes off; a refusal placed before the audit wrapper writes no false audit line.
- **13.1b:** an `accepted` text is not a delivered text; at-most-once means an unclear result is final.
- **3.16:** the gate has not yet passed a real card on a device (roster record), so Part 2 must not claim it has.
- **13.7 (landed 2026-12-26):** a failed query is always stale in TanStack, so a screen that must ask ONCE has to switch off the reconnect, focus and
  mount re-reads by name; large Hindi headings needed room for their vowel signs (seen cut at 2x on the emulator).
- **3.20 (landed 2026-12-25):** a Panel "required" is enforced by the app's steps, not the server's lock-in gate: so a draft can be SAVED without a
  designation, the worker's app shows it missing, and the person cannot finish joining in the app without it (AC3). Its replay stored the text at first;
  the fix stores an id (CR1-P1).

### Latest technical information

The build adds no library and no version change, so no web research was done.

### Project Structure Notes

New: `packages/domain/src/registration-draft/`, `packages/contracts/src/registration-drafts/`, `apps/api/src/modules/registration-draft/`, one file in
`field-worker-self/`, two job files in `apps/jobs/src/scheduler/`, screens in `(field-worker)/field-worker/` and `(signup)/`. No new package.

### References

- `epics.md` Story 13.9 and Epic 13 intro; PRD FR-1, FR-53, FR-82, FR-85; `architecture.md` section 2.12
- Decisions `-441`, `-450`, `-454`, `-465`, `-482`, `-493`, `-494`, `-516`, `-522`, `-523`, `-531`, `-554`-`-557`, `-559`, `-564`, `-568`, `-570`, `-571`, `-578`, `-579`, `-626`, `-628`, `-580`, `-581`, `-632`-`-634`, `-636`, `-661`;
  ADR-0045
- `trustee-panel-routing-note-2026-11-21-registration-field-worker-drafts.md`; `sprint-change-proposal-2026-11-21-registration.md`
- Stories 13.1b, 13.3a-f, 13.6, 3.15, 3.16, 3.16a, 3.18, 3.20; `deferred-work.md` 3.15 D1 and the registration counsel list

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), via `bmad-dev-story`, 2026-12-29.

### Debug Log References

- **TR8, the deadlock, is real.** With the worker row locked `FOR UPDATE` the two-connection leg ends in Postgres's "deadlock detected"; with `FOR NO KEY UPDATE` it passes.
- **The people list's index order.** `(…) IS NULL` for the disowned filter made the planner sort; the `IS DISTINCT FROM` form keeps the index order the 13.3b proof asks for.
- **Two defects the emulator showed and the tests could not:** the two choices on the first screen looked like plain text (now both filled buttons, the same look); the Hindi vowel signs of the headings were cut
  at font scale 2.0 (a taller line, the 13.7 rule).
- **One mutant survived at first:** removing `ROLLBACK TO SAVEPOINT` at Submit. The test wrote the joining on another connection, so it could not see it lost. The joining is now on the same transaction, and the mutant fails.
- The migration numbers moved while this was built: `0264` and catalog version 82 are also taken by `story/7-21-…` (⛔ landed). The later lander renumbers.

### Completion Notes List

- v1.0, 2026-12-25: created by bmad-create-story from the epic, the rulings and four read-only code traces. No test run, no code written.
  Self-checked against the checklist by its author; NOT independently validated.
- v1.1, 2026-12-25: validated by three fresh-context read-only verifiers and the author's own pass; BigDev: "all". No test run, no code written. The
  verifiers' critical findings were re-checked by the author against the code or the record; items marked "V" without "hand" rest on a verifier. The
  deadlock in TR8 is reasoned, not reproduced. A fourth fresh reviewer then read the PATCH: 4 high, 8 medium, 6 low, all in the pass's own text, all fixed (the
  stopped state carried through; the refusal line on every step; what the worker still sees after a refusal; AC2's order). Those last fixes were NOT
  independently re-read.
- v1.2, 2026-12-26: rebased and re-checked against `e34e308eb` by the author alone, changed files only. No independent validation of these edits, no test
  run, no code written.

- v2.0, 2026-12-29: rebased and validated by three fresh-context read-only verifiers and the author; BigDev: "apply all, recommendaion accepted". The critical findings were re-read by the
  author in the code or the record; the rest rest on the verifier that reported them. No code, no test run. A fourth fresh reviewer then read the PATCH: 1 high, 6 medium, 1 low, all in the pass's own text, all fixed (the
  cached answer after Continue; a skipped or never-reported text; the workplace opening rule). Those last fixes were NOT independently re-read.
- v1.3, 2026-12-26: QE1-QE16 answered and recorded (`-661`); PQ11 given two options; Panel note and Row 78 written. No code, no test run.

- **v3.0, 2026-12-29: BUILT, Part 1. ⛔ Reviewed by anybody but its author. ⛔ Landed, ⛔ pushed.** Off by default (`REGISTRATION_DRAFTS_ENABLED`); go-live is roster Row 78.
  - **What a field worker can do:** start a registration (the number shown back first), fill in the name and date of birth, workplace, designation and nominees, see the text's state, and stop it. They
    read back names and which parts are filled, never what a part holds.
  - **What the person sees:** the first screen, "This wasn't me" on every step and on Home until Submit, and each step filled in and marked. Every draft read ends within 5 seconds and a failure opens the step empty.
  - **What the officer sees:** a new notice, "Show name and number" (one audited press) and the worker's panel in place.
  - **Jobs:** the one text (at most once, every failure alarmed) and the hourly deletion.
- **Still open in this story file, on purpose.** Task 0.2: BigDev has to read the screens' Hindi, the notice email's English and Hindi, and the console's lines; all are listed in
  `_bmad-output/planning-artifacts/13-9-screen-words-for-bigdev-2026-12-29.md`. Tasks 10-13 are Part 2, row `13-9a`. Task 15's records are written; its landing comes after the review, so its box
  stays open.
- **Choices made while building, for the reviewer to judge:**
  - Error codes beyond the story's table: `registration_draft.not_available` (404, switch off), `.mobile_invalid` and `.date_of_birth_invalid` (422), `.not_stopped` and `.changed_meanwhile` (409), `.unreadable` (500).
  - "This wasn't me" from a step or Home opens its own screen (`not-me`) OVER where the person was, so "No" loses nothing they typed. What came of it stays on screen until they move on.
  - A drafted date never crosses between "started working" and "retired".
  - The Panel's sentence (`-709` Q11 A) and the lines quoted in AC4-AC8 stand word for word in English; the Hindi of everything new, and every other line, is the author's draft. AC1's *"open Details"* names the part as the app labels it: *"open Name and date of birth"*.
- **Proven by breaking the code (40 mutants, each made a test fail; one only after its test was mended, see the Debug Log).** Domain, API, jobs: I1, I4, I6, I9 (twice), I13, I17, I18, I19 (twice), I20 (twice), AC2's switch, AC3
  after joining, AC5's audit lines, AC11 (twice), AC14, TR11. Apps: AC1 (twice), AC6, AC7, AC8 (twice), AC9 (five), AC11, AC17 (three), I16 (twice), PQ11's line, QE12, TR17, TR18. Earlier: TR8. ⛔ Mutated: I2, I3, I5, I7, I8, I10, I12, I14, I15 (each has a test).
- **Emulator pass (`Pixel_9`, Hindi, the real API on a throwaway seed, 2026-12-29), all by the author.** Worker: start, number shown back, all four parts, a saved part re-opened empty, Stop. Person: Continue, identity, workplace, designation, two nominees,
  health (empty, unticked), Submit without paying: the draft and the line gone, the member in lock-in. "This wasn't me" before Continue, after it from a step, and from Home: draft deleted, notice and record written, the code marked. The worker stopping
  while the person was reading: Continue showed the stopped screen, "Join by myself" ended it. Font scale 1.0 and 2.0: the nominee and identity buttons reached and pressed. No name in the worker app's storage. ⛔ Done: TalkBack (non-blocking, `-568`), the
  photo flow's own two steps, a real text, a real phone.
- **Browser pass of the officer's notice (Chromium and WebKit, the real API on a throwaway seed, the development build): 16 of 16.** Nothing personal before the press; the name and number in their own words; a stopped one says the name was deleted; Hide takes it
  off the page; the worker's panel opens in place.
- **Checks, 2026-12-29, all on this Mac, ⛔ CI:**
  - `turbo lint typecheck` 42 of 42; `turbo test` (no database) 39 of 39; the 29 root gates pass.
  - Live database, the whole suites of domain, events, queue, engine, validity service, channels, API, jobs and public, each stream on a fresh migrated database: 20,853 tests ran and 6 failed, while two suites shared the machine; one jobs file refused to
    start on a database not named `twt_dev`. ⛔ One of these files is changed by this story. Every one passed when its file was run alone: `field-worker/log.spec` and `member/lock-in-expiry.spec` (domain),
    `approval-warnings-every-approver.spec` (API), two p95 benchmarks (validity service), `restoration-discipline-production-path-live` (jobs). `log.spec` failed once more alone while the other suites still ran, and passed on a quiet machine.

### File List

From `git diff --name-status 3dc7b5ffe..HEAD` on 2026-12-29, the planning commits of this branch included.

**.decision-log.md**

- `.decision-log.md` (changed)

**_bmad-output**

- `_bmad-output/implementation-artifacts/13-9-field-worker-assisted-registration-draft.md` (new)
- `_bmad-output/implementation-artifacts/deferred-work.md` (changed)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (changed)
- `_bmad-output/planning-artifacts/13-9-screen-words-for-bigdev-2026-12-29.md` (new)
- `_bmad-output/planning-artifacts/epics.md` (changed)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-26-13-9-registration-drafts.md` (new)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-29-13-9-refusal-name-confirm.md` (new)

**apps/admin**

- `apps/admin/src/api/client.ts` (changed)
- `apps/admin/src/modules/field-workers/NoticeList.tsx` (changed)
- `apps/admin/src/modules/field-workers/RegistrationNotice.tsx` (new)
- `apps/admin/src/modules/field-workers/WorkerDetail.tsx` (changed)
- `apps/admin/src/modules/field-workers/derive.ts` (changed)
- `apps/admin/src/modules/field-workers/i18n-en.ts` (changed)
- `apps/admin/tests/field-worker-derive.test.ts` (changed)
- `apps/admin/tests/field-worker-registration-notice.test.tsx` (new)

**apps/api**

- `apps/api/src/audit/audit-sink.ts` (changed)
- `apps/api/src/config.ts` (changed)
- `apps/api/src/modules/field-worker-self/index.ts` (changed)
- `apps/api/src/modules/field-worker-self/registrations.ts` (new)
- `apps/api/src/modules/field-worker/notice-handlers.ts` (changed)
- `apps/api/src/modules/field-worker/routes.ts` (changed)
- `apps/api/src/modules/life-events/handlers.ts` (changed)
- `apps/api/src/modules/life-events/workplace-reads.ts` (new)
- `apps/api/src/modules/member-attribution/handlers.ts` (changed)
- `apps/api/src/modules/registration-draft/errors.ts` (new)
- `apps/api/src/modules/registration-draft/handlers.ts` (new)
- `apps/api/src/modules/registration-draft/index.ts` (new)
- `apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts` (changed)
- `apps/api/src/server.ts` (changed)
- `apps/api/tests/integration/field-worker-people.spec.ts` (changed)
- `apps/api/tests/integration/field-worker-sign-in.spec.ts` (changed)
- `apps/api/tests/integration/field-worker-visits.spec.ts` (changed)
- `apps/api/tests/integration/registration-draft/_harness.ts` (new)
- `apps/api/tests/integration/registration-draft/person.spec.ts` (new)
- `apps/api/tests/integration/registration-draft/worker.spec.ts` (new)
- `apps/api/tests/unit/field-worker-identity-query-path.test.ts` (changed)
- `apps/api/tests/unit/registration-draft-config.test.ts` (new)

**apps/jobs**

- `apps/jobs/src/boot.ts` (changed)
- `apps/jobs/src/scheduler/field-worker-code-sms.ts` (changed)
- `apps/jobs/src/scheduler/registration-draft-purge.ts` (new)
- `apps/jobs/src/scheduler/registration-draft-sms-templates.ts` (new)
- `apps/jobs/src/scheduler/registration-draft-sms.ts` (new)
- `apps/jobs/src/sms-delivery-silence.ts` (changed)
- `apps/jobs/tests/field-worker-notice-email-templates.test.ts` (changed)
- `apps/jobs/tests/field-worker-notice-emails-live.test.ts` (changed)
- `apps/jobs/tests/registration-draft-live.test.ts` (new)
- `apps/jobs/tests/registration-draft-sms-templates.test.ts` (new)
- `apps/jobs/tests/sms-delivery-correlator-live.test.ts` (changed)
- `apps/jobs/tests/sms-delivery-correlator.test.ts` (changed)
- `apps/jobs/tests/sms-member-name.test.ts` (changed)
- `apps/jobs/tests/sms-segment-cost.test.ts` (changed)

**apps/mobile**

- `apps/mobile/app/(auth)/otp.tsx` (changed)
- `apps/mobile/app/(field-worker)/field-worker/index.tsx` (changed)
- `apps/mobile/app/(field-worker)/field-worker/registrations/draft.tsx` (new)
- `apps/mobile/app/(field-worker)/field-worker/registrations/index.tsx` (new)
- `apps/mobile/app/(field-worker)/field-worker/registrations/section.tsx` (new)
- `apps/mobile/app/(field-worker)/field-worker/registrations/start.tsx` (new)
- `apps/mobile/app/(signup)/_layout.tsx` (changed)
- `apps/mobile/app/(signup)/designation.tsx` (changed)
- `apps/mobile/app/(signup)/kyc.tsx` (changed)
- `apps/mobile/app/(signup)/medical.tsx` (changed)
- `apps/mobile/app/(signup)/nominees.tsx` (changed)
- `apps/mobile/app/(signup)/not-me.tsx` (new)
- `apps/mobile/app/(signup)/payment.tsx` (changed)
- `apps/mobile/app/(signup)/started-for-you.tsx` (new)
- `apps/mobile/app/(signup)/workplace.tsx` (changed)
- `apps/mobile/app/(tabs)/index.tsx` (changed)
- `apps/mobile/components/designation/DesignationForm.tsx` (changed)
- `apps/mobile/components/fee/JoiningFeeHomeCard.tsx` (changed)
- `apps/mobile/components/fee/joining-hrefs.ts` (new)
- `apps/mobile/components/field-worker/RegistrationFrame.tsx` (new)
- `apps/mobile/components/field-worker/useWorkerRegistrations.ts` (new)
- `apps/mobile/components/identity-documents/BigButton.tsx` (changed)
- `apps/mobile/components/identity-documents/DetailsAndReview.tsx` (changed)
- `apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx` (changed)
- `apps/mobile/components/life-events/NomineeForm.tsx` (changed)
- `apps/mobile/components/registration-draft/DraftNotices.tsx` (new)
- `apps/mobile/components/registration-draft/RefuseRegistration.tsx` (new)
- `apps/mobile/components/registration-draft/useRegistrationDraft.ts` (new)
- `apps/mobile/components/registration-draft/words.ts` (new)
- `apps/mobile/components/workplace/WorkplacePicker.tsx` (changed)
- `apps/mobile/components/workplace/useWorkplaceQueries.ts` (changed)
- `apps/mobile/lib/field-worker-api.ts` (changed)
- `apps/mobile/lib/registration-draft-cache.ts` (new)
- `apps/mobile/lib/session-context.tsx` (changed)
- `apps/mobile/lib/worker-registration.ts` (new)
- `apps/mobile/lib/workplace.ts` (changed)
- `apps/mobile/tests/unit/designation-step-render.test.ts` (changed)
- `apps/mobile/tests/unit/fee-optional-payment-step.test.ts` (changed)
- `apps/mobile/tests/unit/fee-status-cache-clear.test.ts` (changed)
- `apps/mobile/tests/unit/field-worker-registrations-render.test.ts` (new)
- `apps/mobile/tests/unit/field-worker-screens-render.test.ts` (changed)
- `apps/mobile/tests/unit/identity-documents-entry-points.test.ts` (changed)
- `apps/mobile/tests/unit/joining-fee-home-card.test.ts` (changed)
- `apps/mobile/tests/unit/kyc-manual-render.test.ts` (changed)
- `apps/mobile/tests/unit/registration-draft-render.test.ts` (new)
- `apps/mobile/tests/unit/workplace-picker-render.test.ts` (changed)
- `apps/mobile/tests/unit/workplace.test.ts` (changed)

**docs**

- `docs/adr/ADR-0053-registration-not-recognised-notice-email.md` (new)
- `docs/knowledge-transfer/adr-index.md` (changed)
- `docs/launch-gate-inventory/dlt-template-requests-6-19.md` (changed)
- `docs/launch-gate-inventory/inventory-roster.md` (changed)
- `docs/runbooks/personal-data-breach-response.md` (changed)

**friction-budget.md**

- `friction-budget.md` (changed)

**microcopy.yaml**

- `microcopy.yaml` (changed)

**openapi**

- `openapi/v1.yaml` (changed)

**packages/api-client**

- `packages/api-client/src/index.ts` (changed)
- `packages/api-client/tests/field-worker-people-client.test.ts` (changed)
- `packages/api-client/tests/registration-draft-client.test.ts` (new)

**packages/channels**

- `packages/channels/tests/sms.test.ts` (changed)

**packages/contracts**

- `packages/contracts/scripts/emit-openapi.ts` (changed)
- `packages/contracts/src/field-workers/enums.ts` (changed)
- `packages/contracts/src/field-workers/self.ts` (changed)
- `packages/contracts/src/index.ts` (changed)
- `packages/contracts/src/registration-drafts/index.ts` (new)
- `packages/contracts/tests/field-worker-self.test.ts` (changed)
- `packages/contracts/tests/registration-drafts.test.ts` (new)

**packages/domain**

- `packages/domain/migrations/0265_registration-drafts.sql` (new)
- `packages/domain/migrations/meta/_journal.json` (changed)
- `packages/domain/src/attribution-code/brought-in.ts` (changed)
- `packages/domain/src/encryption/field-classes.ts` (changed)
- `packages/domain/src/field-worker/notices.ts` (changed)
- `packages/domain/src/field-worker/state.ts` (changed)
- `packages/domain/src/ids/index.ts` (changed)
- `packages/domain/src/index.ts` (changed)
- `packages/domain/src/member-attribution/read.ts` (changed)
- `packages/domain/src/member/anonymize.ts` (changed)
- `packages/domain/src/policies/index.ts` (changed)
- `packages/domain/src/policies/registration-drafts-rls.ts` (new)
- `packages/domain/src/rbac/permissions.ts` (changed)
- `packages/domain/src/rbac/roles.ts` (changed)
- `packages/domain/src/registration-draft/commands.ts` (new)
- `packages/domain/src/registration-draft/crypto.ts` (new)
- `packages/domain/src/registration-draft/erase.ts` (new)
- `packages/domain/src/registration-draft/errors.ts` (new)
- `packages/domain/src/registration-draft/index.ts` (new)
- `packages/domain/src/registration-draft/read.ts` (new)
- `packages/domain/src/registration-draft/remove.ts` (new)
- `packages/domain/src/registration-draft/sms.ts` (new)
- `packages/domain/src/registration-draft/text-state.ts` (new)
- `packages/domain/src/schema/field_worker_notices.ts` (changed)
- `packages/domain/src/schema/index.ts` (changed)
- `packages/domain/src/schema/member_attribution_disowned.ts` (new)
- `packages/domain/src/schema/registration_draft_sms_sends.ts` (new)
- `packages/domain/src/schema/registration_drafts.ts` (new)
- `packages/domain/src/schema/sms_delivery_report_inbox.ts` (changed)
- `packages/domain/src/schema/sms_send_deliveries.ts` (changed)
- `packages/domain/src/sms-delivery/correlation.ts` (changed)
- `packages/domain/src/sms-delivery/reports.ts` (changed)
- `packages/domain/tests/field-worker/may-use-worker-app.test.ts` (changed)
- `packages/domain/tests/integration/field-worker/notice-emails.spec.ts` (changed)
- `packages/domain/tests/integration/registration-draft/_fixtures.ts` (new)
- `packages/domain/tests/integration/registration-draft/commands.spec.ts` (new)
- `packages/domain/tests/integration/registration-draft/concurrency.spec.ts` (new)
- `packages/domain/tests/integration/registration-draft/jobs.spec.ts` (new)
- `packages/domain/tests/integration/rls/field-worker-move-requests-policy-regression.spec.ts` (changed)
- `packages/domain/tests/integration/rls/registration-drafts-policy-regression.spec.ts` (new)
- `packages/domain/tests/integration/rls/sms-delivery-report-inbox-policy-regression.spec.ts` (changed)
- `packages/domain/tests/integration/rls/sms-send-deliveries-policy-regression.spec.ts` (changed)
- `packages/domain/tests/member-attribution/sql-builders.test.ts` (changed)
- `packages/domain/tests/member/rtbf-anonymize.test.ts` (changed)
- `packages/domain/tests/rbac/permissions.test.ts` (changed)
- `packages/domain/tests/rbac/roles.test.ts` (changed)
- `packages/domain/tests/registration-draft/fences.test.ts` (new)
- `packages/domain/tests/registration-draft/text-state.test.ts` (new)
- `packages/domain/tests/sms-delivery/correlation.test.ts` (changed)

**packages/i18n**

- `packages/i18n/locales/en/common.json` (changed)
- `packages/i18n/locales/en/field_worker.json` (changed)
- `packages/i18n/locales/en/field_worker_app.json` (changed)
- `packages/i18n/locales/en/workplace.json` (changed)
- `packages/i18n/locales/hi/common.json` (changed)
- `packages/i18n/locales/hi/field_worker.json` (changed)
- `packages/i18n/locales/hi/field_worker_app.json` (changed)
- `packages/i18n/locales/hi/workplace.json` (changed)

**packages/logger**

- `packages/logger/src/censor-keys.ts` (changed)

**packages/queue**

- `packages/queue/src/index.ts` (changed)

**scripts**

- `scripts/dlt-typed-variables/lib.ts` (changed)

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-25 | 1.0 | Story created; row `13-9` backlog to ready-for-dev; QE1-QE13 and PQ1-PQ7 open; DLT request 27-28 drafted, not filed |
| 2026-12-25 | 1.1 | `validate 13.9`, 9 critical + 18 should-fix + small items, all applied (BigDev: "all"). "This wasn't me" until Submit; the worker's delete becomes Stop; caps before the number; no name in saved responses; no draft on either phone's disk; jobs grants spelled out; the email link kept, a new ADR for the eighth kind; QE14, QE16 and PQ8-PQ14 added, PQ2 restated as a narrowing, PQ5 and PQ7 block. Rebased onto `7ed130ad4` (3.20 landed) |
| 2026-12-26 | 1.2 | Rebased onto `e34e308eb`; number floors re-taken; changed files re-read (Home, account changes, `enterLockIn`, erasure); AC11, Tasks 1, 8, 9a and the test notes amended. QE1-QE16 and PQ1-PQ14 still open |
| 2026-12-26 | 1.3 | QE1-QE14, QE16 answered, all A (`-661`); Part 2 is row `13-9a`; PQ11 gains an option about pay; the ADR moved to Task 9; Row 78 appended; Panel note written, not sent. Open: the text's words, PQ1-PQ14 |
| 2026-12-26 | 1.4 | The short text chosen (`-661` dated line); its Hindi drafted, not read; DLT 27-28 still not filed |
| 2026-12-26 | 1.5 | The text's Hindi approved; DLT 27-28 written on the request sheet (Task 0.5), not submitted |
| 2026-12-26 | 1.6 | Panel note SENT (PQ1-PQ14); awaiting the ruling |
| 2026-12-29 | 2.0 | Rebased onto `3dc7b5ffe`; `validate 13.9`: 7 critical (a code nobody holds stored for good; no grant for the worker's name in the text job; signup screens that do not scroll; steps that could wait for ever; an undecided person never shown "This wasn't me"; designation's ruled words; stale numbers), 21 should-fix and small items, all applied. `-661` third dated line. Panel note version 2 written, not resent |
| 2026-12-29 | 2.1 | Panel note version 2 SENT (questions 4, 5, 8, 11, 13, 14 say more; Q11 A is the short line); awaiting the ruling |
| 2026-12-29 | 2.2 | PQ1-PQ14 RULED (`-709`, all A; Q7 widened by the Panel, and by BigDev to the mobile number, until day 30). Part 1 gains the refusal's record, the officer's "Show name and number" and the disowned mark. The patch was read by a fresh reviewer: 1 high (the officers' list would have named who refused), 3 medium, 2 low, all fixed; those fixes were NOT re-read. The confirm is ruled: `-710`, A and A |
| 2026-12-29 | 3.0 | BUILT via `bmad-dev-story`: Part 1 (Tasks 0.1, 1-9a, 14, and Task 15's records); in-progress to review. Migration `0265`, ADR-0053 (drafted), permission catalog 82. Task 0.2 waits for BigDev to read the screens' Hindi; Tasks 10-13 are row `13-9a` |
| 2026-12-29 | 3.1 | Code review (`bmad-code-review`, three chunks): every finding resolved (32 patches, decisions A and A, 13.9-D2 deferred); see Review Findings. Emulator pass of the changed screens. Full local gate: 43 of 45 jobs green; the two red explained and re-run green (the shared OTP counter; `bank-parsers` under load). Status stays `review` until it lands |
| 2026-12-29 | 3.2 | LANDED on `main` by fast-forward (PR #437, `3dc7b5ffe..46cbe454b`). PR run `52465141442` 53/53 on attempt 2 (attempt 1: one `@twt/mobile` test, the field worker's home still loading after the test's 20 ms wait; 56/56 three times locally); `main`'s run `52469615446` 53/53 on attempt 1. Story and row `done`. Off by default; go-live is roster Row 78. Task 0.2 stays unticked for one thing: the officer's console lines (English only) have had no answer; it does not hold the row. Tasks 10-13 are row `13-9a` |
