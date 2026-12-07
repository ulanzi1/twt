---
baseline_commit: d113a879
---

<!--
PINNED: `d113a879` = `origin/main` (2026-12-07, after `git fetch origin`; the 13.3b ruling records, `2026-12-07-556`). The story lives on
branch `story/13-3a-field-worker-sign-in-and-own-code` in its OWN worktree (`.claude/worktrees/13-3a-field-worker-sign-in`), cut with
`--no-track` from `origin/main`. Re-checked against the code at `d87bb6a6` by the validation pass (v1.2): no file under `apps/` or
`packages/` changed since the pin.

SOURCE. This row is built from the PARENT RECORD, Story 13.3 v1.8
(`_bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md`) — its found facts
G1–G25, build decisions QE1–QE16 (answered, `2026-12-06-554`), invariants I1–I11, ACs AC1–AC15 and Tasks 1–10, cut to this row by the
split table in its QE1. The parent is the record of WHY; this file is the record of WHAT 13-3a builds. Where they differ, THIS file wins
for 13-3a and says so by name (section "Corrections to the parent"). Later decisions change the parent's design for this row:
`2026-12-07-557` (the login index is written at REGISTRATION), `2026-12-07-558` (ONE login for members and workers), `2026-12-07-559`
(the Panel: a field worker may be a member only on a different number while a worker — its checks are row `13-3d`'s), `2026-12-07-560`
(no role choice, no Home switch) and `2026-12-07-561` (any membership counts; a member sign-out entry).

PROVENANCE OF THE FACTS BELOW. v1.0: three fresh read-only verifiers at `d113a879` (server auth; field-worker / RBAC / crypto; the mobile
client); the governance record read by hand. v1.2: `bmad-create-story validate 13.3a` — four fresh read-only verifiers at `d87bb6a6`
(server + DB + crypto + RBAC; the mobile client; governance; adversarial + the footgun catalogue), each critical and most high findings
re-checked by hand. Facts marked [H] were re-read by hand; [V] come from a verifier's verbatim report. Treat every `apps/` / `packages/`
claim as perishable: re-locate by FUNCTION, never by line, at Task 0.1.

STATUS: ready-for-dev (v1.7) — QA1 ANSWERED (`-557`, `f6959f57`); the one login ANSWERED (`-558`, `8071671b`); NO role choice / switch (`-560`, `71f91a68`); any membership counts + a member sign-out entry (`-561`, `10188d2c`). Open: Task 0.1 (the dev's
own preflight re-check). Task 0.4's Panel note is RULED (`-559`, Trustee-ratified, option A) — built by a NEW row `13-3d`, not here.

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS ("No …", "Do NOT …", "is NOT …"). (`⛔` appears
only inside quotations of rulings and code comments that use it, where it means NOT.)

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first files.
Cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints.

LETTERS: F = facts re-verified for this row · QA = this row's questions for BigDev · I = invariants · TR = traps · KD = carried to other
owners. The I / TR / KD numbers deliberately KEEP the parent's numbering where an item is carried (so gaps — no I10, TR2–TR5 partly — are
intended, and TR37 sits before TR36 by creation order); this file's I1 is NOT the parent's I1. The parent's labels are cited as
"parent G4", "parent QE15", etc.

NUMBERS — read 2026-12-07 across every ref (after `git fetch origin`) and every worktree (main, the 13-3 parent worktree, this one). Each is
a FLOOR; a number belongs to the first COMMIT on any branch.
- Decisions: `-557`, `-558`, `-560`, `-561` (author-commits) and `-559` (Trustee-ratified) are this row's (committed). The next free id is
  **`-562`** — re-grep every ref first.
- Migrations: newest is `0230_marketplace-module-archive-sweep`; journal `packages/domain/migrations/meta/_journal.json` has 230 entries,
  last `idx 230`, `when 1797999600000`; no ref or worktree holds `0231*` / `0232*` ⇒ this row takes **`0231`** (the `identity_type` value
  ALONE) and **`0232`** (the three tables), journal `when` values strictly greater than `1797999600000` (the house step is +60000).
  `13-3b` / `13-3c` take the next free numbers at their own create-story (`-554` consequence 4). Snapshots stop at 0020 — none is written.
- Permission catalog: `PERMISSION_CATALOG_VERSION = 67` (`packages/domain/src/rbac/permissions.ts`), 99 keys ⇒ **68**, 102 keys.
- Roster: highest row is 64 ⇒ this row mints NO row.
- Ledger: ⚠ this branch used `2026-12-07e` (creation) and `2026-12-07f` (QA1); the 13-3 parent branch's local, unpushed `48c0b9a2` ALSO
  used `2026-12-07e` (one minute earlier). This branch has since used `07g` … `07l` (v1.6 = `07l`). Whichever branch lands second
  RE-LETTERS its colliding entries at rebase (the rebase-separator memory); later entries >= `2026-12-07m`.
-->

# Story 13.3a: A Field Worker Signs In on Their Own Phone and Sees Their Own Code `[SURFACE]`

Status: review

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

Today a field worker has no account, no login and no screen. This row gives an `active` worker exactly three things: **a principal**
(a `users` row of a new kind, linked to their registration, holding one `self` grant), **a way in** — the SAME login as a member
(`-558`): they type their number on the member login, get the same one-time code, and the server decides at verify which home to open
(a number that has any membership, in any state, always takes the member path — `-560`, `-561`) — and **one screen** (their district, their 6-digit code with
Share, viewable offline). The decisions are `-554` (the parent's), `-555` (the Panel: the neutral refusal line, the three keys), `-557`
(the login index is written at REGISTRATION), `-558` (one login), `-559` (the Panel: a field worker may be a member only on a different
number while a worker) `-560` (no role choice, no switch) and `-561` (any membership counts; every member gets a plain "Sign out" entry on Home). A number with no membership and no `active` worker registration goes to member
signup EXACTLY as today in THIS row; the refusal of a current worker's number at joining (`-559`) is row `13-3d`'s, NOT built here. **What this row does NOT do:** show anything about any other person (`13-3b`), visit
plans (`13-3c`), money, push, or the full-number reveal.

## ⭐ Names at a glance

| Thing | Name |
|---|---|
| Principal | a `users` row with `identity_type = 'field_worker'` SET EXPLICITLY (the column DEFAULTs to `'admin'` — TR24) + `field_worker_logins (field_worker_id PK, user_id UNIQUE, pariwar_id)` + `role_grants (pariwar_id, user_id, role='field_worker', scope_dimension='self', scope_value=<field_worker_id>)` — all three in ONE transaction at the worker's first successful sign-in, under a per-worker advisory lock (TR28) |
| Login index | NEW table `field_worker_login_index (blind_index, field_worker_id, pariwar_id)` — PK `(field_worker_id)`, a NON-unique index on `blind_index` (one number may be live in two Pariwars and may sit on an ended row plus a new one — F13); NEW field class `FIELD_WORKER_LOGIN_FIELD_CLASS = 'field_worker_login'`; NEW fixed namespace sentinel `FIELD_WORKER_LOGIN_NAMESPACE` (distinct from `…0000` / `…0001`); written at REGISTRATION (`-557`) |
| The login | the EXISTING member login screen, the EXISTING `POST /api/v1/member/auth/otp/request` (unchanged), the EXISTING `POST /api/v1/member/auth/otp/verify` EXTENDED with two new response kinds (`-558`, `-560`) — the member auth ROUTES file is not edited |
| New verify kinds | `field_worker_session` (a worker full session) · `field_worker_pariwar_select` (more than one `active` registration) — ONLY for a number with NO membership (`-560`) |
| Select step (NEW route) | `POST /api/v1/field-worker/auth/otp/select-pariwar` (token `typ: 'field_worker_pariwar_select'`) — a single-use `jti` in the EXISTING `member_pariwar_selects` (its only reader is the member auth repo — F4) |
| Refresh / logout (NEW routes) | `POST /api/v1/field-worker/auth/token/refresh` · `POST /api/v1/field-worker/auth/logout`; NEW table `field_worker_refresh_tokens` (the `member_refresh_tokens` shape: opaque 32 bytes, SHA-256 hex, rotate, reuse ⇒ revoke the (user, device) chain) |
| Token | bearer JWT signed by the member key (`registerMemberJwt`, ES256), NEW `typ: 'field_worker_access'`, claims `sub` = user id, `field_worker_id`, `pariwar_id`, `device_id`; NO `aud` (none exists anywhere — F2) |
| Home route (NEW) | `GET /api/v1/field-worker/me` — NO `/p/:pariwarId/` prefix |
| Guard (NEW) | `requireFieldWorkerSession`, tagged `FIELD_WORKER_SESSION_GUARD` (`apps/api/src/modules/auth/shared/field-worker-session-guard.ts`, beside the member guard) |
| Keys (NEW, CONFIRMED `-555` Q3 A) | `field_worker.self_read`, `field_worker.self_read_members`, `field_worker.self_plan` — the role holds all three from this row; ONLY `self_read` has a route here |
| Domain | `mayUseWorkerApp(state)` in `packages/domain/src/field-worker/state.ts` (`mayPlanVisits` is `13-3c`'s); `fieldWorkerLoginIndex(e164, enc)` + `fieldWorkerLoginIndexMany(e164s, enc, audit)` (fixed namespace INSIDE both); the index writer `fieldWorker.insertLoginIndex(client, …)` |
| Server modules | `apps/api/src/modules/auth/field-worker/` (the worker's auth service + repo: sign-in completion, the select step, refresh, logout — the identity queries, `-558` item 5) · `apps/api/src/modules/field-worker-self/` (`/me` only) |
| Contracts | the member verify union in `packages/contracts/src/members/auth.ts` (two new variants); NEW `packages/contracts/src/field-workers/self.ts` (worker select, refresh, logout, `/me`); OpenAPI registered in `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml` re-emitted and committed |
| Client | `createFieldWorkerClient` in `packages/api-client/src/index.ts` (the `createMemberClaimClient` pattern) + `apps/mobile/lib/field-worker-api.ts` |
| Mobile | `(auth)/otp.tsx` EXTENDED (the worker's Pariwar choice renders INLINE — `components/field-worker/WorkerPariwarSelect.tsx`); `(auth)/field-worker-refused.tsx`; `(field-worker)/_layout.tsx` + `(field-worker)/field-worker/index.tsx` (URL `/field-worker`); NO member Home edit; `lib/worker-session.ts`, `lib/worker-session-context.tsx`, `lib/field-worker-snapshot.ts`, `lib/field-worker-share.ts`, `lib/field-worker-i18n.ts`, `lib/touch-targets.ts` |
| Copy | NEW namespace `packages/i18n/locales/{hi,en}/field_worker_app.json` (the components and worker screens); NO new key in `common.json` and NO edit to `login.tsx` |

## Story

As a **field worker who brings people into the Trust**,
I want **to sign in on my own phone with a code sent to my mobile and see my attribution code — in Hindi, on an entry-level Android, and
still there when I have no signal**,
so that **I can share my code with the people I meet without asking an officer to read it to me**.

## 📜 Policy meaning (AI-10-1)

**This story introduces NO predicate of its own, and changes NO predicate, that gates a member's access to a benefit — except the one ratified part
of `-559` it builds (below).** It adds ONE predicate,
`mayUseWorkerApp(state)` (`state === 'active'`), which gates a WORKER's own sign-in and screen; it does not decide whether anyone's join is
credited — `acceptsNewAttributions` stays the crediting predicate, unchanged and still with no caller (I5). In a worker's terms: *"You can
use your field-worker app only while your registration is active; if you are signed in and it is suspended or ended, the app says only
"You cannot sign in. Please ask your District Admin.""* The one login (`-558`, `-560`) changes NO member's path: a number with a membership
takes today's path. It CHANGES one thing for joining, disclosed and RATIFIED: the number of an ACTIVE field worker with no membership opens
the worker app and never reaches member signup — part of the Panel's rule `-559` (*"A different number while they are a field worker; the same number is
free once their work has ended."* — option A as put), accepted with it. The rest of `-559` (refusing a waiting-for-approval or suspended worker's
number at joining, with the ratified words) is row `13-3d`'s; in THIS row such a number reaches signup as today (`-558` item 4). The member "Sign out" entry (`-561`)
lets a member end their own session; it changes nothing they are owed. Nothing a member receives, is eligible for, or is told changes, and
this row shows a worker nothing about any member. **Checked against the Niyamavali:** the parent's
grep (2026-12-06, English and Hindi, by absolute path in the main checkout) found it SILENT on field workers; this row adds nothing it could
speak to. The Niyamavali is a rulebook, never a blocker.

## The decisions this story builds on (quoted — re-quote at Task 0.1 by decision id)

- **`2026-12-06-554`** (author-commit, BigDev) — item 1: *"`13-3a` — the worker's principal, sign-in, own code, the app shell (AC1–6, 6a,
  12, 13 (code only), 15; migrations `0231` and `0232`; all three keys and the ONE catalog bump 67 → 68)"*. Item 3: *"A one-time code by SMS
  to the worker's registered mobile (the existing `member_auth_otps` rows with intent `'login'`, the existing `login` template 15, the member
  OTP's limits), on separate routes `/api/v1/field-worker/auth/…` and a separate login screen; a bearer token signed by the member key with
  `typ: 'field_worker_access'`. Cost as put and accepted: **one factor**"* — ⚠ the clause *"on separate routes `/api/v1/field-worker/auth/…`
  and a separate login screen"* is **SUPERSEDED by `-558`**; the rest stands. Item 4: ADR-0009 read as NOT reaching a worker's login — *"a
  worker's login creates ⛔ admin session and ⛔ `admin_credentials` row"*. Item 5: *"A worker's number is found at login through a NEW login
  index keyed OUTSIDE any Pariwar (its own table and field class — ⛔ `member_*`, ⛔ the existing `field_worker_mobile`), written for each
  worker at APPROVAL (one more keyed hash in Story 13.1a's landed approve route — an edit to a landed route, named here) and by a one-off
  batched backfill for workers already `active`; more than one live registration for one number ⇒ a select-Pariwar step."* — ⚠ the clause
  *"written for each worker at APPROVAL … for workers already `active`"* is **SUPERSEDED by `-557`**; the rest stands. Item 6: *"… refresh
  tokens in their OWN table (⛔ `member_refresh_tokens`); refresh re-checks the worker's state; logout revokes. ONE session per phone:
  signing in as a worker while a member is signed in asks first, then signs the member out."* — ⚠ the clause *"signing in as a worker while
  a member is signed in asks first, then signs the member out"* is **SUPERSEDED by `-558`** item 3 (itself superseded by `-560`); the rest stands. Item 11: QE3, QE7 (A),
  QE8 (A), QE11 (A), QE12, QE13, QE14 *"as written in story v1.1"* of the parent.
- **`2026-12-06-555` Q2 A** (Trustee-ratified, DR + KB): 
  *"The app says only: "You cannot sign in. Please ask your District Admin." — "आप लॉग इन नहीं कर सकते। कृपया अपने ज़िला एडमिन से पूछें।""*
  ⇒ the app shows NO state, NO reason code, NO move-request answer, NO appeal outcome.
  These two lines are RATIFIED copy — use them character for character. **MATCH / NARROW (recorded):** the line is shown to a worker who is
  signed in and refused (AC3). A suspended or ended worker who is NOT signed in is never refused at the login — their verify finds no
  `active` registration and takes today's member path (`-558` item 4). Against what was put to the Panel (*"the refusal itself now tells the
  worker, before any officer has, that they are no longer active"*) this is a NARROW (the app tells the worker less). ⚠ It has **NOT been told** to the Panel:
  the Task 0.4 note as sent (`32e457c6`) carries no such line, nor the two-Pariwar edge (a worker refused in Pariwar B who is active in A is
  shown the line on B's session yet can sign in to A). Both are OWED as TOLD lines in the next Panel note — row `13-3d`'s (KD16).
- **`2026-12-06-555` Q3 A** (Trustee-ratified): *"Confirm all three, as being built, each limited to the worker's OWN data and held by field
  workers only …"* ⇒ `field_worker.self_read`, `.self_read_members`, `.self_plan` CONFIRMED under `-059` B(3). Roster Row 48 (i): 13.3's
  contribution DISCHARGED.
- **`2026-12-06-555` consequence 2:** *"[`-554`] item 3 (one factor) STANDS — … "Keep OTP only (Recommended)""*.
- **`2026-12-07-556`** — 13.3b's only; nothing here.
- **`2026-12-07-557`** (author-commit, BigDev — QA1) — item 1: *"The login index row is written at REGISTRATION — one more keyed hash (the
  new `field_worker_login` class, in its fixed namespace) of the number the officer typed, computed in 13.1's registration route beside the
  per-Pariwar index, and the row inserted in the SAME transaction as the registration (both or neither). Every registered worker, in every
  state, has exactly one row."* Item 2: *"The login decides by live state. … only rows whose `field_workers.current_state` is `active` at
  that moment may sign in"*. Item 3: *"The one-off backfill covers EVERY existing worker row (⛔ only `active` ones): one audited Tier-1
  decrypt and one keyed hash per worker, batched, its KMS audit installed, idempotent."*
- **`2026-12-07-558`** (author-commit, BigDev — one login) — item 1: *"A field worker signs in on the MEMBER login screen with the member OTP
  request, unchanged … ⛔ separate worker login screen, ⛔ separate worker OTP request route, ⛔ worker OTP rows."* Item 2: *"The member verify
  also looks the number up in the field-worker login index (`-557`) and counts only registrations `active` at that moment …: ⛔ membership
  and ⛔ `active` registration ⇒ today's member path (signup); membership only ⇒ today's member path; `active` registration(s) only ⇒ a
  field-worker session (more than one ⇒ the select-Pariwar step of `-554` item 5); BOTH ⇒ the person chooses "member" or "field worker"
  first, then that path continues. …"* — ⚠ the BOTH clause is **SUPERSEDED by `-560`** (a number with a membership takes today's member
  path). Item 3: the switch for someone who is both — **SUPERSEDED by `-560`** except its last two sentences (the worker's sign-out; one
  session per phone). Item 4: *"⚠ Interim, pending the Panel: a number
  with a suspended or ended worker registration and ⛔ membership goes to member signup EXACTLY as today — ⛔ refusal line at sign-in, ⛔ new
  bar."* Item 5: the worker's identity queries live in `apps/api/src/modules/auth/` — BigDev's reading of ADR-0009 §5 / ADR-0040, a MATCH.
- **`2026-12-07-559`** (Trustee-ratified, DR + KB — option A of Task 0.4's note): a field worker may also be a member, but on a DIFFERENT
  mobile number while they are a field worker (waiting for approval, active or suspended); once their work has ended the number may be used
  to join; the refused person and officer are told the ratified lines. ⇒ THIS row's verify already sends an ACTIVE worker's number to the
  worker app (part of A, accepted with it); the joining / registration / undo checks are row `13-3d`'s — NOT built
  here. BigDev: *"Hindi is fine"* (recorded in `-560`).
- **`2026-12-07-560`** (author-commit, BigDev): *"drop the role choice and switch from 13.3a"* — no `role_select`, no select-role route, no
  role screen, no Home switch; *"A number with a membership takes today's member path, unchanged — whether or not it is also an `active`
  worker's. The worker login index is consulted at verify ONLY when the number has ⛔ membership."* Its stated cost (no way from the member app to the
  worker app on one phone) is DISCHARGED by `-561`'s member sign-out entry.
- **`2026-12-07-561`** (author-commit, BigDev — this re-validation): (1) *"A number with such a row takes today's member path exactly (incl.
  today's withdrawn / terminated / rejoin answers), whether or not it is also an `active` worker's"* — "a membership" = ANY `member_identities`
  row for the member hash, in ANY state (today's `resolveMembersByMobile`, no state filter). **Cost, accepted:** a former member later
  registered as a worker on the SAME number never reaches the worker app on that number (they get today's member answer, e.g. the
  termination notice); whether `-559` (ii)'s "a member's number" covers a former member is row `13-3d`'s question. (2) *"an understated
  "Sign out" entry on the member Home, directly above the withdrawal entry (which stays last). It asks first — the words say unsent work on
  the phone is lost … then calls the member's existing `signOut()`"*, shown to EVERY signed-in member.
- **`-442` QE3** — *"no login is created (13.3's)"* — superseded BY NAME for the login only by `-554`; the `field_workers` record stays
  standalone (no `user_id` column — TR2).
- **`-442` QE11** — the field-worker crediting rule is *"`state === 'active'` — … CONFIRMED by the Panel (`-441`)"*; `-554` and the code
  comment call `acceptsNewAttributions` the CREDITING predicate; unchanged here (I5).
- **`-518`** — *"Any other text to a field worker — e.g. Story 13.5's notice …: its own question."* The OTP is template 15 UNCHANGED, the
  PRD's *"Canonical OTP channel"* (parent §0 edge 3); TOLD to the Panel as `-555`'s T1, no objection. Any NEW text to a worker (e.g. "your
  app is ready") is `-518`'s own question — NOT built here (KD11).
- **ADR-0009 §5** (ratified `-059`) as amended by **ADR-0040** (ratified `-358`): identity data's confidentiality rests on *"the narrow
  apps/api auth repo as the sole query path"*, crypto-at-rest and table GRANTs; ADR-0040: *"⛔ No other new path is admitted; a third is a
  new ADR."* ⇒ every `users` / `role_grants` / `field_worker_logins` query of this row lives in `apps/api/src/modules/auth/` (`-558` item 5;
  TR38).
- **PRD FR-53** — *"offline-capable for view (cached attribution list); writes require network"* (the list is `13-3b`'s; this row caches
  district + code only — a variance already dated in `epics.md`); *"Audit log records each field worker session + attribution-related
  action."* (I8).

### Whose decision is each edge (template §0, re-run for this row)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | Where the login index is written (QA1) | author — **decided** `-557` | an implementation moment inside `-554`; nobody is told anything new |
| 2 | One login vs a separate worker login (QA2); no role choice / switch; what "a membership" means; a member sign-out entry | author — **decided** `-558`, `-560`, `-561` | engineering shape of a sign-in already decided; a number with a membership takes today's path |
| 3 | Whether a field worker's mobile number may be used to join as a member, and for how long (widened from "a suspended / ended worker who is not a member" — Task 0.4) | the PANEL — **RULED** `-559` (A): a different number while a worker; free once ended — the checks built by row `13-3d` | it gates who may JOIN (AI-10-1); this row builds only the part disclosed and accepted (an active worker's number opens the worker app) |
| 4 | The neutral refusal's words | the PANEL — **already ruled** (`-555` Q2 A) | use verbatim |
| 5 | The three keys | the PANEL — **already ruled** (`-555` Q3 A) | — |
| 6 | ADR-0009 §5 — where the identity queries live | author's reading — **recorded** `-558` item 5 (a MATCH) | a third path would be a new ADR; none is opened |
| 7 | Every other choice in this file (guard shape, select table reuse, the lock, the mobile guard, the snapshot) | author — within `-554` / `-557` / `-558` / `-560` / `-561` | engineering shape of decided items |
| 8 | New copy beyond the ratified refusal (the worker's Pariwar choice, the worker home, the Share message, the member "Sign out" entry and its confirm) | author; Hindi read by BigDev before landing | chrome; the Share message is the WORKER's own words; the sign-out confirm is shown to MEMBERS |

## 🔎 Facts re-verified for this row (F) — re-check each by FUNCTION at Task 0.1

**Server and auth.**
- **F1** [V] Member OTP lives in `apps/api/src/modules/auth/member/` — `member-auth.routes.ts` (`registerMemberAuthRoutes`; `MEMBER_OTP_IP_RATE =
  { max: deps.config.loginRateMax, timeWindow: '1 minute' }` is a local const there), `member-auth.handlers.ts` (`otpRequest`, `otpVerify`,
  `selectPariwar`, `tokenRefresh`, `logout`, `completeMemberLogin`), `member-otp.service.ts` (`requestOtp`: `invalidateLiveOtps(pool,
  mobileBlindIndex, intent, now)` → hash → `insertMemberOtp`), `member-auth.service.ts` (`issueFullSession`, `rotateRefresh`),
  `member-auth.repo.ts`. TTL by intent: `login` = `loginOtpTtlMs` (config `LOGIN_OTP_TTL_MS`, default 5 min). `OTP_MAX_ATTEMPTS = 5`
  (`auth/shared/otp.ts`). `resolveOtpTemplate('login')` → `sms.dlt.template_id.otp_login`, *"… is your TWT login code. Valid 5 min. Do not
  share."* (`packages/channels/src/otp-sms-template.ts`).
- **F2** [V] The member OTP request computes `mobileBlindIndex` for every well-formed number, runs `requestOtp` and AWAITS
  `deps.stepUpDelivery.deliver(…)` (10 s bound `SEND_TIMEOUT_MS`; failures swallowed and audited) for EVERY well-formed number — the answer
  `{ sent: true, expiresInSeconds: secs(deps.config.loginOtpTtlMs) }` is the same for everyone ⇒ under `-558` the worker needs NO request
  route and inherits this uniformity (the parent's I1 / the v1.1 TR32 timing oracle are moot). The JWT: `registerMemberJwt`
  (`apps/api/src/plugins/jwt/index.ts`), ES256; `MEMBER_ACCESS_TYP = 'access'`; `MemberJwtClaims = MemberAccessClaims |
  SignupContinuationClaims | PariwarSelectClaims` (no exhaustive switch anywhere — only `===` / `!==` on `typ`); `MemberAccessClaims` carries
  `device_id`; nothing sets or checks `aud`. `memberAccessTtlMs` = 15 min.
- **F3** [V] `member_auth_otps`: `mobile_blind_index text NOT NULL`, `member_id` NULLABLE; intents `login | step_up | data_export_delivery`;
  verify uses `findLatestLiveOtp(pool, hash, intent, now, null)` keyed on (hash, intent). Under `-558` the worker's code is the member's
  code (keyed on the MEMBER hash) — no worker OTP row exists.
- **F4** [V] Verify (`otpVerify`): `mobileBlindIndex` is computed BEFORE the code check (as for the request) and the memberships are resolved
  AFTER the code is accepted — `mobileBlindIndex` (class `member_mobile`, namespace
  `MEMBER_IDENTITY_NAMESPACE = '00000000-0000-0000-0000-000000000001'`) → `repo.resolveMembersByMobile(deps.servicePool, blindIndex)` across
  tenants (BYPASSRLS). 0 memberships ⇒ `sessionType: 'signup_continuation'` (audit `result: 'signup_continuation'`); more than one ⇒
  `deviceId` required (else 401 `auth.device_id_required`), a row in `member_pariwar_selects (jti PK, mobile_blind_index, expires_at,
  consumed_at, created_at)`, JWT `typ: 'pariwar_select'` (5 min, `pariwarSelectTtlMs`; claims `{ typ, sub: <member hash>, device_id,
  device_label?, masked_mobile?, jti }`), response `{ sessionType: 'pariwar_select', memberships: [{ memberId, pariwarId, pariwarName }],
  selectToken }` with `pariwarName = pariwar_passport.display_name_en ?? pariwar_id`; exactly one ⇒ `completeMemberLogin(…)`.
  `selectPariwar` verifies `typ`, re-resolves, `consumePariwarSelect` (single use; `pariwar_select_replayed` / `_unknown`), completes.
  `member_pariwar_selects` is read ONLY by `member-auth.repo.ts`.
- **F5** [V] Refresh: `member_refresh_tokens (id, member_id, pariwar_id, device_id, token_hash UNIQUE, expires_at, rotated_at, revoked_at,
  created_at)`, a GLOBAL table (`member_refresh_tokens_global_access USING (true)`); `issueFullSession` inserts the refresh row with
  `repo.insertRefreshToken(deps.pool, …)` on its OWN connection; 32 random bytes base64url, SHA-256 hex; TTL `memberRefreshTtlMs` 90 d, cap
  `memberRefreshAbsoluteMs` 180 d; reuse of a rotated / revoked token ⇒ `revokeDeviceChain`; a lost race inside `memberRefreshRaceGraceMs`
  (10 s) ⇒ `concurrent`. The refresh STATE re-check reads through `deps.serviceDb` (BYPASSRLS — *"Read via serviceDb"*). Member logout:
  `const deviceId = user?.typ === 'access' ? user.device_id : undefined; … revokeDeviceChain(deps.pool, memberId, deviceId, …)`; with no
  device it only audits `reason: 'device_id_missing'`. Codes: 401 `auth.invalid_refresh`, 401 `auth.refresh_concurrent`.
- **F6** [V] Guards. `requireMemberSession` (`auth/shared/member-session-guard.ts`): `typ !== MEMBER_ACCESS_TYP` ⇒ 401 `auth.session_required`;
  sets `requestContext.actorId` / `.pariwarId`; opens NO scope transaction (member handlers call `openScopeTx` / `closeScopeTx` themselves).
  `requireAdminSession` (`session-guard.ts`): 401 `auth.session_required` or 401 `auth.session_expired`; it never reads
  `users.identity_type`. `openScopeTx(deps, pariwarId)` (`multi-tenant/scope-tx.ts`): BEGIN → `SET LOCAL ROLE twt_app` → `setPariwarScope`
  → assert; root `onSend` closes `request.scopeTx` (commit if `< 400`), `onResponse` rolls back as a net. `requirePermissionHook(deps, key,
  { dimension?, resolveDimension?, resolveValue? })` (`modules/rbac/index.ts`) uses `request.scopeGrants ?? (await loadActorGrants(scopeTx,
  actorId))` and targets `{ dimension, value, pariwarId: scopeTx.pariwarId }`; a `self` grant passes `scopeWithinCeiling('self','self')`,
  `scopeContains` rule (2) and the active-Pariwar filter; denial 403 `authz.forbidden`.
- **F7** [V] The five session-and-scope-only admin routes (`…/field-workers/notices`, `/notices/seen`, `/districts`, `GET
  /api/v1/p/:pariwarId/admin/trustee-lite`, `GET /api/v1/p/:pariwarId/whoami`) each start with `requireAdminSession` and carry no key.
  `login-wall.spec.ts`: `PUBLIC_ALLOWLIST` is a `Set` of `` `${METHOD} ${url}` ``; `hasSessionGuard` ORs the two symbols;
  `partner-boundary.spec.ts` has a COPY of `hasSessionGuard` — keep it in step.
- **F8** [V] `users`: `identity_type` enum `['admin']` (`packages/domain/src/schema/users.ts`: `identityTypeEnum = pgEnum('identity_type',
  ['admin'])`), `DEFAULT 'admin' NOT NULL`; no email column, no unique on `display_name`; `status` `active | suspended | disabled`; RLS
  `users_global_access … FOR ALL TO twt_app USING (true) WITH CHECK (true)` + `GRANT SELECT, INSERT, UPDATE, DELETE ON users TO twt_app`.
  Writers: `createAdmin` (`admin-auth.repo.ts`, own BEGIN/COMMIT) and `scripts/provision-admin.ts`. `role_grants`: `id, user_id NOT NULL →
  users ON DELETE CASCADE, pariwar_id NOT NULL, role, scope_dimension (enum incl. 'self'), scope_value, created_at, created_by (nullable)`; NO
  unique constraint (only `role_grants_pariwar_user_idx`), NO CHECK, NO trigger; tenant policy `pariwar_id = app.pariwar_id` (USING + WITH
  CHECK). Every reader of `users` / `role_grants` filters by an admin role, requires `admin_credentials`, or is keyed on a known admin / panel
  actor (TR31's list — re-run it).
- **F9** [V] Migrations: the migrator (`packages/domain/scripts/migrate.ts`) runs every pending file in ONE transaction; `0146` and `0203` hold
  one `ALTER TYPE … ADD VALUE IF NOT EXISTS` ALONE. The JOURNAL's `when` decides what runs — edit `meta/_journal.json` by hand. A new table
  needs: hand SQL with GRANTs, `ENABLE` + `FORCE ROW LEVEL SECURITY`, policies; a drizzle schema exported from `schema/index.ts`; a policy
  exported from `policies/index.ts`; by convention `tests/integration/rls/<table>-policy-regression.spec.ts`; `piiColumn(tier, class)` on
  personal columns. ⚠ `0202` (`field_worker_code_sms_sends`) grants `twt_app` only `SELECT` and column `INSERT`, with select / insert
  policies only — a `SELECT … FOR UPDATE` on such a table fails (42501, or zero rows under RLS) ⇒ TR28 uses an ADVISORY lock.
- **F10** [V] Audit: `AuthAuditEventType` (`apps/api/src/audit/audit-sink.ts`) has no `field_worker*` member; `emitAuthAudit(deps, request,
  type, { actorId?, pariwarId?, context?, resourceLocator? })` (`auth/shared/audit.ts`) → `deps.auditSink.emit` → `createAuditLogSink` →
  `void writeAuditEntry(servicePool, …)` — a NON-awaited write that still lands in the hash chain. `context` is stored as a hash. ⚠ An EMIT's
  `resourceLocator` must match `RESOURCE_LOCATOR_PATTERN = /^[a-z0-9][a-z0-9:_.-]{0,127}$/` (`audit-log-sink.ts` — NO `/`; a miss is
  DISCARDED, the row falls back to `user:<actorId>` with a `console.error`). `statusForAuthEvent` maps `*.failure` to 401 and `authz.denied` to
  403, everything else 200. `audit.withCompensatingAudit` (`packages/domain/src/audit/compensating.ts`) writes its intent line FIRST, then
  runs `mutate`; its locators use `field_worker/<id>` (the jobs sweep). There is NO registry of audit action names (writer regex
  `^[a-z0-9_]+(\.[a-z0-9_]+)+$`). ⚠ `packages/events/tests/field-worker-registry-coverage.test.ts` requires set equality between `field_worker.*`
  `events_log` registry entries and `FIELD_WORKER_EVENT_TYPES` — this row's audit actions must NEVER become `events_log` types.
- **F11** [V] Throttle: under `-558` the worker uses the member request and its throttles UNCHANGED (`memberOtpSendThrottle`, keyed on the
  normalised mobile `?? request.ip`; the `__global__` row). No new throttle. Over a limit: 429 `rate_limit.exceeded`. There is NO error-code
  registry (`contracts/src/errors/index.ts` is `export {};`).
- **F12** [V] OpenAPI is HAND-registered (`packages/contracts/scripts/emit-openapi.ts`); `openapi/v1.yaml` is committed and
  `contracts:check-openapi-determinism` requires a byte-identical re-emit. Member DTOs: `packages/contracts/src/members/auth.ts` (`.strict()`,
  `MemberOtpVerifyResponse` a `discriminatedUnion('sessionType', …)`).

**The field worker, the code, RBAC, crypto.**
- **F13** [V] `field_workers`: `mobile_blind_index` = `piiColumn(2, 'field_worker_mobile')`, computed by `fieldWorkerMobileIndex(e164, pariwarId,
  enc)` (`apps/api/src/modules/field-worker/field-worker-crypto.ts` → `encryption.blindIndex(FIELD_WORKER_MOBILE_FIELD_CLASS, e164, { pariwarId },
  …)`) — the Pariwar is INSIDE the hash. `field_workers_pariwar_mobile_live_uq` UNIQUE `(pariwar_id, mobile_blind_index) WHERE current_state <>
  'terminated'` ⇒ one number can be live in two Pariwars, and within one Pariwar sit on a terminated row and a new live row.
  `field_workers_pariwar_worker_uq` UNIQUE `(pariwar_id, field_worker_id)` (0200) is the composite FK target. Mobile and `pariwar_id` never
  change after registration (guard trigger `field_workers_reject_unguarded_state_write()`, latest body in `0207`). States `pending_kyc | active
  | suspended | terminated`.
- **F14** [H] ⚠ **Where the registration route hashes.** `field-worker/handlers.ts` register: `prepare` (NO transaction open; the content
  rules, before any KMS call) → `openScopeTx` → `run`: mint the id → `await fieldWorker.assertDistrictRecorded(ctx.scopeTx.tx, pariwarId,
  body.district, at)` (422 BEFORE any KMS call, so an unlisted district costs no encrypt) → `sealFieldWorkerIdentity({ name, mobileE164 },
  ctx.pariwarId, deps.encryption)` (`field-worker-crypto.ts` — encrypts name + mobile and computes `fieldWorkerMobileIndex`; header *"TR5: three
  per registration"*) → `audit.withCompensatingAudit(deps.servicePool, { …, mutate })` whose `mutate` runs `registerFieldWorker` THEN
  `allocateAttributionCodeForRequest` and commits (both or neither; exhaustion ⇒ rollback, 503) ⇒ every registered worker has a code. The
  login hash belongs in `run`, AFTER `assertDistrictRecorded`, BESIDE `sealFieldWorkerIdentity` — NOT in `prepare` (`-557`: *"beside the
  per-Pariwar index"*). ⚠ `apps/api/tests/integration/field-worker/registration.spec.ts` leg (h) pins `expect(hmac).not.toHaveBeenCalled()`
  (unlisted district) and `expect(hmac).toHaveBeenCalledTimes(1)` (the control) — the second becomes 2 ON PURPOSE. The approve route holds no
  plaintext mobile and is NOT edited.
- **F15** [V] Approval is ONE of FOUR ways a worker becomes `active`: `activateFieldWorker` (approve), `reactivateFieldWorker` (from
  `suspended`, same id), `undoFieldWorkerEnding` (from `terminated`, same id), `allowFieldWorkerEndingAppeal` (the same undo). A worker who
  comes back after leaving is a NEW registration with a NEW id. Under `-557` the index row exists from registration, so none needs a write.
- **F16** [V] `acceptsNewAttributions` (`field-worker/state.ts`) = `return state === 'active';`, commented *"Crediting ONLY: it revokes no
  access and gates no dispatch (C8)"*; NO caller in `apps/*/src` or `packages/*/src`.
- **F17** [V] The door `apps/api/src/modules/field-worker/attribution-code-access.ts`: `readAttributionCodeForRequest(request: FastifyRequest,
  scopeTx: ScopeTx, options: { fieldWorkerId: ids.FieldWorkerId }): Promise<{ code: string; allocatedAt: Date } | null>`. Pariwar CONTEXT only
  (`requestContext.pariwarId`, unset ⇒ 500; `assertScopeTxIsRequestScope`) — NO state check, NO audit, NO key. Its header line *"⛔ Route uses
  it yet"* is STALE — leave the door file alone (TR1). The fence (`apps/api/tests/unit/attribution-code-reach-fence.test.ts`): gate (iii)
  "exactly eleven exports"; gate (iv) `PARIWAR_WRITERS = ['apps/api/src/middleware/scope-resolution/index.ts',
  'apps/api/src/modules/auth/shared/member-session-guard.ts']` asserted EXACTLY — `writerFindings` flags ANY `x.pariwarId = …` assignment in
  `apps/api/src`; the importer exemption covers anything under `apps/api/src/`; the fence also scans `packages/api-client/src` and
  `packages/contracts/src` for the trigger names (`attributionCode`, `field_worker_attribution_codes`, `resolveAttribution`,
  `readAttributionCodeForFieldWorker`).
- **F18** [V] RBAC: `field_worker` bundle `permissions: [], scopeCeiling: 'self'`; `super_admin` holds `PERMISSION_CATALOG.keys` (harmless — an
  admin cannot present a worker token). Keys are literals in `SEED_PERMISSION_KEYS` with a `//` comment; each bump adds a header note block.
  `scopeContains` (`rbac/scope.ts`): (2) a `self` grant covers only `target.dimension === 'self' && grant.value === target.value`; (4) a self
  target is reached by a `pariwar` grant, commented *"If a `self`-scoped actor ever becomes real (`field_worker` …), that story raises it WITH a
  live requirement attached."* Pins that MUST change: `packages/domain/tests/rbac/permissions.test.ts` (`toBe(67)`, `toHaveLength(99)`) and
  THREE pins in `packages/domain/tests/rbac/roles.test.ts` — *"sparse/empty bundles are allowed (media_comms, field_worker)"*, *"the
  `field_worker` bundle stays EMPTY (I14)"*, and `expect(bundleForRole('field_worker')!.permissions).toEqual([])` inside the 13.1a describe.
  Historic-version fixtures (59/60/62/63) stay. Comments that become false (fix in passing, assert nothing new): `permissions.ts` *"⛔ console
  login yet — Story 13.3"*; `check.test.ts` titles *"empty-bundle role (Field Worker)"*.
- **F19** [V] Blind-index classes are plain `export const`s in `packages/domain/src/encryption/field-classes.ts`; a new class touches that file,
  `encryption/index.ts`'s export block, and the `encryptionRuntime` re-export in `apps/api/src/context.ts`. `blindIndex(fieldClass, plaintext,
  { pariwarId }, kms, hmacKeyRef)` binds `pariwarId` INTO the HMAC input — the member helper `mobileBlindIndex` passes
  `MEMBER_IDENTITY_NAMESPACE` there; `mobileBlindIndexMany` hard-codes it too. `blindIndexMany(fieldClass, plaintexts, context, kms,
  hmacKeyRef, audit: { pariwarId, purpose })` writes ONE audit line per batch, ≤ 8 in flight, OUTSIDE any transaction (`2026-10-14-330`
  SW12). Each API `blindIndex` fires `kms.auditHook` — a fire-and-forget chained row under the global lock (`createKmsAuditHook(servicePool)`,
  `apps/api/src/audit/audit-log-sink.ts`, installed in `apps/api/src/deps.ts`). ⚠ **`apps/jobs` installs NO KMS audit hook** (`grep auditHook
  apps/jobs/src` is empty; `buildJobsEncryptionDeps` sets none; apps cannot import apps) — so the 13.1b sweep's decrypts write only their
  compensating line, and a jobs backfill gets NO HMAC / DEK audit unless this row builds the hook. Decrypt has no batch form.
- **F20** [V] 13.1e (8-year removal, backlog) has no scrub code; `field_workers` rows are NEVER deleted (*"Erasure is an UPDATE … never a
  DELETE"*) ⇒ an `ON DELETE CASCADE` from `field_workers` never fires; 13.1e must clear this row's tables EXPLICITLY (KD10).
- **F34** [H] `apps/api/src/server.ts` mounts modules by call (`registerFieldWorkerModule(app, deps)`); the new modules need their own mount.
- **F35** [V] The `/districts` route comment in `apps/api/src/modules/field-worker/routes.ts` says *"RE-EXAMINE when … (b) a role whose
  holders must not see the district list gets a grant in a Pariwar … Story 13.3 gives the field-worker role a Pariwar grant"*. This row's
  grant is `self`, and the route requires an admin session, so a worker still cannot reach it — update the comment to say so (Task 3.1).

**The mobile client.**
- **F21** [V] `apps/mobile/lib/session.ts`: `StoredSession { accessToken, accessTokenExpiresAt, refreshToken, memberId, pariwarId }`;
  `loadSession()` returns `null` if any is missing; SecureStore keys `twt.*` plus `twt.deviceId` (`getDeviceId()`, exported, NOT cleared by
  `clearSession()`); `getAccessToken()` refreshes only when the token is within 30 s of its LOCAL expiry (`REFRESH_SKEW_MS`) — a 401 on an
  unexpired token is NOT retried; one refresh in flight; raw `fetch` to `/api/v1/member/auth/token/refresh`; any 4xx ⇒ `clearSession()` +
  the terminated / refresh-rejected handlers; a network error keeps the session. No React import.
- **F22** [V] `lib/session-context.tsx`: `signIn(full)`; FOUR account-change sites (`signIn`, `signOut`, the terminated handler, the
  refresh-rejected handler) each clear nine per-feature caches; `signOut()` is awaitable, calls NO `router.*`, clears saved names, dismissals,
  answer keys, `clearAllMemberDrafts(memberId)`, `await memberAuth.logout()` best-effort with NO timeout, `clearLinkTarget()`;
  `syncAppLanguage(memberId, …)` + ONE `AppState.addEventListener('change', …)`. Source pins (`offer-shelf-sources`, `language-source-pins`,
  `link-target`, `terminated-during-refresh`): exactly 2 `syncAppLanguage(`, exactly 1 `AppState.addEventListener(`; no `removeItem(` inside
  the sign-out and handler blocks; all four sites call `clearOffersCache` and `clearHomeSectionsCache`; no `t` in effect deps. ⚠ The app's
  ONLY `signOut()` caller is `app/(withdrawal)/index.tsx` — there is no general member sign-out.
- **F23** [V] The root guard (`app/_layout.tsx`, `RootLayoutNav`): `if (isLoading) return`; `terminationNotice` ⇒ `router.replace({ pathname:
  '/(auth)/terminated', params: {…} })` then `clearTerminationNotice()` at once; `inAuthGroup = segments[0] === '(auth)'`; `const onOtpScreen =
  inAuthGroup && (segments as readonly string[])[1] === 'otp'`; `!session && !inAuthGroup` ⇒ `recordLinkTarget(pathname, searchParams)` +
  `router.replace('/(auth)/login')`; `} else if (session && inAuthGroup && !onOtpScreen) {` ⇒ `router.replace('/(tabs)')`. ⚠ **Pins:**
  `tests/unit/link-target.test.ts` (it STRIPS comments before matching — so does `terminated-during-refresh.test.ts`) requires the exact `onOtpScreen` line, the exact branch opener `'} else if
  (session && inAuthGroup && !onOtpScreen) {'` whose body contains `router.replace('/(tabs)')`, EXACTLY ONE `router.replace('/(tabs)')`, and
  the order `terminationNotice) {` < `recordLinkTarget(pathname, searchParams)` < `router.replace('/(auth)/login')` with no `router.replace`
  between the last two; `terminated-during-refresh.test.ts` (termination before the login bounce; `pathname: '/(auth)/terminated'`);
  `language-source-pins.test.ts` (`<LocaleProvider initialLocale={readStoredLanguage() ?? undefined}>` verbatim; no `t` in deps);
  `memorial-source-pins`, `identity-resend-route`, `offer-shelf-sources`, `app-link-route-map` (per-group `Stack.Screen` regexes; no
  `<Redirect` under `app/`); ⚠ `offer-shelf-sources.test.ts` reads the RAW file for the 12.3 / 3.17 comments directly above `(offers)` /
  `(fee)` — never insert the `(field-worker)` screen between those comments and their screens; `identity-documents-consent-pin` (the sweep effect);
  `banner-host-render` (no `BannerHost` in the root layout). No test enumerates route groups or `(auth)` files. `unstable_settings.initialRouteName
  = '(tabs)'` (its widgets already handle no session). ⚠ `session` in `RootLayoutNav` is the MEMBER session (`useSession()`): the nobody
  branch `if (!session && !inAuthGroup)` fires for a signed-in WORKER too — AC11 changes it. Mobile vitest runs ONLY
  `tests/unit/**/*.test.ts` under `environment: 'node'` (`apps/mobile/vitest.config.ts`) — a `.test.tsx` never runs; nothing renders the root
  layout today (`RootLayoutNav` is not exported; the module imports `tamagui.generated.css` and fonts). Provider order: `LocaleProvider` > `SessionProvider` > `Provider` > `RootLayoutNav`.
- **F24** [V] There is NO member select-Pariwar SCREEN: on `pariwar_select`, `otp.tsx` shows `auth.otp_sent` and stops. `otp.tsx` is the ONE
  consumer of `takeLinkTarget` (pinned by `link-target.test.ts` (ii): it takes BEFORE `signIn`; the guard's `/(tabs)` branch skips
  `(auth)/otp` so `otp.tsx`'s own replace lands last). ⇒ the worker's Pariwar choice renders INLINE on `otp.tsx`; the member path's
  link-target handling stays in its one consumer, untouched.
- **F25** [V] `login.tsx`: `/^[6-9]\d{9}$/` on a cleaned number; `memberAuth.requestOtp(core)` → `router.push('/(auth)/otp', { mobile })`;
  ONE raw colour `#C0392B` (its microcopy allow entry). `otp.tsx`: `full_session` ⇒ `takeLinkTarget()` → `await signIn(res)` →
  `router.replace(target ?? '/(tabs)')`; `signup_continuation` ⇒ `memberAuth.signupCreate(…)` AT ONCE → `/(signup)/tc`; raw colours
  `#1E8E3E` AND `#C0392B` (`otp.tsx` is NOT in `code_globs`; keep it out); its outer catch maps any unknown `ApiError` to
  `auth.otp_error_invalid`. The mobile app has NO `zod` dependency (pnpm strict) — app code cannot test `instanceof ZodError`. No shared
  date/time helper exists (only a private date-only `formatDate` in `components/renewal/RenewalStatusWidget.tsx`). `app/(auth)/_layout.tsx` is
  a bare `<Stack screenOptions={{ headerShown: false }} />` — a new `(auth)` file needs no registration. Member Home (`app/(tabs)/index.tsx`)
  ends `… <DataExportEntry /> <WithdrawalEntry />`; pins: `<LanguageSettingsEntry />\s*<NotificationSettingsEntry />` and
  `<TelegramNotificationSettingsEntry />\s*<AnnouncementChannelsEntry />` (comments stripped); none on the last two entries. `lib/phone-normalize.ts` `normalizeMobileOnPhone` folds Devanagari digits. `tests/unit/language-screen-render.test.ts` renders
  `LoginScreen` with narrow mocks — `login.tsx` is NOT edited by this row.
- **F26** [V] The phone-only language choice: `chooseLanguage(locale, null)` (`lib/app-language.ts`) saves MMKV `app-language.v1` AND a
  pending record `{ locale, memberId: null, processId }`, sent to the next MEMBER who signs in during the SAME JS process (`sendableFor`
  checks `processId === PROCESS_ID`). Pinned: `expect(raw('lib/app-language.ts')).not.toMatch(/clearAll\(/)`. Hindi default:
  `LocaleProvider initialLocale={readStoredLanguage() ?? undefined}` (falls back to `'hi'`); `syncAppLanguage` does nothing without a member.
- **F27** [V] Client: `packages/api-client/src/index.ts` — `createApiCallers(opts)` (`call(path, schema, body, auth, method, bearerOverride?,
  …)`; a schema mismatch throws a `ZodError`, not an `ApiError`), `ApiError { status, code, details, get isUnauthorized() }`, NO global 401
  handler; each factory takes its OWN `getAccessToken` (a worker 401 can never call the member refresh); factories
  (`createMemberClaimClient(opts: MemberAuthClientOptions)`) + `type XClient = ReturnType<typeof createX>`; one `lib/*-api.ts` per client.
- **F28** [V] Offline: the shared persister (`components/Provider.tsx` + `lib/query-client.ts`) is plaintext MMKV key `twt-p0-5-cache`, 7-day
  `maxAge`, dehydrates only `status === 'success' && gcTime !== 0`; query defaults `retry: 1`, `staleTime` 1 h. `lib/mmkv.ts` `mmkvStorage`
  (instance `twt-p0-5`, plaintext). `CallTimeoutError` (`lib/with-timeout.ts`, `CALL_TIMEOUT_MS = 15_000`, ABANDONS; *"the api-client transport
  has no timeout"*). The 24-hour pattern is `lib/death-certificate-view.ts`: `CERTIFICATE_MARKER_TTL_MS = 24 * 60 * 60 * 1000`, a `writtenAt`,
  `ageMs < 0 || ageMs >= TTL` ⇒ expired. No NetInfo, no `onlineManager`.
- **F29** [V] `lib/invite-share.ts`: `await Share.share({ message })` in try/catch, a module-level `open` promise + `INVITE_SHARE_GUARD_MS =
  30_000`; its message uses `configuredTrustName()` (`lib/trust-name.ts`; `null` ⇒ the `_no_name` copy — the legal name is pending).
  `expo-clipboard` is NOT a dependency. `lib/announce.ts` is the ONLY allowed caller of `announceForAccessibility*` (ESLint
  `no-restricted-properties`). No shared touch constant (`MIN_TOUCH_TARGET = 44` private ×3; `TOUCH_TARGET = 56` private in
  `SelfVerifySurface.tsx`).
- **F30** [V] i18n: `packages/i18n/src/catalog.ts` — two static imports, two map entries, one `KNOWN_NAMESPACES` literal per namespace;
  `tests/catalog-registration.test.ts` fails any unregistered / empty / unlisted namespace and asks for a test resolving a real key;
  `classification.json` defaults a namespace to member-facing (Hindi parity enforced). The existing `field_worker` namespace is server text
  (`sms.code` + 15 `notice_email.*` keys) — do NOT add app copy to it. House hook pattern: `lib/helpdesk-i18n.ts` `useHelpdeskT()`.
  `language-copy-keys.test.ts` resolves every `t('…')` in `login.tsx` under `common` (not `otp.tsx`).
- **F31** [V] Microcopy (`microcopy.yaml`, `pnpm microcopy:test` + `microcopy:check`): `code_globs` = `apps/admin/src/**` + NAMED mobile files
  (from `(auth)` only `login.tsx`); `copy_globs` does NOT include `field_worker*.json`; banned in both scopes: `passbook`, `receipt`,
  `invoice`, `report` (also in COMMENTS and test ids of `code_globs` files); `member_only` (copy): `customer`, `donor`, `user`, `Late
  Teacher`; tone rules incl. fursat-pressure and out-of-band-blame (none of this row's lines trips them); `flag_devanagari_digits: true`;
  `magic_number.flag_color_literals: true` — ANY hex in a `code_globs` file fails unless a per-file allow entry names it; inline
  `toLocaleString('hi…')` / `Intl.NumberFormat('hi')` is flagged (`scripts/microcopy/lib.ts`). ⚠ A glob ENDING in `**` matches NO file
  (`scripts/microcopy/check.ts` turns `a/**` into `^a/(?:.*/)?$`) — list each file, or end the glob in `**/*.tsx` / `**/*.ts`.
- **F32** [V] `tests/unit/app-link-route-map.test.ts` constrains app-link paths only — `/field-worker` needs no entry, and
  `recordLinkTarget('/field-worker', …)` records nothing. Typed routes on; `.expo/` git-ignored and absent in this worktree.
- **F33** [V] Since 2026-12-01 nothing changed the session layer, `(auth)/*` or the field-worker module except the 12.3 / 12.4 cache clears at
  the four sites and the `(offers)` / `(identity)` screens.
- **F36** [V] `scripts/friction-budget/lib.ts` applies AC-4 to any diff touching `MEMBER_FACING_PREFIXES = ['apps/mobile/', 'apps/public/']`;
  it is satisfied only by a new / amended row in `friction-budget.md` or a `**Story <id> disposition (…)**` block; `scripts/ci-local.sh` runs
  `pnpm friction:check`.
- **F37** [V] Dev OTP: in non-prod `buildMemberStepUpDelivery` returns `createLogStepUpDelivery({ revealForDev: true })` (`apps/api/src/deps.ts`)
  — the code appears on API stdout as `[step-up-delivery:stub] {…"devCode":"NNNNNN"}`. There is NO dev seed for field workers
  (`packages/domain/seed/dev/` holds `.gitkeep` + README); the registration route is the only writer of the encrypted mobile, the code and the
  login index.

## ⚠ Corrections to the parent (13.3 v1.8) — by name, for this row

| Parent says | Found | This row does |
|---|---|---|
| `-554` item 5 / QE15: the login index is written *"at APPROVAL"* | the approve route holds no plaintext mobile (F14); approval is one of four ways into `active` (F15) | at REGISTRATION — `-557` (QA1) |
| `-554` item 3 / QE4: separate worker OTP routes and a separate login screen; item 6: "asks first" while a member is signed in | a signed-in member can never reach a separate worker login (F22, F23) | ONE login — `-558` (QA2) |
| I1: *"the SMS is ENQUEUED, never awaited"*; QE4: a `fieldWorkerOtpSendThrottle` | the member request awaits delivery for EVERY number and its bucket is the plain number (F2, F11) | moot — the worker uses the member request unchanged |
| QE15: *"the member `otp/select-pariwar` flow is the template"* | the server flow exists; no member select SCREEN (F24) | the worker's choice renders inline on `otp.tsx` |
| Task 4.3: the root guard "as an ALLOW-LIST" | as written it sends a worker to the member login (F23) | AC11's guard table |
| Task 4.4: the language switch `chooseLanguage(locale, null)` | leaks to the next member's account (F26) | moot — no worker login screen; the member login's switch is unchanged |
| QE8: the snapshot copies *"the `lib/filed-claim.ts` … 24-hour life"* | that cache has no TTL (F28) | `death-certificate-view.ts`'s TTL + negative-age guard |
| QE8: offline = *"network error or `CallTimeoutError`, as `lib/claim-entry-gate.ts` already reads it"* | the gate uses its own rule and timer (F28) | the rule is DEFINED here (AC10) |
| AC12: `FIELD_TOUCH_TARGET = 56`; `MIN_TOUCH_TARGET = 44` exists | no shared touch constant (F29) | a new exported `FIELD_TOUCH_TARGET = 56` in `apps/mobile/lib/touch-targets.ts` |
| KD10: link FKs `ON DELETE CASCADE` *"so a later delete cannot strand a login"* | `field_workers` rows are never deleted (F20) | FKs kept; 13.1e told to clear the rows EXPLICITLY |
| G4 / I4: a member token on the worker guard ⇒ 401 | holds; `requireAdminSession` has a second 401 code (F6) | I4 accepts either admin 401 code |
| AC6: *"the Panel confirm note (PQ-K) is WRITTEN, not sent"* | RULED `-555` Q3 A | AC6 is the keys only; no note |

## ❓ QA1 — where is the login index written? — ANSWERED: (A) at REGISTRATION

> ⭐ **2026-12-07 — ANSWERED and RECORDED.** BigDev, question dialog, verbatim: *"At registration (Recommended)"*. Author-commit
> [`2026-12-07-557`](../../.decision-log.md#decision-2026-12-07-557) (`f6959f57`, committed alone) supersedes `-554` item 5's "at APPROVAL"
> clause BY NAME. Build (A); (B) is kept as the record of what was put.

**The one fact that decided it:** the worker's plaintext mobile exists in exactly ONE live route — REGISTRATION, which already hashes it for
the per-Pariwar index (F14). Approval never sees it, and approval is not the only way into `active` (F15).

- **(A) At REGISTRATION — chosen.** One more keyed hash of the number the officer just typed, in the registration route's `run` step beside
  `sealFieldWorkerIdentity` (no decrypt; one more KMS audit row per registration); the index row inserted in the SAME transaction as the
  registration. A row exists for every registered worker in every state; the LOGIN decides by joining `field_workers.current_state =
  'active'`. The backfill covers EVERY existing worker row. *Cost:* the index also holds hashes of workers never approved or ended (no new
  person; a second hash of the same number — but in a FIXED namespace, so one number is linkable across Pariwars, which the per-Pariwar hash
  is not — Task 9.1 names it under Row 53 (a)).
- **(B) At APPROVAL, as `-554` item 5 said.** A new audited decrypt in the approve route; the three other paths into `active` re-use the row.
- (C) **Not listed:** hashing once per Pariwar at login (parent QE15 (C)) — rejected at `-554`.

## ❓ QA2 — a separate worker login, or one login? — ANSWERED: ONE login

> ⭐ **2026-12-07 — ANSWERED and RECORDED.** BigDev, in session, verbatim: *"can't we simplt identify worker and member by their mobile number
> and display the relevant page ?"*, then *"unified, show the ratified line, apply all"*, then (after the session corrected its own option —
> refusing at sign-in would bar a member signup, the Panel's under AI-10-1) the dialog selection *"Signup as today + Panel Q
> (Recommended)"*. Author-commit [`2026-12-07-558`](../../.decision-log.md#decision-2026-12-07-558) (`8071671b`, committed alone)
> supersedes `-554` item 3's "separate routes … and a separate login screen" clause and item 6's "asks first" trigger BY NAME.
> ⭐ **2026-12-07 — narrowed by [`2026-12-07-560`](../../.decision-log.md#decision-2026-12-07-560)** (BigDev: *"drop the role choice and switch from
> 13.3a"*): no role choice, no Home switch; a number with a membership takes today's member path; the worker lookup runs only without one.

**The one fact that decided it:** a signed-in member is sent away from every `(auth)` screen and the app has no member sign-out except
withdrawal (F22, F23), so a separate worker login could not offer `-554` item 6's "asks first". **Costs as put and accepted:** the member
verify (landed, source-pinned) is edited — one more keyed hash and KMS audit row on a verify whose number has NO membership (`-560`; v1.2 had
it on every verify), two new response kinds; (`-560`'s cost, discharged by `-561`'s member sign-out entry) a member on one number and a worker
on another, on one phone, could not go from the member app to the worker app; until row `13-3d` is built, a waiting-for-approval or
suspended worker who is not a member is offered member signup like anyone else (an ENDED worker's number may join for good — `-559` (iii)).

## Invariants (I) — this row's

- **I1 — the request says nothing.** `POST /api/v1/member/auth/otp/request` is NOT edited: it answers and sends the same for every well-formed
  number (F2). No worker lookup happens at request; the worker login hash is computed only at VERIFY, after the code is accepted.
- **I2 — state on every request.** `requireFieldWorkerSession` reads `field_workers.current_state` and `users.status` on EVERY request inside its
  scope transaction — no cache, no token claim; verify, the worker select and refresh check the same through `mayUseWorkerApp`.
  At VERIFY a non-`active` registration is simply not counted (`-557` item 2; `-558` item 2) — a number whose only registrations are
  non-`active` and which has no membership takes today's member path (signup) — NO refusal there (`-558` item 4). Everywhere else (the worker
  select, refresh, any guarded route): not `active`, or the user not `active` ⇒ ONE neutral refusal, 403
  `field_worker.not_active`, a body with NO state and NO reason code.
- **I3 — the target comes from the token AND the grant.** No GUARDED worker route takes a worker id, Pariwar id or member id from a path,
  query or body. The guard loads the single `self` grant for `(user_id = token.sub, role = 'field_worker')` in the token's Pariwar and the
  `field_worker_logins` row; the worker id is the grant's `scope_value` and must equal the token's `field_worker_id` and the link row's — any
  mismatch is 401 `auth.session_required`. The SELECT step takes the chosen `pariwarId` from the body and re-checks it against the set
  re-resolved from the select token's hash.
- **I4 — a worker token opens nothing else.** `typ: 'field_worker_access'` is refused by `requireMemberSession` (401 `auth.session_required`) and
  every admin route answers 401 (`auth.session_required` or `auth.session_expired`) to it — including the five of F7; a member access token is
  refused by `requireFieldWorkerSession` (401); a `field_worker_pariwar_select` token is refused everywhere but its own select route, and
  the member `pariwar_select` token is refused there. A worker never gets `request.session.userId`, an
  admin cookie or an `admin_credentials` row.
- **I5 — `acceptsNewAttributions` is unchanged** — same body, same comment, still no caller; `mayUseWorkerApp` is its own function, its own
  comment, its own test, NOT an alias.
- **I6 — the member path is unchanged.** For a number with any membership (`-560`, `-561`), and for a number with neither a membership nor an
  `active` worker registration, the member verify / select RESPONSES, AUTH EMITS, device cap, words and codes are exactly today's. The one
  addition on the no-membership path: one more keyed hash and its KMS audit row (I7). A failure of the worker lookup AFTER the code is consumed
  is audited like today's membership-lookup failure (`member_login.otp_consume` with `result: 'membership_lookup_error'`) and answers as that
  path answers today. The existing member auth suites stay green unedited; the only additions are the two new kinds.
- **I7 — KMS on the login.** Zero Tier-1 decrypts on every route this row adds or edits. HMACs: member request — 1 (unchanged); member verify —
  1 as today, + ONE worker login hash ONLY when the code is accepted AND the number has no membership (`-560`); the worker select — 0 (the
  select token carries the login hash as `sub`, as the member select token carries the member hash);
  refresh, logout, `/me` — 0. (The backfill decrypts; it is a script, never a route.)
- **I8 — audited, mechanism named.** The session start is `audit.withCompensatingAudit(deps.servicePool, { auditIntent:
  'field_worker.session_started', locator `field_worker/<id>`, mutate })` where `mutate` inserts the principal rows and COMMITs the scope
  transaction (the registration pattern) — ONE chained line per sign-in. Everything else is `emitAuthAudit` with NEW `AuthAuditEventType`
  members (list them in `audit-sink.ts`): `field_worker_login.pariwar_select_issued`,
  `field_worker_login.failure` (a select-step failure), `field_worker_session.refresh`, `field_worker_session.refresh.failure`,
  `field_worker_session.reuse_revoked`,
  `field_worker_session.logout`, `field_worker.session_refused`, `field_worker.self_home_read`; emit locators are `field_worker:<id>` (the
  sink's regex has no `/` — F10); `statusForAuthEvent` maps `field_worker.session_refused` to 403 (failures end in `.failure`, which it maps to 401
  — `_failure` would record 200); a 401 I3 mismatch emits `field_worker_login.failure`, never `session_refused`. The member verify's
  OTP-consume emit is unchanged for the member branches, and on the two WORKER branches it is emitted exactly as today with `result:
  'field_worker_session' | 'field_worker_pariwar_select'` (with `otp_audit_tag`) — a test asserts it. NEVER both a chain line and an emit for one act. No audit `context` or locator carries the
  mobile. These names are audit actions only — NEVER `events_log` types (F10).
- **I9 — the code is read only through the door.** `/me` CALLS `readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId })` with the
  id from I3; the response field is `code`; nothing outside the field-worker module names `attributionCode`, the registry table or
  `resolveAttribution` (the fence also scans `packages/api-client/src` and `packages/contracts/src`).
- **I11 — nothing money.** No `₹`, "commission", "earned", "pending payment", "qualified", "credit" or "payment" in any `field_worker_app` key
  or value, route, DTO field or test id of this row (a gate-style scan; its allow-list is EMPTY here — `13-3b` adds
  `home.notAPaymentStatement` by name).

## Acceptance Criteria

(Parent numbering in brackets.)

1. **[AC1] Sign-in — one login (`-558`).** A person types their number on the member login and requests a code (the member request,
   unchanged — I1). At `POST /api/v1/member/auth/otp/verify`, once the code is accepted, the server resolves memberships (as today —
   ANY membership row in ANY state counts, `-561`); ONLY if there are none (`-560`) does it resolve `active` worker registrations through `field_worker_login_index` (written at REGISTRATION — `-557`) joined to `field_workers` with
   `current_state = 'active'`:

   | Memberships | `active` worker registrations | Response |
   |---|---|---|
   | 0 | 0 (incl. a number whose worker rows are all waiting for approval / suspended / ended — `-558` item 4; row `13-3d` later refuses the first two at joining, `-559`) | `signup_continuation` — today's, unchanged (INTERIM for waiting / suspended until `13-3d`) |
   | ≥ 1 (any state) | (not looked up — `-560`) | today's (`full_session` / `pariwar_select` / today's withdrawn, terminated and rejoin answers), unchanged — also for a number that is an `active` worker's too (none in production; row `13-3d` stops new ones and reports any found) |
   | 0 | 1 | `{ sessionType: 'field_worker_session', accessToken, accessTokenExpiresAt, refreshToken, deviceId, fieldWorkerId, pariwarId }` |
   | 0 | ≥ 2 | `{ sessionType: 'field_worker_pariwar_select', registrations: [{ pariwarId, pariwarName, district }], selectToken }` (`deviceId` is already REQUIRED by the verify body schema, so a missing one is 400 `request.validation`) |

   `POST /api/v1/field-worker/auth/otp/select-pariwar`
   `{ selectToken, pariwarId }` consumes once, re-checks the chosen registration is in the re-resolved set and `active`, completes.
   **Completing a worker sign-in**, in ONE scope transaction for the worker's Pariwar, under `pg_advisory_xact_lock` for that worker (TR28):
   creates — if absent — the `users` row (`identity_type = 'field_worker'` SET EXPLICITLY, `display_name` NULL), the `field_worker_logins` row
   and the `role_grants` self grant, inside the session-start `withCompensatingAudit` (I8); then issues tokens (`typ: 'field_worker_access'`,
   with `device_id`). Two concurrent first sign-ins leave exactly one link, ONE `users` row with `identity_type = 'field_worker'` for that
   worker, and one grant (TR28 — a two-connection test counts them).
2. **[AC2] Isolation of principals.** I4 holds by test: a worker token on `requireMemberSession`, on `requireAdminSession` and on each of F7's
   five routes ⇒ 401; a member token on `requireFieldWorkerSession` ⇒ 401; a worker refresh token at the member refresh route and a member one
   at the worker refresh route ⇒ 401 `auth.invalid_refresh`; the worker select token at the member select route and the member one at the worker select route ⇒
   refused. `login-wall.spec.ts`
   (and `partner-boundary.spec.ts`'s copy) know `FIELD_WORKER_SESSION_GUARD` — carried by BOTH worker guards (`requireFieldWorkerSession` and
   the token-only `requireFieldWorkerToken` on logout, Task 2.5); the allow-list gains ONLY `POST
   /api/v1/field-worker/auth/otp/select-pariwar` and `POST /api/v1/field-worker/auth/token/refresh`. Both carry the member OTP routes' per-IP
   limit (`config: { rateLimit: … }`, the `MEMBER_OTP_IP_RATE` shape).
3. **[AC3] State on every request.** A signed-in worker who becomes suspended or terminated is refused on the very NEXT request (or refresh)
   with 403 `field_worker.not_active` (I2). The app then clears the worker session and snapshot and shows `(auth)/field-worker-refused` with
   the RATIFIED line *"You cannot sign in. Please ask your District Admin."* / *"आप लॉग इन नहीं कर सकते। कृपया अपने ज़िला एडमिन से पूछें।"*
   (`-555` Q2 A) — no state, no reason — and one button back to the login. A worker's Pariwar choice that is no longer `active`, and a
   verify whose single registration leaves `active` between resolving and the completion lock, answer the same 403 (`otp.tsx` routes it to
   the refused screen, never to "invalid code"). A number whose worker rows are all non-`active` and which has no membership gets today's signup in THIS row (`-558` item 4); its refusal at joining
   is row `13-3d`'s (`-559`).
4. **[AC4] Own code.** `GET /api/v1/field-worker/me` (key `field_worker.self_read`, `dimension: 'self'`, value from I3) returns the strict
   shape `{ district, code }` — `district` from `field_workers` (plaintext), `code` from the door (I9). A `null` from the door is an
   invariant breach (every registered worker has a code — F14) ⇒ 500 with a logged error, never a fake. The read is an emit
   `field_worker.self_home_read` (I8). 13.1a's by-hand read and 13.1b's SMS are untouched.
5. **[AC5] Own data only.** Two workers in two districts and two Pariwars: each one's token reads only their own `/me`; the test is RED
   against a mutant guard that trusts the token's `field_worker_id` without the grant, and against one that reads an id from a parameter.
6. **[AC6] Keys.** `field_worker.self_read`, `field_worker.self_read_members`, `field_worker.self_plan` exist; the `field_worker` role holds
   exactly these three; `PERMISSION_CATALOG_VERSION` = 68, 102 keys; scope tests cover BOTH directions of F18's rules (2) and (4) with a real
   self grant. (Confirmed by `-555` Q3 A — no note is written.)
7. **[AC6a] Session life.** The access token lives `memberAccessTtlMs` and carries `device_id`. `POST /api/v1/field-worker/auth/token/refresh`
   rotates in `field_worker_refresh_tokens` with the member's TTL, absolute cap, race grace and reuse ⇒ chain revoke (F5); it re-checks I2
   through `deps.serviceDb` (BYPASSRLS — a plain read on `deps.pool` sees no tenant row); a refused re-check REVOKES the (user, device) chain
   and answers 403 `field_worker.not_active`. `POST /api/v1/field-worker/auth/logout` is guarded by `requireFieldWorkerToken` — signature and `typ`
   ONLY (no state check, no scope transaction — a suspended worker can still log out), revokes the (user, `device_id`) chain and answers 204. The refresh row is inserted AFTER the
   principal's transaction commits, on `deps.pool` (the member `issueFullSession` shape); if that insert fails the sign-in answers 500, the
   principal stays (the next sign-in reuses it) and an emit `field_worker_login.failure` (`reason: 'session_issuance_error'`) follows the
   already-written `session_started` line. The member device cap is NOT copied: a worker may be signed in on more than one phone, each
   with its own chain, and suspension bites on every phone's next request (I2) — a deliberate difference from architecture §2.4's
   delete-on-suspension for members and admins. The phone holds ONE session (AC11).
8. **[AC1, QE15] The login index is complete.** Every worker row, in every state, has exactly one `field_worker_login_index` row after the
   backfill (`-557` items 1, 3); a NEW registration writes it in the same transaction as the registration (both or neither — a test forces the
   insert to fail and finds no worker row and no code); the backfill is idempotent (`ON CONFLICT (field_worker_id) DO NOTHING`), batched,
   audited (one compensating line per decrypt + the KMS hook's lines — TR15), refuses to run without its audit hook, and its hash EQUALS the
   registration hash for the same number (TR37). A check query (workers without an index row) returns 0 after it runs.
9. **[AC12] Mobile-first.** Built from the Story 1.17 design system (Tamagui tokens; no new primitives; NO raw hex in any new file).
   Hindi is the default; operational numbers and the code are Latin digits; the layout holds at 360 dp (Pixel_9 AVD: `adb shell wm size` /
   `wm density` set to a 360 dp width, reset after) and at the AVD's maximum font size; field touch targets use `FIELD_TOUCH_TARGET = 56`;
   TalkBack reads each screen in order and every announcement goes through `lib/announce.ts`; the device pass is RUN and recorded per screen
   (Task 8).
10. **[AC13, code only] Offline.** The worker home query uses `retry: false` and `gcTime: 0`. While it is in flight, the worker's OWN MMKV
    snapshot (if fresh) is shown with its "last updated" line, then replaced by the answer. A load is OFFLINE when it failed with `e instanceof TypeError` (React Native's
    fetch rejects with `TypeError('Network request failed')`) or `e instanceof CallTimeoutError` (the call wrapped in `withTimeout(…,
    CALL_TIMEOUT_MS)`); then the snapshot stays with its "last updated" line; Share and sign-out stay available. EVERY other non-`ApiError`
    (a schema mismatch, a `SyntaxError` from a captive portal's HTML) is the error state, never offline — the app has no `zod` to test
    against (F25). A 401 or 403 is NEVER offline. The snapshot lives 24 hours (TTL + the negative-age guard of
    `death-certificate-view.ts`) and is cleared on sign-out, on a refused refresh, on the neutral refusal and when the worker id changes.
11. **[AC12, guard] The phone's one root guard** (`app/_layout.tsx`) routes by kind:

    | Who is signed in | May be on | Otherwise sent to |
    |---|---|---|
    | (either still loading) | — | nothing — `if (isLoading \|\| workerIsLoading) return` |
    | a worker refusal notice pending | — | `/(auth)/field-worker-refused` (checked right after `terminationNotice`, the SAME pattern: `router.replace` then clear at once; the screen needs no param — its only text is the ratified line) |
    | both (found at load) | — | checked BEFORE the kind branches: `signOutWorker()` (server logout with the stored token, then clear) — the member wins (`-560`) |
    | nobody (⚠ neither session) | `(auth)/*` | `/(auth)/login` (as today; `recordLinkTarget` as today) — the condition becomes `if (!session && !workerSession && !inAuthGroup)` (`session` is the MEMBER session — F23) |
    | a member | everything a member may reach today, `(auth)/otp` included | `/(tabs)` for any other `(auth)` screen AND for `(field-worker)/*` — through the ONE pinned replace site |
    | a worker | `(field-worker)/*` | `/(field-worker)/field-worker` for anything else, `(tabs)` and `(auth)/otp` included (the guard is the worker's only navigator after `signInWorker` — TR30) |

    The member branch's pinned line becomes exactly `} else if (session && ((inAuthGroup && !onOtpScreen) || inWorkerGroup)) {` (with `const
    inWorkerGroup = segments[0] === '(field-worker)'`), and `link-target.test.ts`'s branch-opener string is edited ON PURPOSE to it, the reason
    in the test; every other F23 pin stays as is. No comment quotes `router.replace('/(tabs)')` or `router.replace('/(auth)/login')` (the pins
    read the raw file). The worker home is reached by its path, never `'/'` (TR9). The effect's deps gain `workerSession`, `workerIsLoading`,
    `workerRefusalNotice`, `clearWorkerRefusalNotice`, `signOutWorker` — never `t`. Order in the effect: loading → `terminationNotice` → the
    worker refusal notice → both → nobody → member → worker; the worker `replace` sits after the member branch (no `router.replace` may stand
    between `recordLinkTarget(…)` and the login replace). Test rows include: a worker on `(tabs)` and on `(field-worker)` is NEVER sent to the
    login.
12. **[AC12, `-558` item 3 as narrowed by `-560`, `-561`] Sign-out — worker and member; no switch.** The worker home has sign-out
    (`signOutWorker`: the server logout with the STORED token — never through `getWorkerAccessToken`, which could refresh first and raise a
    refusal — wrapped in `withTimeout(…, CALL_TIMEOUT_MS)`, then clear locally regardless, so it works offline); the guard then sends nobody to
    the login. **Every member** gets an understated "Sign out" entry on member Home (`components/settings/SignOutEntry.tsx`, `-561`), placed
    directly ABOVE `<WithdrawalEntry />` (withdrawal stays last; after `<DataExportEntry />`). Tapping it asks first with the APPROVED line (Task 5.6's
    table): *"Sign out? Anything you have not sent on this phone will be lost."*; Yes ⇒ a
    busy state ⇒ `await signOut()` (the member's existing function — it clears drafts, caches and the link target and calls the server logout;
    on a throw: stay, show an error, do not navigate) ⇒ the guard shows the login. No ⇒ the dialog closes. There is NO role choice and NO phone
    flag (`-560`).
13. **[AC15] Nothing else moves.** The reach fence passes with exactly ONE reviewed edit (the worker guard's file added to `PARIWAR_WRITERS`)
    — no other code of this row assigns `.pariwarId` (TR1); the door file and its eleven exports are unchanged; `acceptsNewAttributions` and
    the `field_workers` guard function are untouched; 13.1–13.2 behaviours and tests are green with exactly these ON-PURPOSE edits:
    `registration.spec.ts` (h)'s HMAC count 1 → 2 (F14), the TR35 mocks extended; the member auth suites green unedited (I6); member Home's existing source pins green; the session-layer
    source pins of F22 / F23 pass unedited except `link-target.test.ts`'s branch opener (AC11), edited with the reason; `ci:local` is green on a
    fresh container.

## Tasks / Subtasks

- [x] **Task 0 — preflight and records (NO code before 0.1)** (AC: 1, 8)
  - [x] 0.1 `git fetch origin`; re-run the NUMBERS scan over every ref and worktree (decisions — next free `-562`; migrations + journal `when`;
    catalog; ledger label — the `07e` collision in the header); re-grep `.decision-log.md` from `-561` on for "13.3" / "13-3" / "field worker".
    Re-verify F4, F5, F9, F10, F14, F19, F22, F23, F24 by FUNCTION (the ones that shape the design). Confirm `FIELD_WORKER_LOGIN_NAMESPACE`'s
    sentinel is unused (`grep -rn "00000000-0000-0000-0000-00000000000"` over `packages/` and `apps/` src; the `…0002` hits in
    `contracts/tests/type-assignability.test.ts` are `streamId` fixtures — pick a value that collides with no namespace constant and say so in
    the const's comment). Re-read the member verify's error strings (the Errors table).
  - [x] 0.2 QA1 put to BigDev — **DONE 2026-12-07:** *"At registration (Recommended)"*.
  - [x] 0.3 Author-commit `2026-12-07-557` committed ALONE (`f6959f57`); story v1.1; the `epics.md` 13.3a dated line.
  - [x] 0.4 **DISCHARGED by [`2026-12-07-559`](../../.decision-log.md#decision-2026-12-07-559)** (Trustee-ratified, DR + KB: *"go with option A"*) —
    the number check is row `13-3d` (KD15). History: the note `trustee-panel-routing-note-2026-12-07-13-3a-worker-member-same-number.md` was
    written (`32e457c6`), sent 2026-12-07 (BigDev: *"panel note sent"*; E4 10/10 after sending) and ruled the same day. It did NOT carry the
    `-555` Q2 A NARROW or the two-Pariwar edge as TOLD lines — owed (KD16).
  - [x] 0.5 Author-commit `2026-12-07-558` (one login) committed ALONE (`8071671b`); story v1.2; the `epics.md` 13.3a dated line.
  - [x] 0.6 Author-commits `2026-12-07-560` (`71f91a68`, no role choice / switch) and `2026-12-07-561` (`10188d2c`, any membership counts; the
    member sign-out entry), each committed ALONE; story v1.5 / v1.6.
- [x] **Task 1 — migrations and the domain** (AC: 1, 3, 7, 8; I5)
  - [x] 1.1 `0231_field-worker-identity-type.sql`: `ALTER TYPE "identity_type" ADD VALUE IF NOT EXISTS 'field_worker';` ALONE (TR23); and
    `packages/domain/src/schema/users.ts` `identityTypeEnum = pgEnum('identity_type', ['admin', 'field_worker'])`.
    `0232_field-worker-login.sql`:
    `field_worker_login_index (field_worker_id uuid PK, pariwar_id uuid NOT NULL, blind_index text NOT NULL, created_at)` + a non-unique index
    on `blind_index` + composite FK `(pariwar_id, field_worker_id)` → `field_workers (pariwar_id, field_worker_id)`
    (`field_workers_pariwar_worker_uq`); tenant-isolated select + insert policies; `GRANT SELECT, INSERT` to `twt_app`, and `GRANT SELECT,
    INSERT` to `twt_service` (the login lookup reads it on the BYPASSRLS `servicePool`; the backfill writes on the service login — the
    `contribution_projection_coverage` precedent).
    `field_worker_logins (field_worker_id uuid PK, user_id uuid NOT NULL UNIQUE → users ON DELETE CASCADE, pariwar_id uuid NOT NULL,
    created_at)` + the composite FK; tenant select + insert policies; `GRANT SELECT, INSERT` (the `0202` construct — NO row lock is ever taken on
    it; TR28).
    `field_worker_refresh_tokens (id, user_id → users ON DELETE CASCADE, field_worker_id, pariwar_id, device_id, token_hash UNIQUE, expires_at,
    rotated_at, revoked_at, created_at)` — the `member_refresh_tokens` posture exactly (global, `policies/member-auth-rls.ts`).
    `ENABLE` + `FORCE ROW LEVEL SECURITY` on all three. NO SQL in the run names `'field_worker'` as an `identity_type` value (TR23). Journal
    entries by hand (F9). `piiColumn(2, 'field_worker_login')` on `blind_index`. Drizzle schemas exported from `schema/index.ts`, policies from
    `policies/index.ts`; one RLS regression spec per table.
  - [x] 1.2 `FIELD_WORKER_LOGIN_FIELD_CLASS` + `FIELD_WORKER_LOGIN_NAMESPACE` in `encryption/field-classes.ts`, exported through
    `encryption/index.ts` and the `encryptionRuntime` re-export (F19); domain helpers `fieldWorkerLoginIndex(e164, enc)` and
    `fieldWorkerLoginIndexMany(e164s, enc, audit: { pariwarId, purpose })` — the FIXED namespace is passed INSIDE both (the `mobileBlindIndex` /
    `mobileBlindIndexMany` shape); a caller can NEVER pass a Pariwar into the hash (the real Pariwar goes only in `audit.pariwarId`). Tests:
    differs from `fieldWorkerMobileIndex` and `mobileBlindIndex` for the same number; `fieldWorkerLoginIndexMany([x])[0] ===
    fieldWorkerLoginIndex(x)` with two different `audit.pariwarId`s (footgun #78).
  - [x] 1.3 `mayUseWorkerApp(state)` in `field-worker/state.ts` with its own comment and test (`active` only); `acceptsNewAttributions`
    untouched (I5); one test asserts the two are DISTINCT symbols that agree on every state today.
  - [x] 1.4 The index WRITER (`-557`): a domain writer `fieldWorker.insertLoginIndex(client, { fieldWorkerId, pariwarId, blindIndex })`; in
    `field-worker/handlers.ts` register's `run`, AFTER `assertDistrictRecorded`, compute `fieldWorkerLoginIndex` from the SAME normalised E.164
    `sealFieldWorkerIdentity` receives (TR37) — beside it, not inside it, through a NEW export `fieldWorkerLoginIndexFor(e164, enc)` in `field-worker-crypto.ts` that
    wraps the domain helper (TR35) — and insert the row inside the same `withCompensatingAudit`
    `mutate` as `registerFieldWorker` + the code allocation (both or neither). `approval-handlers.ts` is NOT edited. ON PURPOSE:
    `registration.spec.ts` (h)'s control `toHaveBeenCalledTimes(1)` → `2` (the unlisted-district leg stays `not.toHaveBeenCalled()`, proving the
    hash is after `assertDistrictRecorded`); `field-worker-crypto.ts`'s header *"TR5: three per registration"* → four.
  - [x] 1.5 The BACKFILL `apps/jobs/src/field-worker-login-index-backfill.ts` (+ a `package.json` script), the
    `contribution-projection-backfill.ts` structure (`SERVICE_DATABASE_URL ?? resolveConnectionString()`, `--all`), but enumerating Pariwars with
    `SELECT DISTINCT pariwar_id FROM field_workers`. **The KMS audit hook:** `apps/jobs` has none (F19) — build one for jobs (a by-value copy of
    `createKmsAuditHook` + its event mapper, which need only `audit.writeAuditEntry` from `@twt/domain`, OR move them into `@twt/domain`
    `audit` and import from both apps — pick one and say why in the Completion Notes); the script refuses to start if
    `encryption.kms.auditHook` is not installed. Per Pariwar, per batch: decrypt each worker's mobile, each decrypt wrapped in ITS OWN
    `withCompensatingAudit` line (`field_worker.login_index_backfill_mobile_decrypted`, locator `field_worker/<id>` — the jobs-sweep shape,
    `-557` item 3's *"one audited Tier-1 decrypt … per worker"*), then `fieldWorkerLoginIndexMany` OUTSIDE any transaction (one audit line per
    batch), then insert `ON CONFLICT (field_worker_id) DO NOTHING`. Print the per-Pariwar counts and the check query's result.
- [x] **Task 2 — the one login, the principal, the guard** (AC: 1, 2, 3, 5, 7; I1–I4, I6–I8). All identity queries live in
  `apps/api/src/modules/auth/` (TR38).
  - [x] 2.1 `apps/api/src/modules/auth/field-worker/`: `field-worker-auth.repo.ts` (resolve `active` registrations by login hash on
    `servicePool` joined to `field_workers` + `pariwar_passport` for `pariwarName` — F4's derivation — and `district`; the principal reads and
    writes; refresh rows), `field-worker-auth.service.ts` (`completeFieldWorkerLogin`, `issueFieldWorkerSession`, `rotateFieldWorkerRefresh`),
    `field-worker-auth.handlers.ts` + `field-worker-auth.routes.ts` (`otp/select-pariwar`, `token/refresh`, `logout`), mounted in
    `apps/api/src/server.ts` (F34).
  - [x] 2.2 The member verify EXTENSION (`member-auth.handlers.ts` `otpVerify`, I6): after the code is accepted and the member hash resolved,
    and ONLY when the number has NO membership row in any state (`-560`, `-561`), compute `fieldWorkerLoginIndex` and resolve `active` registrations; branch per AC1's
    table; every row with a membership, and 0/0, falls through to today's code UNCHANGED. `field_worker_pariwar_select`: `deviceId` required
    (the body schema already requires it), a jti in `member_pariwar_selects` (its `mobile_blind_index` column holds the worker login hash), JWT 5 min
    (`pariwarSelectTtlMs`) with claims `{ typ, sub: <login hash>, device_id, device_label?, masked_mobile?, jti }`. `member-auth.routes.ts` is
    NOT edited. Extend `MemberJwtClaims` with `FieldWorkerAccessClaims` (incl. `device_id`) and `FieldWorkerPariwarSelectClaims`.
    Every new kind's failure codes reuse the member strings (Errors table). On the two worker branches emit `member_login.otp_consume` with
    `result: 'field_worker_session' | 'field_worker_pariwar_select'` and the `otp_audit_tag` (I8); a lookup failure follows today's
    `membership_lookup_error` path (I6). The worker select step's repo function reads and consumes `member_pariwar_selects` (name it in the
    member auth repo beside `consumePariwarSelect`, which it reuses).
  - [x] 2.3 **Complete** (`completeFieldWorkerLogin`, TR28): `openScopeTx(deps, pariwarId)`; `SELECT pg_advisory_xact_lock(hashtext('field_worker_login:'
    || $fieldWorkerId))`; read `field_workers.current_state` (`mayUseWorkerApp`, else 403) and the link; inside `withCompensatingAudit`'s `mutate`
    (I8): if no link — insert `users` (explicit `identity_type`), the link, and the grant (insert the grant only if no `self` grant exists for that
    user and worker); COMMIT as the LAST statement of `mutate` (the registration
    pattern); the `users.id` is minted BEFORE `withCompensatingAudit` so its intent line can carry `actorId`; `closeScopeTx(…, false)` in a
    `finally` (a no-op after the commit). Then `issueFieldWorkerSession` (refresh row on `deps.pool`, AC7; its failure emit per AC7). Do NOT set `requestContext.pariwarId` or assign
    `.pariwarId` anywhere here — pass `pariwarId` explicitly to `emitAuthAudit`, as `completeMemberLogin` does (the fence — TR1).
  - [x] 2.4 `token/refresh` — rotate per F5 in `field_worker_refresh_tokens`; I2 re-check via `deps.serviceDb`; refused ⇒ revoke the chain + 403.
    `logout` — `preHandler: [requireFieldWorkerToken(deps)]` (Task 2.5), revoke by (user, `device_id`), 204; empty body accepted (TR18). Both
    public routes (`select-pariwar`, `refresh`) carry the per-IP limit (AC2).
  - [x] 2.5 `requireFieldWorkerSession` (`auth/shared/field-worker-session-guard.ts`, tagged `FIELD_WORKER_SESSION_GUARD` exactly as the member
    guard tags itself): verify; `typ === 'field_worker_access'` else 401; `openScopeTx(deps, token.pariwar_id)`; in that transaction read the
    link row, `field_workers.current_state`, `users.status` and the worker's `role_grants` (I2, I3); refuse per I2 / I3 (the refusal is an emit
    `field_worker.session_refused`); set `request.scopeTx`, `request.scopeGrants`, `requestContext.actorId` (= user id),
    `requestContext.pariwarId`, and a typed `request.fieldWorker = { fieldWorkerId }` (declare it in `apps/api/src/types.ts`). Add the file to
    `PARIWAR_WRITERS` (the ONE fence edit — TR1). It reads NO feature flag (`governance_boundary.yaml`). In the SAME file, a second, light
    guard `requireFieldWorkerToken`: verify + `typ === 'field_worker_access'` only — no scope transaction, no state read — tagged with the
    SAME `FIELD_WORKER_SESSION_GUARD` symbol, used by logout only; teach `login-wall.spec.ts`'s `hasSessionGuard` and `partner-boundary.spec.ts`'s
    copy the tag. It assigns no `.pariwarId` (the fence).
  - [x] 2.6 Tests (AC1, AC2, AC5, AC7): every AC1 row incl. 0/0 with only waiting / suspended / ended worker rows ⇒ `signup_continuation`
    byte-identical to a stranger's (⚠ an INTERIM pin for waiting / suspended — name `13-3d` in the test title; `13-3d` inverts it); a number
    with a WITHDRAWN or TERMINATED membership that is also an `active` worker's ⇒ today's member answer (`-561`); the member suites unedited (I6); every row of I4; the five F7 routes; the two-worker / two-Pariwar adversarial test with AC5's
    two mutants; TR28's two-connection race; a worker `users` row has no `admin_credentials` row and the admin login refuses it (assert, do not
    assume); TR31's reader sweep; I7's HMAC counts (KMS spy).
- [x] **Task 3 — keys and `/me`** (AC: 4, 5, 6; I7, I9, I11)
  - [x] 3.1 Mint the three keys in `SEED_PERMISSION_KEYS` with the header note block (F18); the `field_worker` bundle gets exactly the three;
    `PERMISSION_CATALOG_VERSION` 68. Edit ON PURPOSE: `permissions.test.ts` (68, 102), the THREE `roles.test.ts` pins (F18), the `scope.ts`
    comment at rule (4) (this row is the live requirement — name it, change no logic), the stale comments of F18 and F35. Leave historic-version
    fixtures alone.
  - [x] 3.2 `apps/api/src/modules/field-worker-self/` (mounted in `server.ts`): `GET /api/v1/field-worker/me`: `preHandler: [fieldWorkerSession,
    requirePermissionHook(deps, 'field_worker.self_read', { dimension: 'self', resolveValue: (req) => req.fieldWorker.fieldWorkerId })]`; the door
    call; strict response `FieldWorkerSelfHome = z.object({ district: z.string(), code: z.string().regex(/^\d{6}$/) }).strict()`; emit audit.
    Contracts: the two verify variants in `members/auth.ts`; the worker select / refresh / logout / `/me` DTOs in
    `field-workers/self.ts`; OpenAPI registered and `openapi/v1.yaml` re-emitted (F12). Contracts tests sit outside `tsc` — a new required
    field breaks fixtures (memory).
  - [x] 3.3 KMS-spy test (I7). I11's scan over this row's keys, values, routes, DTO fields and test ids.
- [x] **Task 4 — mobile session, guard, client** (AC: 2, 3, 7, 10, 11, 12)
  - [x] 4.1 `lib/worker-session.ts` (no React; the `session.ts` shape): SecureStore keys `twt.fw.accessToken`, `twt.fw.accessTokenExpiresAt`,
    `twt.fw.refreshToken`, `twt.fw.fieldWorkerId`, `twt.fw.pariwarId`; `loadWorkerSession()` null unless all present; `getWorkerAccessToken({
    force?: boolean })` with its OWN `refreshInFlight` (force ⇒ refresh even if not near expiry), raw `fetch` to
    `/api/v1/field-worker/auth/token/refresh`, a 403 `field_worker.not_active` ⇒ clear + the refusal notice; any other 4xx ⇒ clear (no notice); a module-level
    `setWorkerNotActiveHandler(fn)` (the `setTerminatedDuringRefreshHandler` shape) is the ONE way the notice is raised — by refresh AND by the
    client wrapper (Task 4.4);
    `twt.deviceId` reused via `getDeviceId()`. The member `session.ts` is NOT edited.
  - [x] 4.2 `lib/worker-session-context.tsx`: `WorkerSessionProvider` (between `SessionProvider` and `Provider`; it imports the `queryClient`
    singleton as `session-context.tsx` does), `useWorkerSession()` → `{ workerSession, isLoading, signInWorker(full), signOutWorker(),
    workerRefusalNotice, clearWorkerRefusalNotice }`; `signInWorker` calls `clearLinkTarget()`; `signOutWorker`
    (AC12 — stored token, `withTimeout`, clear regardless) and both refusal paths call `clearFieldWorkerSnapshot(fieldWorkerId)` and remove `['field-worker', …]` queries.
    `session-context.tsx` is NOT edited (F22's pins stay untouched).
  - [x] 4.3 `app/_layout.tsx`: AC11's table — the exact member branch line, the loading line, the refusal notice right after `terminationNotice`
    (same pattern), the both-sessions rule, the CHANGED nobody condition, the order, the deps; register `(field-worker)` as a `Stack.Screen`
    with `headerShown: false` (NOT between the 12.3 / 3.17 comments and their screens — F23); `(auth)/field-worker-refused.tsx` needs no
    registration (F25). **Test method:** export a `useRootGuard()` hook (or `RootLayoutNav`) from `_layout.tsx` — the literal
    `router.replace(…)` calls stay in its effect, so every pin still finds them — and render it in `tests/unit/root-guard-worker.test.ts`
    (`.test.ts`, NEVER `.tsx`; `// @vitest-environment jsdom`; `createElement`; mock `expo-router` and both session hooks — the
    `language-screen-render.test.ts` pattern), one case per AC11 row. Edit `link-target.test.ts`'s branch-opener string ON PURPOSE with the reason.
  - [x] 4.4 `createFieldWorkerClient(opts)` in `packages/api-client/src/index.ts` (selectPariwar, logout, me) on `createApiCallers`, and the member
    auth client's `verifyOtp` typed with the widened union; `lib/field-worker-api.ts` wiring `getWorkerAccessToken` and WRAPPING every call. Client
    rule (in that wrapper): a 403 `field_worker.not_active` ⇒ the refusal path (the ratified line); a 401 ⇒ ONE `getWorkerAccessToken({ force: true })` retry, then
    `signOutWorker()` to the login WITHOUT the ratified line. The ratified line is ONLY for 403 `field_worker.not_active`. A 403
    `field_worker.not_active` calls the not-active handler (Task 4.1). No comment in these files uses the word "report" (the microcopy gate).
- [x] **Task 5 — the screens** (AC: 1, 3, 9, 10, 11, 12)
  - [x] 5.1 `(auth)/otp.tsx` (edited): `field_worker_session` ⇒ `await signInWorker(res)` and NO navigation (the guard sends the worker home —
    TR30); `field_worker_pariwar_select` ⇒ render `WorkerPariwarSelect` inline (each row `pariwarName` + `district` — TR36; the select token held
    in component state, never in params or storage). The member branches (`full_session`, `signup_continuation`, `pariwar_select`) are
    UNCHANGED. The outer catch gains ONE branch AHEAD of the generic ternary: `e.code === 'field_worker.not_active'` ⇒
    `router.replace('/(auth)/field-worker-refused')` (the `terminated-surface.test.ts` style); `WorkerPariwarSelect`'s 403 does the same.
    `otp.tsx` stays the ONE `takeLinkTarget` consumer (F24). No raw hex beyond its existing `#1E8E3E` / `#C0392B`; new copy lives in the components (namespace `field_worker_app`).
  - [x] 5.2 `(auth)/field-worker-refused.tsx`: the RATIFIED line verbatim (AC3) and one button back to `/(auth)/login`. Nothing else.
  - [x] 5.3 `(field-worker)/_layout.tsx` + `(field-worker)/field-worker/index.tsx` — the home: *"Namaste"* (no name — QE12), district, the code in
    large Latin digits with an accessible label that reads the digits one by one, **Share** (`lib/field-worker-share.ts` — COPY `invite-share.ts`'s
    guard, do not import it; the message is the worker's own words with the Trust's name from `configuredTrustName()` and a `_no_name` variant
    — e.g. *"My {trustName} field worker code is 123456."* / *"My field worker code is 123456."* — Hindi by BigDev), sign-out, the "last
    updated" line (a NEW pure helper `formatUpdatedAt(date, locale)` in `lib/field-worker-snapshot.ts`: `toLocaleTimeString(locale === 'hi' ?
    'hi-IN-u-nu-latn' : 'en-IN', …)` in try/catch, Latin digits — not inline in a screen, F31). Empty / loading states OUTSIDE any list (TR7).
  - [x] 5.4 `components/settings/SignOutEntry.tsx` on member Home (AC12, `-561`): directly above `<WithdrawalEntry />`; an understated row in the
    house style of the other settings entries (no raw hex); its confirm; `await signOut()`; copy in `common.json` (hi, en) under
    `settings.sign_out.*` (member-facing); a source test pinning `<DataExportEntry />\s*<SignOutEntry />\s*<WithdrawalEntry />` and that it calls
    `signOut(`; re-run Home's existing pins (F25). (The v1.5 member Home SWITCH stays removed — `-560`.)
  - [x] 5.5 `lib/field-worker-snapshot.ts` per AC10 (`mmkvStorage` behind an injectable `SyncStorage` seam — the `app-language.ts` shape; key
    `field-worker-home:<fieldWorkerId>`, `{ writtenAt, data }`, the death-certificate TTL guard); the query key `['field-worker', fieldWorkerId,
    'me']` with `gcTime: 0`, `retry: false` (TR6); `lib/touch-targets.ts` exports `FIELD_TOUCH_TARGET = 56` (the private copies are NOT
    refactored — KD14).
  - [x] 5.6 Copy: `field_worker_app.json` (hi, en) registered in `catalog.ts` (two imports, two map entries, `KNOWN_NAMESPACES`) with a test
    resolving a real key; `lib/field-worker-i18n.ts` `useFieldWorkerT()`; the RATIFIED refusal lines verbatim; `microcopy.yaml`: the namespace in
    `copy_globs`, every new screen / component / lib in `code_globs` FILE BY FILE (a glob ending in `**` matches nothing — F31) — prove the
    gate has teeth by planting a hex once and seeing it fail (TR14); no fursat-pressure word; Latin digits only. ⭐ Show BigDev every Hindi
    line before landing ([[user_bigdev_reads_hindi_member_copy]]) — the refusal lines are ratified and NOT re-asked. ⭐ **APPROVED COPY
    (BigDev, 2026-12-07: *"Hindi is fine"*, then for the confirm: *"Just use "Sign out? Anything you have not sent on this phone will be
    lost.""*)** — use character for character; any OTHER new line still goes to BigDev before landing:

    | Where | English | Hindi |
    |---|---|---|
    | Member Home entry | Sign out | साइन आउट करें |
    | Sign-out confirm | Sign out? Anything you have not sent on this phone will be lost. | साइन आउट करें? इस फ़ोन पर जो भी आपने अभी तक नहीं भेजा है, वह मिट जाएगा। |
    | Confirm buttons | Yes, sign out / No | हाँ, साइन आउट करें / नहीं |
    | Worker Pariwar choice | Choose your Pariwar | अपना परिवार चुनें |
    | Refused screen button | Back to sign in | लॉग इन पर वापस जाएँ |
    | Worker home greeting | Namaste | नमस्ते |
    | Worker home labels | Your district / Your field worker code | आपका ज़िला / आपका फील्ड वर्कर कोड |
    | Worker home buttons | Share / Sign out | शेयर करें / साइन आउट करें |
    | Share message | My {trustName} field worker code is {code}. | मेरा {trustName} फील्ड वर्कर कोड {code} है। |
    | Share message (no Trust name yet) | My field worker code is {code}. | मेरा फील्ड वर्कर कोड {code} है। |
    | Offline line | You are offline. Showing your saved code. | आप ऑफ़लाइन हैं। आपका सेव किया हुआ कोड दिखाया जा रहा है। |
    | Last updated | Last updated {time} | आख़िरी बार अपडेट: {time} |

    The sign-out confirm (member Home) keys go in `common.json` (`settings.sign_out.*`); every worker line in `field_worker_app.json`.
    The Share line's e.g. in Task 5.3 is superseded by this table.
- [x] **Task 6 — tests and gates** (AC: 2, 5, 6, 13)
  - [x] 6.1 Stubs call the real `t()` for every new key ([[feedback_stub_must_call_not_transcribe]]); `login-wall` + `partner-boundary`; the fence
    (one edit); the door pin (unchanged); microcopy; `catalog-registration`; the F22 / F23 source pins (green, or edited on purpose with a
    reason — only `link-target.test.ts`'s opener); the root-guard test of Task 4.3 (one case per AC11 row); AC12's two sign-outs; the snapshot TTL incl. a future
    `writtenAt`; `otp.tsx`'s new branches (incl. that a worker session never navigates from `otp.tsx`); **friction budget:** add a
    `friction-budget.md` row (payer: field worker — mobile + OTP at sign-in; protects: session security; forced; and the member sign-out
    confirm) or a `**Story 13.3a disposition
    (…)**` block (F36), hand-formatted ([[project_prettier_not_enforced]]); typed routes generated and `tsc` run both with and without
    `.expo/types` ([[project_mobile_typed_routes_worktree]]); `contracts:check-openapi-determinism`.
  - [x] 6.2 `ci:local` on a FRESH container; record every attempt ([[project_live_db_test_gotchas]], [[project_known_livedb_test_failures]]).
- [x] **Task 7 — seed, then run the backfill once locally** (AC: 8): there is no worker seed (F37) — register and approve workers THROUGH THE API
  with an admin session (the admin browser-pass launcher / cookie helper; ask for the `db:migrate` permission rule FIRST), in two Pariwars incl.
  one number live in both and one number that is also a member's — made MEMBER-FIRST (an active worker-only number can never reach
  signup), or by signing up while that worker is still `pending_kyc` and then approving (it must open the MEMBER app — `-560`); to exercise the backfill, delete the index rows the registrations wrote in the
  dev DB (dev only), run it, record the counts, the audit lines it wrote and the check query (0).
- [x] **Task 8 — device pass (run it yourself, record per screen — [[feedback_run_emulator_pass_without_asking]])** (AC: 3, 9, 10, 11, 12)
  - [x] 8.1 Rebuild the debug APK first if the native tree is stale; the AVD reaches the API by `adb reverse tcp:3000 tcp:3000` (or
    `EXPO_PUBLIC_API_URL` = `10.0.2.2`); read each code from the API's stdout (`devCode` — F37). Pixel_9 AVD, Hindi, TalkBack. **Worker legs
    FIRST:** member login with a worker-only number → code → home → (a number live in two Pariwars ⇒ the inline select) → Share (confirm Android
    offers a **Copy** target; if NOT, record it — Task 9.1's conditional line) → hardware Back on the worker home → network off, cold start
    TWICE (the snapshot shows; Share works) → maximum font size and 360 dp by `wm size` / `wm density` (reset after) on the worker screens → an
    officer suspends the worker ⇒ reopen or cold start (the home fetches on mount only) ⇒ the refused screen with the ratified line → sign in
    again ⇒ sign-out from the worker home. **Member legs LAST:** a number that is both a member's and a worker's ⇒ the MEMBER app opens (no
    choice — `-560`) → Home's "Sign out" ⇒ the confirm ⇒ the login (`-561`) → a waiting-for-approval or suspended worker who is not a member
    signs in ⇒ member signup (INTERIM, as today; `13-3d` will refuse it) — then `adb shell pm clear <pkg>` (record that it wipes the stored
    language and `twt.deviceId`). TalkBack text via TAB / D-pad focus + TTS off; enabled state by `uiautomator dump`
    ([[project_installed_debug_apk_cannot_reach_metro]]).
- [ ] **Task 9 — records at landing** (written AFTER the fast-forward, the 12.4b / 12.6 / 13.3 precedent)
  - [ ] 9.1 Roster: Row 64 (d) dated line (`13-3a` landed); Row 64 (c) stays OPEN (the form's purposes vs sign-in, the audit, AND the login index
    — a fixed-namespace hash of EVERY worker's number incl. never-approved and ended ones, the backfill decrypting each once — BigDev with counsel);
    a Row 64 dated line: *13-3a has NO off-switch of its own — worker sign-in rides the member login and goes live in production with it
    (template 15 DLT-registered, Rows 30 (b) / 32); Row 64 legs (c) and (e) (`13-3d` landed) must be met BEFORE then, or the member login held*; Rows 30 (b) / 32 unchanged (template 15 not
    yet DLT-registered ⇒ no code is delivered in production); Row 53 (a) observation re-stated for the login index (incl. cross-Pariwar
    linkability of one number) and the phone snapshot (code + district only). `deferred-work.md`: 13.1 C1, 13.2 C5 and 13.1a C3 → BUILT (each
    item's own words — [[feedback_closure_language_precision]]); 13.1 C8 → `mayUseWorkerApp` BUILT and the state half (*"whether a worker sees
    their own state and reason code"*) RULED by `-555` Q2 A and BUILT; `mayPlanVisits` still `13-3c`'s. `epics.md`: the 13.3a block → built; a
    dated line under 13.1e (KD10 — correcting its *"The link table's keys cascade from both `field_workers` and `users`"*: no cascade ever fires);
    IF the device pass found no Copy target, a dated line under Story 13.3's VARIANCES dropping "copy" BY NAME. `deferred-work.md`: the
    told lines owed to the Panel (KD16), until a note carries them. Row `review` → `done`.

## Dev Notes

### Current state (what this story changes, what it must preserve)

- **Today:** the worker has no principal (F8: `identity_type` = `admin` only); officers' routes and screens exist and are untouched except the
  ONE index-writer edit in 13.1's registration route (`-557`). The member login serves members only.
- **Changes:** an enum value; three tables; a field class + namespace; the member verify (two new kinds); a worker auth module (select, refresh, logout) and a guard; `/me`; three keys; a JWT claims union; an audit event union;
  contracts + OpenAPI; an API client; a worker session + context beside the member one; the root guard; `otp.tsx`'s new branches; one new
  `(auth)` screen; the worker home; the member Home "Sign out" entry (`-561`); a copy namespace + `common.json` keys; the microcopy config; a jobs KMS audit hook and the backfill script.
- **Preserves:** `field_workers` (no column — TR2) and its guard function; 13.2's door file and its eleven exports (TR1); `acceptsNewAttributions`
  (I5); the member OTP REQUEST (not edited); the member verify / select / refresh paths for members (I6); `login.tsx`, `session.ts` and
  `session-context.tsx` (not edited); every member screen except member Home's ONE added entry (`-561`); 13.1a's code read and 13.1b's SMS; template 15's words.

### Errors (routes this row adds or edits)

| Status | Code | When |
|---|---|---|
| 401 | `auth.session_required` (existing) | no / wrong-`typ` / expired worker token; I3 mismatch |
| 401 | `auth.invalid_otp` (existing) | the member verify's bad-code cases, unchanged |
| 400 | `request.validation` (existing) | a verify without `deviceId` — the body schema already requires it (`auth.device_id_required` cannot be reached) |
| 401 | `auth.invalid_select_token` / `auth.invalid_select` / `auth.select_token_consumed` (existing) | the new select step reuses the member select's codes |
| 401 | `auth.invalid_refresh` / `auth.refresh_concurrent` (existing) | the member refresh codes, reused |
| 403 | `field_worker.not_active` (NEW — the only new code) | I2 — never at the member request; at verify ONLY when the single registration leaves `active` between resolving and the completion lock (AC3) |
| 403 | `authz.forbidden` (existing) | the permission hook refuses |
| 429 | `rate_limit.exceeded` (existing) | the member limits, unchanged |
| 400 | `request.validation` (existing) | a body that fails its Zod schema |

There is no error-code registry (F11) — reuse the strings exactly; re-read them from the member handlers at Task 0.1.

### Traps (TR)

- **TR1 — the door and its fence.** CALL `readAttributionCodeForRequest`; do not edit the door file (its stale header line stays); the ONE fence
  edit is `PARIWAR_WRITERS` (exact-match assertion — add the guard's path, nothing else). The fence flags ANY `.pariwarId =` assignment in
  `apps/api/src` — the sign-in completion and every other new file pass `pariwarId` as an argument, never assign it. Never name
  `attributionCode`, the registry table or `resolveAttribution` outside the module; the DTO field is `code`.
- **TR2 — no new column on `field_workers`.** Its guard makes later columns immutable; every new fact lives in the new tables.
- **TR6 — the shared persister is plaintext and drops errored queries.** Worker queries carry `gcTime: 0`; the offline view is the worker's own
  snapshot ([[project_query_gctime_blinds_removal_tests]]).
- **TR7 — Fabric empty→populated crash** — states outside lists ([[project_fabric_flatlist_empty_populated_crash]]).
- **TR9 — never route to `'/'`** ([[project_expo_router_slash_resolves_to_claim_index]]); the worker home is `/(field-worker)/field-worker`.
- **TR10 — a fresh sign-in can stack two Homes** — the session-start audit is SERVER-side, never a mount effect
  ([[project_fresh_signin_stacks_two_homes]]).
- **TR11 — TalkBack drops identical announcements** — `lib/announce.ts` only ([[project_talkback_drops_identical_announcement]]).
- **TR12 — Tamagui `Button`** — `noTextWrap` + own `Text`; explicit `accessibilityState={{ disabled }}` ([[project_tamagui_button_text_one_line]],
  [[project_tamagui_disabled_a11y_state_stale]]).
- **TR13 — a timeout is an unknown outcome** for verify (its member branches unchanged) and the WORKER select (it writes a session): lock the form, retry the same payload
  ([[feedback_timeout_is_unknown_outcome_not_failure]]). A retried verify after a burned code shows `auth.invalid_otp`'s line — offer "send a new
  code"; a replayed select token shows the select's consumed line — offer starting over.
- **TR14 — microcopy** — the namespace in `copy_globs`, every new mobile file in `code_globs`; NO raw hex in any new file (Tamagui tokens) —
  `flag_color_literals` fails any hex without a per-file allow entry; list files one by one (no trailing `**` — F31); `report` / `receipt` / `invoice` fail even in comments of those files; no
  inline `Intl` formatting ([[project_microcopy_gate_scans_admin_code]]).
- **TR15 — every HMAC and DEK unwrap is a KMS audit row under a global lock** ([[project_kms_audit_per_hmac_global_lock]]); the API's hook is
  fire-and-forget (no request latency); `apps/jobs` has NO hook until Task 1.5 builds one; the backfill uses `fieldWorkerLoginIndexMany` (one
  line per batch, outside a transaction) and one compensating line per decrypt.
- **TR16 — idempotent writes** — not used by this row's routes (OTP / verify / select / refresh are not `Idempotency-Key` routes in the member
  module either); do not add one.
- **TR18 — Fastify** — rate-limit pre-handler order; `onSend` double-send; empty JSON body 400 on `logout` (send `{}` or no content-type)
  ([[project_rate_limit_prehandler_hook_order]], [[project_fastify_onsend_doublesend]], [[project_fastify_empty_json_body_400]]).
- **TR21 — branded ids are lower-case** ([[project_branded_ids_lowercase]]).
- **TR23 — an added enum value cannot be used in the run that added it** (55P04): `0231` alone; nothing in `0232` names `'field_worker'` as an
  `identity_type`; rows are written at runtime only.
- **TR24 — `identity_type` DEFAULTs to `'admin'`** — set it explicitly; a test pins a worker's row is `field_worker`.
- **TR26 — isolation is by `typ`** (no `aud` anywhere) — exactly two NEW typ values (`field_worker_access`,
  `field_worker_pariwar_select`); no new key.
- **TR27 — the member `session` stays member-only** — `loadSession()` drops a session without `memberId`; never store a worker in it.
- **TR28 — two first sign-ins at once.** Take `pg_advisory_xact_lock(hashtext('field_worker_login:' || field_worker_id))` FIRST in the scope
  transaction, then read the link; insert `users` + link + grant only if absent. Do NOT use `SELECT … FOR UPDATE` on `field_worker_logins` (no
  UPDATE grant / policy — F9) and do NOT rely on `ON CONFLICT DO NOTHING` inside a SAVEPOINT that excludes the `users` insert (the loser's
  `users` row would commit orphaned). A two-connection test counts `users` rows with `identity_type = 'field_worker'` for the worker = 1.
- **TR29 — member-only root effects** — `syncAppLanguage` and its `AppState` listener are keyed on `memberId` and stay untouched; a worker has no
  server language sync (the phone's stored language applies).
- **TR30 — the guard races code-entry screens** ([[project_expo_router_guard_race]]): after `signInWorker`, `otp.tsx` never navigates; the guard
  does. The member branches of `otp.tsx` keep their own replace (the guard skips `(auth)/otp` for a member).
- **TR31 — `users` now holds non-admins.** Before landing, re-run the grep of every read of `users` / `role_grants` (`FROM users`, `from(users)`,
  `role_grants`) in `apps/*/src` and `packages/*/src`; each must filter by an admin role, join `admin_credentials`, or be keyed on a known actor
  (the v1.2 sweep found all safe: `notices.ts`, `admin-directory.ts`, `shepherd-assign-persist.ts`, `fixed-amount-panel.ts`,
  `staff-email-identity-read.ts`, `notice-email-eligibility-read.ts`, `takedown-approver-email-read.ts`, `rbac/index.ts`,
  `admin-session.handler.ts`, `reports-export.ts`, `r9-voting-persist.ts`, `appeal-panel-persist.ts`, `scripts/provision-admin.ts`). Record the
  list in the Completion Notes.
- **TR35 — wholesale mocks of the edited modules.** `field-worker-handler-identity.test.ts` mocks `field-worker-crypto.js` with ONE export
  (`sealFieldWorkerIdentity`, returning `{ nameCiphertext, mobileCiphertext, mobileBlindIndex }`) — compute the login hash BESIDE
  `sealFieldWorkerIdentity`, not inside it, through the NEW `field-worker-crypto.ts` export `fieldWorkerLoginIndexFor` (Task 1.4), and add
  that ONE export to the mock; the domain writer `fieldWorker.insertLoginIndex` is added to the test's partial `@twt/domain` mock too; do not
  weaken either. (`approval-handlers.ts` is not edited, so
  its test's mock is untouched.)
- **TR37 — one normalisation for both hashes.** The registration hash, the login hash at verify and the backfill hash are all computed from the
  SAME canonical E.164 (`encryption.normalizeMobile`); a test registers with `98765 43210` / `+91 9876543210` / `09876543210` and signs in with
  each; the backfill test asserts its hash equals the registration hash.
- **TR36 — the select step's Pariwar name.** `pariwar_passport.display_name_en ?? pariwar_id` is the member repo's derivation; the worker select
  line pairs it with the worker's `district` so a raw id is never the only thing shown.
- **TR38 (NEW) — the identity query path (ADR-0009 §5, ADR-0040, `-558` item 5).** Every query that reads or writes `users`, `role_grants` or
  `field_worker_logins` lives in `apps/api/src/modules/auth/` (`field-worker/` or `shared/`). `field-worker-self/` (`/me`) and the field-worker
  officers' module never query them. A source test pins it (grep the new files outside `modules/auth/` for those table names).
- **TR39 (NEW) — the member verify is landed and pinned.** Add the worker lookup AFTER the code is accepted and AFTER the member hash resolves;
  leave every existing branch, audit `context` and response byte-identical (I6); a timing difference between "member only" and "member + worker"
  verifies is acceptable — the caller already holds the code.

### Carried to other owners (KD)

- **KD5** — Story 13.9 re-opens the sign-in factor before other people's PAN / masked Aadhaar / selfie travel over it (`-554` item 3).
- **KD10 (corrected)** — row **13-1e** must clear EXPLICITLY (no cascade ever fires — F20): this row's `field_worker_login_index` row, the
  `field_worker_logins` row, the worker's `users` row and `role_grants`, and `field_worker_refresh_tokens`. The `epics.md` 13.1e dated line is
  written at landing (Task 9.1).
- **KD11** — telling a worker the app exists / how to install it: a NEW text, `-518`'s own question; no owner.
- **KD13** — the MEMBER select-Pariwar screen (F24: deferred since R2) is NOT built here; observed, not planned.
- **KD14** — `MIN_TOUCH_TARGET` is copied privately into three files (F29); consolidating it is no one's row; observed.
- **KD15 (NEW)** — ⭐ RULED `-559` **A** ⇒ row **`13-3d-field-worker-and-member-different-numbers`** (backlog, after `13-3a`). As put: if A or B, the number check (joining refuses a current worker's number; worker
  registration refuses a member's number; an undo / allowed appeal refused while the number is a member's) is a NEW row, and it makes this
  row's role choice and Home switch unreachable (remove them there, by name) — ⭐ moot: `-560` removed them from THIS row before any
  build; `13-3d` reports any number found to be both. Never a silent edit of this row's verify.
- **KD16 (NEW)** — TOLD lines OWED to the Panel (not carried by the Task 0.4 note): (a) the `-555` Q2 A NARROW — a waiting / suspended /
  ended worker who is NOT signed in is never shown the ratified line at sign-in; (b) the two-Pariwar edge; (c) `-560` — a person who is both
  now gets the member app with no choice (the note had said they "choose each time"). Carry them in row `13-3d`'s Panel note; recorded in
  `deferred-work.md` at landing until then.
- **KD17 (NEW)** — row `13-3d`'s create-story asks whether `-559` (ii)'s "a member's number" covers a WITHDRAWN / ENDED member's number (`-561`
  flags it; a reading of ratified text).

### Testing standards

- vitest; live-DB suites on a FRESH container; the fence lives in `apps/api`'s unit suite — run it after the guard edit
  ([[project_source_fence_lives_in_api_unit_suite]]). Contracts tests sit outside `tsc` ([[project_contracts_tests_outside_tsc]]); domain never
  calls a contracts helper ([[project_contracts_domain_bundle_boundary]]). DB clock ties — compare in SQL ([[project_db_clock_ordering_tests_tie]]).
  New-table RLS regression specs use a `pg_temp` clone for any DDL ([[project_test_only_ddl_use_pg_temp_clone]]). vitest `-t` is a regex
  ([[project_vitest_t_filter_regex_false_green]]). Mobile: jsdom keeps disabled focus ([[project_jsdom_disabled_button_keeps_focus]]) — prove
  focus and announcements on the device. CI flakes: re-run only the failed job, record every attempt ([[project_ci_flakes_seen_2026_12_02]]).

### Project Structure Notes

- **New:** `packages/domain/migrations/0231_*.sql`, `0232_*.sql` (+ journal); `packages/domain/src/schema/{field_worker_login_index,
  field_worker_logins, field_worker_refresh_tokens}.ts`; their policies and RLS specs; the domain login-index helpers + writer;
  `apps/api/src/modules/auth/field-worker/` (repo, service, handlers, routes); `apps/api/src/modules/auth/shared/field-worker-session-guard.ts`;
  `apps/api/src/modules/field-worker-self/`; `apps/jobs/src/field-worker-login-index-backfill.ts` (+ the jobs KMS audit hook, or its domain move);
  `packages/contracts/src/field-workers/self.ts`; `apps/mobile/app/(field-worker)/…`, `(auth)/field-worker-refused.tsx`;
  `apps/mobile/components/field-worker/WorkerPariwarSelect.tsx`; `apps/mobile/components/settings/SignOutEntry.tsx`;
  `apps/mobile/tests/unit/root-guard-worker.test.ts`; `apps/mobile/lib/{worker-session,
  worker-session-context, field-worker-api, field-worker-snapshot, field-worker-share, field-worker-i18n, touch-targets}.ts(x)`;
  `packages/i18n/locales/{hi,en}/field_worker_app.json`.
- **Edited:** `packages/domain/src/schema/users.ts`; `encryption/field-classes.ts`, `encryption/index.ts`, `apps/api/src/context.ts`;
  `field-worker/state.ts`; `field-worker/handlers.ts` (registration — `-557`) and `field-worker-crypto.ts` (header); `member-auth.handlers.ts` (`-558`, `-560`); `plugins/jwt/index.ts`; `audit/audit-sink.ts`, `audit/audit-log-sink.ts` (`statusForAuthEvent`);
  `apps/api/src/types.ts`; `apps/api/src/server.ts`; `field-worker/routes.ts` (comment); `rbac/permissions.ts`, `rbac/roles.ts`, `rbac/scope.ts`
  (comment only) and their tests (+ `check.test.ts` titles); the fence test; `login-wall` + `partner-boundary` specs;
  `registration.spec.ts`, `field-worker-handler-identity.test.ts` (mock); `packages/contracts/src/members/auth.ts`; `emit-openapi.ts`,
  `openapi/v1.yaml`; `packages/api-client/src/index.ts`; `apps/jobs/package.json` (+ jobs deps if the hook lives there);
  `apps/mobile/app/_layout.tsx`, `(auth)/otp.tsx`, `(tabs)/index.tsx` (the sign-out entry), `tests/unit/link-target.test.ts`; `packages/i18n/locales/{hi,en}/common.json`
  (`settings.sign_out.*`); `apps/api/tests/…/login-wall.spec.ts` + `partner-boundary.spec.ts` (the guard tag); `packages/i18n/src/catalog.ts`;
  `microcopy.yaml`; `friction-budget.md`.
- **NOT edited:** `apps/mobile/lib/session.ts`, `lib/session-context.tsx`, `lib/app-language.ts`, `(auth)/login.tsx`;
  `member-auth.routes.ts`; the member
  OTP request and its throttles; `approval-handlers.ts`; the door file; `field_workers`' schema and guard function; `acceptsNewAttributions`;
  `apps/admin/**` (the reserved `field-worker-dispatch/` name stays unused).

### References

- [Source: `_bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md` v1.8 — the parent:
  G1–G25, QE1–QE16, I1–I11, AC1–AC15, TR1–TR30, KD1–KD12]
- [Source: `.decision-log.md` — `2026-12-06-554` items 1, 3, 4, 5, 6, 11 and consequence 4; `2026-12-06-555` Q2 A, Q3 A, consequence 2;
  `2026-12-07-557`; `2026-12-07-558`; `2026-12-07-559`; `2026-12-07-560`; `2026-12-07-561`; `-442` QE3, QE11; `-518`; `-059` B(3)]
- [Source: `docs/adr/ADR-0009-admin-authentication.md` §5 and `docs/adr/ADR-0040-staff-email-transport.md` (the amendment) — read under `-554`
  item 4 and `-558` item 5]
- [Source: `_bmad-output/planning-artifacts/epics.md` — Story 13.3 (its VARIANCES block), Story 13.3a, Story 13.1e]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — §2.3 and the "Field-worker dispatch" surface row, each with its 2026-12-06 dated
  note; §2.4 (suspension deletes member / admin sessions — a deliberate difference, AC7)]
- [Source: `docs/launch-gate-inventory/inventory-roster.md` — Row 64 (c), (d), (e); Row 48 (i) (discharged for 13.3); Rows 30 (b) / 32 (template 15);
  Row 53 (a) (observation)]
- [Source: `docs/launch-gate-inventory/dlt-template-requests-6-19.md` — template 15, NOT STARTED]
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md` — 13.1 C1, C8; 13.2 C5; 13.1a C3 (each with its 2026-12-06 "PICKED UP" line)]
- [Source: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-07-13-3a-worker-member-same-number.md` — Task 0.4's note,
  sent and RULED (`-559`)]
- [Source: `_bmad-output/planning-artifacts/epics.md` Story 13.3d — the number checks; roster Row 64 (e)]
- [Source: PRD FR-53]

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story`, 2026-12-07, worktree `.claude/worktrees/13-3a-field-worker-sign-in`.

### Debug Log References

- `ci:local` attempt 1 (fresh `postgres:16.16-alpine` on :5433, 232 migrations): **2 jobs red — neither in this row's code.** (a) `test (unit)`:
  `apps/admin` `neighbours-answers-panel.test.tsx` S10 (*"Loading the neighbours' answers…"* where *"Temporarily unavailable"* was expected) —
  `apps/admin` is untouched by this branch; 3/3 green alone. (b) `integration-tests`: `packages/domain`
  `data-export.spec.ts` (Story 6.36b) — `member_known_people_lapse_date_check`: the fixture builds `asked_at` and `ended_at` from two separate
  `ago()` calls (`Date.now()` each), so a millisecond tick between them breaks `ended_at = asked_at + 30 days` — a FIXTURE race, also on
  `main`; 3/3 green alone; not fixed here (not this row's file). Turbo then aborted the api / jobs / domain suites, so attempt 1 is NOT a
  full run.
- `ci:local` attempt 2 (a NEW fresh container): **41/41 green**, every job incl. `integration-tests`.
- Device pass (Task 8) — see Completion Notes. Three defects found on the device and fixed; each fix re-proved on the device with the
  bundle grepped first (Metro's watcher missed two edits — restarted `expo start -c` each time).

### Completion Notes List

**Built (Tasks 0.1–8).** Commits on `story/13-3a-field-worker-sign-in-and-own-code`: `14bf5c5c` (Task 1), `91b6ef0f` (Tasks 2–3), `9659cb82`
(Tasks 4–6.1), and the device-pass fixes + records commit after it.

- **Preflight (0.1):** `git fetch origin` — `origin/main` = `d113a879`; next decision `-562`; migrations `0231` / `0232` free on every ref and
  worktree; journal last `idx 230`, `when 1797999600000` ⇒ `0231` = `1797999660000`, `0232` = `1797999720000`; catalog 67 / 99 ⇒ 68 / 102. The
  facts F4, F5, F9, F10, F14, F19, F22–F24 re-read by function and held. `FIELD_WORKER_LOGIN_NAMESPACE` = `…0002` (the only other `…0002` in
  the repo is a contracts test `streamId` fixture — not a namespace; said in the const's comment).
- **The jobs KMS audit hook (Task 1.5) — MOVED, not copied:** `createKmsAuditHook` + `kmsEventToAuditInput` now live in `@twt/domain`
  `audit/kms-audit-hook.ts` (verbatim) and apps/api re-exports them under the old names (no apps/api import moved; `audit-log-sink.test.ts`
  green). Why: both apps must write the SAME system line for the same KMS act, and a by-value copy would drift silently on the audit chain
  (the Story 8.8 relocation precedent). The backfill refuses to start without the hook.
- **Task 7 (throwaway :5471; ⛔ :5432):** a launcher registered and approved workers THROUGH THE ROUTES with a pariwar_admin passkey session
  (A "Alpha Pariwar", B "Beta Pariwar"): one worker-only number, one number live in A AND B, one number that is a MEMBER FIRST (seeded member
  row, then registered as a worker), one waiting-for-approval worker, one to suspend, one more single worker — 7 registrations. The 7 index
  rows were saved, DELETED (dev only), and the CLI run `--all` with the API's fake-KMS pepper: per Pariwar `{missing:2,inserted:2}` and
  `{missing:5,inserted:5}`, `unreadable 0`, check query **0**. The 7 recomputed hashes are BYTE-IDENTICAL to the ones the registration
  wrote (TR37). Audit lines written: `field_worker.login_index_backfill_mobile_decrypted` ×7 (`field_worker/<id>`), `kms.decrypt_dek` ×7,
  `kms.compute_hmac` ×2 (`…/field_worker_login/field_worker_login_index_backfill:n=2` and `:n=5` — one per batch). A second run: `0 / 0`.
  curl through the live server: the worker-only number ⇒ `field_worker_session`; the two-Pariwar number ⇒ `field_worker_pariwar_select`
  (Alpha/Gaya, Beta/Nalanda); the member-first number ⇒ `full_session`; the waiting worker ⇒ `signup_continuation`.
- **Task 8 — device pass, Pixel_9 AVD, Hindi, a fresh dev client** (`expo prebuild` + `run:android --no-bundler`; the only APK on disk was
  July's). Bundle proven before each leg (grep). Per screen:
  - *Login → code → worker home* (9811100001): नमस्ते, आपका ज़िला **Patna**, the code **542874** (= the seeded code), Share, Sign out. The
    code group's label reads *"आपका फील्ड वर्कर कोड: 5 4 2 8 7 4"*.
  - *Share*: the Android sheet opened with *"मेरा फील्ड वर्कर कोड 542874 है।"* (the `_no_name` line — `EXPO_PUBLIC_TRUST_NAME` is unset in this
    build) and offers **Copy to clipboard** ⇒ the conditional Task 9.1 "drop copy" line is NOT needed.
  - *Hardware Back on the worker home*: the worker stays on their home (the login under it is bounced by the guard) — ⛔ a member screen.
    Recorded: Back does not background the app from there.
  - *Offline*: with `svc wifi/data disable` a dev client cannot load its JS bundle at all (red box — a dev-build artifact; a release
    build bundles it), so the offline leg was run with the API process FROZEN (`kill -STOP`) — the `CallTimeoutError` arm of AC10's offline
    rule: cold start ⇒ the fresh snapshot with *"आख़िरी बार अपडेट: 6:39 pm"* (Latin digits) while in flight, then after the 15 s timeout the
    offline line *"आप ऑफ़लाइन हैं। आपका सेव किया हुआ कोड दिखाया जा रहा है।"* + the code + Share (the sheet opened, the code in it) + Sign out.
    The `TypeError` arm is covered by the render test only (NOT shown on the device).
  - *360 dp (`wm density 480`) and font 2.0 (the AVD's largest)*: the worker home and the refused screen hold — no clipping, buttons full
    width ≥ 56 dp; reset after.
  - *Suspension*: an officer suspended the worker (9811100005) through the real route; cold start ⇒ the refused screen with the RATIFIED line
    *"आप लॉग इन नहीं कर सकते। कृपया अपने ज़िला एडमिन से पूछें।"* and *"लॉग इन पर वापस जाएँ"* (→ the login).
  - *Two Pariwars* (9811100002): the inline choice *"अपना परिवार चुनें"* with *Alpha Pariwar / Gaya* and *Beta Pariwar / Nalanda*; Beta ⇒ home
    Nalanda **999840** (= Beta's code).
  - *Worker sign-out*: back to the login; THIS phone's refresh chain revoked (the curl session's chain for the same worker untouched — per
    phone).
  - *Member + worker number* (9811100003): the MEMBER app, ⛔ a choice (`-560`). Home bottom: *मेरा डेटा डाउनलोड करें* → **साइन आउट करें** →
    *TWT छोड़ें* (withdrawal last). The question shows the approved line; *नहीं* closes it; *हाँ, साइन आउट करें* ⇒ the login, the member's chain
    for this device revoked.
  - *Waiting-for-approval worker, not a member* (9811100004): verify ⇒ `signup_continuation` (INTERIM, as today); the app went into its
    signup step, whose `signup/create` then answered `auth.signup_pariwar_unconfigured` — the launcher's config has no default signup
    Pariwar (an environment gap, not this row; the branch the row owns — today's path — was taken).
  - *TalkBack* (TTS off, speech read from logcat, focus moved with TAB): *"नमस्ते. Heading"*, *"आपका ज़िला: Nalanda"*, *"आपका फील्ड वर्कर कोड:
    2 3 1 6 5 5"*, *"शेयर करें. Button"*, *"साइन आउट करें. Button"* — every item labelled and spoken. ⚠ Under TAB the district was reached
    only after wrapping (keyboard order); the accessibility tree order (what swipe navigation follows) is heading → district → code →
    Share → Sign out, but swipe navigation could NOT be driven from adb — NOT attested on the device.
  - Then `pm clear` (it wipes the phone's stored language and `twt.deviceId`); the AVD restored to its arrival state (font 1.0, density
    420, TalkBack off, Google TTS enabled).
  - **Three defects found and FIXED on the device:** (1) the worker home sat under the status bar (⇒ `useSafeAreaInsets` top/bottom
    padding, the `(signup)/whatsapp.tsx` pattern); (2) **the refusal landed on the LOGIN**, not the refused screen — the guard cleared the
    notice in the same run, re-ran while `useSegments()` still said `(field-worker)` and sent "nobody" to the login (the expo-router guard
    race) ⇒ the guard now HOLDS the notice and stops until the refused screen shows, and the refused screen clears it on mount — ⚠ a
    RECORDED VARIANCE from AC11's *"router.replace then clear at once"*; two new root-guard cases pin it; (3) the district was not one
    focusable group (TalkBack) ⇒ `accessible` + a label built from the existing key and the value (no new copy).
  - Typing via `adb input` dropped the FIRST keystroke into an autofocused field twice — a test-driver artifact, worked around.
- **TR31 reader sweep (re-run):** every read of `users` / `role_grants` in `apps/*/src` and `packages/*/src` filters by an admin role, joins
  `admin_credentials`, or is keyed on a known actor: `scope-resolution` (`loadActorGrants` by the session actor), `admin-auth.repo.ts`,
  `admin-session.handler.ts`, `rbac/index.ts`, `pool-fixed-amount/handlers.ts` (comment only), `reports/handlers.ts` + `apps/jobs`
  `reports-export.ts` (by actor id), `field-worker/notices.ts` (`role = 'district_admin'` / `'pariwar_admin'`), `notice-email-eligibility-read.ts`
  (`admin_credentials` EXISTS + admin roles), `claim/admin-directory.ts` (role + display name), `shepherd-assign-persist.ts`,
  `fixed-amount-panel.ts`, `staff-email-identity-read.ts`, `takedown-approver-email-read.ts`, `r9-voting-persist.ts`,
  `appeal-panel-persist.ts`, `scripts/provision-admin.ts`; the new `modules/auth/field-worker/*` and the guard are this row's own.
- **On-purpose test edits (AC13):** `registration.spec.ts` (h) HMAC 1 → 2; `field-worker-handler-identity.test.ts` mock + two exports;
  `login-wall.spec.ts` + `partner-boundary.spec.ts` know `FIELD_WORKER_SESSION_GUARD` (allow-list + the two public worker routes only);
  `attribution-code-reach-fence.test.ts` `PARIWAR_WRITERS` + the guard file (the ONE fence edit); `permissions.test.ts` (68 / 102);
  `roles.test.ts` (the three `field_worker` pins); `check.test.ts` (a title); `link-target.test.ts` (the branch opener, the reason in the
  test). The member auth suites are UNEDITED and green (I6). The registration harness's cleanup gained the new tables.
- **Copy:** the twelve approved lines used character for character (extracted from Task 5.6's table, not retyped); the ratified refusal
  pinned by code point. ⚠ **Owed to BigDev before landing:** two keys of `field_worker_app.json` whose values are BYTE-IDENTICAL to lines
  already approved elsewhere — `error_generic` (= `common` `lifeEvents.error_generic`, *"Something didn't work. Please try again in a little
  while."* / *"कुछ काम नहीं आया। कृपया थोड़ी देर बाद फिर से प्रयास करें।"*) and `retry` (= `medical.retry`, *"Try again"* / *"पुनः प्रयास करें"*),
  used for the worker home's error state and the Pariwar choice's retry; the member sign-out failure line reuses `lifeEvents.error_generic`
  directly.
- **Noted, not changed:** the pre-scope worker lookup reads `field_workers` / `pariwar_passport` on the service login — as the member lookup
  already reads `member_identities` — with no `twt_service` GRANT on those tables (only on `field_worker_login_index`, 0232); production's
  service-login grants are the same gap the member path already has.
- **Task 9 is OPEN by its own wording** (*"written AFTER the fast-forward"*): Row 64 (c)/(d)/(e) lines, Row 53 (a), `deferred-work.md`
  (13.1 C1, 13.2 C5, 13.1a C3 → BUILT; 13.1 C8; KD16's told lines), the `epics.md` 13.3a / 13.1e lines, row `review` → `done`. The Task 9.1
  "drop copy" line is NOT needed (Copy was offered).

### File List
- `_bmad-output/implementation-artifacts/13-3a-field-worker-sign-in-and-own-code.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `apps/api/src/audit/audit-log-sink.ts`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/context.ts`
- `apps/api/src/modules/auth/field-worker/field-worker-auth.handlers.ts` (new)
- `apps/api/src/modules/auth/field-worker/field-worker-auth.repo.ts` (new)
- `apps/api/src/modules/auth/field-worker/field-worker-auth.routes.ts` (new)
- `apps/api/src/modules/auth/field-worker/field-worker-auth.service.ts` (new)
- `apps/api/src/modules/auth/field-worker/index.ts` (new)
- `apps/api/src/modules/auth/member/member-auth.handlers.ts`
- `apps/api/src/modules/auth/member/member-auth.repo.ts`
- `apps/api/src/modules/auth/member/tokens.ts`
- `apps/api/src/modules/auth/shared/field-worker-session-guard.ts` (new)
- `apps/api/src/modules/field-worker-self/index.ts` (new)
- `apps/api/src/modules/field-worker/field-worker-crypto.ts`
- `apps/api/src/modules/field-worker/handlers.ts`
- `apps/api/src/modules/field-worker/routes.ts`
- `apps/api/src/plugins/jwt/index.ts`
- `apps/api/src/server.ts`
- `apps/api/src/types.ts`
- `apps/api/tests/integration/field-worker-sign-in.spec.ts` (new)
- `apps/api/tests/integration/field-worker/_registration-harness.ts`
- `apps/api/tests/integration/field-worker/login-index-atomicity.spec.ts` (new)
- `apps/api/tests/integration/field-worker/login-index-registration.spec.ts` (new)
- `apps/api/tests/integration/field-worker/registration.spec.ts`
- `apps/api/tests/integration/login-wall.spec.ts`
- `apps/api/tests/integration/partner-boundary.spec.ts`
- `apps/api/tests/unit/attribution-code-reach-fence.test.ts`
- `apps/api/tests/unit/field-worker-handler-identity.test.ts`
- `apps/api/tests/unit/field-worker-identity-query-path.test.ts` (new)
- `apps/jobs/package.json`
- `apps/jobs/src/field-worker-login-index-backfill-cli.ts` (new)
- `apps/jobs/src/field-worker-login-index-backfill.ts` (new)
- `apps/jobs/tests/field-worker-login-index-backfill-live.test.ts` (new)
- `apps/mobile/app/(auth)/field-worker-refused.tsx` (new)
- `apps/mobile/app/(auth)/otp.tsx`
- `apps/mobile/app/(field-worker)/_layout.tsx` (new)
- `apps/mobile/app/(field-worker)/field-worker/index.tsx` (new)
- `apps/mobile/app/(tabs)/index.tsx`
- `apps/mobile/app/_layout.tsx`
- `apps/mobile/components/field-worker/WorkerPariwarSelect.tsx` (new)
- `apps/mobile/components/settings/SignOutEntry.tsx` (new)
- `apps/mobile/lib/field-worker-api.ts` (new)
- `apps/mobile/lib/field-worker-i18n.ts` (new)
- `apps/mobile/lib/field-worker-share.ts` (new)
- `apps/mobile/lib/field-worker-snapshot.ts` (new)
- `apps/mobile/lib/touch-targets.ts` (new)
- `apps/mobile/lib/worker-session-context.tsx` (new)
- `apps/mobile/lib/worker-session.ts` (new)
- `apps/mobile/tests/unit/field-worker-api.test.ts` (new)
- `apps/mobile/tests/unit/field-worker-screens-render.test.ts` (new)
- `apps/mobile/tests/unit/field-worker-snapshot.test.ts` (new)
- `apps/mobile/tests/unit/link-target.test.ts`
- `apps/mobile/tests/unit/otp-worker-branches.test.ts` (new)
- `apps/mobile/tests/unit/root-guard-worker.test.ts` (new)
- `apps/mobile/tests/unit/sign-out-entry.test.ts` (new)
- `apps/mobile/tests/unit/worker-session.test.ts` (new)
- `friction-budget.md`
- `microcopy.yaml`
- `openapi/v1.yaml`
- `packages/api-client/src/index.ts`
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/contracts/src/field-workers/index.ts`
- `packages/contracts/src/field-workers/self.ts` (new)
- `packages/contracts/src/members/auth.ts`
- `packages/contracts/tests/field-worker-self.test.ts` (new)
- `packages/domain/migrations/0231_field-worker-identity-type.sql` (new)
- `packages/domain/migrations/0232_field-worker-login.sql` (new)
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/audit/index.ts`
- `packages/domain/src/audit/kms-audit-hook.ts` (new — moved from apps/api)
- `packages/domain/src/encryption/field-classes.ts`
- `packages/domain/src/encryption/field-worker-login.ts` (new)
- `packages/domain/src/encryption/index.ts`
- `packages/domain/src/field-worker/index.ts`
- `packages/domain/src/field-worker/login-index.ts` (new)
- `packages/domain/src/field-worker/state.ts`
- `packages/domain/src/policies/field-worker-login-rls.ts` (new)
- `packages/domain/src/policies/index.ts`
- `packages/domain/src/rbac/permissions.ts`
- `packages/domain/src/rbac/roles.ts`
- `packages/domain/src/rbac/scope.ts` (comment only)
- `packages/domain/src/schema/field_worker_login_index.ts` (new)
- `packages/domain/src/schema/field_worker_logins.ts` (new)
- `packages/domain/src/schema/field_worker_refresh_tokens.ts` (new)
- `packages/domain/src/schema/index.ts`
- `packages/domain/src/schema/users.ts`
- `packages/domain/tests/encryption/field-worker-login-index.test.ts` (new)
- `packages/domain/tests/field-worker/may-use-worker-app.test.ts` (new)
- `packages/domain/tests/integration/rls/_field-worker-login-shared.ts` (new)
- `packages/domain/tests/integration/rls/field-worker-login-index-policy-regression.spec.ts` (new)
- `packages/domain/tests/integration/rls/field-worker-logins-policy-regression.spec.ts` (new)
- `packages/domain/tests/integration/rls/field-worker-refresh-tokens-policy-regression.spec.ts` (new)
- `packages/domain/tests/rbac/check.test.ts`
- `packages/domain/tests/rbac/permissions.test.ts`
- `packages/domain/tests/rbac/roles.test.ts`
- `packages/i18n/locales/en/common.json`
- `packages/i18n/locales/en/field_worker_app.json` (new)
- `packages/i18n/locales/hi/common.json`
- `packages/i18n/locales/hi/field_worker_app.json` (new)
- `packages/i18n/src/catalog.ts`
- `packages/i18n/tests/catalog-registration.test.ts`

### Change Log

- **v1.0 — 2026-12-07 — CREATED** by `bmad-create-story 13.3a` on `story/13-3a-field-worker-sign-in-and-own-code` in its own worktree, cut
  with `--no-track` from `origin/main` `d113a879`. Built from the parent 13.3 v1.8 by its split table. Three fresh read-only verifiers re-checked
  the parent's facts at `d113a879`; the governance record read by hand. Found: `-554` item 5's "at APPROVAL" cannot be built without a new
  decrypt ⇒ **QA1 (ASK)**; the login SMS is awaited; the OTP bucket is the plain number; no member select-Pariwar screen exists (F24, KD13); the
  root guard locks a worker out as written; the phone-only language choice leaks; the parent's 24-hour snapshot and offline-definition precedents
  were wrong (F28, AC10); no shared touch constant (F29); 13.1e must clear the new rows explicitly (KD10). Row `13-3a` backlog → ready-for-dev.
  No code.
- **v1.1 — 2026-12-07 — QA1 ANSWERED; Task 0.2 and 0.3 DONE.** BigDev: *"At registration (Recommended)"*. Author-commit `2026-12-07-557`
  (`f6959f57`) committed ALONE. AC1, AC8, Task 1.4, Names, Dev Notes rewritten to registration; TR37 added. Ledger 2026-12-07f. No code.
- **v1.2 — 2026-12-07 — VALIDATED (`bmad-create-story validate 13.3a`) and QA2 ANSWERED (ONE login).** Four fresh read-only verifiers at
  `d87bb6a6` (server / DB / crypto / RBAC; the mobile client; governance; adversarial + the footgun catalogue); the author re-checked each
  critical and most high findings by hand. HEADLINES: TR28's `FOR UPDATE` cannot run on a `0202`-construct table and its SAVEPOINT left an orphan
  `users` row ⇒ an advisory lock; the login hash belongs in register's `run` after `assertDistrictRecorded` (not `prepare`), and
  `registration.spec.ts` (h) changes 1 → 2 on purpose; `apps/jobs` has no KMS audit hook ⇒ Task 1.5 builds one, the backfill writes one
  compensating line per decrypt and uses a fixed-namespace `…Many` helper (footgun #78); the worker access token lacks `device_id` (logout);
  ADR-0009 §5 / ADR-0040's "sole query path" ⇒ every identity query in `modules/auth/` (TR38); a signed-in member could never reach a separate
  worker login ⇒ BigDev: *"can't we simplt identify worker and member by their mobile number and display the relevant page ?"* … *"unified, show
  the ratified line, apply all"* … *"Signup as today + Panel Q (Recommended)"* ⇒ author-commit `2026-12-07-558` (`8071671b`, committed alone):
  one login, the server decides at verify, the role choice for someone who is both, a Home switch, NO new bar for a non-active worker who is not
  a member (Task 0.4 writes the Panel note; KD15). Also: the guard pins named and the exact branch line given; the refusal notice uses the
  termination pattern on its own screen; the guard waits for both sessions; 401 vs 403 on the client; offline `retry: false` and a `ZodError` is
  not offline; sign-out with a timeout; the friction-budget row; emit locators `field_worker:<id>`; "chained" defined; three `roles.test.ts` pins;
  missing edited files (`users.ts`, `server.ts`, …); seeding and the dev OTP; the Share line uses `configuredTrustName()`; `-557` / `-558` quoted
  and `-554` items 3 / 5 / 6 marked superseded in place; Task 9.1 gains the 13.1e line, the conditional Copy line, the 13.1 C8 state half, the
  Row 53 (a) linkability and the Row 64 no-off-switch line; the ledger-letter collision with `48c0b9a2`. Ledger 2026-12-07g. No code.
- **v1.3 — 2026-12-07 — Task 0.4: the Panel note WRITTEN, NOT SENT** (`…-2026-12-07-13-3a-worker-member-same-number.md`), widened on
  BigDev's words to "a field worker may be a member only on a different number while a worker; free once ended" (A, agreed). Edge 3 and KD15
  re-worded. Ledger 2026-12-07h. No code.
- **v1.4 — 2026-12-07 — Task 0.4 RULED: [`2026-12-07-559`](../../.decision-log.md#decision-2026-12-07-559)** (Trustee-ratified, DR + KB: *"by DR and KB /
  go with option A"*): a different number while a worker; free once ended. Row `13-3d` minted to build the check (KD15). This row's build is
  unchanged. Ledger 2026-12-07j. No code.
- **v1.5 — 2026-12-07 — the role choice and the Home switch DROPPED: [`2026-12-07-560`](../../.decision-log.md#decision-2026-12-07-560)**
  (author-commit, BigDev: *"drop the role choice and switch from 13.3a. Hindi is fine."*). A number with a membership takes today's member
  path; the worker lookup runs only without one; no `role_select`, no select-role route, no `RoleChoice`, no `SwitchToFieldWorkerEntry`, no
  member Home edit, no phone flag. Cost recorded: a member on one number and a worker on another, on one phone, cannot go member → worker.
  BigDev's *"Hindi is fine"* recorded for `-559`'s four lines. Ledger 2026-12-07k. No code.
- **v1.6 — 2026-12-07 — RE-VALIDATED (`bmad-create-story validate`, BigDev: *"Validate the story once again, since we did so many changes"*).**
  Three fresh read-only verifiers on v1.5 at `61186f51` (server + DB + governance; the mobile client; adversarial consistency + the footgun
  catalogue); the author re-checked each critical and high finding by hand. BigDev (one dialog): *"Any membership"*, *"Member sign-out in
  13.3a"*, *"Apply all (Recommended)"* ⇒ author-commit `2026-12-07-561` (`10188d2c`, committed alone). HEADLINES: the guard's nobody branch
  tests only the MEMBER session — a signed-in worker would loop login ↔ home (AC11 changes it); worker logout could not satisfy both the
  login wall and "a suspended worker can still log out" (a token-only guard, same tag); the `-555` Q2 A NARROW and the two-Pariwar edge were
  recorded as told but never were (KD16, owed); "a membership" = any state (`-561`; cost and KD17); a member "Sign out" entry (AC12, Task 5.4);
  the guard test method (`.test.ts`, jsdom pragma); the device pass re-ordered (worker legs first, member legs last, `pm clear`); a not-active
  handler for every 403; `otp.tsx`'s 403 branch; offline = `TypeError` | `CallTimeoutError` (no zod in the app); microcopy globs per file;
  audit `.failure` names and the worker OTP-consume emit; Row 64 (e) in Task 9.1; `twt_service` grants; rate limits on the new public routes;
  completion details (pre-minted user id, `finally`, issuance-failure emit); the stale numbers (next decision `-562`); Task 0.4 collapsed to
  history; the false "(v1.6)" in v1.5's entry removed. Ledger 2026-12-07l. No code.
- **v1.7 — 2026-12-07 — the new copy APPROVED.** BigDev read the drafts (English + Hindi): *"Hindi is fine"*; asked what "a new code"
  meant in the sign-out confirm (the one-time SMS code — ambiguous beside a worker's own 6-digit code), then: *"Just use "Sign out? Anything
  you have not sent on this phone will be lost.""*. The twelve lines are fixed in Task 5.6's table; AC12 points at it. Ledger 2026-12-07m.
  No code.
- **v1.8 — 2026-12-07 — IMPLEMENTED (`bmad-dev-story`), Tasks 0.1–8 done; status `review`; Task 9 open by its own wording (after the
  fast-forward).** Migrations 0231 / 0232; the login index written at registration and the jobs backfill (with the KMS audit hook moved to
  `@twt/domain`); the one login's two worker kinds, the principal under an advisory lock, the worker guards, select / refresh / logout,
  the three `self` keys (catalog 68), `/me`; the worker session, the one root guard, the worker client, `otp.tsx`'s branches, the refusal
  screen, the worker home, the member "Sign out" entry; copy, microcopy, friction budget, OpenAPI. `ci:local` attempt 1 red on two
  unrelated flakes (recorded), attempt 2 41/41 on a fresh container. Device pass run and recorded per screen; three defects found and fixed
  on the device — the top inset, the refusal guard race (a recorded variance from AC11's "clear at once"), the district's TalkBack group.
  Owed before landing: BigDev's read of the two reused-line keys (`error_generic`, `retry`).

