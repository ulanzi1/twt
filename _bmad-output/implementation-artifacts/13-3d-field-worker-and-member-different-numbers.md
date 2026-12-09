---
baseline_commit: 09f0a0db
---

<!--
PINNED: `09f0a0db` = `origin/main` (2026-12-09, after `git fetch origin`; a records-only late record on the 13.3 parent story). The research
passes below ran at `9c5fce17`, one records-only commit earlier — no code differs between the two. The story lives on branch
`story/13-3d-field-worker-and-member-different-numbers` in its OWN worktree (`.claude/worktrees/13-3d-field-worker-and-member-different-numbers`),
cut with `--no-track` from `origin/main` and fast-forwarded to `09f0a0db`. A peer session (twt-6c) was busy on a records branch when this was written — never `cd` to the main
checkout ([[feedback_worktree_session_never_cd_to_main_checkout]]).

SOURCE. This row is built from the Trustee-ratified ruling `2026-12-07-559` (option A of Story 13.3a's Panel note), the `epics.md` Story 13.3d
stub, and what Stories 13.3a (PR #380) and 13.3b / 13.3c ACTUALLY built. Where this file differs from the stub it says so by name ("Corrections
to the stub", C1-C5).

PROVENANCE. v1.0: three fresh read-only research passes at `9c5fce17` (the member joining path; worker registration, undo and appeal; the copy,
contracts and gates), then re-checked BY HAND in this session: `otpRequest` is uniform; the worker lookup at verify returns `active` rows only
and runs only for a number with no membership; `signupCreate` names no worker table and consumes the continuation before its scope
transaction; the member hash and the worker login hash are different keyed spaces; the registration route's order and its two-HMAC /
district-first pins; the undo and appeal handlers' `assertNumberFree` chain; the returning-worker link needing the SAME number; the admin
console turning every 403 into "no access" and being English-only; the verify denial's shared timing sleep; `otp.tsx`'s two catches and
`field-worker-refused.tsx`; the decrypt helper's placement note; `tenantWrite`'s prepare / run contract; the two lookup indexes; the
Niyamavali grep. NOT re-checked by hand (re-locate at Task 0.1): the microcopy / friction-budget / i18n-parity gate mechanics, the
OpenAPI emitter's description sites, the identity-query-path fence's exact lists, the error-mapper unit table and every test file name.
Treat every `apps/` / `packages/` line number as a perishable hint: re-locate by FUNCTION at Task 0.1.

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS.

ADDRESSING RULE: never cite a line number into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first.
Cite the decision id + item, the item heading, or the row key.

LETTERS: F = facts re-verified for this row · C = corrections to the stub · QD = this row's build decisions · I = invariants · AC =
acceptance criteria · TR = traps · KD = carried to other owners · PQ = a Panel question · T = a told line. Sibling labels keep their story
("13.3a KD16", "13.1f C2").

VALIDATION (v1.3). `bmad-create-story validate 13.3d` at `726ca535`: three fresh read-only verifiers (server + DB + governance; mobile + admin +
copy + gates; adversarial + the footgun file), each HIGH and MEDIUM re-read by hand. BigDev's answers produced the author-commit `2026-12-09-570`
(committed ALONE as `681616a4`, Task 0.3b): the lock's place, leg (f) of Row 64, PQ2, PQ3 / PQ4.

NUMBERS — read 2026-12-09 across every local and `origin` ref (after `git fetch origin`). Each is a FLOOR; a number belongs to the first COMMIT on any branch.
- Decisions: this row's author-commits are `2026-12-09-569` (`726ca535`, Task 0.3) and `2026-12-09-570` (Task 0.3b) ⇒ any LATER decision (the Panel's
  ruling on PQ1–PQ4, a code-review choice) is **>= `2026-12-09-571`** — re-grep every ref first.
- Migrations: newest is `0234_field-worker-visit-plans` ⇒ this row plans NONE (no table, no column, no index: both lookups already have a
  btree on the blind index). If Task 0.1 finds one is needed, it takes `0235`.
- Permission catalog: `PERMISSION_CATALOG_VERSION = 68`; `field_worker.register`, `field_worker.undo_ending`, `field_worker.hear_ending_appeal`
  and `field_worker.hear_ending_appeal_as_panel` already exist ⇒ **NO catalog bump, NO new key**.
- Roster: highest row is 64 ⇒ this row mints NO row; it adds leg (f) to Row 64 (`-570`, Task 0.6) and MEETS leg (e) (dated line at landing).
- Capability bar: `governance_boundary.yaml` `count: 8` ⇒ unchanged (no flag — QD6).
-->

# Story 13.3d: A Field Worker's Mobile Number and a Member's Mobile Number Stay Apart

Status: done

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

The Panel ruled (`2026-12-07-559`, DR + KB, *"go with option A"*): one mobile number is one role. While a person is a field worker — waiting
for approval, active or suspended, in any Pariwar — their number cannot be used to join the Trust as a member; once their work has ended the
number is free. An officer cannot register a field worker on a member's number. And while a number belongs to a member, an ending of a worker on
that number cannot be undone. (The rest of `-559` (iv) — that an allowed appeal cannot restore them — was SUPERSEDED by name by `2026-12-09-571` Q2: such
an appeal is RECORDED AS ALLOWED and the Pariwar Admin may enter a new number on the same record. Row `13-3e` builds that; until it lands this row
refuses the "allowed" act and the appeal stays open — AC6; Row 64 leg (g) keeps the interim out of production.) The
four ruled lines (English and Hindi) are built character for character. Today NONE of this exists: joining sends a waiting or suspended
worker's number straight to member signup (the *interim* of `-558` item 4), and the officer's registration, undo and appeal never look at a
member. This row builds the checks in the four places a number can become a role — the member sign-in's **verify** and **signup/create**
(never the OTP request, which must stay uniform), the officer's **registration**, and the **undo / allowed-appeal** — adds the one lock that
makes "one number, one role" hold when two of them race, and a read-only report for any number already found to be both. Nothing is stored
that is not stored today: no table, no migration, no flag, no permission.

## ⭐⭐ Open governance (read first)

⭐⭐ **RULED 2026-12-09 — `2026-12-09-571`** (Trustee-ratified, DR + KB), on the note `trustee-panel-routing-note-2026-12-09-13-3d-worker-member-number-reach.md`:

| Item | What | Ruling | What THIS row builds |
|---|---|---|---|
| **PQ1** | the extent of "a member's number" for an officer (QD1) | **A** — any membership, ever, any Pariwar (a match) | as written; Row 64 leg (f) MET |
| **PQ2** | an allowed appeal on a member's number (QD2) | **B, widened** — recorded as ALLOWED; the Pariwar Admin may edit the worker's number to bring them back (same record, back on save — BigDev's reading) | ⚠ NOT this row: row **`13-3e`** builds it. This row keeps the interim — the "allowed" act refused, the appeal left OPEN so `13-3e` can allow it later; never live (Row 64 leg (g)) |
| **PQ3** | a `pending_kyc` / `suspended` worker typing their own number | **A** — the joining line (a match) | as written |
| **PQ4** | the officer's Hindi line | **A** — English only (a match) | as written |
| T2–T4 | told lines | no objection | — |

⚠ NOT covered by the ruling: an UNDO on a member's number — still refused here (AC5); the next note (row `13-3e`) asks whether a Super Admin may
undo with a new number (deferred-work 13.3d-PQ5).

## ⭐ Names at a glance

| Thing | Name |
|---|---|
| Join refusal | 403 `auth.number_belongs_to_field_worker` (verify and signup/create); audit `member_login.failure` with `reason: 'number_belongs_to_field_worker'` |
| Officer refusal | 409 `field_worker.number_belongs_to_member` (registration, undo, allowed appeal) — ONE code, per-surface words in the admin (the `number_registered_again` shape) |
| Domain | `CURRENT_WORKER_STATES = ['pending_kyc','active','suspended']` + `holdsWorkerNumber(state)` in `packages/domain/src/field-worker/state.ts`; error class `FieldWorkerNumberBelongsToMemberError` + one `mapFieldWorkerError` row |
| Reads | `numberHeldByCurrentWorker(servicePool, loginBlindIndex)` in `apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts` (API only); `memberNumberHeld(pool, memberBlindIndex)` and `memberNumbersHeld(pool, memberBlindIndexes)` in a NEW `packages/domain/src/member/number-held.ts`, exported through the `member` barrel — ONE predicate for the API's routes and the jobs report (`apps/jobs` cannot import `@twt/api`; `@twt/domain` already depends on `pg`). A yes / no — never `resolveMembersByMobile`, which names Pariwars and states |
| Lock | `lockNumberRole(client, memberBlindIndex)` in `apps/api/src/modules/auth/shared/number-role-lock.ts` — `pg_advisory_xact_lock(hashtext('number_role:' || $1::text))` (the `lockWorkerLogin` cast) |
| Crypto | `memberNumberIndexFor(e164, enc)` in `apps/api/src/modules/field-worker/field-worker-crypto.ts` (wraps `encryption.mobileBlindIndex`; one more KMS HMAC) — the file's header says "⛔ never `mobileBlindIndex`": AMEND it (computed for the role check, never stored on a worker row) |
| Mobile | screen `apps/mobile/app/(auth)/field-worker-number.tsx`; copy `auth.field_worker_number_line` and `auth.field_worker_number_back` in `packages/i18n/locales/{en,hi}/common.json`; branches in `apps/mobile/app/(auth)/otp.tsx` (BOTH catches) |
| Admin | `apps/admin/src/modules/field-workers/derive.ts` (`BY_CODE` row + an `act === 'undo'` branch in `actGuidance` + one `appealGuidance` override for both hearers), `i18n-en.ts` keys `fw.err.mobileBelongsToMember`, `fw.err.numberBelongsToMemberUndo`, `fw.err.appealNumberBelongsToMember` (one appeal line for both hearers — AC6, `-571`) (the existing `fw.err.numberRegisteredAgain` / `fw.err.appealNumberRegisteredAgain` pattern) |
| Report | `apps/jobs/src/field-worker-number-overlap-report{,-run,-cli}.ts`; script `field-worker:number-overlap-report` (the backfill CLI's shape and arguments; read-only; reads `field_workers` only — never the login table, the fence's `apps/jobs/src` list is exactly the backfill) |
| Audit (registration refusal, QD4 A) | action `field_worker.member_number_refused` through `withCompensatingAudit` on the service pool |

## Story

As **the Trust**,
I want **a field worker's mobile number kept apart from membership while they are a field worker, and a member's number kept off the worker
register**,
so that **one number is one role — exactly as the Panel ruled — and nobody is turned away or let in by accident**.

## 📜 Policy meaning (AI-10-1)

**This story INTRODUCES a predicate that gates who may become a member, and a second that gates who may be registered as a worker.**

1. **Joining.** In the person's words: **"You cannot use a mobile number that belongs to a current field worker (waiting for approval,
   working, or suspended) to join the Trust — please join with a different number. Once that person's work for the Trust has ended, the number
   can be used."** (the sentence of `-559`, Trustee-ratified). It bars no PERSON from joining — only the number. In code: a number with NO
   membership in any state, whose worker rows include one in `pending_kyc`, `active` or `suspended`, never reaches member signup (an `active` one
   opens the worker's own app, as `-559` already accepted); a `terminated`-only number joins as today.
2. **Registering a worker.** In the officer's words: **"A mobile number that belongs to a member cannot be used to register a field worker."**
   The EXTENT of "a member's number" — a member who has withdrawn or been erased, and a member of ANOTHER Pariwar — is not in the ruled words;
   the build reads it as sign-in already does (any membership, any state, any Pariwar — `-561` item 1) and asks the Panel (QD1, PQ1).

**Checked against the Niyamavali:** 2026-12-09, over `niyamavali.md` and `niyamavali.hi.md` (main checkout, absolute path
`/Users/dev/Developer/projects/TWT/docs/legal/` — absent from worktrees by design), `grep -ciE` over the nouns field worker, worker, recruit,
visit, agent, volunteer, फील्ड, कार्यकर्ता, भ्रमण, दौरा, स्वयंसेवक: 1 English and 2 Hindi hits, **all irrelevant** (the repeated-abuse ground naming
"volunteers"; the Hindi word for "during"). A second grep for mobile number / phone number / मोबाइल नंबर: 0 hits. **Result: SILENT** on field
workers and on mobile numbers. The Niyamavali is a rulebook, not a spec, and never a blocker ([[feedback_niyamavali_rulebook_not_spec]]).

## The decisions this story builds on (quoted — re-quote at Task 0.1 by decision id)

- **`2026-12-07-559`** (Trustee-ratified, DR + KB; *"by DR and KB / go with option A"*) — the ruling. As ruled: **(i)** a number that belongs to a
  worker in `pending_kyc`, `active` or `suspended`, in ANY Pariwar, cannot be used to start joining as a member; **(ii)** an officer cannot
  register a field worker on a number that belongs to a member; **(iii)** a `terminated` worker's number may be used to join; **(iv)** while a
  number belongs to a member, an ending of a worker on that number cannot be undone, nor an allowed appeal restore them — they come back only by a
  new registration on a different number. The four lines, **ratified character for character**:
  - joining, EN: *"This number belongs to a field worker. To join as a member, please use a different mobile number."*
  - joining, HI: *"यह नंबर एक फील्ड वर्कर का है। सदस्य बनने के लिए कृपया कोई दूसरा मोबाइल नंबर इस्तेमाल करें।"*
  - officer, EN: *"This mobile number belongs to a member. Please register the field worker with a different mobile number."*
  - officer, HI: *"यह मोबाइल नंबर एक सदस्य का है। कृपया फील्ड वर्कर को किसी दूसरे मोबाइल नंबर से रजिस्टर करें।"*

  **Cost as put and accepted:** a worker with one phone needs a second number to be a member while they work; a SUSPENDED worker (even at their own
  request) cannot join on their own number until the suspension lifts or their work ends; an ended worker who joined as a member and whose ending is
  later undone, or whose appeal is allowed, comes back only by a NEW registration on a different number (a new code). **"Not covered":** removing a
  former worker's number before eight years on request (counsel's question 3); the eight years themselves; what an officer sees in the admin
  console beyond the ratified line in (ii) — *the author's chrome*; a number ALREADY both when the check is built (the build REPORTS any, changes
  nothing).
- **`-557`** — the worker's login index is written at REGISTRATION for every worker, in every state, and is NOT unique on the hash (one number may be
  live in two Pariwars). **`-558` item 4** — a number with a waiting / suspended / ended worker registration and no membership goes to member signup
  "exactly as today": **the interim, which ends for `pending_kyc` / `suspended` numbers when THIS row is built** (`-559` "Closes").
- **`-560` item 2** — a number with a membership takes today's member path, unchanged; the worker lookup at verify runs only for a number with no
  membership. **`-561` item 1** — "a membership" = ANY `member_identities` row for the number's member hash, in ANY member state (withdrawn and
  erased included).
- **`2026-12-06-555` Q2 A** (Trustee-ratified) — a SIGNED-IN worker who is refused is shown only *"You cannot sign in. Please ask your District
  Admin."* — unchanged for a signed-in worker; a NOT-signed-in worker typing their own number now sees the joining line — confirm PQ3 (`-570`).
- **`2026-12-09-568`** (author-commit, BigDev) — a story's own TalkBack device pass is NON-BLOCKING; the labelling is still built (Task 7, Task 9).

### Whose decision is each edge (template §0, re-run for this row)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | (i)–(iv) and the four lines | the PANEL — **ratified `-559`** | built as ruled, character for character; nothing here reopens it |
| 2 | WHERE the joining refusal fires: after the code is proven (verify) and again at signup/create — never at the OTP request | author | a refusal before the code would tell anyone typing a stranger's number that it is a field worker's (I1); the ratified disclosure (`-559`) is to the holder of the number |
| 3 | The EXTENT of "a member's number" for an officer: a withdrawn / ended / erased member; a member of another Pariwar (13.3a KD17, `-561`) | ⭐ the PANEL's, or BigDev's reading — **QD1** | a ratified clause whose reach is in doubt, and what the Trust tells an officer about a person it holds (§0 "what the Trust DISCLOSES about a person, or to whom") |
| 4 | What the officer is told for (iv), and what a hearer is told | author | `-559` "Not covered": the officer's chrome beyond (ii)'s line |
| 5 | An allowed appeal on a member's number: refuse the "allowed", or record it without restoring | ⭐ the PANEL's — **PQ2** (`-570` item 3); build default QD2 (A) | an appeal's OUTCOME; the cost the Panel accepted says *"or their appeal is allowed, they can come back … only with a NEW registration"* — an appeal CAN be allowed; refusing the act narrows that |
| 6 | The shared lock; the audit lines; where the decrypt runs | author — **QD3–QD5** | engineering; changes nothing a person sees or is owed |
| 7 | The Hindi officer line is NOT shown (the admin console is English-only) | a NARROW of ratified words ("the second pair, verbatim") ⇒ **PQ4**, a non-blocking confirm (`-570` item 4) | built English-only meanwhile |
| 7a | A `pending_kyc` / `suspended` worker typing their own number sees the joining line, where `-555` Q2 A says a worker is told ONLY "Please ask your District Admin" | two ratified lines for one person ⇒ **PQ3**, a non-blocking confirm (`-570` item 4) | built with the joining line meanwhile |
| 8 | The report of numbers already both | author | `-559` "Not covered" names it; read-only |
| 9 | No flag, no permission, no migration | author | the row's landing IS leg (e) of Row 64; a flag would be a capability-bar entry needing a Trustee attestation (footgun #80) for a check that must not be off |

**FOUR Panel questions (PQ1–PQ4) and three told lines (T2–T4), in ONE note written at Task 0.4 and NOT sent** (`-570`). Only PQ1 blocks go-live.
⚠ Run EVERY told line through §0 again at Task 0.4 ([[feedback_told_line_must_not_carry_panel_choice]]).

## 🔎 Facts re-verified for this row (F) — re-check each by FUNCTION at Task 0.1

- **F1 — the OTP REQUEST is uniform.** `otpRequest` (`apps/api/src/modules/auth/member/member-auth.handlers.ts`) computes ONE member hash and mints a
  code for every well-formed number; it never reads `member_identities`, the worker index or any state; it always answers `{ sent: true, … }`. The
  header says so ("enumeration defense") and `member-auth.spec.ts` ("/otp/request is enumeration-safe") pins it. ⇒ no refusal may be added there.
- **F2 — the VERIFY table as built.** `otpVerify`: bad number → 401; `verifyOtp` BURNS the code; `resolveMembersByMobile(servicePool, hash)`
  (no state filter). **Only when `memberships.length === 0`** it computes the worker LOGIN hash (one more HMAC) and calls
  `resolveActiveWorkerRegistrations` (SQL: login index ⋈ `field_workers` `WHERE current_state = 'active'`): exactly one ⇒ a worker session; more
  than one ⇒ the Pariwar choice; **none ⇒ `signup_continuation`** (a `member_signup_continuations` row + a signed token, 30 min) — *including a number
  whose worker rows are all `pending_kyc` / `suspended` / `terminated`* (the comment names it: "the INTERIM of `-558` item 4 until row 13-3d").
  Every member branch (one membership; two or more) is above it and untouched.
- **F3 — the worker lookup sees `active` only.** No function returns a hash's registrations with their states. `isListedButNotActive` is keyed by
  Pariwar and returns a boolean. The `w.current_state = 'active'` is the SQL TWIN of `mayUseWorkerApp` (the repo's header says change both
  together). There is NO "holds the number" predicate in `state.ts`.
- **F4 — JOINING is `signupCreate`, not verify.** `POST /api/v1/member/auth/signup/create` is the ONE production creator of a `members` row
  (`projectMemberState`) and of `member_identities` (`insertMemberIdentity`), both in ONE scope transaction (step 7). Before it: continuation bearer
  verified (401); the plaintext mobile re-sent and re-hashed, bound to the token's `sub` (401 `auth.signup_mobile_mismatch`); default Pariwar
  configured (503); **the single-use jti consumed**; the duplicate-signup guard (`resolveMembersByMobile`; 409 / 403 `auth.rejoin_locked`). The mobile
  app calls `signupCreate` IMMEDIATELY after a `signup_continuation` answer (`otp.tsx`). The file names no worker table or helper (grep 0).
  ⇒ between verify and create there is a window (the token's 30 minutes; in practice seconds) in which an officer can register the number.
- **F5 — THREE disjoint keyed-hash spaces.** The member hash = class `member_mobile`, namespace `…0001` (`mobileBlindIndex`, one KMS HMAC); the worker
  LOGIN hash = class `field_worker_login`, namespace `…0002` (`fieldWorkerLoginIndex`); the worker's per-Pariwar hash = class `field_worker_mobile`
  under the REAL Pariwar. They cannot be compared; the code says on purpose that reusing the member hash for workers "would make every worker row
  joinable to a member's login". ⇒ to ask "is this number a member's?" from a worker's number you need the PLAINTEXT: the officer's registration has it
  (typed); undo and appeal have only ciphertext (an audited Tier-1 decrypt); verify and create have it (the member's own number).
- **F6 — REGISTRATION as built** (`POST /api/v1/p/:pariwarId/field-workers`, `handlers.ts` `register`). `prepare` (no transaction): name and mobile
  normalised (422), the admin's display name. Then, in the scope transaction (`twt_app`, RLS): district listed (422 `district_unknown`) **before any
  KMS call** → `sealFieldWorkerIdentity` (2 encrypts + 1 HMAC) → the worker LOGIN hash (HMAC) → the live-duplicate pre-check (409
  `mobile_already_registered`) → the ended-records showing (the ONE pre-read refusal that writes an audit line, `previous_endings_shown`) → the link
  check (the candidate must be this Pariwar's `terminated` record with the SAME `mobile_blind_index`) → `withCompensatingAudit(servicePool)` whose
  `mutate` writes the genesis event, the login-index row and the code, and COMMITs. `registration.spec.ts` (h) pins **two** HMACs and **no KMS call
  before the district check** ("1 → 2 ON PURPOSE", Story 13.3a). **There is no member check anywhere in the field-worker module.**
- **F7 — UNDO and APPEAL as built.** `undo-handlers.ts` `undo`: pre-reads (not found; not `terminated`; district stale; `expected_ending_version`;
  Panel-refused appeal; `assertNumberFree` — another LIVE worker of this Pariwar holds the number ⇒ 409 `number_registered_again`) — each with no
  audit line — then `withCompensatingAudit` whose `mutate` runs `undoFieldWorkerEnding` and COMMITs. `ending-appeal-handlers.ts` `decide`: the same
  `assertNumberFree` ONLY for `outcome === 'allowed'`, then `allowFieldWorkerEndingAppeal` (the same undo core, one audit id for both events). A
  refused act leaves the appeal OPEN. Only these two commands leave `terminated`. Both need the worker's number: the row holds ciphertext, the
  per-Pariwar hash and (in the login index) the login hash — never the member hash.
- **F8 — the returning-worker link needs the SAME number** (`handlers.ts`: `candidate.mobileBlindIndex !== sealed.mobileBlindIndex` ⇒ 422
  `link_invalid`). ⇒ "register them again on a different number" produces an UNLINKED record with a new code. Row `13-1h` (PAN match) is the declared
  widening and is `backlog`.
- **F9 — the admin console.** `derive.ts` `fieldWorkerGuidance`: 401 ⇒ sign in; **403 ⇒ always the "no access" line, whatever the code**; 429 ⇒ rate
  limited; else `BY_CODE[code]`, else `fw.unknownError`. The server `message` never reaches the page. `i18n-en.ts` is the copy; its header: *"The admin
  console is English-only."* `RegisterFieldWorkerPage.tsx` shows a `Guidance.field = 'mobile'` refusal on the mobile field and drops a refusal about a
  number that is no longer the one typed (R3-2).
- **F10 — the mobile OTP screen.** `otp.tsx` has an INNER catch around `signupCreate` (`auth.rejoin_locked` ⇒ its screen; anything else ⇒
  `signup.error_generic`) and an OUTER catch (`auth.member_terminated` ⇒ its screen; `field_worker.not_active` ⇒ `/(auth)/field-worker-refused`;
  **everything else ⇒ "That code isn't right"**). `field-worker-refused.tsx` is the pattern: ONE header-role line in `field_worker_app`, one
  button back to `/(auth)/login` (`refused.back` = *"Back to sign in"* / *"लॉग इन पर वापस जाएँ"*, BigDev read it). `otp.tsx` is NOT in the
  microcopy gate's file list; `field-worker-refused.tsx` is.
- **F11 — the identity-query-path fence** (`apps/api/tests/unit/field-worker-identity-query-path.test.ts`, TR38): the worker login tables may be named
  ONLY under `apps/api/src/modules/auth/` (and the exact `packages/domain/src` files it lists). `member_identities` is not on that list.
- **F12 — the decrypt helper's placement note** (`packages/domain/src/field-worker/crypto.ts`): called only AFTER the caller has written its audit line
  AND released any transaction (a KMS round trip must not hold a pooled connection). The registration route already holds its scope transaction across
  KMS HMAC and encrypt calls. `tenantWrite`'s `prepare` runs with NO transaction and sees only `{ pariwarId, actorId }`; `run` gets the scope
  transaction. No write handler decrypts today (the identity read and the SMS sweep do). `openScopeTx` itself runs `SET LOCAL ROLE`, the Pariwar
  scope and its read-back after BEGIN (`scope-tx.ts`), and every scope transaction is a bare BEGIN (READ COMMITTED) — so no handler statement is ever
  "the first after BEGIN" (see I9).
- **F13 — the officer's transaction cannot see other Pariwars' members** (`member_identities` is FORCE-RLS per Pariwar). The only cross-Pariwar
  mechanism in the code is the raw `servicePool` (the BYPASSRLS login in production; the superuser in dev and CI, which HIDES any missing grant). The
  production `twt_service` grants for `member_identities` / `members` / `field_workers` reads are an OPEN gap already recorded at roster Row 26 (the
  member sign-in has the same gap). `known-people` explicitly REFUSES a cross-Pariwar `servicePool` match — so this is a new posture, named in QD1.
- **F14 — "a current worker" is `pending_kyc | active | suspended`** (the four states are `pending_kyc`, `active`, `suspended`, `terminated`; no
  migration added one). The partial unique index on a worker's number is `WHERE current_state <> 'terminated'`, and `findLiveFieldWorkerByMobileIndex`
  uses `<> 'terminated'` — the same set TODAY, but a fifth non-terminal state would be silently included there and silently missed by an explicit list.
- **F15 — "terminated" has two meanings.** A worker's lifecycle state `terminated` (their work ended) and a member's moderation overlay `terminated`
  (`auth.member_terminated`). Worker states use underscores (`pending_kyc`); member lifecycle states use hyphens (`pending-kyc`). Never copy one into the
  other's copy.
- **F16 — the audit status trap.** An auth audit type ending `.failure` is recorded with status 401 even for a 403 answer (the withdrawn and terminated
  denials already do). The existing denial reuses `member_login.failure` with a `context.reason`.
- **F17 — there is no member "change mobile".** The only `member_identities` INSERT is signup; the only UPDATE is the anonymiser (it KEEPS the blind index).
  AR-24 lists "mobile change" as a future step-up context. No admin-created member, bulk import or CLI creates a member. (Story 3.16a's "wa-signup" runs
  AFTER the member exists; the 6-digit attribution-code entry carries no number.)
- **F18 — the lookups are indexed**: `field_worker_login_index_blind_index_idx` (0232) and `member_identities_mobile_blind_index_idx` (0019).
- **F19 — the precedent for a one-off, read-only, cross-Pariwar CLI** is `apps/jobs/src/field-worker-login-index-backfill{,-run,-cli}.ts`
  (script `field-worker:login-index-backfill`): refuses a login that cannot read across Pariwars, refuses `--all` with zero Pariwars, requires the KMS
  audit hook, prints ids and counts only, decrypts each number inside its own `withCompensatingAudit`. (The decision log's "backfill (migration 0232)" is
  a mislabel: 0232 is DDL only.)
- **F20 — the interim is pinned** by `apps/api/tests/integration/field-worker-sign-in.spec.ts` "AC1 0/0 — INTERIM until row 13-3d (`-558` item 4)": a
  loop over `pending_kyc`, `suspended`, `terminated` asserting `signup_continuation`. The "both" cases (a member plus an `active` / withdrawn /
  terminated worker) sit in the same file and STAY valid (they are `-560` / `-561`). The I7 test pins the verify HMAC counts: a member number 1, a
  worker number 2.
- **F21 — `apps/jobs` cannot import `apps/api`** (`apps/jobs/package.json`: `@twt/domain`, `@twt/contracts`, … — no `@twt/api`). A read the report
  shares with the API's routes lives in `@twt/domain` (which already depends on `pg`).
- **F22 — `getFieldWorkerSealedIdentity(db, pariwarId, fieldWorkerId, { district })`** (`packages/domain/src/field-worker/read.ts`) is scoped by a
  district; an appeal hearer's grant is Pariwar-level, not a district.
- **F23 — the failure classes.** An unreadable identity is **500** `field_worker.identity_unreadable` (`errors.ts`, `FieldWorkerIdentityUnreadableError`);
  an unavailable decrypt key is the existing 503 (`FieldWorkerDecryptUnavailableError`); a failed KMS HMAC propagates UNMAPPED as a 500 (the
  `sealFieldWorkerIdentity` comment).
- **F24 — the joining check sees only workers with a login-index row.** A worker registered before 13.3a has one only once the 13.3a backfill
  (`field-worker:login-index-backfill`) has run — already a go-live step under Row 64 (c) (2026-12-08 dated line).
- **F25 — the module boundary.** `apps/api/src/modules/field-worker/` imports from `auth/` only `auth/admin/admin-auth.repo.js` (`getDisplayName`) and
  `auth/shared/session-guard.js` — NOT `member-auth.repo`. No fence forbids the new imports.

## ⚠ Corrections to the stub (C) — by name, for this row

- **C1 — the stub's item (v)** (remove 13.3a's role choice and Home switch) is STRUCK by `-560`: 13.3a built neither. Nothing to remove.
- **C2 — "(i) cannot start joining"** is built at verify AND at signup/create, and NOT at the OTP request (F1, F4). The stub did not say where.
- **C3 — the stub's (iv)** says "the officer is told to register them again on a different number". The returning-worker link cannot join a record on a
  DIFFERENT number (F8): the new record is unlinked and gets a new code. The words must not promise a link.
- **C4 — the stub says the number check "reuses the login index and the one login"**. It reuses the login index for the JOINING side only; the
  officer's side needs the MEMBER hash, a third keyed space that no table stores (F5) — a plaintext HMAC at registration, an audited decrypt at undo
  and appeal.
- **C5 — "(vi) any number found to be both … is REPORTED"** needs a decrypt of every current worker's number (F5): it is a CLI in the backfill's family
  (F19), not a SQL join and not a migration.

## ❓ Build decisions — ANSWERED 2026-12-09 (BigDev, one dialog, every answer the recommended option); recorded in the author-commit `2026-12-09-569` (`726ca535`), alone, before any code

> **Answers, verbatim:** QD1 *"Ask the Panel (Recommended)"*; QD2 *"Refuse the act (Recommended)"*; QD3 *"Add the lock (Recommended)"*; QD4 + QD5
> *"Both recommended (Recommended)"*. Recorded in `2026-12-09-569` (`726ca535`), which holds each option and cost in full. **At validation**
> (`-570`, BigDev: *"Ask Panel, keep A"*, *"Go-live waits on PQ1"*, *"Non-blocking confirms"*): QD2 goes to the Panel as PQ2 with (A) built; QD3's
> "first statement" becomes "before the other side's read and every row lock or write" (I9); go-live waits on PQ1 (Row 64 leg (f)).

| QD | Built | Cost accepted | Not chosen |
|---|---|---|---|
| **QD1** — extent of "a member's number" (13.3a KD17) | (A) ANY `member_identities` row for the member hash: any member state (withdrawn, erased — the erasure keeps the index), ANY Pariwar — sign-in's reading (`-561` item 1). UNRATIFIED ⇒ **PQ1**, blocks go-live (leg (f)) | an officer can never register a former, erased or recycled-number member's number as a worker; an officer learns a yes / no that a number is a member's of ANOTHER Pariwar (no Pariwar, no state, no `details`; audited per QD4) | (B) current members only — supersedes `-561` item 1, a new row; (C) this Pariwar only — creates workers who can never sign in |
| **QD2** — an allowed appeal on a member's number | (A) `decide` `allowed` ⇒ 409; worker stays `terminated`; appeal stays OPEN until the hearer records it refused or records the worker's withdrawal ⇒ **PQ2** (non-blocking) | an appeal that is right cannot be recorded as allowed | (B) record "allowed" without restoring — the closer match to the cost as put; a new domain path / event, maybe a migration |
| **QD3** — the shared lock | (A) `lockNumberRole` in all four write paths, BEFORE the other side's read and every row lock or write (I9, `-570` item 1) | four call sites; the race tests | (B) no lock; the report the only backstop |
| **QD4** — audit at a refused registration | (A) ONE line `field_worker.member_number_refused` (locator `field_worker_registration`, payload hash over the Pariwar and a constant) via `withCompensatingAudit` on the service pool — the Trust sees WHO was refused, WHEN, in WHICH Pariwar; never the number or any hash of it (I8) | one write per refusal | (B) none |
| **QD5** — where the undo / appeal decrypt runs | (A) inside the audited `mutate`, before the domain command, scope transaction held; the intent line is already written; a refusal leaves the `_rolled_back` twin. **A RECORDED VARIANCE** from the decrypt helper's placement note ("released any transaction") | a KMS round trip holds a pooled connection (rare officer act; registration already does) | (B) in `prepare` — duplicates the pre-read chain or decrypts for an officer outside the district |
| **QD6** — no switch (stated) | no flag, no key, no migration | — | a flag ⇒ a capability-bar entry and a Trustee attestation (footgun #80): STOP and ask |

## Invariants (I) — this row's

- **I1 — the OTP request stays uniform.** Nothing at `otpRequest` reads a membership, a worker index or a state; a pending, suspended, terminated or
  active worker's number gets the same `{ sent: true, … }` as a stranger's. (A refusal there would be a new "is this a field worker's number?" lookup
  for anyone.)
- **I2 — one number, one role.** After this row lands no write path leaves a number that is BOTH a current worker's (`pending_kyc | active |
  suspended`) and any member's, except a number that was already both. The four paths: signup/create; registration; undo; allowed appeal. Each takes
  the lock (QD3 A) and checks the OTHER side after it.
- **I3 — "a current worker" is the explicit set `CURRENT_WORKER_STATES`.** It is read from `field_workers.current_state`, never from the presence of
  a login-index row (a terminated worker's row persists forever — 13.3a R13.3a-6). The SQL twin and the tuple are pinned equal by a test; the partial
  unique index's `<> 'terminated'` and `findLiveFieldWorkerByMobileIndex` are pinned to the same set.
- **I4 — a refusal says exactly the ratified words and nothing else.** The same body and status whichever Pariwar, state or member state holds the
  number; no `details`, no Pariwar, no state, no id ([[feedback_withholding_must_be_uniform]]). The officer-side status is 409, never 403 (the admin turns a 403 into
  "no access").
- **I5 — fail closed.** If the other side cannot be read (KMS or decrypt unavailable, an unreadable identity, the service pool failing), the act does
  NOT proceed: the existing answer for that failure class (F23 — 503 decrypt key unavailable; 500 `identity_unreadable`; 500 for a KMS HMAC error);
  never "allowed because unknown".
- **I6 — every member branch at verify is untouched.** A number with ANY membership takes today's member path before the worker lookup is reached
  (`-560`, `-561`); the verify HMAC counts stay 1 (a member number) and 2 (no membership). The refusal adds ONE read and no HMAC at verify.
- **I7 — HMAC counts, pinned on purpose.** Registration 2 → **3** (the member hash), and still **no KMS call before the district check**; signup/create
  +1 (the worker login hash); undo and allowed appeal +1 HMAC and 1 decrypt each. Every HMAC writes one KMS audit row on the service pool — a bulk path
  must batch ([[project_kms_audit_per_hmac_global_lock]]).
- **I8 — no plaintext number is logged, stored in an event or audit payload, or put in an error body; no hash goes in an event payload or an audit
  context.** The report prints ids and counts only.
- **I9 — lock discipline (`-570` item 1).** On the scope transaction's connection, the lock comes **BEFORE the read of the other side and BEFORE every
  row lock and every write of that path**; what runs before it may only read and may not lock a row (`openScopeTx`'s own statements, the district read,
  the undo / appeal pre-reads, the decrypt). One lock per path; no path takes the worker row lock (`FOR UPDATE` / `FOR SHARE`) and then this lock. The
  other side's read is a NEW statement on the service pool AFTER the lock is held, so under READ COMMITTED it sees the other path's committed row. The
  worker's first-sign-in advisory lock (`lockWorkerLogin`) is a DIFFERENT key and is not touched. ⚠ Never write "the first statement after BEGIN" — it
  cannot be built (F12).
- **I10 — no new stored fact.** No migration, table, column, index, flag, permission key, event type or scheduled job. Capability bar 8; catalog 68.
- **I11 — the four lines are ratified: character for character** in both languages where a surface exists; never re-worded, never allow-listed past the
  microcopy gate.
- **I12 — what an active worker and a member get is unchanged.** An `active` registration still opens the worker app (the disclosure `-559` accepted);
  a member still takes the member path; a `terminated`-only number still joins; a stranger still signs up.

## Acceptance Criteria

**AC1 — joining refuses a current worker's number at VERIFY.** *Given* a verified code for a number with NO `member_identities` row (any state), no
`active` worker registration, and at least one registration in `pending_kyc` or `suspended` in ANY Pariwar, *then* the answer is 403
`auth.number_belongs_to_field_worker` (no `details`); no `member_signup_continuations` row is written and no token is minted; the audit is
`member_login.failure` with `reason: 'number_belongs_to_field_worker'` and the masked mobile; the code is spent. A number whose only worker rows are
`terminated`, or with none, still answers `signup_continuation` with the same key set as a stranger's; an `active` registration still answers the worker
session / Pariwar choice; a number with ANY membership still takes the member path (including a pre-existing "both"). The lookup is one read on the
service pool after the existing HMAC (no new HMAC); a failure of that read answers as today's `membership_lookup_error`. The interim pin (F20) is split:
`pending_kyc` and `suspended` become refusals; `terminated` stays as it was.

**AC2 — the OTP request is unchanged.** For a stranger, a member, and a worker in each of the four states, `POST /otp/request` answers the same shape and
status and reads no index (extend the enumeration-safety test with a `pending_kyc` and a `suspended` worker number).

**AC3 — signup/create guards the creation.** `signupCreate` computes the worker login hash (one HMAC) after the mobile is bound to the token and before
the scope transaction; inside the scope transaction, FIRST, it takes `lockNumberRole` (the member hash is the token's `sub`), then reads
`numberHeldByCurrentWorker`; if a current worker (any of the three states) holds the number it rolls back and answers 403
`auth.number_belongs_to_field_worker`: no `members` row, no `member_identities` row, no event; the continuation jti stays consumed (the person redoes the
code). Every earlier guard and its order are unchanged (401 invalid continuation; 401 mobile mismatch; 503 unconfigured; the jti; the duplicate guard
409 / 403 `rejoin_locked`).

**AC4 — an officer cannot register a worker on a member's number.** In the registration route, AFTER the district check and BEFORE the seal: compute the
member hash of the typed number (one HMAC), take `lockNumberRole` on the scope transaction (before the seal, the duplicate pre-check, the link's
`FOR SHARE` and every write — I9), read `memberNumberHeld` on the service pool; if held ⇒ 409
`field_worker.number_belongs_to_member`, nothing written (no worker row, no event, no login-index row, no code), no `details`, the admin shows the
ratified English line on the mobile field. QD4 (A): one `field_worker.member_number_refused` line. An unlisted district still costs no KMS call; a
successful registration now makes THREE HMACs (the pin moves 2 → 3 on purpose, commented). The duplicate and ended-records checks keep their order after
it.

**AC5 — an undo cannot restore a worker whose number is a member's.** After the existing pre-reads, inside the audited `mutate` and before
`undoFieldWorkerEnding` (QD5 A): read the worker's sealed mobile (`getFieldWorkerSealedIdentity` with the district taken from the worker row the
pre-read already loaded — F22), decrypt it (the intent line is already written), normalise, compute the member hash, `lockNumberRole`,
`memberNumberHeld`; if held ⇒ 409 `field_worker.number_belongs_to_member`, the worker stays `terminated`, no event; the wrapper's `_rolled_back` twin is
written. The "no event / still terminated" assertions carry a POSITIVE control in the same spec (the same worker, the member removed, the undo
succeeds and the event exists) — an absence after a rollback proves nothing alone. The admin line (the author's) says the ending cannot be undone because the number now belongs to a member, and that the
worker comes back only by being registered again with a different mobile number.

**AC6 — an allowed appeal cannot restore them either (QD2 A).** `decide` with `outcome: 'allowed'` runs the same check before `allowFieldWorkerEndingAppeal`:
409; the appeal stays OPEN; no event. `outcome: 'refused'` is untouched (no check, no decrypt). The district for the sealed read comes from the
worker row (F22). ⭐ **This is the INTERIM** under `-571`: the Panel ruled the appeal IS recorded as allowed and the Pariwar Admin may give the
worker a new number (row `13-3e`); until `13-3e` lands this row refuses the act and leaves the appeal OPEN, so nothing is lost — and Row 64 leg (g)
keeps it off production. The hearer's line therefore promises nothing it cannot deliver: *"This appeal cannot be allowed yet: the worker's mobile
number now belongs to a member. Leave the appeal open."* — the same words for a Pariwar Admin and a Trustee Panel hearer (one key,
`fw.err.appealNumberBelongsToMember`; the `…Panel` key is not needed). ⛔ Never the old "register them again on a different number" — the ruling
replaced that remedy for an appeal.

**AC7 — fail closed.** A KMS failure on the member HMAC (unmapped 500), a decrypt key that is unavailable (503), an unreadable identity (500
`field_worker.identity_unreadable`), or a failing service-pool read stops the act with the existing answer for that class (F23); nothing is written;
never allowed on doubt. (A worker whose number was scrubbed by the eight-year removal
— row 13-1e, `backlog` — is the unreadable case: the act is refused, as 13.1f's note says a scrubbed record must never be undone.)

**AC8 — a terminated worker's number joins (iii).** A number whose only worker rows are `terminated`, with no membership, reaches `signup_continuation`
and `signupCreate` creates the member; the number then belongs to a member, and (iv) applies to that worker's ending from then on.

**AC9 — the report of numbers already both (vi).** `pnpm --filter @twt/jobs field-worker:number-overlap-report -- <pariwarId>… | --all` (the backfill's
arguments: bare ids or `--all`, any other `-…` option refused) reads across Pariwars on the service login, for every worker in `pending_kyc | active |
suspended` (from `field_workers` only — never the login table, F11): decrypts the number inside its own audited call, hashes the member form in
batches (ONE audit line per batch), and looks for a membership in any state through `@twt/domain`'s `memberNumbersHeld` (F21) — the SAME predicate
the API's routes use. It prints ONE JSON line per overlap with ids only
(`field_worker_id`, `pariwar_id`, `state`) and ONE summary line (`scanned`, `overlaps`, `unreadable` — the workers whose stored number could not be read
or normalised, counted so that "0 overlaps" is never read as "everyone was checked"; their ids go to `console.warn`, never to the summary); it writes no
row except the audit lines; it exits 0 whether or not it finds overlaps or unreadable workers and non-zero only when it could not run (a login that cannot
read across Pariwars, `--all` with no Pariwar, an unmatched explicit id, KMS audit hook missing, a Pariwar whose scan failed, a failed audit drain). It changes nothing — the Panel's "never changed". A live-DB test seeds one overlap and one clean worker.

**AC10 — the copy.** Joining: the ratified English and Hindi lines in `common.json` (`auth.field_worker_number_line`), shown on the new `(auth)` screen
through the real `t()`, in a header-role element, with the one button *"Back to sign in"* / *"लॉग इन पर वापस जाएँ"* (the 13.3a words BigDev read, reused as a
`common` key — a test pins it EQUAL to `field_worker_app` `refused.back` in both languages, so the two sources cannot drift; `common` already has
`auth.terminated_back` = *"Back to login"* / *"लॉगिन पर वापस जाएँ"*, NOT reused: `refused.back` is the line BigDev read for a refused worker-number
screen, and the `(auth)` group then carries two wordings, said here on purpose); the English is pinned as a literal and the Hindi by code points (`String.fromCodePoint`); parity and the microcopy gate are green with the
new screen file named in `microcopy.yaml`. Officer: the ratified English line in `i18n-en.ts` and the `BY_CODE` row; **the Hindi officer line is recorded
here and in the Panel note and is not shown (PQ4, a non-blocking confirm)**. The two author lines (undo; the appeal interim, one line for both hearers — AC6) are English only.

**AC11 — the mobile flow.** `otp.tsx` branches on `auth.number_belongs_to_field_worker` in BOTH catches — in the OUTER catch ahead of the
`t('auth.otp_error_invalid')` ternary, in the INNER (`createErr`) catch ahead of the `t('signup.error_generic')` fallback — and replaces to
`/(auth)/field-worker-number`; no session, no stored number, no language-stale string (the screen reads `t()` at render). The order is pinned PER
CATCH on comment-stripped source with the full comparison as the needle (`e.code === '…'` before `t('auth.otp_error_invalid')`; `createErr.code ===
'…'` before `t('signup.error_generic')`) and the code is asserted to appear exactly TWICE — a bare `indexOf` of the code (the `terminated-surface`
pin's shape) finds the inner branch first and cannot catch a misplaced outer one. The verify branch calls `clearLinkTarget()` as the
`auth.member_terminated` branch does (the signup path already cleared it), with a leg in `link-target.test.ts`. The friction-budget disposition for 13.3d is committed and `pnpm friction:check` is run AFTER
the commit.

**AC12 — concurrency (QD3 A).** A live-DB test with two connections forces BOTH interleavings of (registration × signup/create) and (undo × signup/create)
and (allowed appeal × signup/create): exactly one wins, the other is refused with its ratified code, and no number ends up both. The spec holds the
lock through `lockNumberRole` itself (never a copied SQL string). **A lock-removed mutant is run** for at least (registration × signup/create): with
the lock gone the forced interleaving ends with the number BOTH — proving the test can fail; record which legs were mutated and which were not. Per
path, a pin that `lockNumberRole` comes before the other side's read and before every row lock / write of that path (I9) — ⛔ "first after BEGIN".

**AC13 — contracts.** No schema change: both refusals are error envelopes (the 200 bodies are strict zod and a new field or `sessionType` would break
every installed app). The OpenAPI descriptions name the new codes: verify's existing 403; signup/create gains a **403 entry** (it has none today
though `auth.rejoin_locked` is already a 403 — name both codes); register's, undo's (`fieldWorkerActWrite`) and decide's (`appealWrite`) 409 lists; `pnpm contracts:emit-openapi` and
`pnpm contracts:check-openapi-determinism` are green; the diff is checked with anchors RESOLVED ([[project_openapi_yaml_anchor_renumbering]]).

**AC14 — nothing live, nothing else moves.** No migration, no flag, no key, no event type; capability bar 8; catalog 68; the verify HMAC counts unchanged;
every earlier verify, signup, registration, undo and appeal test passes unedited except the ones named in the tasks.

## Tasks / Subtasks

- [x] **Task 0 — preflight and governance** (all ACs; BEFORE any code — [[feedback_governance_commits_precede_implementation]])
  - [x] 0.1 `git fetch origin`; re-read every F by FUNCTION at the current `origin/main`; re-grep the decision floor (`-569` is this row's; any later one `>= -570`), the migration floor
    (none planned), the catalog (68) and `governance_boundary.yaml` (`count: 8`) on EVERY ref; re-quote `-559`, `-557`, `-558` item 4, `-560`, `-561`,
    `-555` Q2 A by id; `git log 09f0a0db..origin/main -- packages apps` and read any sibling diff touching `field-worker*`, `auth/member*` or
    `signup*` (footgun #24). Re-check by hand what PROVENANCE says was not: the gate mechanics, the OpenAPI sites, the fence lists, the error-mapper
    table.
  - [x] 0.2 Put **QD1–QD5** to BigDev (AskUserQuestion; each recommended option first; "accept all" allowed). Record each answer VERBATIM here. QD1 also
    asks: BigDev's reading, or the Panel's.
    ✅ 2026-12-09: asked in one dialog (QD4 and QD5 as one question); every answer the recommended option — QD1 *"Ask the Panel (Recommended)"*, QD2
    *"Refuse the act (Recommended)"*, QD3 *"Add the lock (Recommended)"*, QD4 + QD5 *"Both recommended (Recommended)"*. Recorded in the Build decisions heading.
  - [x] 0.3 Author-commit `>= 2026-12-09-569` ALONE, before any code: QD1–QD5 as answered, QD6 as stated, C1–C5 as variances from the stub BY NAME;
    "Not decided here": the extent of a member's number if it goes to the Panel; the Hindi officer line. If QD6 is overridden (a flag): STOP and
    write the attestation question first.
    ✅ 2026-12-09: `2026-12-09-569` committed ALONE as `726ca535` on this branch (one file, `.decision-log.md`, 37 insertions), on `origin/main`
    `09f0a0db`; the floor on every ref was `-568`. It records QD1–QD5 as answered, QD6, C1–C5, the three variances it names (the reading of "a
    member's number" as UNRATIFIED; the decrypt placement variance; the Hindi officer line not shown), and the Panel note's contents. The story,
    `sprint-status.yaml` and `epics.md` stay uncommitted and ride a later records commit.
  - [x] 0.3b Author-commit `2026-12-09-570` ALONE: the lock's place (supersedes `-569` item 4's "FIRST statement" by name), Row 64 leg (f), PQ2,
    PQ3 / PQ4, T7 struck.
    ✅ 2026-12-09: BigDev *"yes, commit -570 alone"*; committed ALONE as `681616a4` (one file, `.decision-log.md`, 32 insertions), after `git fetch
    origin` (`origin/main` `09f0a0db`, newest `-568`; every local ref and worktree `-569`).
  - [x] 0.4 ✅ 2026-12-09 SENT (BigDev: *"note sent"*; the file UNCOMMITTED at the send; channel / time / identity of the text sent ⛔ recorded) —
    ⏳ awaiting the ruling (the ruling's decision id `>= 2026-12-09-571`). Written 2026-12-09 (BigDev: *"write panel note"*):
    `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-09-13-3d-worker-member-number-reach.md` — Q1–Q4 (= PQ1–PQ4) and T2–T4.
    Our readings: Q1 A, **Q2 B** (the match to the cost as put; A stays built until the Panel answers — B is a later row), Q3 A, Q4 A. No new Hindi:
    every Hindi line in it is ratified, each checked byte for byte against the log (`python3 -I`). E4: all eleven commands returned results on
    `681616a4` + the working tree. Owed before sending: BigDev reads it; E4 re-run on the sending tip. KD16 closes only once it is SENT.
    The task as written: Write the Panel note (template §0 gate FIRST; NOT sent): **PQ1** (QD1 — A as built, B the alternative; A's cost includes a RECYCLED number
    that was an erased or withdrawn member's; blocks go-live, leg (f)), **PQ2** (QD2 — A as built, B record "allowed" without restoring, the closer
    match to the cost as put; non-blocking), **PQ3** (was T1 — quote `-555` Q2 A's "ONLY"), **PQ4** (was T5) — both non-blocking confirms with the
    build default — and the told lines **T2–T4**; plain English first, the one deciding fact first, an honest cost on every option. The Hindi for every
    new Panel-facing line is drafted for BigDev to READ before the note goes out ([[user_bigdev_reads_hindi_member_copy]]). Run each T through §0 again.
  - [x] 0.5 ✅ 2026-12-09: `epics.md` — a dated line under the 13.3d block (`-569`, `-570`, the ruling `-571`) and a NEW Story 13.3e stub;
    `deferred-work.md` — 13.3a-KD16 (b) / (c) Closed by the note as sent, (a) Closed by `-571` Q3 A; a new item 13.3d-PQ5 (the undo question, owner
    row `13-3e`).
  - [x] 0.6 ✅ 2026-12-09: roster Row 64 — a dated line adding leg (f) (`-570`) and a dated line recording (f) MET and a NEW leg (g) (`-571`: row
    `13-3e` landed before go-live). The criteria above the dated lines are not edited.
  - [x] 0.7 Commit `2026-12-09-571` ALONE, then the records (the note, this story, `sprint-status.yaml`, `epics.md`, `deferred-work.md`, the
    roster) in ONE records commit.
    ✅ 2026-12-09: BigDev *"yes, commit -571 alone then the records"*; `-571` committed ALONE as `b10f46d2` (one file, 29 insertions; after `git fetch
    origin`: `origin/main` `09f0a0db`, newest `-568`); the records follow in the next commit. Nothing pushed.
- [x] **Task 1 — the predicate and the two reads** (AC1, AC3; I3, I6)
  - [x] 1.1 `packages/domain/src/field-worker/state.ts`: `CURRENT_WORKER_STATES` and `holdsWorkerNumber(state)` (a `ReadonlyArray`, an explicit set — I3),
    exported through the barrel; a test that the set equals the three states and that `mayUseWorkerApp` / `acceptsNewAttributions` / `mayPlanVisits` are
    unchanged; a note naming the SQL twins.
  - [x] 1.2 `field-worker-auth.repo.ts`: `numberHeldByCurrentWorker(servicePool, loginBlindIndex): Promise<boolean>` — `SELECT 1 FROM
    field_worker_login_index i JOIN field_workers w ON (pariwar, worker) WHERE i.blind_index = $1 AND w.current_state IN
    ('pending_kyc','active','suspended') LIMIT 1`; the header comment names it as the SQL twin of `holdsWorkerNumber` (change both together). A live-DB
    test per state (each of the four, in two Pariwars) and a test that fails if the SQL set and the tuple drift (read the SQL text, or seed each state).
    I3's other two pins: the partial unique index's `<> 'terminated'` (read from the migration / `pg_indexes`) and
    `findLiveFieldWorkerByMobileIndex`'s `<> 'terminated'` both select exactly `CURRENT_WORKER_STATES`.
  - [x] 1.3 NEW `packages/domain/src/member/number-held.ts` (exported through the `member` barrel; F21): `memberNumberHeld(pool, memberBlindIndex):
    Promise<boolean>` — `SELECT 1 FROM member_identities WHERE mobile_blind_index = $1 LIMIT 1` — and `memberNumbersHeld(pool, indexes):
    Promise<Set<string>>` — `… WHERE mobile_blind_index = ANY($1::text[])`, bounded batches (no state filter — `-561`; across Pariwars). The API's
    routes and the jobs report both call these; nothing else duplicates the SQL. A live-DB test: a member in each lifecycle state, an erased member
    (the blind index kept), another Pariwar's member; the batch form agrees with the single form.
- [x] **Task 2 — the lock** (AC3–AC6, AC12; I2, I9)
  - [x] 2.1 `apps/api/src/modules/auth/shared/number-role-lock.ts`: `lockNumberRole(client, memberBlindIndex)`; a unit test that the statement is the
    `pg_advisory_xact_lock(hashtext('number_role:' || $1::text))` form and that the key is NOT the worker-login key (`field_worker_login:`).
  - [x] 2.2 The ordering pins (AC12): a live-DB spec forcing both interleavings with two connections (hold the lock in one through `lockNumberRole`,
    start the other, release); the lock-removed mutant for (registration × signup/create) shown RED, then restored; per path, the I9 order pin.
- [x] **Task 3 — verify and signup/create** (AC1, AC2, AC3, AC8; I1, I5, I6, I7)
  - [x] 3.1 `member-auth.handlers.ts` `otpVerify`: inside `if (memberships.length === 0)`, after `registrations.length === 0` is established and BEFORE the
    `signup_continuation` branch, `numberHeldByCurrentWorker(deps.servicePool, loginBlindIndex)`; held ⇒ `emitAuthAudit(deps, request,
    'member_login.failure', { context: { reason: 'number_belongs_to_field_worker', masked_mobile } })` (the real signature — copy an existing denial's
    call) and `throw new ForbiddenError('…', 'auth.number_belongs_to_field_worker')` with no `details`. A
    failure of the read is the existing `membership_lookup_error` path. Rewrite the INTERIM comment (it now says what is refused and what is not). No
    extra sleep (TR3).
  - [x] 3.2 `signup.handlers.ts` `signupCreate`: the worker login hash after the mobile-to-token binding (HMAC +1, before any transaction); inside the
    scope transaction of step 7, FIRST `lockNumberRole(scopeTx.client, blindIndex)`, then `numberHeldByCurrentWorker`; held ⇒ `closeScopeTx(scopeTx,
    false)` and the same 403; `emitAuthAudit(deps, request, 'member_signup.failure', { context: { reason: 'number_belongs_to_field_worker',
    masked_mobile } })` (`member_signup.failure` exists in `audit-sink.ts`).
  - [x] 3.3 Tests: split `field-worker-sign-in.spec.ts` "INTERIM" into the refusal legs (`pending_kyc`, `suspended`, two Pariwars, one `active` + one
    `pending_kyc` ⇒ worker session) and the unchanged leg (`terminated`); the verify HMAC counts (1 / 2) re-asserted; AC2's request legs; AC3's create
    legs (a worker registered between verify and create; a `terminated`-only number creating a member — AC8); the enumeration-safe pin.
- [x] **Task 4 — registration** (AC4, AC7; I4, I5, I7)
  - [x] 4.1 `field-worker-crypto.ts`: `memberNumberIndexFor(e164, enc)` (one HMAC) AND amend the file header's "⛔ never `mobileBlindIndex`" to say
    the member hash is COMPUTED here for the role check and never stored on a worker row (the reason it gives — joinability — still holds for storage);
    `handlers.ts` `register`: after `assertDistrictRecorded` and BEFORE `sealFieldWorkerIdentity`, the member hash → `lockNumberRole(ctx.scopeTx.client,
    …)` → `memberNumberHeld(deps.servicePool, …)` (from `@twt/domain`); held ⇒ (QD4 A) the
    one audit line through `withCompensatingAudit` whose `mutate` builds the 409, thrown after the wrapper returns (the `previous_endings_shown`
    shape), else the plain 409. `FieldWorkerNumberBelongsToMemberError` + the `mapFieldWorkerError` row + the unit table row.
  - [x] 4.2 Edit the pins on purpose: `registration.spec.ts` (h) 2 → 3 HMACs, still no KMS before the district; `field-worker-handler-identity.test.ts`
    mock gains the third export AND the member read is mocked (`memberNumberHeld` → false — the test passes `servicePool: {}`, so a real call throws;
    re-check its `calls.intent` count); `login-index-*` specs untouched; add the member-number legs (a member in this Pariwar; another Pariwar; a withdrawn
    member; an erased member — each ⇒ 409, nothing written, no code).
- [x] **Task 5 — undo and allowed appeal** (AC5, AC6, AC7; I4, I5, I7)
  - [x] 5.1 A shared `assertNumberNotAMembers(ctx, pariwarId, worker)` in the field-worker module, taking the worker row the pre-read already loaded
    (its `district` feeds `getFieldWorkerSealedIdentity`'s `{ district }` — F22; an appeal hearer has no district grant): `getFieldWorkerSealedIdentity` →
    `decryptFieldWorkerField` → `normalizeMobile` → `memberNumberIndexFor` → `lockNumberRole` → `memberNumberHeld`; called inside `mutate` BEFORE the
    domain command in `undo-handlers.ts` and (for `allowed` only) `ending-appeal-handlers.ts`. The scrubbed / unreadable case is the existing
    classified error. The variance from the decrypt helper's placement note is commented and named in the author-commit (QD5).
  - [x] 5.2 Tests: live-DB — undo refused while a member holds the number (the worker stays `terminated`, no event, a `_rolled_back` twin); undo
    allowed once no member holds it (the POSITIVE control of AC5); a Panel hearer's allowed appeal refused too (the Panel's key); allowed appeal refused and the appeal still open; refused outcome untouched (no decrypt — spy); unreadable ⇒ the
    classified error and nothing written; domain statement-order pins (`commands-guards.test.ts`) unchanged because the check lives in the API.
- [x] **Task 6 — the report** (AC9; I8)
  - [x] 6.1 `apps/jobs/src/field-worker-number-overlap-report{,-run,-cli}.ts` on the backfill's scaffolding (F19) and its argument parser's shape
    (bare ids or `--all`): the same refusals, the per-decrypt audited call, `mobileBlindIndexMany` in bounded batches outside any transaction (ONE
    audit line per batch), `@twt/domain`'s `memberNumbersHeld` in batches on the service pool, reading `field_workers` only (never the login table —
    the fence's `apps/jobs/src` list is exactly the backfill), JSON lines of ids and counts only; `package.json` script `field-worker:number-overlap-report`. Tests: args,
    run (fakes), live (one overlap, one clean, one terminated-and-member that is NOT reported).
- [x] **Task 7 — mobile** (AC10, AC11; I11)
  - [x] 7.1 `common.json` en + hi: `auth.field_worker_number_line` (the ratified lines, copied from the decision log byte for byte — build every
    Devanagari string with `String.fromCodePoint` in tests and scan added lines with `python3 -I`, [[project_unicode_escapes_written_raw]]) and
    `auth.field_worker_number_back` (= `refused.back`'s two strings). Parity green.
  - [x] 7.2 `app/(auth)/field-worker-number.tsx` (the `field-worker-refused.tsx` LAYOUT: a header-role paragraph with a test id, one button to
    `/(auth)/login` — but NOT its button, which is `style={{ minHeight }}` and not two-line safe, and NOT its `clearWorkerRefusalNotice` effect (tied
    to the worker guard). The button is the 13.3a D1 recipe in `components/field-worker/WorkerPariwarSelect.tsx` (`height="auto"` + `minH` + `py` +
    `noTextWrap` + its own `<Text>`, pinned by `worker-pariwar-select-layout.test.ts`) — [[project_tamagui_button_text_one_line]]; run it at font
    2.0); name the file in `microcopy.yaml` `code_globs`; `otp.tsx`: the branch in BOTH catches per AC11 (outer ahead of `auth.otp_error_invalid`,
    inner ahead of `signup.error_generic`), the verify branch clearing the link target.
  - [x] 7.3 Tests: the Hindi code-point pin and the English literal in `catalog-registration.test.ts`; a REAL-`t()` render test in both locales
    ([[feedback_stub_must_call_not_transcribe]]) — the `field-worker-screens-render.test.ts` scaffold; the AC11 per-catch order pins (the
    `otp-worker-branches.test.ts` needle shape, exactly-twice); the `link-target.test.ts` leg; the `auth.field_worker_number_back` = `refused.back`
    equality pin; a test that a refusal at verify and at create both land on the screen.
  - [x] 7.4 `friction-budget.md`: a `**Story 13.3d disposition …**` block beside the 13.3a / b / c blocks at the END of the file (placement is not
    gated) (the payer: the person whose number is a worker's;
    a refusal that removes a path, so not a new row — decide at the write and say why); COMMIT, then `pnpm friction:check`.
- [x] **Task 8 — admin** (AC4–AC6, AC10; I4)
  - [x] 8.1 `derive.ts`: the `BY_CODE` row for `field_worker.number_belongs_to_member` (the ratified English line, `field: 'mobile'`); `actGuidance`
    has NO per-code override today — add a branch on `act === 'undo'` for this code, or the `BY_CODE` registration line (field `mobile`) would show on
    the worker page; ONE `appealGuidance` override for both hearers (AC6); `i18n-en.ts` the three keys (Names table); the register page's stale-refusal guard covers
    the new `mobile` refusal. Words avoid the microcopy gate's banned vocabulary in copy, test ids AND comments.
  - [x] 8.2 Tests: the derive table rows (status 409), the register page row, the undo and appeal legs (the appeal line never says "undo"), the key walk.
- [ ] **Task 9 — contracts, gates, device, records** (AC13, AC14)
  - [x] 9.1 `emit-openapi.ts` descriptions; regenerate `openapi/v1.yaml`; determinism green; anchors resolved compare.
  - [x] 9.2 The gates: `pnpm microcopy:test && microcopy:check`, `friction:test && friction:check` (after the commit), `i18n:check`, `--filter
    @twt/contracts test` (there is NO root `contracts:test`), `--filter @twt/domain test` (the new `member/number-held.ts`),
    `--filter @twt/api test` (the fence, the error table, the sign-in spec), `--filter @twt/mobile test`, `--filter @twt/admin test`, `--filter
    @twt/jobs test`, `governance-boundary:check`; the live-DB suites on a FRESH container ([[project_live_db_test_gotchas]]).
  - [x] 9.3 Device: the new screen at font 2.0 in Hindi on the emulator (a refused sign-in and a refused create); TalkBack is non-blocking (`-568`) —
    record "not run" if it is not.
  - [x] 9.4 Records at landing: roster Row 64 leg (e) a dated line (MET; the criteria are not edited); leg (f) is already MET (`-571`); leg (g)
    stays OPEN until row `13-3e` lands — say so in the line; Row 26 a dated line (the new service-login reads: `numberHeldByCurrentWorker` on
    create, `memberNumberHeld` from the officer's routes, `memberNumbersHeld` from the report — ⛔ Row 49 (f), which is the jobs login's grants for
    13.1b's code SMS); Row 64 (c)'s backfill step named as what the verify refusal depends on (F24); the `epics.md` 13.3d block "built";
    `deferred-work.md` (the new KD lines; ⭐ the code review's `13.3d-CR-D1` / `-D2` / `-D3` are ALREADY written — `-D3` is the font-2.0 clip of the LOGIN
    screen's placeholder observed by the device pass, an existing screen's defect that is not this story's); the story's Change Log; sprint-status row and ledger.
    ✅ 2026-12-09, AFTER the landing and after `main`'s run for the push finished green (48327694530, success, 42/42): roster Row 64 — (e) MET, (g) stays OPEN, the no-off-switch
    line naming the backfill and the report; Row 26 the new service-login reads (the grants read from the migrations; `servicePool` in production UNVERIFIED); `epics.md` 13.3d
    built; `deferred-work.md` `13.3d-KD1` / `-KD2` / `-KD3` / `-KD4` / `-KD6` (KD5 is the Row 26 line; KD7 was closed when the note was sent).

## Dev Notes

### The note's contents — questions (PQ) and told lines (T) (13.3a KD16, restated for what is now built; `-570`)

- **PQ1 (QD1).** The extent of "a member's number" for an officer — A as built (any membership, any state, any Pariwar), B current members only.
  A's cost includes a RECYCLED number: a person later given an erased or withdrawn member's old number can never be registered as a worker. Blocks
  go-live (Row 64 leg (f)).
- **PQ2 (QD2; was T6).** An appeal that cannot restore the worker because the number is now a member's: A as built — it cannot be recorded as allowed
  and stays open until the hearer records it refused or records the worker's withdrawal; B — recorded as allowed, the worker not restored (the closer
  match to the cost the Panel accepted: *"…or their appeal is allowed, they can come back … only with a NEW registration"*). Either way the worker
  comes back only by a new registration on a different number, which the link cannot join to the old record (a new code; row `13-1h` would widen
  the match to PAN). Non-blocking.
- **PQ3 (was T1, KD16 (a)) — confirm.** `-555` Q2 A: a worker is told ONLY *"You cannot sign in. Please ask your District Admin."* After this row a
  `pending_kyc` or `suspended` worker who types their OWN number at the member sign-in is shown the JOINING line (*"This number belongs to a field
  worker …"*), because verify cannot tell them from anyone else holding the code; an ended worker with no membership goes to member signup as before.
  Build default: the joining line. Non-blocking.
- **PQ4 (was T5) — confirm.** The officer's console is English only: the officer sees the ratified English line; the ratified Hindi line (`-559` (ii)
  "the second pair, verbatim") is kept and not shown. Build default: English only. Non-blocking.
- **T2 (KD16 (b)).** A worker `active` in one Pariwar and `suspended` in another opens the worker app in the first (the active registration wins);
  a worker refused in the second is shown the `-555` line only on that session.
- **T3 (KD16 (c)).** A person who is BOTH (only a number that was both before this row) gets the member app with no choice — the earlier note said they
  would choose each time (`-560`). After this row a new "both" cannot arise.
- **T4.** The joining refusal comes AFTER the code is proven and the code is used up: the person asks for a new code to try another number. The code
  comes first so that only the holder of the number is told (a refusal before it would tell anyone typing a stranger's number). (Faithful, not a
  narrowing: joining starts at `signup_continuation`, and the shared OTP login was the author's, split out in the `-559` note's §0.)
- T5, T6 became PQ4, PQ2; T7 is struck (QD1 goes to the Panel as PQ1) — `-570` item 4.

### Current state (what this story changes, what it must preserve)

| File | Today | Changes | Must preserve |
|---|---|---|---|
| `apps/api/src/modules/auth/member/member-auth.handlers.ts` `otpRequest` | uniform | NOTHING | uniform; one HMAC |
| same, `otpVerify` | no membership + no `active` worker ⇒ `signup_continuation` | a read and a refusal between those two | every member branch; the worker session / select; the HMAC counts 1 / 2; the stranger's key set |
| `apps/api/src/modules/auth/member/signup.handlers.ts` | no worker awareness; one scope transaction | the login hash; the lock + read first in the transaction; the same 403 | the guard order; the jti consumption; `rejoin_locked`; `member_already_exists` |
| `apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts` | `resolveActiveWorkerRegistrations` (`active`) | + `numberHeldByCurrentWorker` | the existing function and its SQL twin |
| `apps/api/src/modules/field-worker/handlers.ts` `register` | no member check; 2 HMACs | member HMAC + lock + read after the district check | district-first; the duplicate / ended / link order; the genesis atomicity |
| `apps/api/src/modules/field-worker/field-worker-crypto.ts` | seal + login hash; header "never `mobileBlindIndex`" | + `memberNumberIndexFor`; the header amended | nothing member-keyed is ever STORED on a worker row |
| `packages/domain/src/member/` | no number-held read | NEW `number-held.ts` (`memberNumberHeld`, `memberNumbersHeld`) | the member barrel's existing exports |
| `undo-handlers.ts`, `ending-appeal-handlers.ts` | `assertNumberFree` only | the member check inside `mutate`, `allowed` only for appeals | the pre-read order; the domain commands untouched; a refused appeal stays open |
| `apps/mobile/app/(auth)/otp.tsx` | two catches; unmapped code ⇒ "invalid code" | one branch in each, ahead of the ternary | every existing branch and its order |
| `apps/admin/src/modules/field-workers/{derive.ts,i18n-en.ts}` | `number_registered_again` lines | new code, four lines | 403 ⇒ "no access"; the appeal line never says "undo" |

### Errors (routes this row adds or edits)

| Route | Code | Status | When |
|---|---|---|---|
| `POST /api/v1/member/auth/otp/verify` | `auth.number_belongs_to_field_worker` | 403 | no membership, no `active` worker, ≥ 1 `pending_kyc` / `suspended` (AC1) |
| `POST /api/v1/member/auth/signup/create` | `auth.number_belongs_to_field_worker` | 403 | a current worker holds the number inside the transaction (AC3) |
| `POST /api/v1/p/:pariwarId/field-workers` | `field_worker.number_belongs_to_member` | 409 | any membership holds the number (AC4) |
| `POST …/field-workers/:id/undo-ending` | `field_worker.number_belongs_to_member` | 409 | AC5 |
| `POST …/field-workers/ending-appeals/:id/decide` (`allowed`) | `field_worker.number_belongs_to_member` | 409 | AC6 |
| the three officer routes | `field_worker.identity_unreadable` / decrypt-unavailable / KMS | 500 / 503 / 500 (unmapped) | AC7 (F23) |

### Traps (TR)

- **TR1 — never at the request.** A refusal at `otpRequest` is an enumeration oracle (I1). Do not "simplify" by moving the check up.
- **TR2 — the officer's refusals are 409, never 403** (F9). A 403 would show "no access", and `-559`'s words would never appear.
- **TR3 — no second timing sleep.** The verify denial's single sleep (`completeMemberLogin`, "ONE sleep, shared by all three reasons") equalises
  member denials against a full session. This refusal comes after the code is proven and its body already tells the holder; it adds no sleep and no
  second sleep helper.
- **TR4 — an unmapped code shows "That code isn't right"** (F10): the new branch goes in BOTH catches, ahead of the ternary; `auth.member_withdrawn`
  has no mapping today (pre-existing — observed, not planned, KD6).
- **TR5 — `.failure` audit names record 401** (F16): reuse `member_login.failure` / `member_signup.failure` with a `reason`; a new audit type needs the
  union and the status line and the hand-listed test array.
- **TR6 — state from `field_workers`, never from index presence** (I3, R13.3a-6).
- **TR7 — the fence** (F11): `numberHeldByCurrentWorker` lives under `modules/auth/`; the field-worker module's undo / appeal / registration never
  name a login table (they call `@twt/domain`'s member read and the crypto helpers only); the jobs report names `field_workers` only.
- **TR8 — pins to change ON PURPOSE:** registration (h) 2 → 3; the INTERIM leg; the handler-identity mock's export list AND its new member-read mock;
  the `field-worker-errors` table. Pins that must NOT move: verify 1 / 2, district-first, the statement order in `commands-guards.test.ts`.
- **TR9 — the domain cannot call `withCompensatingAudit`** (a test forbids it under `packages/domain/src/field-worker/`) and cannot call a contracts
  helper ([[project_contracts_domain_bundle_boundary]]): the member check is API-side.
- **TR10 — `servicePool` hides a missing grant in dev and CI** (superuser). The new reads inherit Row 26's production gap; say so in the landing line,
  do not claim they work in production.
- **TR11 — two "terminated"** (F15) — the worker copy never uses the member's term.
- **TR12 — the lock's key is a hash of the MEMBER blind index** — computed in all four paths from the same canonical number (verify / create already
  have it; registration and undo / appeal compute it). Never key it on a worker id.
- **TR13 — microcopy scans comments and test ids in admin code and in the mobile files it names**; "receipt", "report", "invoice", "passbook" fail
  there. Hyphens are word boundaries. `snake_case` is safe. The report CLI is in `apps/jobs` (not scanned) — but its NAME
  `field-worker-number-overlap-report` fails the gate if any comment in admin code or in the new mobile screen mentions it: never cite it there.
- **TR14 — the friction check diffs COMMITTED history** — run it after committing; the story edits `apps/mobile`, so a disposition is required even for
  a test-only touch.
- **TR15 — openapi YAML anchors renumber** — compare with anchors resolved.
- **TR16 — a continuation token burnt by a refusal at create** is deliberate (the person redoes the code and is refused at verify, with no create).

### Carried to other owners (KD)

- **KD1 — row `13-1h`** (PAN match) widens the returning-worker link; until then a worker re-registered on a different number is unlinked (C3, PQ2).
- **KD2 — row `13-1e`** (the eight-year removal): a scrubbed worker's number cannot be decrypted; the undo / appeal check fails closed (AC7). It must
  keep treating undo and appeal consistently (13.1f C2).
- **KD3 — a future member "change mobile"** (AR-24) must take `lockNumberRole` and check `numberHeldByCurrentWorker` — observed, not planned.
- **KD4 — row `13-9`** (a worker starts a registration draft for another person) and `13-7` / `13-8` (invite and onboarding): any new path that creates
  a member, or a draft on a number, must call the same check — observed, not planned.
- **KD5 — roster Row 26:** the production service-login grants for the cross-Pariwar reads (a dated line at landing, not a new leg; UNVERIFIED that
  the API's `servicePool` is `twt_service` in production — say so in the line).
- **KD6 — `auth.member_withdrawn` has no mobile mapping** (a withdrawn member sees "invalid code"): pre-existing, observed, not planned.
- **KD7 — the `-555` Q2 A narrow and the two-Pariwar edge** are PQ3 / T2: closing 13.3a KD16 happens when the note is SENT, not when it is written.

### Previous-story and git intelligence

- **Who last touched the files this row edits** (`git log` at `9c5fce17`): `member-auth.handlers.ts` — 13.3a (`91b6ef0f`, the worker branches on verify);
  `otp.tsx` — 13.3a (`9659cb82`, `5eabc487`); `field-worker/handlers.ts` — 13.3a (`14bf5c5c`, the login-index write); `signup.handlers.ts` — Story 10.10 (no 13.3
  row has touched it). Nothing on `origin/main` since `9c5fce17` changes them (re-run at Task 0.1). The 13.3c landing added no code here.
- **13.3a, reusable:** the refusal-screen shape (`field-worker-refused.tsx`); the real-`t()` render legs and the Hindi code-point pins in
  `catalog-registration.test.ts`; the I7 HMAC-count test; the replica-mode `seedWorker` / `seedMember` helpers in `field-worker-sign-in.spec.ts`; the
  Tamagui two-line button fix (D1) and the font-2.0 pass. Its code review's HIGH was an id hashed into the audit chain as typed (upper-case): ids here are
  branded lower-case (`uuidBrand`) and the member blind index is already canonical — key the lock on it as it is, never on a re-cased string.
- **13.3b / 13.3c, process:** three review rounds each; round 2 found MEDIUMs INSIDE round 1's patches — review the patch diff
  ([[feedback_review_the_fix_diff_before_commit]]); say "proven red" only for legs that were actually mutated; an assertion after a savepoint rollback is
  vacuous ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]); `-568` makes a story's TalkBack pass non-blocking; `ci:local` runs once at the
  task and is NOT required again after review (ADR-0047 cl.2 / cl.3 — the exact-tip GitHub `ci.yml` run is the proof).
- **13.1f:** the undo / appeal handlers' two-stage shape (pre-reads without an audit line, then the audited `mutate` that COMMITs) and the rule that a
  refused act leaves an appeal open — this row keeps both.

### Latest technical information

No new dependency, library or version: nothing to research on the web. The lock is Postgres `pg_advisory_xact_lock(hashtext(…))`, the form `lockWorkerLogin`
already uses; the two new reads compare `text = text` on indexed columns (no cast, so the PG 16.16 leakproof-cast index trap does not apply —
[[project_pg1616_leakproof_cast_index_qual]]).

### Testing standards

- vitest; live-DB suites on a FRESH container; the fence lives in `apps/api`'s unit suite — run it after the handler edits
  ([[project_source_fence_lives_in_api_unit_suite]]). Contracts tests sit outside `tsc` ([[project_contracts_tests_outside_tsc]]); DB clock ties —
  compare in SQL ([[project_db_clock_ordering_tests_tie]]); row-lock waiters — the second waiter waits on the first, walk `pg_blocking_pids`
  recursively ([[project_row_lock_waiters_need_recursive_blocking_walk]]); a new copy key needs a real-`t()` leg and a Hindi code-point pin; a
  "proven red" claim only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
- The seeded "both" numbers in `field-worker-sign-in.spec.ts` are made through the replica-mode `seedWorker`, not the route, so the new registration
  check does not touch them.

### Project Structure Notes

- No new package ([[feedback_no_premature_package]]). The lock helper sits in `auth/shared/` (beside `session-guard`, which the field-worker module
  already imports — F25). The member read goes in `@twt/domain` because it has two consumers in two apps (F21).
- No migration: a story that adds one must say why at Task 0.1 (F18).

### References

- `.decision-log.md`: `2026-12-07-559`, `-557`, `-558`, `-560`, `-561`; `2026-12-06-555` Q2 A; `2026-12-09-568`, `-569`, `-570`.
- `_bmad-output/planning-artifacts/epics.md` Story 13.3d; `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-07-13-3a-worker-member-same-number.md`;
  `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`.
- `_bmad-output/implementation-artifacts/13-3a-field-worker-sign-in-and-own-code.md` (KD15, KD16, KD17); `…/13-1f-field-worker-ending-undo-appeal-and-return.md`.
- `docs/launch-gate-inventory/inventory-roster.md` Row 64 (legs (c), (e), (f)), Row 26, Row 53 (a).
- Code (re-locate by function): `member-auth.handlers.ts`, `signup.handlers.ts`, `member-auth.repo.ts`, `field-worker-auth.repo.ts`, `scope-tx.ts`,
  `packages/domain/src/member/` (index), `apps/mobile/components/field-worker/WorkerPariwarSelect.tsx`,
  `field-worker/{handlers,undo-handlers,ending-appeal-handlers,field-worker-crypto,write-support,errors}.ts`, `packages/domain/src/field-worker/{state,crypto}.ts`,
  `packages/domain/src/encryption/{member-fields,field-worker-login,field-classes}.ts`, `apps/mobile/app/(auth)/{otp,field-worker-refused}.tsx`,
  `apps/admin/src/modules/field-workers/{derive,i18n-en,RegisterFieldWorkerPage,WorkerActions,AppealActions}.ts(x)`,
  `apps/jobs/src/field-worker-login-index-backfill*.ts`.

## Dev Agent Record

### Agent Model Used

(create-story v1.0: Claude Sonnet 5.5 — claude-sonnet-5-5) · dev-story v1.9: Claude Opus 5.5 — claude-opus-5-5

### Debug Log References

- Task 0.1 (2026-12-09): `git fetch origin` — `origin/main` still `09f0a0db`; `git log 09f0a0db..origin/main -- packages apps` empty (no sibling code
  since the pin). Every F re-read by FUNCTION in the code before the build; the gate mechanics, the OpenAPI sites, the fence lists and the error
  table were re-located by running them (all green below), not by reading their source line by line.
- The shared `twt-test-pg` (:5433) was BEHIND migration 0234 (`field_worker_visit_plans` missing ⇒ the harness cleanup failed); migrated forward
  with `pnpm db:migrate` (additive). The full live-DB job ran on a FRESH `postgres:16.16-alpine` container (`twt-13-3d-pg`, :5434, 234 migrations).
- Test-only snags fixed in the spec (no code change): `audit_log_entries` orders by `seq` (it has no `created_at`); a local helper named `member`
  shadowed `@twt/domain`'s `member` namespace; error bodies carry a per-request id, so bodies are compared by code + message + key set;
  `vi.spyOn` cannot spy an ESM namespace export, so the AC7 read failure is a FILTERED spy on the service pool's `query`.
- A zsh trap in the mutant runner (an unquoted `$T` holding two spec paths is NOT word-split ⇒ vitest found no file ⇒ a silent "no result");
  the two affected mutants were re-run with the paths passed separately — both RED.

### Completion Notes List

**What was built (AC1–AC14):**
- **The predicate (Task 1.1):** `CURRENT_WORKER_STATES` (frozen `['pending_kyc','active','suspended']`) + `holdsWorkerNumber` in
  `packages/domain/src/field-worker/state.ts`, through the barrel; a test that the three `active`-only predicates are unchanged and that every
  schema state is placed on purpose.
- **The two reads (1.2, 1.3):** `numberHeldByCurrentWorker(servicePool, loginBlindIndex)` in the auth repo (`current_state IN (…)` — the SQL
  twin, pinned against the tuple by seeding each state in two Pariwars); `memberNumberHeld` / `memberNumbersHeld` in NEW
  `packages/domain/src/member/number-held.ts` (any membership, any state, any Pariwar — `-571` Q1 A; batches of 500), ONE predicate for the API
  and the jobs report. I3's other two twins pinned live: the partial unique index's `indexdef` and `findLiveFieldWorkerByMobileIndex` per state.
- **The lock (2.1):** `lockNumberRole(client, memberBlindIndex)` in `apps/api/src/modules/auth/shared/number-role-lock.ts` —
  `pg_advisory_xact_lock(hashtext('number_role:' || $1::text))`; unit-pinned (statement, transaction scope, ≠ `field_worker_login:`).
- **Verify (3.1, AC1):** inside `memberships.length === 0`, after `registrations.length === 0`, ONE read on the service pool (no HMAC, no
  sleep); held ⇒ `member_login.failure` `reason: 'number_belongs_to_field_worker'` + 403 `auth.number_belongs_to_field_worker`, no `details`,
  no continuation; a read failure is the existing `membership_lookup_error` path. The INTERIM comment rewritten.
- **Signup/create (3.2, AC3):** the worker login hash after the mobile binding and BEFORE the jti is consumed (a KMS failure burns no
  continuation); in the scope transaction, the lock then the read; held ⇒ rollback, `member_signup.failure` + the same 403; guard order unchanged.
- **Registration (4.1, AC4):** `memberNumberIndexFor` (crypto header AMENDED: computed, never stored); after `assertDistrictRecorded`, BEFORE the
  seal: member hash → lock → `memberNumberHeld`; held ⇒ QD4 A's ONE `field_worker.member_number_refused` line (locator
  `field_worker_registration`, payload hash over the Pariwar + a constant, no number / hash) via `withCompensatingAudit` on the service pool,
  then 409 `field_worker.number_belongs_to_member`. `FieldWorkerNumberBelongsToMemberError` + its mapper row (the ratified English line, no
  details). HMAC pin 2 → 3 ON PURPOSE; still no KMS call before the district check.
- **Undo / allowed appeal (5.1, AC5–AC7):** NEW `apps/api/src/modules/field-worker/member-number-check.ts` — `memberHoldsNumber` (hash → lock →
  read) and `assertStoredNumberNotAMembers` (sealed read with the district from the worker row / the appeal gate row — F22; decrypt;
  normalise; a non-normalising value ⇒ `identity_unreadable`). Called inside `mutate` before `undoFieldWorkerEnding` and, `allowed` only,
  before `allowFieldWorkerEndingAppeal` (QD5 A — the recorded variance is commented in the file). A refused outcome decrypts nothing.
- **The report (6.1, AC9):** `apps/jobs/src/field-worker-number-overlap-report{,-run,-cli}.ts` + script `field-worker:number-overlap-report`.
  Reads `field_workers` only, `CURRENT_WORKER_STATES` passed as a PARAMETER (no SQL twin to drift); audited decrypt per worker; ONE member-hash
  batch per page (`mobileBlindIndexMany`, one KMS line); `member.memberNumbersHeld`. Prints one JSON line per overlap (ids + state) and one
  summary; exit 0 with or without overlaps, 1 only when it could not run. `parseBackfillArgs` gained a `usage` parameter (default unchanged).
- **Mobile (7.1–7.3, AC10, AC11):** `auth.field_worker_number_line` (the ratified EN / HI, copied PROGRAMMATICALLY from the `-559` entry — no
  Devanagari typed; the Hindi code points derived from the log text) and `auth.field_worker_number_back` (= `refused.back`, pinned equal in both
  languages); NEW `app/(auth)/field-worker-number.tsx` (header-role line, ONE D1 two-line-safe button to `/(auth)/login`, `t()` at render);
  `otp.tsx` branches in BOTH catches (outer: clears the link target, ahead of the invalid-code ternary; inner: after `rejoin_locked`, ahead of
  `signup.error_generic`); the screen named in `microcopy.yaml`. Since `tsc` cannot prove a group route literal, a source pin asserts the target
  file exists and the literal appears exactly twice.
- **Admin (8.1, 8.2):** `BY_CODE` row (`fw.err.mobileBelongsToMember`, field `mobile` — the register page's stale-refusal guard covers it), an
  `act === 'undo'` branch (`fw.err.numberBelongsToMemberUndo` — promises no link, C3), one `appealGuidance` case for both hearers
  (`fw.err.appealNumberBelongsToMember` — AC6's interim words verbatim; never "undo").
- **Contracts (9.1, AC13):** no schema change; OpenAPI descriptions for verify's 403, signup/create's NEW 403 (naming `auth.rejoin_locked` too),
  register's, undo's and decide's 409 lists; regenerated; determinism green (forced, not a cache replay); the anchors-RESOLVED diff is exactly
  those five sites.
- **Friction (7.4):** the `Story 13.3d disposition` block appended — ⛔ a row (a read-only refusal surface, the `rejoin-locked.tsx` category;
  the cost of a second number is the Panel's, accepted in `-559`). `pnpm friction:check` run AFTER the commit (TR14): PASSED — "member-facing surface touched and a new story disposition was recorded (13.3d) — declaration affirmed with no new row".

**Device pass (Task 9.3, 2026-12-09, Pixel_9 AVD — run by a fork; two screenshots re-checked by hand):** a fresh `CI=1 expo prebuild` +
`run:android --no-bundler` (9m27s); the served bundle proven to hold `field-worker-number` before the pass; the API on :3010 behind a throwaway
proxy on :3000, against `twt-test-pg`. (1) VERIFY refusal, Hindi, font 2.0, a `pending_kyc` worker: 403 `auth.number_belongs_to_field_worker`;
the line (dumped, byte-equal to `hi/common.json`) wraps to four lines, nothing clipped; ONE button "लॉग इन पर वापस जाएँ", untruncated; it
returns to the login — PASS. (2) English, font 1.0, a `suspended` worker — PASS. (3) CREATE refusal: the proxy seeded a waiting worker between
verify (200 `signup_continuation`) and create (403) — the same screen, ⛔ the generic signup line — PASS. (4) CONTROL: a stranger reaches the
signup wizard's step 1 — PASS. **TalkBack: NOT RUN** (non-blocking, `-568`; the header role and the button label are built and unit-pinned).
Observed, not this story's: at font 2.0 the LOGIN screen's placeholder "98765 43210" is clipped inside the mobile field. Left behind on the
shared `twt-test-pg`: five seeded workers (each its own throwaway Pariwar) and leg 4's member (committed fixtures, the shared-DB convention).
AVD restored (font 1.0, TalkBack off, emulator shut down).

**Tests and gates (this session):**
- New live-DB specs: `field-worker/number-role.spec.ts` (16 legs) and `field-worker/number-role-race.spec.ts` (6 legs — both interleavings of
  registration × signup, undo × signup, allowed appeal × signup, forced through `pg_locks`); `apps/jobs/tests/field-worker-number-overlap-report-live.test.ts`.
- Unit: `number-role-lock.test.ts`, `number-role-order.test.ts` (I9 per path, comment-stripped, exactly-once needles),
  `holds-worker-number.test.ts`, `field-worker-number-screen.test.ts` (real `t()`, both locales), `otp-field-worker-number-render.test.ts`
  (both catches, rendered), the report's run / args test; edits to the handler-identity mock (+ a refused-registration leg), the error table,
  the derive / register / undo / appeals admin tests, `otp-worker-branches`, `link-target`, `catalog-registration`.
- Unit suites (`env -u DATABASE_URL`): api 1412 · domain 4643 · jobs 1600 · mobile 3448 · admin 2689 · contracts 1944 · i18n 136 — all pass.
  typecheck + lint 38/38. microcopy test + check, i18n check, friction test, governance-boundary check, OpenAPI determinism: green.
- **The live-DB job** (`ci:local`'s `integration-tests` command, `--concurrency=1`, nine packages) on a FRESH `postgres:16.16-alpine` (:5434,
  234 migrations), run TWICE — both attempts recorded, ⛔ "one green run":
  · attempt 1 (no `--continue`): `@twt/domain` RED — 2 legs of `tests/integration/field-worker/log.spec.ts` (13.1c's worker log; a 5 s vitest
    timeout, then the next leg in the same file) — while the device pass loaded the host; the red STOPPED the other eight packages. The file
    alone on the same DB: 4/4.
  · attempt 2 (a re-created fresh container, `--continue`): domain 9570 passed / **1 failed** — `tests/integration/claim/ground-inspection.spec.ts:982`
    (a `reversed:` ordering assertion — the same-`now()` tie class, [[project_db_clock_ordering_tests_tie]]); alone on the same DB: 28/28. Every
    other package GREEN: api 3995 (incl. `number-role.spec.ts`, `number-role-race.spec.ts`, the split sign-in legs, registration / undo-appeal),
    jobs 2478 (incl. the overlap report), events 56, queue 4, niyamavali-engine 144, channels 468, public 826, validity-service 284.
  · Neither domain red is in a file or a code path this story touches (13.3d's domain change is the predicate, the member read and an error
    class — no live-DB domain spec of this story). The cause of each is UNPROVEN beyond "passes alone"; the exact-tip GitHub `ci.yml` run
    (ADR-0047) is the proof owed at landing.
- **Mutants actually run (each RED, each file restored byte for byte):** verify refusal removed; signup check removed; registration check
  removed; undo check removed; appeal check removed; the SQL twin dropping `suspended`; the lock made a no-op (registration × signup legs);
  the lock moved AFTER the other side's read in registration AND signup (registration × signup: the number ended BOTH — a full session AND a
  201); the signup and registration reorders against the I9 order pins; the report scanning ended workers; the outer `otp.tsx` branch dropped;
  its `clearLinkTarget()` dropped; the screen showing the wrong key; the admin undo branch, appeal case and register row each dropped.
- **NOT mutated (say so):** the undo × signup and appeal × signup race legs (they share the lock helper the registration legs proved);
  the AC2 OTP-request shape leg; the AC7 unreadable-identity leg; the I7 undo HMAC / decrypt counts; the `number_role:` vs
  `field_worker_login:` unit pin. AC2 is pinned in the new spec (a stranger, a member, a worker in each of the four states), not by editing
  `member-auth.spec.ts`'s enumeration test.

### File List

- `_bmad-output/implementation-artifacts/13-3d-field-worker-and-member-different-numbers.md` (this file)
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `apps/admin/src/modules/field-workers/derive.ts`
- `apps/admin/src/modules/field-workers/i18n-en.ts`
- `apps/admin/tests/field-worker-appeals.test.tsx`
- `apps/admin/tests/field-worker-derive.test.ts`
- `apps/admin/tests/field-worker-register-page.test.tsx`
- `apps/admin/tests/field-worker-undo.test.tsx`
- `apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts`
- `apps/api/src/modules/auth/member/member-auth.handlers.ts`
- `apps/api/src/modules/auth/member/signup.handlers.ts`
- `apps/api/src/modules/auth/shared/number-role-lock.ts` (new)
- `apps/api/src/modules/field-worker/ending-appeal-handlers.ts`
- `apps/api/src/modules/field-worker/errors.ts`
- `apps/api/src/modules/field-worker/field-worker-crypto.ts`
- `apps/api/src/modules/field-worker/handlers.ts`
- `apps/api/src/modules/field-worker/member-number-check.ts` (new)
- `apps/api/src/modules/field-worker/undo-handlers.ts`
- `apps/api/tests/integration/field-worker-sign-in.spec.ts`
- `apps/api/tests/integration/field-worker/_registration-harness.ts`
- `apps/api/tests/integration/field-worker/number-role-race.spec.ts` (new)
- `apps/api/tests/integration/field-worker/number-role.spec.ts` (new)
- `apps/api/tests/integration/field-worker/registration.spec.ts`
- `apps/api/tests/unit/field-worker-errors.test.ts`
- `apps/api/tests/unit/field-worker-handler-identity.test.ts`
- `apps/api/tests/unit/number-role-lock.test.ts` (new)
- `apps/api/tests/unit/number-role-order.test.ts` (new)
- `apps/jobs/package.json`
- `apps/jobs/src/field-worker-login-index-backfill.ts`
- `apps/jobs/src/field-worker-number-overlap-report.ts` (new)
- `apps/jobs/src/field-worker-number-overlap-report-cli.ts` (new)
- `apps/jobs/src/field-worker-number-overlap-report-run.ts` (new)
- `apps/jobs/tests/field-worker-number-overlap-report-live.test.ts` (new)
- `apps/jobs/tests/field-worker-number-overlap-report-run.test.ts` (new)
- `apps/mobile/app/(auth)/field-worker-number.tsx` (new)
- `apps/mobile/app/(auth)/otp.tsx`
- `apps/mobile/tests/unit/field-worker-number-screen.test.ts` (new)
- `apps/mobile/tests/unit/link-target.test.ts`
- `apps/mobile/tests/unit/otp-field-worker-number-render.test.ts` (new)
- `apps/mobile/tests/unit/otp-worker-branches.test.ts`
- `friction-budget.md`
- `microcopy.yaml`
- `openapi/v1.yaml`
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/domain/src/field-worker/errors.ts`
- `packages/domain/src/field-worker/state.ts`
- `packages/domain/src/member/index.ts`
- `packages/domain/src/member/number-held.ts` (new)
- `packages/domain/tests/field-worker/holds-worker-number.test.ts` (new)
- `packages/i18n/locales/en/common.json`
- `packages/i18n/locales/hi/common.json`
- `packages/i18n/tests/catalog-registration.test.ts`

### Review Findings

**2026-12-09 — bmad-code-review (Blind Hunter + Edge Case Hunter + Acceptance Auditor), one pass, HEAD `5dd23cc1`, baseline `09f0a0db` (= `origin/main` after a fetch).** Blind and Edge saw the CODE slice only (50 files, 3,056 diff lines; `.decision-log.md`, `_bmad-output/` and `docs/` left out); the Auditor saw the FULL diff (57 files, 4,485 lines), this story, `-559` / `-569` / `-570` / `-571`, the AI-6-5 checklist and the worktree. All three read-only, in parallel; the tree was clean at `5dd23cc1` before and after. ⛔ The REVIEW itself ran nothing — every finding below was read from code (the verification of the patches is recorded in the paragraphs after them). Raw output: Blind about 22, Edge 6, Auditor 10 plus 14 AC verdicts ⇒ 12 findings after de-duplication and reading each location (10 patch, 2 defer), 23 dismissed, 0 decision-needed. The layers' own severities were disregarded; every hunter claim was checked against the code before it was rated.

**The Auditor's AC verdicts** (read statically): AC1, AC3, AC4, AC5, AC8, AC10, AC11, AC12, AC13, AC14 MET; AC6 MET as the DECLARED interim (`-571` Q2 is built by row `13-3e`; Row 64 leg (g) fences it from production); AC2, AC7, AC9 MET in code, with thin tests (findings 4, 5) or a wording lag (finding 9). Re-read by the reviewer: the order of operations in signup/create, registration, undo and the allowed appeal (the lock before the other side's read and before any row lock — I9 holds on all four) and the report CLI. NOT re-read by the reviewer: the verify handler (AC1), the byte-check of the ratified lines (AC10), the mobile screen (AC11), OpenAPI (AC13).

**Panel-routing gate (template §0) applied; nothing routed.** One layer flagged [POSSIBLE PANEL-SHAPED] (told lines T2, T4) and one hunter claim was disclosure-shaped (an officer learns that a number belongs to a member of ANOTHER Pariwar). Neither is the Panel's: T4's order (code first, so only the holder of the phone is told) discloses LESS than the alternative, T2 describes 13.3a's sign-in, which this diff does not touch, and `-571` item 5 records T2–T4 "drew no objection". The cross-Pariwar yes / no is the cost `-571` Q1 A accepted, as put: *"the refusal tells an officer — in any Pariwar — that this number belongs or belonged to a member, possibly of another Pariwar (only a yes or no: no name, no Pariwar, no state; each refusal is written to the audit log against the officer)."* Every item below is an implementation, test or record matter.

**Dismissed (23) — recorded so they are not re-found:** (1) unbounded `pg_advisory_xact_lock` wait — the key is per number, so only concurrent acts on the SAME number wait, and every other `hashtext` advisory lock in the repo (`field_worker_login`, `member_joining`, `breach_incident`) has no `lock_timeout` either; (2) the KMS HMAC at `signup.handlers.ts:86` outside a try / catch — same shape as the step-2 `mobileBlindIndex` call above it, before the jti is consumed, and AC7 words it "A KMS failure on the member HMAC (unmapped 500)"; (3) the overlap report loses a failed Pariwar's overlaps, prints only at the end, exits 0 with `unreadable > 0` — a failed scan exits 1 and names the Pariwar, the run is read-only and repeatable, and AC9 orders "exits 0 whether or not it finds overlaps" (the wording lag is finding 9); (4) `drainPool` rejecting — it is a polling loop returning a boolean and cannot reject, and the CLI mirrors the backfill's; (5) the API message carries the registration wording on the undo / appeal routes — ONE code and the ratified English line for three routes is the design (unit-pinned; the console words each surface); (6) the cross-Pariwar yes / no probe and the constant audit payload hash — ratified, quoted above; the row carries the officer's id and time; (7) "the invariant lives only in handlers" — `signup.handlers.ts:204` is the ONLY creating writer of `member_identities` outside tests (grep), TR9 puts the check API-side, and the report is the detector for anything older; (8) same-pool hold-and-wait — the waiter needs its second connection only AFTER the lock, so the cycle exists only where the app and service pools are one pool (the harness; the production wiring was not read); (9) `hashtext` 32-bit collisions — a collision only serialises two unrelated numbers, the repo's standing pattern; (10) a deadlock between the number-role lock and the row locks, brittle text pins, a "tautological" lock test — no path locks a worker or appeal row BEFORE the number lock (registration: district read → lock → seal; undo / appeal pre-reads `getFieldWorker`, `getFieldWorkerEndingAppealGateRow`, `assertNumberFree` are reads; `lockFieldWorkerForLink` and the command's row locks come after), and the lock test pins the key's form, which TR12 asks for; (11) "erasure may scrub the blind index" — `anonymize.ts` overwrites `mobileCiphertext` only; its comment reads "RETAIN mobile_blind_index (AC4)"; (12) race-spec helper hygiene (`race()`, copied helpers) — hygiene only; (13) the `pg_indexes.indexdef` regex — the repo already pins index definitions this way (`archive-guard.spec.ts`, `member-offers-schema.spec.ts`); (14) `hashes[i]!` — `mobileBlindIndexMany` returns an ordered `string[]`, one per input; (15) reusing `parseBackfillArgs` — AC9 orders "the backfill's arguments"; (16) the live test's "writes nothing else" counts two tables — the Panel's "never changed" is the worker and member rows, which it counts, and AC9 allows the audit lines; (17) "Leave the appeal open" has no exit — the declared interim (AC6; Row 64 leg (g)); (18) "Back to sign in" against "Back to login" — the catalog test couples the key to `field_worker_app.refused.back` on purpose; (19) the `otp.tsx` create-branch comment "link target already cleared" — true: `clearLinkTarget()` at line 69 runs before `signupCreate` at line 71; (20) the signup comment "BEFORE any row lock or write" — scoped to the scope transaction's own statements; the jti consume is an earlier committed write on another connection, which AC3 orders; (21) no registration-test row for a withdrawn member in the SAME Pariwar — the predicate reads any `member_identities` row, state-blind (`number-held.ts:23`), and the registration test already covers `withdrawn` (another Pariwar) and `anonymized` (this one); (22) the told lines T2 / T4 as Panel-shaped — see the gate paragraph; (23) `holdsWorkerNumber` has no production caller — it is the pinned oracle for the two SQL twins (`number-role.spec.ts:161-189`).

- [x] [Review][Patch] **MEDIUM** — I7's HMAC / decrypt counts are "pinned on purpose", and two of the five are not pinned. I7 orders registration 2 → 3, signup/create +1 HMAC, and the undo and the allowed appeal +1 HMAC and 1 decrypt each. The new specs spy `computeHmac` for verify (`number-role.spec.ts:269`), registration (`:388`) and the undo (`:509`, with `decryptDek` at `:510`); nothing counts signup/create or the allowed appeal. By reading, the code is right (`signup.handlers.ts:86` adds one hash; the appeal calls the same `assertStoredNumberNotAMembers` as the undo), so this is a missing pin, not a defect — and v1.9's notes already say the I7 counts were not mutated. Fix: add the two legs, then prove each RED by mutation (a second hash; a dropped decrypt). [`apps/api/tests/integration/field-worker/number-role.spec.ts:509`] ⭐ **APPLIED:** two legs added — signup/create makes two keyed hashes in all, the allowed appeal one hash and one decrypt; both pass on the tree. Proven RED by MU1 (signup hashes the login number twice ⇒ the signup leg) and MU2 (the member check hashes twice ⇒ the undo AND the appeal legs). Round 2 added MU13 (the check decrypts twice ⇒ both decrypt counts) and ran MU2 against `registration.spec.ts` as well (its 2→3 pin turned red).
- [x] [Review][Patch] **MEDIUM** — Two I8 legs cannot fail or do not run. (a) `:373` asserts the stored `request_payload_hash` `not.toBe(await memberHash(mobile))`; the stored value is `payloadHash({ pariwar_id, refused: 'member_number' })` (`handlers.ts:231`), a sha256 of a fixed JSON, and `memberHash` is a keyed HMAC — the two can never be equal, so "no hash of the number in the audit row" is unpinned. Fix: assert it EQUALS `payloadHash({ pariwar_id: w.p, refused: 'member_number' })`, so anything that folds the number in goes red. (b) The I7 test at `:505` is titled "a refused undo leaks no number into the log" but runs only a successful undo (`h.logs()` is a string, so the substring check itself is real). Fix: add `expect(h.logs()).not.toContain(mobile)` to the refused-undo leg (about `:433`) and retitle. [`apps/api/tests/integration/field-worker/number-role.spec.ts:373`, `:505`] ⭐ **APPLIED:** (a) `:373` now asserts EQUALITY with `payloadHash({ pariwar_id, refused: 'member_number' })` — RED under MU3 (the number folded into the payload); (b) the refused-undo leg now asserts the number is in neither the Fastify log NOR the console — the handlers log THROUGH `console`, which `h.logs()` never sees, so the original check was blind there — RED under MU4 (the refused path logs the number to the console). ⛔ NOT mutated: the Fastify (`h.logs()`) half. The I7 undo test is retitled.
- [x] [Review][Patch] **MEDIUM** (checklist family 9 — AI-6-5 puts a REAL GAP on the AC ladder, never a note; by consequence it is documentation) — The new cross-Pariwar reads and the held-transaction variance carry a rationale but no DELIBERATE block and no re-examination trigger. `number-held.ts:12-13` (a BYPASSRLS service-pool read across Pariwars; says only that the production grant is Row 26's gap), `numberHeldByCurrentWorker` (`field-worker-auth.repo.ts:57-73`; the file's own DELIBERATE block at line 13 predates this diff and the diff does not extend it), and the undo / appeal decrypt inside the audited `mutate` with the scope transaction held (`member-number-check.ts:11-13`, "A RECORDED VARIANCE … Accepted"). A grep of the added lines for `DELIBERATE` / `re-examin` finds nothing; the precedent is `field-worker-auth.repo.ts:13` and `field-worker-session-guard.ts:118`. Fix: a short DELIBERATE block on each, with its trigger (for example "re-examine when Row 26 settles the service login's posture, or when a second consumer needs more than a yes / no"). [`packages/domain/src/member/number-held.ts:12`] ⭐ **APPLIED (doc only, no behaviour):** a DELIBERATE block with rationale and re-examination triggers on `number-held.ts`; the file's EXISTING DELIBERATE block in `field-worker-auth.repo.ts` extended to `numberHeldByCurrentWorker` (it names its reads, so a parallel block would drift); `member-number-check.ts` names the two departures, and its (2) cites QD5's recorded reason — the first draft overstated it as "cannot move" and was corrected when the patch diff was read.
- [x] [Review][Patch] **LOW** — AC7's and AC1's fail-closed legs are thin. Not tested: the decrypt key unavailable (503); a KMS HMAC failure on the officer routes and on signup; a failing `numberHeldByCurrentWorker` at verify (`membership_lookup_error`), at signup, and at undo / appeal; and the branch where a stored number decrypts but does not normalise (`member-number-check.ts:50` throws `FieldWorkerIdentityUnreadableError('envelope')` — a ciphertext-stage label on a non-ciphertext failure; the act still fails closed, 500). By reading, every one fails closed (errors propagate; signup's `finally` rolls back). Tested today: registration's membership read failing (500, nothing written, control 201) and an undo over a corrupted ciphertext (500 `identity_unreadable`). Fix: add the missing legs, or record them as owed. [`apps/api/src/modules/field-worker/member-number-check.ts:50`] ⭐ **APPLIED (the legs below; the rest OWED):** registration — a KMS hash failure; undo — one leg, four steps (the membership read down, the key service down ⇒ 503, a KMS hash failure, a stored value that opens but is not a number), each step turned red by its own mutant (MU5, MU7, MU6, MU8); allowed appeal — the membership read down (MU5); verify — the worker read failing ⇒ 500 + the `membership_lookup_error` audit (MU9); create — the worker read failing ⇒ 500, nothing created (MU10), and a KMS failure on the login hash BEFORE the jti is spent, the same token then retries (MU11). Round 2 then added the two it had left OWED — the appeal's 503 and KMS-hash faults (MU7, MU6) and a KMS failure on the worker LOGIN hash at VERIFY (MU16) — so nothing is owed. The `'envelope'` label was left; a comment says why.
- [x] [Review][Patch] **LOW** — AC2's "reads no index" is not pinned, and the leg is not where AC2 put it. `number-role.spec.ts:284` compares status 200, the body's key set and `sent` across a stranger, a member and a worker in each state; a silent index read added to `otpRequest` would still pass. (`otpRequest` is not in this diff, so this is a regression guard only; AC2 asked to extend the enumeration-safety test in `member-auth.spec.ts`.) Fix: add an HMAC / DB-read count to the leg, the same for every number. [`apps/api/tests/integration/field-worker/number-role.spec.ts:284`] ⭐ **APPLIED:** the leg now also pins ONE keyed hash and an identical statement list for every number, and that none touches `field_worker_login_index` / `field_workers` / `member_identities`; RED under MU12 (the OTP request reads the worker index). ⛔ Limits: it sees statements issued through `pool.query` on the two pools, not a read through a scope-transaction client, and in round 1 the "identical statements" assertion was not mutated on its own (MU12 reads for every number, so the regex turned red) — round 2 isolated each assertion: MU14 (a second keyed hash) and MU15 (a statement that differs by number but names no index).
- [x] [Review][Patch] **LOW** — The story's opening paragraph still states the half of `-559` (iv) that `-571` Q2 superseded. Lines 57-61: "an allowed appeal cannot restore them; they come back only by a new registration on a different number". `-571` item 2: the appeal is RECORDED AS ALLOWED and the Pariwar Admin may edit the number — row `13-3e` builds it; until then this row refuses the act (AC6, Row 64 leg (g)). The Open governance box, AC6 and the Names table are right; the quote of `-559` (lines 136-138) and PQ2 as put (lines 570-573) are the record as it stood and must stay. Fix: one sentence in that paragraph. [`13-3d-field-worker-and-member-different-numbers.md:57`] ⭐ **APPLIED:** the paragraph now says the rest of `-559` (iv) was superseded by name by `-571` Q2 and what the interim does; the quote of `-559` and PQ2 as put were left untouched.
- [x] [Review][Patch] **LOW** — `sprint-status.yaml` line 1 (ledger `2026-12-09v`) says "all packages green except one unrelated domain leg per attempt". "Unrelated" is an inference: this story's own notes say "cause UNPROVEN beyond 'passes alone'", it edited `packages/domain/src/field-worker/{state,errors}.ts`, and one red is `field-worker/log.spec`. A ledger line is what later sessions read as fact. Fix: "not shown to be related (cause unproven; each green alone)" — as a correcting ledger line or in place (this line is on an unlanded branch); read the live ledger first, the letters collide. [`_bmad-output/implementation-artifacts/sprint-status.yaml:1`] ⭐ **APPLIED:** a new ledger line `2026-12-09w` (and a matching row comment) says the two domain reds are NOT shown to be unrelated, cause unproven. The `2026-12-09v` line was left as written — the ledger is dated, never rewritten.
- [x] [Review][Patch] **LOW** — The font-2.0 defect the device pass observed has no home outside the Debug Log. Story line 782: "at font 2.0 the LOGIN screen's placeholder "98765 43210" is clipped inside the mobile field" — not this story's, but it is not in `deferred-work.md` and Task 9.4 (line 556) does not name it. Fix: name it in 9.4 and append a deferred-work entry at landing (an existing screen's defect). [`13-3d-field-worker-and-member-different-numbers.md:782`] ⭐ **APPLIED:** `deferred-work.md` `13.3d-CR-D3` (with the `login.tsx:75` pointer) and Task 9.4 now names it.
- [x] [Review][Patch] **LOW** — AC9's wording lags the built summary line. AC9 (line 382) says the summary line carries `scanned` and `overlaps`; `field-worker-number-overlap-report-run.ts:108` prints `{ scanned, overlaps, unreadable }`, and exits 0 when workers could not be read (their ids go only to `console.warn`). Keep exit 0 — AC9 orders it and a failed Pariwar scan already exits 1 — but say in AC9 that the summary also carries `unreadable`, so a reader of "0 overlaps" sees how many workers were not checked. [`apps/jobs/src/field-worker-number-overlap-report-run.ts:108`] ⭐ **APPLIED:** AC9 now names `unreadable` in the summary line and "a Pariwar whose scan failed" among the non-zero exits — the CLI already did both, so the AC lagged on two points, not one. Exit 0 with unreadable workers kept, as AC9 orders.
- [x] [Review][Patch] **LOW** — Four comment / format nits. (a) `state.ts:278` lists "the jobs number-overlap check (`apps/jobs`)" as an SQL twin; the report binds `CURRENT_WORKER_STATES` as a parameter (its header: "no SQL twin to drift"). (b) `holds-worker-number.test.ts:3` cites `apps/api/tests/integration/field-worker-number-role.spec.ts`, which does not exist; the file is `…/field-worker/number-role.spec.ts`. (c) `number-role.spec.ts:313` is indented 8 spaces among 6-space neighbours (hand-formatted repo). (d) `i18n-en.ts:203-204`: the two new author lines use a straight apostrophe inside double quotes where the file's neighbours use `’` (`This worker’s ending …`). [`packages/domain/src/field-worker/state.ts:278`] ⭐ **APPLIED:** (a) `state.ts` no longer lists the jobs report as an SQL twin and says it binds the constant; (b) the path in `holds-worker-number.test.ts`; (c) the indentation at `number-role.spec.ts`; (d) the two admin lines use `’` and single quotes (the admin tests compare through `t(key)`, so nothing pinned the old apostrophe).
- [x] [Review][Defer] **13.3d-CR-D1 — the new cross-Pariwar reads on `member_identities` join Row 26's open list.** [`packages/domain/src/member/number-held.ts:22`] — deferred, pre-existing: Row 26's 13.3a line records that `twt_service` holds no grant on `member_identities` / `members` ("The member path has the same gap … Row 26 closes it"), and a login with the grants but without BYPASSRLS reads NOTHING, silently. Until Row 26 closes, the three officer routes fail closed (500) in production; the API has no `canReadAcrossPariwars` guard of its own (the report CLI has — `smsDelivery.canReadAcrossPariwars`), so a mis-set login would answer "no" silently on those routes, though every member sign-in would break at the same moment. Task 9.4 owes the Row 26 dated line at landing, and names this read.
- [x] [Review][Defer] **13.3d-CR-D2 — a worker with no `field_worker_login_index` row is invisible to the joining check.** [`apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts:57`] — deferred, recorded as F24 (line 259) and Row 64 leg (c): a worker registered before 13.3a is seen only once the login-index backfill has run; until then their number passes verify and signup/create. A go-live prerequisite, not a code defect; Task 9.4 names "Row 64 (c)'s backfill step … as what the verify refusal depends on".

**Patches applied 2026-12-09 (BigDev: option 1 — apply every patch); UNCOMMITTED on this branch.** What ran, on the tree as it stood after round 1's patches (a later comment edit and round 2's changes followed — see Round 2 below): the live-DB `number-role.spec.ts` 24/24 (was 16) with `number-role-race.spec.ts` 6/6 and `registration.spec.ts` 11/11, on a FRESH `postgres:16.16-alpine` (own container, :5434, 234 migrations, `DATABASE_URL` set explicitly — never the shell's :5432); 12 mutants MU1–MU12 after an unmutated baseline of 24/24, each RED on the legs named above and each file restored byte for byte (md5 before = after); typecheck + lint for `@twt/api`, `@twt/domain`, `@twt/admin` (36/36 tasks); the microcopy and friction gates; the API unit pins (83), the domain unit (5) and the admin suites that render the two changed lines (157). ⛔ NOT re-run: the full nine-package live-DB job, the full unit suites, mobile, `ci:local`; the exact-tip GitHub `ci.yml` run is the proof owed at landing (ADR-0047). ⛔ The patch diff was read by the reviewer (one overstated comment was found and corrected); it has NOT had an independent second review. The story `Status` and the sprint row stay `review`: this repo moves a row to `done` at landing, and Task 9.4 is open.

**Round 2 — the three layers over the PATCH diff (2026-12-09; 472 code lines, 602 with the records; uncommitted over HEAD `5dd23cc1`).** Blind and Edge saw the code only; the Auditor saw the full patch, this story, the mutation script and log, and the decisions; all read-only, the tree unchanged while they ran. Raw: Blind about 21, Edge 12, Auditor 7 findings plus a verdict on each round-1 finding (eight FIXED, two PARTLY — the fail-closed legs and the ledger line; none NOT FIXED) ⇒ 7 patch, 18 dismissed, 0 decision-needed. The Panel gate raised nothing: the new comments restate the cost `-571` Q1 A already accepted.

- [x] [Review][Patch] **MEDIUM** — "Verified on the final tree" was not true: the `member-number-check.ts` comment correction came AFTER the final live-DB run, typecheck and lint (the Auditor read it from file times; I checked the order). Comment-only, but the claim was literal. ⭐ **APPLIED:** everything was re-run once on a tree with no source edit pending (the checksums of the files the mutation runner touches are identical before and after it), and the records below say what ran and when. [`13-3d-field-worker-and-member-different-numbers.md` Review Findings]
- [x] [Review][Patch] **MEDIUM** (checklist family 9, same ladder as an AC violation) — The sweep missed two spots: the jobs overlap report (a BYPASSRLS scan that decrypts EVERY current worker's number) had no DELIBERATE block, and the appeal HEARER's decrypt (a Pariwar-level grant causing a decrypt of a number it never sees, district from the worker's own row — F22) was prose only; two triggers were loose ("a second consumer needs more than a yes / no" while the header already names two; "the backfill has not run" is a state, not an event). ⭐ **APPLIED (doc only):** a DELIBERATE block on `field-worker-number-overlap-report.ts`; item (3) in `member-number-check.ts`; the two triggers reworded (any consumer; "BEFORE GO-LIVE confirm the backfill has run"). [`apps/jobs/src/field-worker-number-overlap-report.ts:19`]
- [x] [Review][Patch] **LOW** — Three round-1 assertions had no mutant of their own, and the MU2 label said "(+ registration)" while the runner ran only `number-role.spec.ts`: the AC2 hash count, the two decrypt counts, and the AC2 identical-statements assertion. ⭐ **APPLIED:** MU13 (the check decrypts twice ⇒ both decrypt counts RED: `expected "decryptDek" to be called 1 times, but got 2`), MU14 (the OTP request makes a second keyed hash ⇒ `expected [ 2 ] to deeply equal [ 1 ]`), MU15 (a statement that differs by number but names no index ⇒ `expected 5 to be 1`, the statements assertion alone), and MU2 now also runs `registration.spec.ts` (its pin: `expected "computeHmac" to be called 3 times, but got 4`). The runner now prints the FIRST failing assertion of every red leg, so which step of a combined leg went red is read from the log, not inferred (MU5 → "membership read down", MU7 → "key service down", MU6 → "kms hash down", MU8 → "not a number"). [`scratchpad/mutate_13_3d.py`, not in the repo]
- [x] [Review][Patch] **LOW** — The fail-closed legs round 1 left "OWED" had no tracked owner. ⭐ **APPLIED:** built instead — the allowed appeal with the key service down (503) and a KMS hash failure (500), the appeal staying open, a control ⇒ 200 (red under MU7 and MU6); and a KMS failure on the worker LOGIN hash at VERIFY ⇒ 500 + `membership_lookup_error`, no continuation, a control (red under MU16). Nothing is owed. [`apps/api/tests/integration/field-worker/number-role.spec.ts`]
- [x] [Review][Patch] **LOW** — The `'envelope'` comment (and the step-(4) comment) named a cause the code cannot reach: a tampered or malformed envelope fails EARLIER, in the decrypt helper (`'authentication'` / `'envelope'` at parse time); only a validly sealed value that is not a number reaches that line. ⭐ **APPLIED:** both comments say so; the label stays (the stage union has no better one). [`apps/api/src/modules/field-worker/member-number-check.ts:56`]
- [x] [Review][Patch] **LOW** — Record wording: v1.11 and ledger `2026-12-09w` said "no behaviour change in any source file", but two admin strings changed their rendered text (`'` → `’`); and the v1.9 Change Log line still says "ONE unrelated domain leg … cause unproven" (self-contradictory). ⭐ **APPLIED:** both corrected in v1.12 and ledger `2026-12-09x`; the v1.9 line is left as written and WITHDRAWN there (the two domain reds are not shown to be related or unrelated).
- [x] [Review][Patch] **LOW** — Test hygiene the hunters raised that was real. (a) the refused-undo console capture had no `try/finally` and was restored before the state reads, so a late log line could escape it, and it rendered a nested Error or a cycle as `{}` / `[object Object]`; (b) `failNthHmac` could not say whether its fault was reached; (c) the AC2 leg did not assert its statement list was non-empty and its title said "SAME keyed hashes" though it pins the COUNT; (d) the create-read-failure leg claimed "the continuation is spent" without asserting it; (e) the step-(4) tampered ciphertext was restored outside a `finally`; (f) a comment and an I7 title were loose. ⭐ **APPLIED:** the capture is armed through the state reads, restored in `finally`, renders Errors and cuts cycles, and spies `debug` too; `failNthHmac` has `fired()`, asserted at every call site; AC2 asserts a non-empty list and says "the same NUMBER of keyed hashes"; the spent token is replayed (409 `signup_continuation_consumed`); the restore is in a `finally`; the comment and title fixed. ⛔ NOT independently mutated: `fired()`, the replay, the non-empty guard, the capture's new rendering. `fired()` proves AN nth hash failed, not WHICH hash — the order (member hash first in registration and verify, the login hash second in create) is read from the handlers, which the Auditor also did. [`apps/api/tests/integration/field-worker/number-role.spec.ts`]

**Round 2 dismissed (18):** (1) "`h.logs()` may be an array, so `not.toContain` cannot fail" — it returns a string (`logs: () => string`); (2) "the console capture can be empty, so it is vacuous" — the refused path writes nothing to the console today, so an is-non-empty assertion would be wrong; MU4 (a logged number) turns it red; (3) spies created before the `try` — `vi.spyOn` on an existing method does not throw; (4) `setCiphertext` has no `ROLLBACK` / does not check one row changed — it copies the existing AC7 leg, and a missed update makes `attempt` fail loudly (it expects 500, the undo would succeed); the restore half was applied above; (5) the new failure legs assert only 500 — each has a positive control that succeeds once the fault is removed, and the read-injection legs count `failed() === 1`; (6) 503 for a decrypt outage against a bare 500 for a KMS hash failure — AC7 words exactly that; (7) `failServicePoolRead` cannot tell the service pool from the app pool — the harness runs them as one (Row 26: the tests run as a privileged role, so CI cannot show a grant gap); (8) the SQL-prefix match is brittle — the read legs assert it fired; (9) `mockRejectedValueOnce` not shown consumed, residue between steps — the 503 itself proves it fired and the closing control passes; (10) "ONE more than before" titles against absolute counts — the titles also say "in all", and the absolute count is what I7 pins; (11) the hash assertion rebuilds the payload with the production helper — MU3 turns it red when the number is folded in; (12) the DELIBERATE (2) trigger has no instrument — a trigger needs no tooling; (13) the F24 hole is unexercised by a test — it is a recorded go-live prerequisite (`13.3d-CR-D2`) and a test would pin the hole as expected; (14) the `state.ts` deletion needs a jobs test that the report binds the constant — it does, as a parameter (verified in round 1 and again by the Auditor); (15) the admin apostrophes have no pin — nothing else in the repo carries the text and the admin tests compare through `t(key)`; (16) background work could flake the AC2 profile — the harness runs no in-process sweepers; (17) the member count under the shared signup Pariwar could flake — the id is random per spec file and the file's tests run in sequence; (18) the random stranger / member numbers could collide — a 10-digit space against a handful of rows.

**Round 2 verification (BigDev: option 1, re-run the review over the patch diff) — on a tree with NO source edit pending after it started**, UNCOMMITTED: live DB on a FRESH `postgres:16.16-alpine` (own container, :5434, 234 migrations, explicit `DATABASE_URL`): `number-role.spec.ts` 26/26 (16 original + 8 + 2), `number-role-race.spec.ts` 6/6, `registration.spec.ts` 11/11, the jobs report live test 2/2; 16 mutants MU1–MU16 after a 26/26 baseline, each RED on the legs named above, every touched file restored byte for byte (checksums before = after); typecheck + lint for `@twt/api`, `@twt/domain`, `@twt/admin`, `@twt/jobs` 36/36 tasks; microcopy and friction gates; API unit pins 83, domain unit 5, admin suites 157, jobs report unit 10. ⛔ NOT re-run: the full nine-package live-DB job, the full unit suites, mobile, `ci:local` — the exact-tip GitHub `ci.yml` run is owed at landing (ADR-0047). ⛔ The round-2 patches have had NO third review.

### Change Log

- **v1.0 (2026-12-09)** — CREATED by `bmad-create-story 13.3d` on `story/13-3d-field-worker-and-member-different-numbers` (own worktree, cut with
  `--no-track` from `origin/main` `9c5fce17`, fast-forwarded to `09f0a0db` — records only). Row `13-3d` backlog → ready-for-dev. Three fresh read-only research passes; the load-bearing claims
  re-checked by hand. Open at Task 0.2: QD1–QD5 (QD6 stated). Panel note planned (PQ1 + T1–T7), not yet written and not sent. No code, no migration, no
  commit of this file yet.
- **v1.1 (2026-12-09)** — Task 0.2 DONE: BigDev answered QD1–QD5 in one dialog, each the recommended option (verbatim in the Build decisions heading and
  Task 0.2). QD1 goes to the Panel as PQ1 (the build default A ships meanwhile). Status stays ready-for-dev. Next: Task 0.3, the author-commit
  `>= 2026-12-09-569`, committed ALONE on this branch before any code (needs BigDev's word to commit); then Task 0.4, the Panel note (NOT sent).
- **v1.2 (2026-12-09)** — Task 0.3 DONE: BigDev said "yes"; decision `2026-12-09-569` committed ALONE as `726ca535` on this branch (the log only). Status
  stays ready-for-dev. Next: Task 0.4, the Panel note (PQ1 + T1–T7), written and NOT sent, the Hindi lines drafted for BigDev to read first; Task 0.5, the
  `epics.md` and `deferred-work.md` lines. The story, `sprint-status.yaml` and `epics.md` are uncommitted.
- **v1.3 (2026-12-09)** — VALIDATED (`bmad-create-story validate 13.3d`) at `726ca535`: three fresh read-only verifiers, each HIGH / MEDIUM re-read by
  hand. BigDev: *"Ask Panel, keep A"*, *"Go-live waits on PQ1"*, *"Non-blocking confirms"*, *"All"*. Author-commit `2026-12-09-570` DRAFTED (uncommitted;
  Task 0.3b commits it alone): I9 / AC12 — the lock before the other side's read and every row lock / write (⛔ "first after BEGIN", which cannot be
  built); Row 64 leg (f) — go-live waits on PQ1 (`-569` item 2's "nothing is live" was false); QD2 → PQ2; T1 / T5 → PQ3 / PQ4 confirms; T7 struck.
  Also: the member read moves to `@twt/domain` (`apps/jobs` cannot import the API); the appeal's sealed read takes the district from the worker row;
  AC7's statuses (500 unreadable / 503 / 500 KMS); the per-catch `otp.tsx` order pins and the link-target clear; the lock-removed mutant; AC5's
  positive control; the handler-identity test's member mock; the crypto header amendment; signup/create's OpenAPI 403; the report's arguments and
  table; the D1 button source; the back-key equality pin; admin key names and the `act === 'undo'` branch; `--filter @twt/contracts test`; Row 26
  only (⛔ Row 49 (f)); F21–F25; the build decisions cut to a table; an "Open governance" box. Task 0.5 is half done (the epics CREATED line exists,
  stale). Status stays ready-for-dev.
- **v1.4 (2026-12-09)** — Task 0.3b DONE: BigDev *"yes, commit -570 alone"*; `2026-12-09-570` committed ALONE as `681616a4`. Next: Task 0.6 (the Row 64
  leg (f) dated line), Task 0.4 (the note: PQ1–PQ4 + T2–T4, NOT sent), Task 0.5. (The v1.0 "Agent Model Used" line is right: `726ca535` carries a
  Sonnet 5.5 co-author line; BigDev confirmed: *"sonet 5.5 created"*.)
- **v1.5 (2026-12-09)** — Task 0.4 DONE: the Panel note WRITTEN (`trustee-panel-routing-note-2026-12-09-13-3d-worker-member-number-reach.md`), ⛔ SENT —
  Q1–Q4 + T2–T4; our reading on Q2 is B (recorded as allowed, not restored), with A built meanwhile. Next: BigDev reads it; Task 0.6 (Row 64 leg
  (f)); Task 0.5.
- **v1.6 (2026-12-09)** — the note SENT (BigDev: *"note sent"*); ⏳ awaiting the ruling on Q1–Q4. `deferred-work.md` 13.3a-KD16: a dated line — (b) / (c)
  Closed by the note as sent (T2 / T3); (a) routed as Q3, NOT closed (Task 0.5's deferred-work half done). Still owed: Task 0.6 (Row 64 leg (f)),
  the `epics.md` dated line, a records commit (the note was uncommitted at the send).
- **v1.7 (2026-12-09)** — RULED: `2026-12-09-571` (Trustee-ratified, DR + KB) drafted from the relay — Q1 A, Q3 A, Q4 A (matches); Q2 ⛔ as put: the
  appeal is recorded as allowed and the Pariwar Admin may edit the worker's number (BigDev: same record, back on save; one key, PA only; a new row
  that gates go-live). This row's build is UNCHANGED except AC6's hearer line (the interim promises no remedy; one key for both hearers). New row
  `13-3e-field-worker-number-change-after-allowed-appeal` (backlog) + epics stub; Row 64 leg (f) added and MET, leg (g) added; deferred-work
  KD16 closed in full, 13.3d-PQ5 (the undo question, BigDev's suggestion: a Super Admin undoes with a new number) owed to `13-3e`'s note. Tasks 0.5,
  0.6 done; 0.7 (commit `-571` alone, then the records) owed.
- **v1.8 (2026-12-09)** — Task 0.7 DONE: `-571` committed ALONE as `b10f46d2`; this file and the other records committed together in the next commit
  (records only). Task 0 is complete; the row is ready for `bmad-dev-story` (Task 0.1's re-checks run at the dev start). Next decision `>= -572`.
- **v1.9 (2026-12-09)** — BUILT (`bmad-dev-story 13.3d`, Claude Opus 5.5) in the row's own worktree; row ready-for-dev → in-progress → review.
  Tasks 0.1–9.3 done: the predicate and the two reads; the number-role lock in all four paths (I9 pinned per path; both interleavings forced
  for three pairs); verify and signup/create refuse a current worker's number (403); registration, undo and allowed appeal refuse a member's
  number (409, QD4 A's audit line on registration); the read-only overlap report in `apps/jobs`; the joining-refusal screen and both `otp.tsx`
  catches; the admin lines; the OpenAPI descriptions. Gates green; unit suites green; the live-DB job ran twice on a fresh container — every
  package green except ONE unrelated domain leg per attempt, each green alone (recorded, cause unproven); device pass 4/4 legs (TalkBack not
  run, `-568`). No migration, no flag, no key, no event type; capability bar 8; catalog 68. Task 9.4 (the roster / epics / deferred-work
  records) is AT LANDING, by its own words — open. `:5433` was migrated forward to 0234 (it was behind).
- **v1.10 (2026-12-09)** — CODE REVIEW round 1 (`bmad-code-review 13.3d`, HEAD `5dd23cc1`, baseline `09f0a0db`): three read-only layers; findings written to
  "Review Findings" above — 0 decision-needed, 10 patch (3 MEDIUM, 7 LOW), 2 defer, 23 dismissed. ⛔ NOTHING applied, nothing run or mutated; the code is
  untouched. Row stays `review`. Task 9.4 is still open (at landing).
- **v1.11 (2026-12-09)** — the ten code-review patches APPLIED (BigDev: *"1"* = apply every patch), UNCOMMITTED: eight new live-DB legs plus a strengthened AC2 leg and two
  strengthened I8 assertions (24 legs, was 16), DELIBERATE blocks, and the record lags fixed; 12 mutants each RED on its legs; no behaviour change in any source file. Row stays
  `review`; Task 9.4 still open (at landing). The patch diff has had no independent second review.
- **v1.12 (2026-12-09)** — CODE REVIEW round 2 over the patch diff (BigDev: *"1"* = re-run the review), UNCOMMITTED: 7 patch (2 MEDIUM, 5 LOW), 18 dismissed, 0 decision-needed; all 7 APPLIED
  (two more live-DB legs, four more mutants, two DELIBERATE blocks, comment and record fixes; the only source text that changed rendering is the two admin lines, `'` → `’`). CORRECTS
  v1.11 and ledger `2026-12-09w`: "no behaviour change in any source file" → true of behaviour, not of those two strings; "verified on the final tree" → re-run after this round's edits (see
  Review Findings, Round 2). WITHDRAWS v1.9's "ONE unrelated domain leg per attempt": the two domain reds are not shown to be related or unrelated, cause unproven. Row stays `review`;
  Task 9.4 still open (at landing). The round-2 patches have had no third review.
- **v1.13 (2026-12-09)** — LANDED on `main` by fast-forward (BigDev: *"land it"*): PR #385, `09f0a0db..812c0987`, 6 commits, `scripts/land.sh 385`, SHAs unchanged, after a dry run that passed every blocking check
  (one ADVISORY: `main`'s previous run, 48267325538 at `5fe78fbc`, was red on one job — `integration-tests (RLS + multi-tenant + events_log)` — on a records-only commit with
  the same code as the green `54909b9a`; the same job passed on this landing's run; the cause of that red is UNPROVEN). `ci.yml` on the PR tip, run 48318548716: 42/42; `main`'s own run for the push, 48327694530: success, 42/42 on attempt 1. Task 9.4 DONE (above); Status `done`; row
  review → done. The round-2 patches landed with the PR's green CI and have still had no third review. Open: `13.3d-CR-D1` .. `-D3`, `13.3d-KD1` .. `-KD4`, `-KD6`, `13.3d-PQ5`
  (row `13-3e`'s note). Go-live still waits on Row 64 (c), (g) and Row 26; this landing is not go-live.
