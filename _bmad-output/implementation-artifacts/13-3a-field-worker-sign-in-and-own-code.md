---
baseline_commit: d113a879
---

<!--
PINNED: `d113a879` = `origin/main` (2026-12-07, after `git fetch origin`; the 13.3b ruling records, `2026-12-07-556`). The story lives on
branch `story/13-3a-field-worker-sign-in-and-own-code` in its OWN worktree (`.claude/worktrees/13-3a-field-worker-sign-in`), cut with
`--no-track` from `origin/main`. A peer session (`twt-d4`) was live; the main checkout was not switched.

SOURCE. This row is built from the PARENT RECORD, Story 13.3 v1.8
(`_bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md`) — its found facts
G1–G25, build decisions QE1–QE16 (answered, `2026-12-06-554`), invariants I1–I11, ACs AC1–AC15 and Tasks 1–10, cut to this row by the
split table in its QE1. The parent is the record of WHY; this file is the record of WHAT 13-3a builds. Where they differ, THIS file wins
for 13-3a and says so by name (section "Corrections to the parent").

PROVENANCE OF THE FACTS BELOW. Three fresh read-only verifiers ran on 2026-12-07 at `d113a879` (server auth; field-worker / RBAC / crypto;
the mobile client), each told to re-verify the parent's claims by FUNCTION and to report HOLDS / WRONG / nuance with verbatim lines. The
governance record (decisions `-554`, `-555`, `-556`; roster Rows 30, 32, 48 (i), 53 (a), 64; deferred-work items; DLT template 15) was read by
hand. Facts marked [H] were re-read by hand in this session; [V] come from a verifier's verbatim report. Treat every `apps/` / `packages/`
claim as perishable: re-locate by FUNCTION, never by line, at Task 0.1.

STATUS: ready-for-dev (v1.1) — QA1 ANSWERED 2026-12-07 (*"At registration (Recommended)"*) and recorded in the author-commit
`2026-12-07-557` (`f6959f57`), committed alone. Task 0.1 (the dev's own preflight re-check) remains; Tasks 0.2 and 0.3 are DONE.

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS ("No …", "Do NOT …", "is NOT …"). (`⛔` appears
only inside quotations of rulings and code comments that use it, where it means NOT.)

ADDRESSING RULE: never cite file:NNN into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first files.
Cite the decision id + clause, the item heading, or the row key. Line numbers into other files are perishable hints.

LETTERS: F = facts re-verified for this row · QA = this row's question for BigDev · I = invariants · TR = traps · KD = carried to other
owners. The parent's labels (G, QE, PQ, I, TR, KD, AC) are cited as "parent G4", "parent QE15", etc.

NUMBERS — read 2026-12-07 across every ref (after `git fetch origin`; 301 refs) and the worktree list (main, the 13-3 parent worktree,
this one). Each is a FLOOR; a number belongs to the first COMMIT on any branch.
- Decisions: newest on every ref is `2026-12-07-556` ⇒ this row's author-commit (Task 0.3) is **>= `-557`** — re-grep every ref first.
- Migrations: newest is `0230_marketplace-module-archive-sweep`; journal `packages/domain/migrations/meta/_journal.json` has 230 entries,
  last `idx 230`, `when 1797999600000` ⇒ this row takes **`0231`** (the `identity_type` value ALONE) and **`0232`** (the three tables), with
  journal `when` values strictly greater than `1797999600000` (the house step is +60000). `13-3b` / `13-3c` take the next free numbers at
  their own create-story (`-554` consequence 4). Snapshots stop at 0020 — no snapshot file is written.
- Permission catalog: `PERMISSION_CATALOG_VERSION = 67` (`packages/domain/src/rbac/permissions.ts`), 99 keys ⇒ **68**, 102 keys.
- Roster: highest row is 64 ⇒ this row mints NO row.
- Ledger: newest label on every ref is `2026-12-07d` ⇒ this creation is **`2026-12-07e`**; later entries >= `2026-12-07f`.
-->

# Story 13.3a: A Field Worker Signs In on Their Own Phone and Sees Their Own Code `[SURFACE]`

Status: ready-for-dev

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

Today a field worker has no account, no login and no screen. This row gives an `active` worker exactly three things: **a principal**
(a `users` row of a new kind, linked to their registration, holding one `self` grant), **a way in** (a one-time code by SMS to their
registered mobile, on routes and screens of their own, reached from the member login by a visible link), and **one screen** (their
district, their 6-digit code with Share, viewable offline). Everything about it was decided at the parent (`-554`) and the Panel has
ruled what it may say to a worker it refuses (`-555` Q2 A) and confirmed its three keys (`-555` Q3 A). Re-verifying the parent's facts
at today's `main` found **one decided clause that cannot be built as written**: `-554` item 5 writes the login index *"at APPROVAL"*, but
the approve route never holds the worker's plaintext mobile — registration does (QA1). It also found five engineering facts the parent
had wrong or missed — the login SMS is AWAITED today (a timing oracle if copied), the per-phone OTP bucket is keyed on the plain number
(shared with the member login unless prefixed), there is NO member select-Pariwar screen to copy, the mobile root guard would lock the
worker out of their own screens, and the phone-only language choice leaks to the next member who signs in. Each has a rule below.
**What this row does NOT do:** show anything about any other person (`13-3b`), visit plans (`13-3c`), money, push, or the full-number
reveal.

## ⭐ Names at a glance

| Thing | Name |
|---|---|
| Principal | a `users` row with `identity_type = 'field_worker'` SET EXPLICITLY (the column DEFAULTs to `'admin'` — TR24) + `field_worker_logins (field_worker_id PK, user_id UNIQUE, pariwar_id)` + `role_grants (pariwar_id, user_id, role='field_worker', scope_dimension='self', scope_value=<field_worker_id>)` — all three in ONE transaction at the worker's first successful verify |
| Login index | NEW table `field_worker_login_index (blind_index, field_worker_id, pariwar_id)` — PK `(field_worker_id)`, a NON-unique index on `blind_index` (one number may be live in two Pariwars and may sit on an ended row plus a new one — F7); NEW field class `FIELD_WORKER_LOGIN_FIELD_CLASS = 'field_worker_login'` in `encryption/field-classes.ts`; NEW fixed namespace sentinel `FIELD_WORKER_LOGIN_NAMESPACE` (distinct from `…0000` / `…0001`); written at REGISTRATION (`-557`) |
| OTP rows | the EXISTING `member_auth_otps`, intent `'login'`, `mobile_blind_index` = the worker LOGIN-class hash, `member_id` NULL (nullable — F3) |
| Select step | the EXISTING `member_pariwar_selects` for the single-use `jti` (its only reader is the member auth repo — F4), with a NEW token `typ: 'field_worker_pariwar_select'` the member select route refuses |
| Refresh | NEW table `field_worker_refresh_tokens` (the `member_refresh_tokens` shape: opaque 32 bytes, SHA-256 hex, rotate, reuse ⇒ revoke the (user, device) chain) |
| Token | bearer JWT signed by the member key (`registerMemberJwt`, ES256), NEW `typ: 'field_worker_access'`, claims `sub` = user id, `field_worker_id`, `pariwar_id`; NO `aud` (none exists anywhere — F2) |
| Routes (NEW) | `POST /api/v1/field-worker/auth/otp/request` · `/otp/verify` · `/otp/select-pariwar` · `/token/refresh` · `/logout` · `GET /api/v1/field-worker/me` — NO `/p/:pariwarId/` prefix |
| Guard (NEW) | `requireFieldWorkerSession`, tagged `FIELD_WORKER_SESSION_GUARD` (`apps/api/src/modules/auth/shared/field-worker-session-guard.ts`, beside the member guard) |
| Keys (NEW, CONFIRMED `-555` Q3 A) | `field_worker.self_read`, `field_worker.self_read_members`, `field_worker.self_plan` — the role holds all three from this row; ONLY `self_read` has a route here |
| Domain | `mayUseWorkerApp(state)` in `packages/domain/src/field-worker/state.ts` (`mayPlanVisits` is `13-3c`'s) |
| Server module | `apps/api/src/modules/field-worker-self/` (auth routes + `/me`) |
| Contracts | NEW `packages/contracts/src/field-workers/self.ts` (the existing `field-workers/dto.ts` is the officers' console — F12); OpenAPI registered in `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml` re-emitted and committed |
| Client | `createFieldWorkerClient` in `packages/api-client/src/index.ts` (the `createMemberClaimClient` pattern) + `apps/mobile/lib/field-worker-api.ts` |
| Mobile | `apps/mobile/app/(field-worker)/_layout.tsx` + `(field-worker)/field-worker/index.tsx` (URL `/field-worker`); `(auth)/field-worker-login.tsx`, `(auth)/field-worker-otp.tsx`, `(auth)/field-worker-select.tsx`; `lib/worker-session.ts`, `lib/worker-session-context.tsx`, `lib/field-worker-snapshot.ts`, `lib/field-worker-share.ts`, `lib/field-worker-i18n.ts` |
| Copy | NEW namespace `packages/i18n/locales/{hi,en}/field_worker_app.json`; the member-login link in `common.json` `auth.field_worker_link` |

## Story

As a **field worker who brings people into the Trust**,
I want **to sign in on my own phone with a code sent to my mobile and see my attribution code — in Hindi, on an entry-level Android, and
still there when I have no signal**,
so that **I can share my code with the people I meet without asking an officer to read it to me**.

## 📜 Policy meaning (AI-10-1)

**This story introduces NO predicate, and changes NO predicate, that gates a member's access to a benefit.** It adds ONE predicate,
`mayUseWorkerApp(state)` (`state === 'active'`), which gates a WORKER's own sign-in and screen; it does not decide whether anyone's join is
credited — `acceptsNewAttributions` stays the crediting predicate, unchanged and still with no caller (I5). In a worker's terms: *"You can
sign in to your app only while your registration is active; if it is suspended or ended, the app says only "You cannot sign in. Please ask
your District Admin.""* Nothing a member receives, is eligible for, or is told changes, and this row shows a worker nothing about any
member. **Checked against the Niyamavali:** the parent's grep (2026-12-06, English and Hindi, by absolute path in the main checkout) found it
SILENT on field workers; this row adds nothing it could speak to. The Niyamavali is a rulebook, never a blocker.

## The decisions this story builds on (quoted — re-quote at Task 0.1 by decision id)

- **`2026-12-06-554`** (author-commit, BigDev) — item 1: *"`13-3a` — the worker's principal, sign-in, own code, the app shell (AC1–6, 6a,
  12, 13 (code only), 15; migrations `0231` and `0232`; all three keys and the ONE catalog bump 67 → 68)"*. Item 3: *"A one-time code by SMS
  to the worker's registered mobile (the existing `member_auth_otps` rows with intent `'login'`, the existing `login` template 15, the member
  OTP's limits), on separate routes `/api/v1/field-worker/auth/…` and a separate login screen; a bearer token signed by the member key with
  `typ: 'field_worker_access'`. Cost as put and accepted: **one factor**"*. Item 4: ADR-0009 read as NOT reaching a worker's login — *"a
  worker's login creates ⛔ admin session and ⛔ `admin_credentials` row"*. **Item 5** (see QA1): *"A worker's number is found at login through
  a NEW login index keyed OUTSIDE any Pariwar (its own table and field class — ⛔ `member_*`, ⛔ the existing `field_worker_mobile`), written
  for each worker at APPROVAL (one more keyed hash in Story 13.1a's landed approve route — an edit to a landed route, named here) and by a
  one-off batched backfill for workers already `active`; more than one live registration for one number ⇒ a select-Pariwar step."* Item 6:
  *"refresh tokens in their OWN table (⛔ `member_refresh_tokens`); refresh re-checks the worker's state; logout revokes. ONE session per
  phone: signing in as a worker while a member is signed in asks first, then signs the member out."* Item 11: QE3, QE8 (A), QE11 (A), QE12,
  QE13, QE14 as written in the parent.
- **`2026-12-06-555` Q2 A** (Trustee-ratified, DR + KB): *"The app says only: "You cannot sign in. Please ask your District Admin." — "आप
  लॉग इन नहीं कर सकते। कृपया अपने ज़िला एडमिन से पूछें।""* ⇒ the app shows NO state, NO reason code, NO move-request answer, NO appeal outcome.
  These two lines are RATIFIED copy — use them character for character.
- **`2026-12-06-555` Q3 A** (Trustee-ratified): *"Confirm all three, as being built, each limited to the worker's OWN data and held by field
  workers only"* ⇒ `field_worker.self_read`, `.self_read_members`, `.self_plan` CONFIRMED under `-059` B(3). Roster Row 48 (i): 13.3's
  contribution DISCHARGED.
- **`2026-12-06-555` consequence 2:** *"[`-554`] item 3 (one factor) STANDS — … "Keep OTP only (Recommended)""*.
- **`2026-12-07-556`** — 13.3b's only; nothing here.
- **`-442` QE3** — *"no login is created (13.3's)"* — superseded BY NAME for the login only by `-554`; the `field_workers` record stays
  standalone (no `user_id` column — TR2).
- **`-442` QE11** — `acceptsNewAttributions` is the CREDITING predicate, unchanged (I5).
- **`-518`** — *"Any other text to a field worker — e.g. Story 13.5's notice …: its own question."* The OTP is template 15 UNCHANGED, the
  PRD's *"Canonical OTP channel"* (parent §0 edge 3); TOLD to the Panel as `-555`'s T1, no objection. Any NEW text to a worker (e.g. "your
  app is ready") is `-518`'s own question — NOT built here (KD11).
- **PRD FR-53** — *"offline-capable for view (cached attribution list); writes require network"*; *"Audit log records each field worker
  session + attribution-related action."*

### Whose decision is each edge (template §0, re-run for this row)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | Where the login index is written — registration or approval (QA1) | **author (BigDev ASK)** | an implementation moment inside `-554`, an author-commit; no person is told anything new, no benefit moves. Changing item 5's words is a SUPERSESSION by a new author-commit, never a re-reading ([[feedback_supersede_never_reinterpret]]) |
| 2 | The neutral refusal's words | the PANEL — **already ruled** (`-555` Q2 A) | use verbatim |
| 3 | The three keys | the PANEL — **already ruled** (`-555` Q3 A) | — |
| 4 | Every other choice in this file (guard shape, select table reuse, the SMS not awaited, the mobile guard, the snapshot) | author — within `-554` | engineering shape of decided items |
| 5 | Any new copy line beyond the ratified refusal (login, home, Share message) | author; Hindi read by BigDev before landing | worker-facing chrome, not a disclosure; the Share message is the WORKER's own words to people they meet |

## 🔎 Facts re-verified for this row at `d113a879` (F) — re-check each by FUNCTION at Task 0.1

**Server and auth.**
- **F1** [V] Member OTP lives in `apps/api/src/modules/auth/member/` — `member-auth.routes.ts` (`registerMemberAuthRoutes`), `member-auth.handlers.ts`
  (`otpRequest`, `otpVerify`, `selectPariwar`, `tokenRefresh`, `logout`), `member-otp.service.ts` (`requestOtp`: `invalidateLiveOtps(pool,
  mobileBlindIndex, intent, now)` → hash → `insertMemberOtp`), `member-auth.service.ts` (`rotateRefresh`), `member-auth.repo.ts`. TTL by intent:
  `login` 5 min, `data_export_delivery` 60 min, anything else `stepUpOtpTtlMs` 3 min (parent TR25 HOLDS). `OTP_MAX_ATTEMPTS = 5`
  (`auth/shared/otp.ts`), then burned. `resolveOtpTemplate('login')` → `sms.dlt.template_id.otp_login`, *"… is your TWT login code. Valid 5 min.
  Do not share."* (`packages/channels/src/otp-sms-template.ts`).
- **F2** [V] ⚠ **The login SMS is AWAITED, not enqueued** (correcting parent I1's premise): `await deps.stepUpDelivery.deliver(delivery)` calls
  the gateway with a 10 s bound (`SEND_TIMEOUT_MS`); on the login path a failure is swallowed and audited and the response is always
  `{ sent: true, expiresInSeconds }`. The `login` delivery requires `resolvedMobile` and forbids `pariwarId` (`auth/shared/step-up-delivery.ts`).
  The JWT: `registerMemberJwt` (`apps/api/src/plugins/jwt/index.ts`), ES256; `MEMBER_ACCESS_TYP = 'access'`; `MemberJwtClaims =
  MemberAccessClaims | SignupContinuationClaims | PariwarSelectClaims`; nothing sets or checks `aud`. `memberAccessTtlMs` = 15 min
  (`MEMBER_ACCESS_TTL_MS`, `config.ts`).
- **F3** [V] `member_auth_otps`: `mobile_blind_index text NOT NULL`, `member_id` NULLABLE plain uuid (no FK), no FK to `member_identities`, only
  CHECK `attempts >= 0`; intents enum `member_otp_intent` = `login | step_up | data_export_delivery`. Claim handover already stores a synthetic
  key there (`handover:<id>`) ⇒ a worker LOGIN-class hash fits with no schema change, and cannot collide with a member's (different class).
- **F4** [V] Verify: `mobileBlindIndex` (`packages/domain/src/encryption/member-fields.ts`, class `member_mobile`, namespace
  `MEMBER_IDENTITY_NAMESPACE = '00000000-0000-0000-0000-000000000001'`) → `resolveMembersByMobile(deps.servicePool, …)` across tenants (BYPASSRLS).
  More than one membership ⇒ `deviceId` required (else 401 `auth.device_id_required`), a row in `member_pariwar_selects (jti PK,
  mobile_blind_index, expires_at, consumed_at, created_at)`, JWT `typ: 'pariwar_select'` (5 min, `pariwarSelectTtlMs`), response
  `{ sessionType: 'pariwar_select', memberships: [{ memberId, pariwarId, pariwarName }], selectToken }` with `pariwarName =
  pariwar_passport.display_name_en ?? pariwar_id`. `selectPariwar` verifies `typ`, re-resolves, `consumePariwarSelect` (single use), completes.
  `member_pariwar_selects` is read ONLY by `member-auth.repo.ts` (plus its schema, policy, migrations and the JWT plugin).
- **F5** [V] Refresh: `member_refresh_tokens (id, member_id, pariwar_id, device_id, token_hash UNIQUE, expires_at, rotated_at, revoked_at,
  created_at)`; 32 random bytes base64url, SHA-256 hex (`tokens.ts` `generateRefreshToken` / `hashToken`); TTL `memberRefreshTtlMs` 90 d,
  absolute cap `memberRefreshAbsoluteMs` 180 d; reuse of a rotated / revoked token ⇒ `revokeDeviceChain`; a lost race inside
  `memberRefreshRaceGraceMs` (10 s) ⇒ `concurrent`. Codes: 401 `auth.invalid_refresh`, 401 `auth.refresh_concurrent`, 403 member-state codes.
- **F6** [V] Guards. `requireMemberSession` (`auth/shared/member-session-guard.ts`): `typ !== MEMBER_ACCESS_TYP` ⇒ 401 `auth.session_required`;
  sets `requestContext.actorId` / `.pariwarId`; ⚠ **opens NO scope transaction** — 78 member handlers call `openScopeTx` / `closeScopeTx`
  themselves. `requireAdminSession` (`session-guard.ts`): 401 `auth.session_required` (no `userId`) or 401 `auth.session_expired`; it NEVER reads
  `users.identity_type` (nothing in `src` does). `openScopeTx` (`multi-tenant/scope-tx.ts`): BEGIN → `SET LOCAL ROLE twt_app` → `setPariwarScope`
  → assert; the multi-tenant `onSend` hook closes `request.scopeTx` (commit if `< 400`), `onResponse` rolls back as a net.
  `requirePermissionHook(deps, key, { dimension?, resolveDimension?, resolveValue? })` (`modules/rbac/index.ts`) needs `request.scopeTx` and
  `actorId`; NO route uses `dimension: 'self'` through it today.
- **F7** [V] The five session-and-scope-only admin routes (`…/field-workers/notices`, `/notices/seen`, `/districts`, `GET
  /api/v1/p/:pariwarId/admin/trustee-lite`, `GET /api/v1/p/:pariwarId/whoami`) each start with `requireAdminSession` and carry no key (parent G23
  HOLDS). `login-wall.spec.ts`: `PUBLIC_ALLOWLIST` is a `Set` of `` `${METHOD} ${url}` ``; `hasSessionGuard` ORs the two symbols;
  `partner-boundary.spec.ts` has a COPY of `hasSessionGuard` — keep it in step.
- **F8** [V] `users`: `identity_type` enum `['admin']`, `DEFAULT 'admin' NOT NULL`; `status` enum `active | suspended | disabled`, `DEFAULT
  'active'`; RLS ENABLE + FORCE with `users_global_access USING (true)`. Writers: `createAdmin` (`admin-auth.repo.ts`) and
  `scripts/provision-admin.ts`. `role_grants`: `user_id NOT NULL` FK → `users ON DELETE CASCADE`; `scope_dimension` enum includes `'self'`; NO
  unique constraint, NO CHECK, NO trigger; RLS tenant-isolated (writes need `app.pariwar_id` or the service pool). Readers that join
  `users` / `role_grants`: `memorial/takedown-approver-email-read.ts`, `pool/fixed-amount-panel.ts`, `field-worker/notice-email-eligibility-read.ts`,
  `field-worker/notices.ts`, staff-email reads — each filters by an admin role or requires `admin_credentials` (TR31 re-checks).
- **F9** [V] Migrations: the migrator (`packages/domain/scripts/migrate.ts`, drizzle `migrate()`) runs every pending file in ONE transaction;
  `0146` and `0203` hold one `ALTER TYPE … ADD VALUE IF NOT EXISTS` ALONE (parent TR23 HOLDS). The JOURNAL's `when` decides what runs (0214's
  header) — edit `meta/_journal.json` by hand. A new table needs: hand SQL with `GRANT … TO twt_app`, `ENABLE` + `FORCE ROW LEVEL SECURITY`, a
  policy; a drizzle schema exported from `schema/index.ts`; a policy exported from `policies/index.ts`; by convention a
  `tests/integration/rls/<table>-policy-regression.spec.ts`; `piiColumn(tier, class)` on personal columns. No test enumerates tables.
- **F10** [V] Audit: `AuthAuditEventType` (`apps/api/src/audit/audit-sink.ts`) has no `field_worker*` member; login audit is
  `emitAuthAudit(deps, request, type, { actorId?, pariwarId?, context?, resourceLocator? })` (`auth/shared/audit.ts`) → a fire-and-forget CHAINED
  write; `context` is stored as a hash; `resourceLocator` must match `/^[a-z0-9][a-z0-9:_.-]{0,127}$/`. `withCompensatingAudit` is
  `audit.withCompensatingAudit` (`packages/domain/src/audit/compensating.ts`).
- **F11** [V] Throttle: `makeOtpSendThrottle(deps, keyOf)` is private in `otp-rate-limit.ts`; exported wrappers `memberOtpSendThrottle`,
  `memberStepUpSendThrottle`, `memberClaimHandover*`. ⚠ **`memberOtpSendThrottle` keys `otp_rate_buckets.phone_key` on the PLAIN normalised
  mobile** (`+91…`, no prefix); precedents prefix theirs (`stepup:`, `claim-handover:`); every throttle shares the one `__global__` row. Per-IP
  is a ROUTE option `config: { rateLimit: MEMBER_OTP_IP_RATE }` (`{ max: deps.config.loginRateMax, timeWindow: '1 minute' }`), not app config.
  Over a limit: 429 `rate_limit.exceeded` (403 `rate_limit.banned` if banned). There is NO error-code registry (`contracts/src/errors/index.ts`
  is `export {};`).
- **F12** [V] OpenAPI is HAND-registered (`packages/contracts/scripts/emit-openapi.ts`); `openapi/v1.yaml` is committed and the
  `contracts:check-openapi-determinism` job requires a byte-identical re-emit. Member DTOs: `packages/contracts/src/members/auth.ts`
  (`.strict()`, `MemberOtpVerifyResponse` a `discriminatedUnion('sessionType', …)`).

**The field worker, the code, RBAC, crypto.**
- **F13** [V] `field_workers`: `mobile_blind_index` = `piiColumn(2, 'field_worker_mobile')`, computed by `fieldWorkerMobileIndex(e164, pariwarId,
  enc)` (`apps/api/src/modules/field-worker/field-worker-crypto.ts` → `encryption.blindIndex(FIELD_WORKER_MOBILE_FIELD_CLASS, e164, { pariwarId },
  …)`) — the Pariwar is INSIDE the hash. `field_workers_pariwar_mobile_live_uq` is UNIQUE `(pariwar_id, mobile_blind_index) WHERE current_state <>
  'terminated'` ⇒ **one number can be live in two Pariwars, and within one Pariwar sit on a terminated row and a new live row**. Mobile and
  `pariwar_id` never change after registration (the guard trigger `field_workers_reject_unguarded_state_write()`, latest body in `0207`, rule
  (b)). States `pending_kyc | active | suspended | terminated`.
- **F14** [V] ⚠ **The approve route holds NO plaintext mobile.** `approval-handlers.ts` `approve` (key `field_worker.approve`): pre-read →
  `withCompensatingAudit` → `recordFieldWorkerKycCompleted` → `activateFieldWorker` (`runLockedTransition('field_worker.activated')` +
  `enqueueFieldWorkerCodeSms` — a row of IDS only) → `closeScopeTx`. No decrypt, no HMAC anywhere in it; the mobile is decrypted later by the jobs
  sweep (`apps/jobs/src/scheduler/field-worker-code-sms.ts`, with an explicit `field_worker.code_sms_mobile_decrypted` compensating line per
  decrypt). **The REGISTRATION handler** (`field-worker/handlers.ts`) **holds the plaintext E.164** (`encryption.normalizeMobile(body.mobile)`) and
  already seals name + mobile and computes the per-Pariwar index BEFORE its `withCompensatingAudit`, while its transaction is open and idle
  (accepted there). It also allocates the code in the SAME transaction (both or neither; exhaustion ⇒ rollback, 503) ⇒ **every registered worker
  has a code**. ⇒ QA1.
- **F15** [V] ⚠ **Approval is ONE of FOUR ways a worker becomes `active`:** `activateFieldWorker` (approve, from `pending_kyc`);
  `reactivateFieldWorker` (`POST …/reactivate`, from `suspended`, same id); `undoFieldWorkerEnding` (`POST …/undo-ending`, from `terminated` to the
  pre-ending state, same id); `allowFieldWorkerEndingAppeal` (the appeal decide route, the same undo). A worker who comes back after leaving is a
  NEW registration with a NEW id and then approve.
- **F16** [V] `acceptsNewAttributions` (`field-worker/state.ts`) = `return state === 'active';`, commented *"Crediting ONLY: it revokes no
  access and gates no dispatch (C8)"*; NO caller in `apps/*/src` or `packages/*/src`.
- **F17** [V] The door `apps/api/src/modules/field-worker/attribution-code-access.ts`: `readAttributionCodeForRequest(request: FastifyRequest,
  scopeTx: ScopeTx, options: { fieldWorkerId: ids.FieldWorkerId }): Promise<{ code: string; allocatedAt: Date } | null>`. It checks Pariwar CONTEXT
  only (`authenticatedScope(request)` reads `requestContext.pariwarId`, unset ⇒ 500; `assertScopeTxIsRequestScope`) — **NO state check, NO audit,
  NO key**: *"What it does ⛔ guarantee: AUTHORIZATION. Each calling route owns it"*. Its header line *"⛔ Route uses it yet"* is STALE (the officers'
  `readCode` uses it) — leave the door file alone (TR1). The fence (`apps/api/tests/unit/attribution-code-reach-fence.test.ts`): gate (iii)
  "exactly eleven exports" (5 wrappers + 6 error exports), gate (iv) `PARIWAR_WRITERS = ['apps/api/src/middleware/scope-resolution/index.ts',
  'apps/api/src/modules/auth/shared/member-session-guard.ts']` asserted EXACTLY; the trigger names include `attributionCode`,
  `field_worker_attribution_codes`, `resolveAttribution`, `readAttributionCodeForFieldWorker`.
- **F18** [V] RBAC: `field_worker` bundle `permissions: [], scopeCeiling: 'self'` (comment *"Dispatch keys land Epic 12; scope `self` =
  `field_worker_self` (FR-53)"*); `super_admin` holds `PERMISSION_CATALOG.keys` (so it gets the three new keys automatically — harmless: an admin
  cannot present a worker token). Keys are string literals appended to `SEED_PERMISSION_KEYS` with a `//` comment; each bump adds a header note
  block (version → version, key count, holders, REUSE CHECK, "READ LIVE at <sha>", "`defaultRoleBundles` stays 13"). `scopeContains`
  (`rbac/scope.ts`): (1) global covers all; (2) a `self` grant covers only `target.dimension === 'self' && grant.value === target.value`; (4) a self
  target is reached by a `pariwar` grant, commented *"If a `self`-scoped actor ever becomes real (`field_worker` …), that story raises it WITH a live
  requirement attached."* Pins that MUST change: `packages/domain/tests/rbac/permissions.test.ts` (`toBe(67)`, `toHaveLength(99)`) and TWO tests in
  `packages/domain/tests/rbac/roles.test.ts` (*"sparse/empty bundles are allowed (media_comms, field_worker)"* and *"the `field_worker` bundle stays
  EMPTY (I14) — its own-read key is Story 13.3's"*). Tests that reference the CONSTANT need no edit; tests that hard-code historic versions
  (59/60/62/63) as event fixtures must be LEFT ALONE.
- **F19** [V] Blind-index classes are plain `export const`s in `packages/domain/src/encryption/field-classes.ts` (no union, no test pins the list);
  a new class touches that file, the export block in `encryption/index.ts`, and the `encryptionRuntime` re-export in `apps/api/src/context.ts`.
  Each `blindIndex` fires `kms.auditHook('computeHmac', …)` ⇒ ONE chained audit row under the global lock (`AUDIT_CHAIN_LOCK_KEY`) per HMAC in the
  API (`createKmsAuditHook(servicePool)` in `deps.ts`). The batch path `blindIndexMany(… audit: { pariwarId, purpose })` writes ONE line per
  batch, ≤ 8 in flight, must run OUTSIDE any transaction (`2026-10-14-330` SW12). Decrypt has no batch form (`decryptTier1` audits each DEK).
  ⚠ Root scripts that call `buildEncryptionDeps` get NO audit hook (`scripts/provision-admin.ts`'s HMAC is unaudited) — no precedent script
  decrypts Tier-1 and HMACs with audit.
- **F20** [V] 13.1e (8-year removal, backlog) has no scrub code; `field_workers` rows are NEVER deleted (*"Erasure is an UPDATE … never a
  DELETE"*) ⇒ an `ON DELETE CASCADE` from `field_workers` never fires; 13.1e must clear this row's tables EXPLICITLY (KD10, corrected).

**The mobile client.**
- **F21** [V] `apps/mobile/lib/session.ts`: `StoredSession { accessToken, accessTokenExpiresAt, refreshToken, memberId, pariwarId }`;
  `loadSession()` returns `null` if any of accessToken / refreshToken / memberId / pariwarId is missing; SecureStore keys `twt.accessToken`,
  `twt.accessTokenExpiresAt`, `twt.refreshToken`, `twt.memberId`, `twt.pariwarId`, plus `twt.deviceId` (`getDeviceId()`, NOT cleared by
  `clearSession()` — shared by whoever signs in on the phone); `getAccessToken()` refreshes 30 s early (`REFRESH_SKEW_MS`), one in flight
  (`refreshInFlight`), raw `fetch` to `/api/v1/member/auth/token/refresh`, any 4xx ⇒ `clearSession()` + the terminated / refresh-rejected
  handlers (`setTerminatedDuringRefreshHandler`, `setRefreshRejectedHandler`); a network error keeps the session. The module never imports React.
- **F22** [V] `lib/session-context.tsx`: `signIn(full: MemberFullSession)`; FOUR account-change sites (`signIn`, `signOut`, the terminated handler,
  the refresh-rejected handler) each clear nine per-feature caches; `signOut` also clears saved names, dismissals, answer keys,
  `clearAllMemberDrafts(memberId)`, calls `memberAuth.logout()` best-effort, `clearLinkTarget()`; `syncAppLanguage(memberId, …)` + ONE
  `AppState.addEventListener('change', …)`. ⚠ **Source pins** (`tests/unit/offer-shelf-sources.test.ts`, `language-source-pins.test.ts`,
  `link-target.test.ts`, `terminated-during-refresh.test.ts`): exactly 2 `syncAppLanguage(` and exactly 1 `AppState.addEventListener(` in the
  file; NO `removeItem(` inside the sign-out and the two handler blocks; all four sites call `clearOffersCache` and `clearHomeSectionsCache`; no
  `t` in effect dependency arrays. 50 non-test files call `useSession()`.
- **F23** [V] ⚠ **The root guard locks a worker out as written** (`app/_layout.tsx`, `RootLayoutNav`): `isLoading` ⇒ return; a
  `terminationNotice` ⇒ `/(auth)/terminated`; `inAuthGroup = segments[0] === '(auth)'`; `onOtpScreen = inAuthGroup && segments[1] === 'otp'`;
  `!session && !inAuthGroup` ⇒ `recordLinkTarget(…)` + `router.replace('/(auth)/login')`; `session && inAuthGroup && !onOtpScreen` ⇒
  `router.replace('/(tabs)')`. So with no member session any `(field-worker)` screen is sent to the MEMBER login, and with a member session
  `(auth)/field-worker-login` is sent to `/(tabs)` (the "asks first" step cannot show). Pins: EXACTLY ONE `router.replace('/(tabs)')` in
  `_layout.tsx`; NO `<Redirect` anywhere under `app/`; no `t` in effect deps. `unstable_settings.initialRouteName = '(tabs)'`. Provider order:
  `LocaleProvider` > `SessionProvider` > `Provider`. 20 route groups; 11 have an `index.tsx`; groups are registered as `<Stack.Screen
  name="(x)" options={{ headerShown: false }} />` (16 of them + `modal`).
- **F24** [V] ⚠ **There is NO member select-Pariwar SCREEN.** `(auth)/` holds `_layout`, `login`, `otp`, `rejoin-locked`, `terminated`. On
  `pariwar_select`, `otp.tsx` shows `auth.otp_sent` and stops (*"Multi-Pariwar — the Passport scope-selection UI defers (R2)"*);
  `memberAuth.selectPariwar` exists in the client with no app caller. The worker's select screen is the FIRST of its kind — build it; do NOT
  build the member one (out of scope).
- **F25** [V] `login.tsx`: `/^[6-9]\d{9}$/` on a cleaned number; `memberAuth.requestOtp(core)` → `router.push('/(auth)/otp', { mobile })`; 429 ⇒
  `auth.otp_error_rate_limit`; language switch `setLocale(other)` + `void chooseLanguage(other, null)`; Tamagui `Button, H2, Input, Paragraph,
  Spinner, Text, YStack`, `<Button theme="accent">`, raw colours `#C0392B` (error) / `#1E8E3E` (notice). `otp.tsx`: `full_session` ⇒
  `takeLinkTarget()` → `await signIn(res)` → `router.replace(target ?? '/(tabs)')`; `signup_continuation` ⇒ `memberAuth.signupCreate(…)` AT ONCE
  (a worker on the member login STARTS A MEMBER SIGNUP — parent G4 HOLDS).
- **F26** [V] ⚠ **The phone-only language choice leaks.** `chooseLanguage(locale, null)` (`lib/app-language.ts`) saves MMKV `app-language.v1`
  AND a pending record `{ locale, memberId: null, processId }`; the next MEMBER who signs in during the same app run has it sent to their account.
  A worker login screen copying `login.tsx`'s switch would write a worker's choice onto a member's account.
- **F27** [V] Client: `packages/api-client/src/index.ts` (~2000 lines, one file) — `createApiCallers(opts)` (`call(path, schema, body, auth,
  method, bearerOverride?, …)`), `ApiError { status, code, details, get isUnauthorized() }` (no `isForbidden`), NO global 401 handler; focused
  factories (`createMemberClaimClient(opts: MemberAuthClientOptions)`) + `type XClient = ReturnType<typeof createX>`; the app wires one
  `lib/*-api.ts` per client (`lib/member-api.ts`: `createMemberAuthClient({ baseUrl, getAccessToken: () => getAccessToken() })`).
- **F28** [V] Offline: the shared persister (`components/Provider.tsx` + `lib/query-client.ts`) is plaintext MMKV key `twt-p0-5-cache`, 7-day
  `maxAge`, dehydrates only `status === 'success' && gcTime !== 0`. ⚠ **No existing "offline" helper means "network error or
  `CallTimeoutError`"**: `claim-entry-gate` treats any non-`ApiError` as offline and uses its OWN 5 s timer returning `{ kind: 'offline' }`;
  `CallTimeoutError` (`lib/with-timeout.ts`, `CALL_TIMEOUT_MS = 15_000`, ABANDONS) is used by offer-shelf / identity-documents. ⚠ **The parent's
  "24 h `filed-claim.ts` pattern" is WRONG**: the shepherd cache has no time limit. The 24-hour pattern is the death-certificate marker —
  `lib/death-certificate-view.ts` `CERTIFICATE_MARKER_TTL_MS = 24 * 60 * 60 * 1000`, a `writtenAt` field, and a negative-age guard (`ageMs < 0 ||
  ageMs >= TTL` ⇒ expired). No NetInfo, no `onlineManager`.
- **F29** [V] `lib/invite-share.ts`: `await Share.share({ message })` in try/catch, a module-level `open` promise + `INVITE_SHARE_GUARD_MS =
  30_000` double-tap guard. `expo-clipboard` is NOT a dependency. `lib/announce.ts` `announce(text, { queue? })` is the ONLY allowed caller of
  `announceForAccessibility*` (an ESLint rule). ⚠ `MIN_TOUCH_TARGET = 44` is NOT shared — a private const copied into three files; a private
  `TOUCH_TARGET = 56` sits in `components/self-verify/SelfVerifySurface.tsx`; no `FIELD_TOUCH_TARGET` exists.
- **F30** [V] i18n: `packages/i18n/src/catalog.ts` — two static imports, two map entries, one `KNOWN_NAMESPACES` literal per namespace;
  `tests/catalog-registration.test.ts` fails any unregistered / empty / unlisted namespace and asks for a test resolving a real key. The existing
  `field_worker` namespace is server text — `sms.code` + 14 `notice_email.*` keys (13.1g) — do NOT add app copy to it. House pattern for a
  namespace hook: `lib/helpdesk-i18n.ts` `useHelpdeskT()`.
- **F31** [V] Microcopy gate (`microcopy.yaml`, `pnpm microcopy:test` + `microcopy:check`): `code_globs` = `apps/admin/src/**` + NAMED mobile
  files (from `(auth)` only `login.tsx`); `copy_globs` does NOT include `field_worker*.json`; banned in both scopes: `passbook`, `receipt`,
  `invoice`, `report`; `member_only` (copy only): `customer`, `donor`, `user`, `Late Teacher`; tone rules incl. fursat-pressure (`act now`, `अभी
  कर`, `तुरंत कर` …) and out-of-band-blame; `flag_devanagari_digits: true`; `login.tsx` carries ONE colour allow-list entry (`#C0392B`) — any
  other hex added to it fails.
- **F32** [V] `tests/unit/app-link-route-map.test.ts` constrains app-link paths and root-dynamic routes only — `/field-worker` needs no entry.
  Typed routes are on (`experiments.typedRoutes`), `.expo/` is git-ignored and absent in this worktree; generated types accept any two-segment
  path, so route literals are pinned by source-reading tests, not `tsc`.
- **F33** [V] Since 2026-12-01 nothing changed the session layer, `(auth)/*` or the field-worker module except: `session-context.tsx` gained
  `clearOffersCache` (12.3) and `clearHomeSectionsCache` (12.4) at the four sites; `_layout.tsx` gained `(offers)` and `(identity)` screens.

## ⚠ Corrections to the parent (13.3 v1.8) — by name, for this row

| Parent says | At `d113a879` | This row does |
|---|---|---|
| `-554` item 5 / QE15: the login index is written *"at APPROVAL (one more keyed hash in 13.1a's … approve route)"* | the approve route holds no plaintext mobile (F14); approval is one of four ways into `active` (F15) | **QA1** — asks BigDev; builds on the answer after an author-commit |
| I1: *"the SMS is ENQUEUED, never awaited in the handler"* | member login AWAITS delivery (up to 10 s) (F2) | the worker request DISPATCHES delivery without awaiting it (I1, TR32) |
| QE4: *"export a `fieldWorkerOtpSendThrottle` beside the private `makeOtpSendThrottle`"* | the member bucket key is the plain number (F11) | the worker key is PREFIXED `field-worker:` (TR33) |
| QE15: *"the member `otp/select-pariwar` flow is the template"* | the server flow exists; the mobile SCREEN does not (F24) | the server flow is copied; the worker select screen is new |
| Task 4.3: the root guard "as an ALLOW-LIST" | as written it sends a worker to the member login and a member's worker-login to `/(tabs)` (F23) | AC12's guard table |
| Task 4.4: the language switch `chooseLanguage(locale, null)` | leaks to the next member's account (F26) | a phone-only save with NO pending record (TR34) |
| QE8: the snapshot copies *"the `lib/filed-claim.ts` offline-cache pattern … 24-hour life"* | that cache has no TTL (F28) | copy `death-certificate-view.ts`'s TTL + negative-age guard |
| QE8: offline = *"network error or `CallTimeoutError`, as `lib/claim-entry-gate.ts` already reads it"* | the gate uses its own rule and timer (F28) | the rule is DEFINED here (AC10) |
| AC12: *"`FIELD_TOUCH_TARGET = 56`"* named constant; *"`MIN_TOUCH_TARGET = 44`"* exists | no shared touch constant exists (F29) | a new exported `FIELD_TOUCH_TARGET = 56` in `apps/mobile/lib/touch-targets.ts` |
| KD10: link FKs `ON DELETE CASCADE` *"so a later delete cannot strand a login"* | `field_workers` rows are never deleted (F20) | FKs kept; 13.1e told to clear the rows EXPLICITLY |
| G4 / I4: a member token on the worker guard ⇒ 401 | holds; also `requireAdminSession` has a second 401 code `auth.session_expired` (F6) | I4 accepts either admin 401 code |
| AC6: *"the Panel confirm note (PQ-K) is WRITTEN, not sent"* | RULED `-555` Q3 A | AC6 is the keys only; no note |

## ❓ QA1 — where is the login index written? — ANSWERED: (A) at REGISTRATION

> ⭐ **2026-12-07 — ANSWERED and RECORDED.** BigDev, question dialog, verbatim: *"At registration (Recommended)"*. Author-commit
> [`2026-12-07-557`](../../.decision-log.md#decision-2026-12-07-557) (`f6959f57`, committed alone) supersedes `-554` item 5's "at APPROVAL" clause BY NAME.
> Build (A) below; (B) is kept as the record of what was put.

**The one fact that decides it:** the worker's plaintext mobile exists in exactly ONE live route — REGISTRATION, which already hashes it for
the per-Pariwar index (F14). Approval never sees it (13.1b's SMS row carries ids; the jobs sweep decrypts later), and approval is not the only
way into `active` (F15).

- **(A) At REGISTRATION — recommended.** One more keyed hash of the number the officer just typed, in the registration route's prepare step
  beside `fieldWorkerMobileIndex` (no decrypt; one more KMS audit row per registration); the index row is inserted in the SAME transaction as
  the registration. A row exists for every registered worker in every state; the LOGIN decides by joining `field_workers.current_state =
  'active'` (I2), so reactivation, undo of an ending and an allowed appeal need nothing. The backfill covers EVERY existing worker row (not only
  `active` ones). *Cost:* the index also holds hashes of workers who were never approved or have ended (the same people `field_workers` already
  hashes per Pariwar — no new person, a second hash of the same number); it edits 13.1's landed REGISTRATION route instead of 13.1a's approve
  route; `-554` item 5's words *"written for each worker at APPROVAL … for workers already `active`"* are SUPERSEDED BY NAME in a new
  author-commit (>= `-557`).
- **(B) At APPROVAL, as `-554` item 5 says.** The approve route decrypts the worker's mobile (one audited Tier-1 decrypt, a compensating line
  like the jobs sweep's `field_worker.code_sms_mobile_decrypted`) and hashes it. *Cost:* a decrypt added to a landed route that today decrypts
  nothing (and two KMS calls per approval); the row is written only for approved workers, so a worker approved before this row lands needs the
  backfill and the three other paths into `active` must be checked to re-use the row (they keep the same id, so they do). No supersession needed.
- (C) **Not listed:** hashing once per Pariwar at login (parent QE15 (C)) — rejected at `-554`.

*Why (A):* it adds no decrypt anywhere, it puts the hash where the plaintext already is, and it makes "may this person sign in" a question
the login answers from live state rather than one the index must be kept in step with.

## Invariants (I) — this row's

- **I1 — uniform OTP request.** `POST /api/v1/field-worker/auth/otp/request` returns the SAME status and body (`{ sent: true,
  expiresInSeconds: 300 }`) for any well-formed number; for a number with no `active` registration it writes no OTP row and sends nothing.
  Both paths compute exactly ONE login-class HMAC and run the same index lookup; the SMS dispatch is NOT awaited (a `void` call whose failure
  is caught and audited — TR32), so the response time does not depend on the gateway. No response says whether a number belongs to a worker.
- **I2 — state on every request.** `requireFieldWorkerSession` reads `field_workers.current_state` and `users.status` on EVERY request inside
  its scope transaction — no cache, no token claim; verify, select and refresh check the same through `mayUseWorkerApp`. Not `active`, or the
  user not `active` ⇒ ONE neutral refusal, 403 `field_worker.not_active`, a body with NO state and NO reason code — at `otp/verify`,
  `otp/select-pariwar`, `token/refresh` and any guarded route; NEVER at `otp/request` (I1).
- **I3 — the target comes from the token AND the grant.** No worker route takes a worker id, Pariwar id or member id from a path, query or
  body. The guard loads the single `self` grant for `(user_id = token.sub, role = 'field_worker')` in the token's Pariwar and the
  `field_worker_logins` row; the worker id is the grant's `scope_value` and must equal the token's `field_worker_id` and the link row's — any
  mismatch is 401 `auth.session_required`.
- **I4 — a worker token opens nothing else.** `typ: 'field_worker_access'` is refused by `requireMemberSession` (401
  `auth.session_required`) and every admin route answers 401 (`auth.session_required` or `auth.session_expired`) to it — including the five of
  F7; a member access token is refused by `requireFieldWorkerSession` (401 `auth.session_required`). A worker never gets
  `request.session.userId`, an admin cookie or an `admin_credentials` row.
- **I5 — `acceptsNewAttributions` is unchanged** — same body, same comment, still no caller; `mayUseWorkerApp` is its own function, its own
  comment, its own test, NOT an alias.
- **I7 — no Tier-1 decrypt on any worker route.** A KMS spy asserts ZERO decrypt calls across every `/api/v1/field-worker/…` route of this
  row; the only KMS touch is the ONE login-class HMAC at `otp/request` and `otp/verify`. (The backfill decrypts; it is a script, never a route.)
- **I8 — audited.** Session start (each successful verify / select) is a CHAINED audit write `field_worker.session_started`; a refusal under
  I2 is `field_worker.session_refused` (an emit); OTP send / failure use new `field_worker_login.*` types; refresh / reuse-revoke / logout use
  `field_worker_session.*` types; the home read is an emit `field_worker.self_home_read`. NEVER both a chain line and an emit for one act
  ([[project_compensating_audit_plus_emit_writes_two_prod_rows]]). No audit `context` or locator carries the mobile; locators are
  `field_worker/<id>`.
- **I9 — the code is read only through the door.** `/me` CALLS `readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId })` with
  the id from I3; the response field is `code`; nothing outside the field-worker module names `attributionCode`, the registry table or
  `resolveAttribution`.
- **I11 — nothing money.** No `₹`, "commission", "earned", "pending payment", "qualified", "credit" or "payment" in any
  `field_worker_app` key or value, route, DTO field or test id of this row (a gate-style scan; its allow-list is EMPTY here — `13-3b` adds
  `home.notAPaymentStatement` by name).

## Acceptance Criteria

(Parent numbering in brackets.)

1. **[AC1] Sign-in.** Given an `active` worker, when they request a code on the worker login screen with their registered mobile, an OTP
   (template 15, unchanged) reaches that mobile; on verify the worker's registrations are found through `field_worker_login_index` (written at
   REGISTRATION — `-557`) joined to `field_workers` with `current_state = 'active'`; exactly one ⇒ a session; more than one ⇒
   `{ sessionType: 'pariwar_select', registrations: [{ pariwarId, pariwarName, district }], selectToken }` and a select step (F4's flow,
   `typ: 'field_worker_pariwar_select'`, `deviceId` required). Completing a sign-in, in ONE transaction scoped to the worker's Pariwar,
   creates — if absent — the `users` row (`identity_type = 'field_worker'` SET EXPLICITLY, `display_name` NULL), the `field_worker_logins`
   row and the `role_grants` self grant, then audits the session start, and returns `{ sessionType: 'full_session', accessToken,
   accessTokenExpiresAt, refreshToken, deviceId, fieldWorkerId, pariwarId }` (`typ: 'field_worker_access'`). Two concurrent first sign-ins
   leave exactly one link, one `users` row and one grant (TR28). A number with no active registration gets I1's identical answer.
2. **[AC2] Isolation of principals.** I4 holds by test: a worker token on `requireMemberSession`, on `requireAdminSession` and on each of F7's
   five routes ⇒ 401; a member token on `requireFieldWorkerSession` ⇒ 401; a worker refresh token at the member refresh route and a member
   one at the worker refresh route ⇒ 401 `auth.invalid_refresh`; a `field_worker_pariwar_select` token at the member select route and a
   member `pariwar_select` token at the worker select route ⇒ refused. `login-wall.spec.ts` (and `partner-boundary.spec.ts`'s copy) know
   `FIELD_WORKER_SESSION_GUARD`; the allow-list gains ONLY `POST …/otp/request`, `…/otp/verify`, `…/otp/select-pariwar`, `…/token/refresh`.
3. **[AC3] State on every request.** A worker who is not `active` receives no code (I1) and cannot verify, select or refresh; a signed-in
   worker who becomes suspended or terminated is refused on the very NEXT request with 403 `field_worker.not_active` (I2). The app then
   clears the worker session and snapshot and shows the worker login with the RATIFIED line *"You cannot sign in. Please ask your District
   Admin."* / *"आप लॉग इन नहीं कर सकते। कृपया अपने ज़िला एडमिन से पूछें।"* (`-555` Q2 A) — no state, no reason.
4. **[AC4] Own code.** `GET /api/v1/field-worker/me` (key `field_worker.self_read`, `dimension: 'self'`, value from I3) returns the strict
   shape `{ district, code }` — `district` from `field_workers` (plaintext), `code` from the door (I9). A `null` from the door is an
   invariant breach (every registered worker has a code — F14) ⇒ 500 with a logged error, never a fake. The read is an emit
   `field_worker.self_home_read` (I8). 13.1a's by-hand read and 13.1b's SMS are untouched.
5. **[AC5] Own data only.** Two workers in two districts and two Pariwars: each one's token reads only their own `/me`; the test is RED
   against a mutant guard that trusts the token's `field_worker_id` without the grant, and against one that reads an id from a parameter.
6. **[AC6] Keys.** `field_worker.self_read`, `field_worker.self_read_members`, `field_worker.self_plan` exist; the `field_worker` role holds
   exactly these three; `PERMISSION_CATALOG_VERSION` = 68, 102 keys; scope tests cover BOTH directions of F18's rules (2) and (4) with a real
   self grant. (Confirmed by `-555` Q3 A — no note is written.)
7. **[AC6a] Session life.** The access token lives `memberAccessTtlMs`; `POST …/token/refresh` rotates the worker refresh token in
   `field_worker_refresh_tokens` with the member's TTL, absolute cap, race grace and reuse ⇒ chain revoke (F5), and re-checks I2;
   `POST …/logout` (guarded) revokes the chain and answers 204. The refresh family is (user, device). The member login's device cap (a third
   device drops the oldest — `member_device.dropped`) is a MEMBER rule and is NOT copied: a worker may be signed in on more than one phone, each
   with its own chain, and suspension still bites on every phone's next request (I2). The phone holds ONE session (QE16, AC11).
8. **[AC1, QE15] The login index is complete.** Every worker row, in every state, has exactly one `field_worker_login_index` row after the
   backfill (`-557` items 1, 3); a NEW registration writes it in the same transaction as the registration (both or neither — a test
   forces the insert to fail and finds no worker row); the backfill script is idempotent
   (`ON CONFLICT (field_worker_id) DO NOTHING`), batched, audited (TR15), and refuses to run without its audit hook.
9. **[AC12] Mobile-first.** Built from the Story 1.17 design system (Tamagui; no new primitives). Hindi is the default; the worker login's
   language switch saves on the phone ONLY with no pending record (TR34); operational numbers and the code are Latin digits; the layout holds
   at 360 dp (Pixel_9 AVD: `adb shell wm size` / `wm density` set to a 360 dp width, reset after) and at the AVD's maximum font size; field
   touch targets use `FIELD_TOUCH_TARGET = 56`; TalkBack reads each screen in order and every announcement goes through `lib/announce.ts`;
   the device pass is RUN and recorded per screen (Task 8).
10. **[AC13, code only] Offline.** A home load is OFFLINE when it failed with an error that is not an `ApiError`, or with `CallTimeoutError`
    (the call wrapped in `withTimeout(…, CALL_TIMEOUT_MS)`); then the district and code show from the worker's OWN MMKV snapshot with a
    "last updated" line; Share stays available (it needs no network); sign-out stays available. The snapshot lives 24 hours (TTL + the
    negative-age guard of `death-certificate-view.ts`) and is cleared on sign-out, on a refused refresh, on the neutral refusal and when the
    worker id changes. A 401 or 403 is NEVER treated as offline.
11. **[AC12, guard] The phone's one root guard** (`app/_layout.tsx`) routes by kind:

    | Who is signed in | May be on | Otherwise sent to |
    |---|---|---|
    | nobody | `(auth)/*` | `/(auth)/login` (member login, as today; `recordLinkTarget` as today) |
    | a member | everything a member may reach today, plus `(auth)/otp` and `(auth)/field-worker-login` | `/(tabs)` (the ONE pinned literal) for any other `(auth)` screen; `/(tabs)` for `(field-worker)/*` — via the same single replace site |
    | a worker | `(field-worker)/*` | `/(field-worker)/field-worker` for anything else, `(auth)` included |
    | a worker refusal notice pending | — | `/(auth)/field-worker-login` with the ratified line (checked FIRST, like `terminationNotice`) |

    The guard is the ONLY navigator after a worker signs in (the worker OTP and select screens never navigate after `signInWorker` — TR30);
    the worker home is reached by its path, never `'/'` (TR9). On the worker login, if a member session exists, the screen asks first (*"You
    are signed in as a member. To sign in as a field worker, you will be signed out. Continue?"* — author's words, BigDev reads the Hindi) and
    on Yes calls the member `signOut()` BEFORE requesting a code (so `signInWorker` always starts with no member session). If both sessions are
    ever found at load, the WORKER session is cleared (a test pins it).
12. **[AC15] Nothing else moves.** The reach fence passes with exactly ONE reviewed edit (the worker guard's file added to `PARIWAR_WRITERS`);
    the door file and its eleven pinned exports are unchanged; `acceptsNewAttributions` and the `field_workers` guard function are untouched;
    13.1–13.2 behaviours and tests are green (incl. `field-worker-handler-identity.test.ts`'s mock — TR35); the session-layer source pins of
    F22 / F23 pass unedited or are edited ON PURPOSE with the reason in the test; `ci:local` is green on a fresh container.

## Tasks / Subtasks

- [ ] **Task 0 — preflight, BigDev's answer, the records (NO code before 0.3)** (AC: 1, 8)
  - [ ] 0.1 `git fetch origin`; re-run the NUMBERS scan over every ref and worktree (decisions, migrations + journal `when`, catalog, ledger
    label); re-grep `.decision-log.md` from `-556` on for "13.3" / "13-3" / "field worker". Re-verify F2, F11, F14, F15, F23, F24, F26 by
    FUNCTION (the ones that changed the design). Confirm `FIELD_WORKER_LOGIN_NAMESPACE`'s sentinel is unused (`grep -rn
    "00000000-0000-0000-0000-00000000000"` over `packages/` and `apps/` src; the `…0002` hits in `contracts/tests/type-assignability.test.ts` are
    `streamId` fixtures, not a namespace — pick a value that collides with no namespace constant and say so in the const's comment).
  - [x] 0.2 Put **QA1** to BigDev (one question dialog, options as written, (A) recommended). Record the answer VERBATIM here (v1.1). — **DONE 2026-12-07:** *"At registration (Recommended)"*.
  - [x] 0.3 Author-commit (>= `-557`), committed ALONE before any other file ([[feedback_governance_commits_precede_implementation]]):
    if (A) — supersedes `-554` item 5's *"written for each worker at APPROVAL (one more keyed hash in Story 13.1a's landed approve route — an
    edit to a landed route, named here) and by a one-off batched backfill for workers already `active`"* BY NAME, replacing it with "at
    REGISTRATION (13.1's route), and a backfill over every worker row"; names the four paths into `active` (F15); Policy meaning: no member
    predicate. If (B) — NO entry is needed (item 5 stands); record the answer in this file only. Then the records: this file v1.1; the
    `epics.md` 13.3a block gets a dated line naming QA1's answer; `deferred-work.md` NOTHING (no item is closed until landing). — **DONE 2026-12-07:** (A); `2026-12-07-557` committed ALONE (`f6959f57`);
    then this file v1.1 and the `epics.md` 13.3a dated line.
- [ ] **Task 1 — migrations and the domain** (AC: 1, 3, 7, 8; I5)
  - [ ] 1.1 `0231_field-worker-identity-type.sql`: `ALTER TYPE "identity_type" ADD VALUE IF NOT EXISTS 'field_worker';` ALONE (TR23).
    `0232_field-worker-login.sql`: `field_worker_login_index (field_worker_id uuid PK, pariwar_id uuid NOT NULL, blind_index text NOT NULL,
    created_at)` + a non-unique index on `blind_index`, composite FK `(pariwar_id, field_worker_id)` → `field_workers_pariwar_worker_uq`;
    `field_worker_logins (field_worker_id uuid PK, user_id uuid NOT NULL UNIQUE → users ON DELETE CASCADE, pariwar_id uuid NOT NULL, created_at)`
    + the composite FK to `field_workers`; `field_worker_refresh_tokens` (`id`, `user_id` → users ON DELETE CASCADE, `field_worker_id`,
    `pariwar_id`, `device_id`, `token_hash` UNIQUE, `expires_at`, `rotated_at`, `revoked_at`, `created_at`). RLS + grants: copy the ANALOG's
    posture exactly — the login index ↔ `member_identities` (tenant-isolated; the pre-scope lookup uses the BYPASSRLS `servicePool`); the
    refresh table ↔ `member_refresh_tokens` (`policies/member-auth-rls.ts`); the logins table ↔ a tenant table (the `0202` construct). NO SQL
    in the run names `'field_worker'` as an `identity_type` value (TR23). Journal entries by hand (F9). `piiColumn(2,
    'field_worker_login')` on `blind_index`. Drizzle schemas exported from `schema/index.ts`, policies from `policies/index.ts`; one RLS
    regression spec per table.
  - [ ] 1.2 `FIELD_WORKER_LOGIN_FIELD_CLASS` + `FIELD_WORKER_LOGIN_NAMESPACE` in `encryption/field-classes.ts`, exported through
    `encryption/index.ts` and the `encryptionRuntime` re-export (F19); a domain helper `fieldWorkerLoginIndex(e164, enc)` (fixed namespace,
    the `mobileBlindIndex` shape) with a test that it differs from `fieldWorkerMobileIndex` and from `mobileBlindIndex` for the same number.
  - [ ] 1.3 `mayUseWorkerApp(state)` in `field-worker/state.ts` with its own comment and test (`active` only; the other three states refused);
    `acceptsNewAttributions` untouched (I5); one test asserts the two functions are DISTINCT symbols that agree on every state today.
  - [ ] 1.4 The index WRITER (`-557`): in `field-worker/handlers.ts`'s prepare step beside `fieldWorkerMobileIndex` (the same normalised
    E.164 — TR37), the row inserted inside the same `withCompensatingAudit` `mutate` as `registerFieldWorker` + the code allocation (both or
    neither). `approval-handlers.ts` is NOT edited. Plus the BACKFILL script over EVERY worker row
    (`apps/jobs/src/field-worker-login-index-backfill.ts`, the `contribution-projection-backfill.ts` structure: per Pariwar, BYPASSRLS service
    login, `--all`): decrypt each worker's mobile with a compensating audit line per batch (the jobs-sweep shape), compute the index with
    `blindIndexMany` (one audit line per batch, OUTSIDE a transaction — F19), insert `ON CONFLICT (field_worker_id) DO NOTHING`. It refuses to
    start if its KMS audit hook is not installed (TR15).
- [ ] **Task 2 — the principal, the auth routes, the guard** (AC: 1, 2, 3, 5, 7; I1–I4, I7, I8)
  - [ ] 2.1 `apps/api/src/modules/field-worker-self/auth/`: `otp/request` — per-IP `config: { rateLimit: <the member's MEMBER_OTP_IP_RATE
    shape> }` (TR18 hook order), per-phone `fieldWorkerOtpSendThrottle` exported from `otp-rate-limit.ts` with key `field-worker:<e164>`
    (TR33); one `fieldWorkerLoginIndex` HMAC; lookup on `servicePool`; if any `active` row: `requestOtp` (intent `'login'`, the worker hash,
    `member_id` NULL) and a NON-awaited `deliver` with `resolvedMobile` = the number typed (no decrypt) (I1, TR32).
    `otp/verify` — the member verify's code checks (`auth.invalid_otp` for every bad-code case, `OTP_MAX_ATTEMPTS`); re-resolve `active`
    registrations; 0 ⇒ 403 `field_worker.not_active`; 1 ⇒ complete; >1 ⇒ select (F4's flow, `member_pariwar_selects`, `typ:
    'field_worker_pariwar_select'`, `pariwarName` as the member repo derives it, plus each registration's `district`). `otp/select-pariwar`
    — verify `typ`, consume the jti once, re-check the chosen id is in the re-resolved set and `active`. **Complete** — in a scope transaction
    for the worker's Pariwar: read `field_worker_logins`; if absent, insert `users` (explicit `identity_type`), then the link with `ON CONFLICT
    (field_worker_id) DO NOTHING` inside a SAVEPOINT and re-read (TR28), then the grant (insert only if no `self` grant exists for that user and
    worker — `role_grants` has no unique constraint, so the check-then-insert runs AFTER the link's row lock, i.e. `SELECT … FOR UPDATE` on the
    link row); issue tokens; chained `field_worker.session_started`. `token/refresh` — rotate per F5 in `field_worker_refresh_tokens`, I2 re-check;
    `logout` — guarded, revoke the chain, 204. Extend `MemberJwtClaims` with `FieldWorkerAccessClaims` and `FieldWorkerPariwarSelectClaims`
    (`apps/api/src/plugins/jwt/index.ts`).
  - [ ] 2.2 `requireFieldWorkerSession` (`auth/shared/field-worker-session-guard.ts`, tagged `FIELD_WORKER_SESSION_GUARD` exactly as the member
    guard tags itself): verify; `typ === 'field_worker_access'` else 401; `openScopeTx(deps, token.pariwar_id)`; in that transaction read the
    link row, `field_workers.current_state`, `users.status` and the worker's `role_grants` (I2, I3); refuse per I2 / I3; set `request.scopeTx`,
    `request.scopeGrants`, `requestContext.actorId` (= user id), `requestContext.pariwarId`, and a typed `request.fieldWorker = { fieldWorkerId }`
    (declare it in `apps/api/src/types.ts`). The `onSend` hook closes the transaction. Add the file to `PARIWAR_WRITERS` (the ONE fence edit —
    TR1). It reads NO feature flag (`governance_boundary.yaml`).
  - [ ] 2.3 Refusal and isolation tests (AC2, AC5): every row of I4; the five F7 routes; two-worker / two-Pariwar adversarial test with the two
    mutants of AC5; `requireAdminSession` never sees a worker `users` row as an admin — assert a worker `users` row has no `admin_credentials` row
    and the admin login refuses its (absent) email (assert, do not assume). TR31's reader sweep.
- [ ] **Task 3 — keys and `/me`** (AC: 4, 5, 6; I7, I9, I11)
  - [ ] 3.1 Mint the three keys in `SEED_PERMISSION_KEYS` with the header note block (F18); the `field_worker` bundle gets exactly the three;
    `PERMISSION_CATALOG_VERSION` 68. Edit ON PURPOSE: `permissions.test.ts` (68, 102), the TWO `roles.test.ts` empty-bundle tests (now the three
    keys), the `scope.ts` comment at rule (4) (*"raised WITH a live requirement"* — this row is it: name it, change no logic). Leave historic-version
    fixtures alone.
  - [ ] 3.2 `GET /api/v1/field-worker/me`: `preHandler: [fieldWorkerSession, requirePermissionHook(deps, 'field_worker.self_read', {
    dimension: 'self', resolveValue: (req) => req.fieldWorker.fieldWorkerId })]`; the door call; strict response `FieldWorkerSelfHome = z.object({
    district: z.string(), code: z.string().regex(/^\d{6}$/) }).strict()`; emit audit. Contracts in `packages/contracts/src/field-workers/self.ts`
    (the auth DTOs too: request / verify union / select / refresh / logout); OpenAPI registered and `openapi/v1.yaml` re-emitted (F12).
  - [ ] 3.3 KMS-spy test: zero decrypts on every worker route; exactly one HMAC on request and on verify (I1, I7). I11's scan over this row's
    keys, values, routes, DTO fields and test ids.
- [ ] **Task 4 — mobile session, guard, client** (AC: 2, 3, 7, 11; QE16)
  - [ ] 4.1 `lib/worker-session.ts` (no React; the `session.ts` shape): SecureStore keys `twt.fw.accessToken`, `twt.fw.accessTokenExpiresAt`,
    `twt.fw.refreshToken`, `twt.fw.fieldWorkerId`, `twt.fw.pariwarId`; `loadWorkerSession()` null unless all present; `getWorkerAccessToken()`
    with its OWN `refreshInFlight`, raw `fetch` to `/api/v1/field-worker/auth/token/refresh`, any 4xx ⇒ clear + `onWorkerRefreshRejected`
    (403 `field_worker.not_active` ⇒ the refusal notice); `twt.deviceId` reused via `getDeviceId()`. The member `session.ts` is NOT edited.
  - [ ] 4.2 `lib/worker-session-context.tsx`: `WorkerSessionProvider` (inside `SessionProvider` in `app/_layout.tsx`), `useWorkerSession()` →
    `{ workerSession, isLoading, signInWorker(full), signOutWorker(), workerRefusalNotice, clearWorkerRefusalNotice }`; `signOutWorker` and both
    refusal paths call `clearFieldWorkerSnapshot(fieldWorkerId)` and remove `['field-worker', …]` queries. `session-context.tsx` is NOT edited
    (the member sign-out before a worker sign-in is a CALL of its existing `signOut()` — F22's pins stay untouched).
  - [ ] 4.3 `app/_layout.tsx`: AC11's table, keeping EXACTLY ONE `router.replace('/(tabs)')` (route both member cases through that one site),
    no `<Redirect`, no `t` in effect deps; the refusal notice checked before the kind branches; the both-sessions-at-load rule; register
    `(field-worker)` as a `Stack.Screen` with `headerShown: false`.
  - [ ] 4.4 `createFieldWorkerClient(opts)` in `packages/api-client/src/index.ts` (requestOtp, verifyOtp, selectPariwar, logout, me) on
    `createApiCallers`; `lib/field-worker-api.ts` wiring `getWorkerAccessToken`. A 403 `field_worker.not_active` from `/me` ⇒ the context's
    refusal path; a 401 ⇒ one refresh attempt via the token getter, then the refused path.
- [ ] **Task 5 — the screens** (AC: 1, 3, 9, 10, 11)
  - [ ] 5.1 `(auth)/field-worker-login.tsx`: the member-session confirm (AC11); mobile input (`login.tsx`'s validation); *"If no code arrives,
    please ask your District Admin."*; the refusal line when the notice is set; the phone-only language switch (TR34). A visible link on the
    member `login.tsx` — `auth.field_worker_link` (*"Field worker? Sign in here"*), NO new hex colour (F31). `(auth)/field-worker-otp.tsx` and
    `(auth)/field-worker-select.tsx` (the select list shows `pariwarName` and the worker's `district`; FIRST select screen in the app — F24).
  - [ ] 5.2 `(field-worker)/_layout.tsx` + `(field-worker)/field-worker/index.tsx` — the home: *"Namaste"* (no name — QE12), district, the code
    in large Latin digits with an accessible label that reads the digits one by one, **Share** (`lib/field-worker-share.ts` — COPY
    `invite-share.ts`'s guard, do not import it; the message is the worker's own words, e.g. *"My TWT field worker code is 123456."* — Hindi by
    BigDev's read), sign-out, the "last updated" line when offline. Empty / loading states OUTSIDE any list (TR7).
  - [ ] 5.3 `lib/field-worker-snapshot.ts` per AC10 (key `field-worker-home:<fieldWorkerId>`, `{ writtenAt, data }`, the death-certificate TTL
    guard); the query key `['field-worker', fieldWorkerId, 'me']` with `gcTime: 0` so the shared persister never holds it (TR6);
    `lib/touch-targets.ts` exports `FIELD_TOUCH_TARGET = 56` (the three private copies are NOT refactored — out of scope).
  - [ ] 5.4 Copy: `field_worker_app.json` (hi, en) registered in `catalog.ts` (two imports, two map entries, `KNOWN_NAMESPACES`) with a test
    resolving a real key; `lib/field-worker-i18n.ts` `useFieldWorkerT()`; the RATIFIED refusal lines verbatim (AC3); `microcopy.yaml`: the namespace
    in `copy_globs`, the new screens and libs in `code_globs` (TR14); no fursat-pressure word in the Share line (no "अभी"); Latin digits only.
    ⭐ Show BigDev every Hindi line before landing ([[user_bigdev_reads_hindi_member_copy]]) — the refusal lines are ratified and NOT re-asked.
- [ ] **Task 6 — tests and gates** (AC: 2, 5, 6, 12)
  - [ ] 6.1 Stubs call the real `t()` for every new key ([[feedback_stub_must_call_not_transcribe]]); `login-wall` + `partner-boundary`; the fence
    (one edit); the door pin (unchanged); microcopy; `catalog-registration`; the F22 / F23 source pins (green, or edited on purpose with a reason);
    a mobile test for each row of AC11's table; the snapshot TTL incl. a future `writtenAt`; TR34's no-pending-record test; friction budget
    (hand-format — [[project_prettier_not_enforced]]); typed routes generated and `tsc` run both with and without `.expo/types`
    ([[project_mobile_typed_routes_worktree]]); `contracts:check-openapi-determinism`.
  - [ ] 6.2 `ci:local` on a FRESH container; record every attempt ([[project_live_db_test_gotchas]], [[project_known_livedb_test_failures]]).
- [ ] **Task 7 — the backfill, run once locally** (AC: 8): run it against the dev container after seeding workers in two Pariwars incl. one
  number live in both; record the counts and the audit lines it wrote.
- [ ] **Task 8 — device pass (run it yourself, record per screen — [[feedback_run_emulator_pass_without_asking]])** (AC: 3, 9, 10, 11)
  - [ ] 8.1 Rebuild the debug APK first if the native tree is stale. Pixel_9 AVD, Hindi, TalkBack: member login → *"Field worker? Sign in here"* →
    code → (a number live in two Pariwars ⇒ select) → home → Share (confirm Android offers a **Copy** target; if NOT, record it — the parent's
    AC14 drops "copy" BY NAME in `epics.md`) → network off, cold start TWICE (the snapshot shows; Share works) → sign-out → a member signed in,
    then the worker link ⇒ the confirm ⇒ member signed out → an officer suspends the worker ⇒ the next action shows the ratified line → maximum
    font size; 360 dp by `wm size` / `wm density` (reset after). TalkBack text via TAB / D-pad focus + TTS off; enabled state by `uiautomator
    dump` ([[project_installed_debug_apk_cannot_reach_metro]]).
- [ ] **Task 9 — records at landing** (written AFTER the fast-forward, the 12.4b / 12.6 / 13.3 precedent)
  - [ ] 9.1 Roster Row 64 (d) dated line (`13-3a` landed); Row 64 (c) stays OPEN (the form's purposes vs sign-in and the audit — BigDev with
    counsel); Rows 30 (b) / 32 unchanged (template 15 not yet DLT-registered ⇒ no worker code is delivered in production); Row 53 (a) observation
    re-stated for the login index and the phone snapshot (code + district only). `deferred-work.md`: 13.1 C1 and 13.2 C5 and 13.1a C3 → BUILT (in
    each item's own words — [[feedback_closure_language_precision]]); 13.1 C8 → `mayUseWorkerApp` BUILT, `mayPlanVisits` still `13-3c`'s. `epics.md`
    13.3a block → built. Row `review` → `done`.

## Dev Notes

### Current state (what this story changes, what it must preserve)

- **Today:** the worker has no principal (F8: `identity_type` = `admin` only); officers' routes and screens exist and are untouched except the
  ONE index-writer edit in 13.1's registration route (`-557`).
- **Changes:** an enum value; three tables; a field class + namespace; a guard; a route module; three keys; a JWT claims union; an audit
  event union; contracts + OpenAPI; an API client; a worker session + context beside the member one; the root guard; four screens; a link on the
  member login; a copy namespace; the microcopy config; a backfill script.
- **Preserves:** `field_workers` (no column — TR2) and its guard function; 13.2's door file and its eleven exports (TR1); `acceptsNewAttributions`
  (I5); the member OTP / refresh / select routes and their behaviour; `session.ts` and `session-context.tsx` (not edited); every member screen;
  13.1a's code read and 13.1b's SMS; template 15's words.

### Errors (worker routes)

| Status | Code | When |
|---|---|---|
| 401 | `auth.session_required` (existing) | no / wrong-`typ` / expired worker token; I3 mismatch |
| 401 | `auth.invalid_otp` (existing) | any bad / expired / burned code, or no OTP row (an unknown number) |
| 401 | `auth.device_id_required` (existing) | more than one registration and no `deviceId` |
| 401 | `auth.invalid_select_token` / `auth.invalid_select` / `auth.select_token_consumed` (existing) | the select step's member codes, reused |
| 401 | `auth.invalid_refresh` / `auth.refresh_concurrent` (existing) | the member refresh codes, reused |
| 403 | `field_worker.not_active` (NEW — the only new code) | I2 — never at `otp/request` |
| 403 | `authz.forbidden` (existing) | the permission hook refuses |
| 429 | `rate_limit.exceeded` (existing) | per-IP or per-phone (`field-worker:` bucket) or global |
| 400 | `request.validation` (existing) | a body that fails its Zod schema |

There is no error-code registry (F11) — reuse the strings exactly; re-read them from the member handlers at Task 0.1.

### Traps (TR)

- **TR1 — the door and its fence.** CALL `readAttributionCodeForRequest`; do not edit the door file (its stale header line stays); the ONE fence
  edit is `PARIWAR_WRITERS` (exact-match assertion — add the guard's path, nothing else). Never name `attributionCode`, the registry table or
  `resolveAttribution` outside the module; the DTO field is `code`.
- **TR2 — no new column on `field_workers`.** Its guard makes later columns immutable; every new fact lives in the new tables.
- **TR6 — the shared persister is plaintext and drops errored queries.** Worker queries carry `gcTime: 0`; the offline view is the worker's own
  snapshot ([[project_query_gctime_blinds_removal_tests]]).
- **TR7 — Fabric empty→populated crash** — states outside lists ([[project_fabric_flatlist_empty_populated_crash]]).
- **TR9 — never route to `'/'`** ([[project_expo_router_slash_resolves_to_claim_index]]); the worker home is `/(field-worker)/field-worker`.
- **TR10 — a fresh sign-in can stack two Homes** — the session-start audit is SERVER-side at verify, never a mount effect
  ([[project_fresh_signin_stacks_two_homes]]).
- **TR11 — TalkBack drops identical announcements** — `lib/announce.ts` only ([[project_talkback_drops_identical_announcement]]).
- **TR12 — Tamagui `Button`** — `noTextWrap` + own `Text`; explicit `accessibilityState={{ disabled }}` ([[project_tamagui_button_text_one_line]],
  [[project_tamagui_disabled_a11y_state_stale]]).
- **TR13 — a timeout is an unknown outcome** for verify / select (they WRITE a session): lock the form, retry the same payload
  ([[feedback_timeout_is_unknown_outcome_not_failure]]). A retried verify after a burned code shows `auth.invalid_otp`'s line — offer "send a new
  code".
- **TR14 — microcopy** — add the namespace to `copy_globs` and every new mobile file to `code_globs`; no new hex in `login.tsx`
  ([[project_microcopy_gate_scans_admin_code]]).
- **TR15 — every HMAC is a KMS audit row under a global lock** ([[project_kms_audit_per_hmac_global_lock]]); the backfill uses `blindIndexMany`
  (one line per batch, outside a transaction) and its decrypts carry compensating lines; a root script gets NO audit hook by default — install it.
- **TR16 — idempotent writes** — not used by this row's routes (OTP / verify / refresh are not `Idempotency-Key` routes in the member module
  either); do not add one.
- **TR18 — Fastify** — rate-limit pre-handler order; `onSend` double-send; empty JSON body 400 on `logout` (send `{}` or no content-type)
  ([[project_rate_limit_prehandler_hook_order]], [[project_fastify_onsend_doublesend]], [[project_fastify_empty_json_body_400]]).
- **TR21 — branded ids are lower-case** ([[project_branded_ids_lowercase]]).
- **TR23 — an added enum value cannot be used in the run that added it** (55P04): `0231` alone; nothing in `0232` names `'field_worker'` as an
  `identity_type`; rows are written at runtime only. A live-DB test must not depend on `0231` and a use of the value in one transaction.
- **TR24 — `identity_type` DEFAULTs to `'admin'`** — set it explicitly; a test pins a worker's row is `field_worker`.
- **TR25 — intent `'login'`** — a new intent would get the 3-minute TTL while template 15 says "Valid 5 min".
- **TR26 — isolation is by `typ`** (no `aud` anywhere) — two NEW typ values; no new key.
- **TR27 — the member `session` stays member-only** — `loadSession()` drops a session without `memberId`; never store a worker in it.
- **TR28 — two first sign-ins at once** — the link insert `ON CONFLICT DO NOTHING` in a SAVEPOINT + re-read; the grant only after the link row is
  locked (no unique constraint on `role_grants`) ([[project_domain_limit_clamp_and_savepoint_retry]]).
- **TR29 — member-only root effects** — `syncAppLanguage` and its `AppState` listener are keyed on `memberId` and stay untouched; a worker has no
  server language sync.
- **TR30 — the guard races code-entry screens** ([[project_expo_router_guard_race]]): the worker OTP / select screens never navigate after
  `signInWorker`; the guard does.
- **TR31 (NEW) — `users` now holds non-admins.** Before landing, grep every read of `users` / `role_grants` (`FROM users`, `from(users)`,
  `role_grants`) in `apps/*/src` and `packages/*/src`; each must filter by an admin role, join `admin_credentials`, or be shown to be safe with a
  `field_worker` row present (F8 lists the known ones). Record the list in the Completion Notes.
- **TR32 (NEW) — the awaited SMS is a timing oracle.** Copying the member request (`await deliver(…)`, up to 10 s) would make a worker's number
  answer slower than a stranger's. Dispatch with `void deliver(…).catch(…)` + an audited failure; a test asserts the handler resolves before a
  never-resolving delivery does.
- **TR33 (NEW) — the per-phone bucket is the plain number.** Key the worker throttle `field-worker:<e164>` so a worker's requests do not spend
  the member login budget of the same phone (and vice versa); the `__global__` row is shared by design.
- **TR34 (NEW) — the phone-only language choice leaks to a member.** `chooseLanguage(locale, null)` leaves a pending record the next member
  sign-in sends. The worker login saves the language with a NEW phone-only function that writes `app-language.v1` and NO pending record (or
  clears it); `language-source-pins.test.ts` must stay green.
- **TR35 (NEW) — wholesale mocks of the edited modules.** `field-worker-handler-identity.test.ts` mocks `field-worker-crypto.js` with ONE export
  and `field-worker-approval-handler.test.ts` mocks `@twt/domain` wholesale; a new export used by the edited handler breaks them — extend the
  mocks, do not weaken them.
- **TR37 (NEW) — one normalisation for both hashes.** The registration hash and the login hash must be computed from the SAME canonical E.164
  (`encryption.normalizeMobile`); a test registers `98765 43210` / `+91 9876543210` / `09876543210` forms and signs in with each.
- **TR36 (NEW) — the select step's Pariwar name.** `pariwar_passport.display_name_en ?? pariwar_id` is the member repo's derivation; the worker
  select line pairs it with the worker's `district` so a raw id is never the only thing shown.

### Carried to other owners (KD)

- **KD5** — Story 13.9 re-opens the sign-in factor before other people's PAN / masked Aadhaar / selfie travel over it (`-554` item 3).
- **KD10 (corrected)** — row **13-1e** must clear EXPLICITLY (no cascade ever fires — F20): this row's `field_worker_login_index` row, the
  `field_worker_logins` row, the worker's `users` row and `role_grants`, and `field_worker_refresh_tokens`. Add a dated line under 13.1e in
  `epics.md` at landing (Task 9).
- **KD11** — telling a worker the app exists / how to install it: a NEW text, `-518`'s own question; no owner.
- **KD13 (NEW)** — the MEMBER select-Pariwar screen (F24: deferred since R2) is NOT built here; observed, not planned.
- **KD14 (NEW)** — `MIN_TOUCH_TARGET` is copied privately into three files (F29); consolidating it is no one's row; observed.

### Testing standards

- vitest; live-DB suites on a FRESH container; the fence lives in `apps/api`'s unit suite — run it after the guard edit
  ([[project_source_fence_lives_in_api_unit_suite]]). Contracts tests sit outside `tsc` ([[project_contracts_tests_outside_tsc]]); domain never
  calls a contracts helper ([[project_contracts_domain_bundle_boundary]]). DB clock ties — compare in SQL ([[project_db_clock_ordering_tests_tie]]).
  New-table RLS regression specs use a `pg_temp` clone for any DDL ([[project_test_only_ddl_use_pg_temp_clone]]). vitest `-t` is a regex
  ([[project_vitest_t_filter_regex_false_green]]). Mobile: jsdom keeps disabled focus ([[project_jsdom_disabled_button_keeps_focus]]) — prove
  focus and announcements on the device. CI flakes: re-run only the failed job, record every attempt ([[project_ci_flakes_seen_2026_12_02]]).

### Project Structure Notes

- **New:** `packages/domain/migrations/0231_*.sql`, `0232_*.sql` (+ journal); `packages/domain/src/schema/{field_worker_login_index,
  field_worker_logins, field_worker_refresh_tokens}.ts`; policies; `apps/api/src/modules/field-worker-self/`;
  `apps/api/src/modules/auth/shared/field-worker-session-guard.ts`; `apps/jobs/src/field-worker-login-index-backfill.ts`;
  `packages/contracts/src/field-workers/self.ts`; `apps/mobile/app/(field-worker)/…`, `(auth)/field-worker-{login,otp,select}.tsx`;
  `apps/mobile/lib/{worker-session, worker-session-context, field-worker-api, field-worker-snapshot, field-worker-share, field-worker-i18n,
  touch-targets}.ts(x)`; `packages/i18n/locales/{hi,en}/field_worker_app.json`.
- **Edited:** `encryption/field-classes.ts`, `encryption/index.ts`, `apps/api/src/context.ts`; `field-worker/state.ts`; the index writer
  `field-worker/handlers.ts` (registration — `-557`); `otp-rate-limit.ts` (one export); `plugins/jwt/index.ts`; `audit/audit-sink.ts`;
  `apps/api/src/types.ts`; `rbac/permissions.ts`, `rbac/roles.ts`, `rbac/scope.ts` (comment only) and their tests; the fence test; `login-wall` +
  `partner-boundary` specs; `emit-openapi.ts`, `openapi/v1.yaml`; `packages/api-client/src/index.ts`; `apps/mobile/app/_layout.tsx`,
  `(auth)/login.tsx`, `lib/app-language.ts`; `packages/i18n/src/catalog.ts`, `common.json` (hi, en); `microcopy.yaml`.
- **NOT edited:** `apps/mobile/lib/session.ts`, `lib/session-context.tsx`, the door file, `field_workers`' schema and guard function,
  `acceptsNewAttributions`, `apps/admin/**` (the reserved `field-worker-dispatch/` name stays unused).

### References

- [Source: `_bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md` v1.8 — the parent:
  G1–G25, QE1–QE16, I1–I11, AC1–AC15, TR1–TR30, KD1–KD12]
- [Source: `.decision-log.md` — `2026-12-06-554` items 1, 3, 4, 5, 6, 11 and consequence 4; `2026-12-06-555` Q2 A, Q3 A, consequence 2;
  `-442` QE3, QE11; `-518`; `-059` B(3)]
- [Source: `_bmad-output/planning-artifacts/epics.md` — Story 13.3 (its VARIANCES block) and Story 13.3a]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — §2.3 and the "Field-worker dispatch" surface row, each with its 2026-12-06 dated note]
- [Source: `docs/launch-gate-inventory/inventory-roster.md` — Row 64 (c), (d); Row 48 (i) (discharged for 13.3); Rows 30 (b) / 32 (template 15);
  Row 53 (a) (observation)]
- [Source: `docs/launch-gate-inventory/dlt-template-requests-6-19.md` — template 15, NOT STARTED]
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md` — 13.1 C1, C8; 13.2 C5; 13.1a C3 (each with its 2026-12-06 "PICKED UP" line)]
- [Source: PRD FR-53; `docs/adr/ADR-0009-admin-authentication.md` (read as not reaching a worker login — `-554` item 4)]

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

### Change Log

- **v1.0 — 2026-12-07 — CREATED** by `bmad-create-story 13.3a` on `story/13-3a-field-worker-sign-in-and-own-code` in its own worktree, cut
  with `--no-track` from `origin/main` `d113a879`. Built from the parent 13.3 v1.8 by its split table. Three fresh read-only verifiers
  (server auth; field-worker / RBAC / crypto; the mobile client) re-checked the parent's facts at `d113a879`; the governance record read by
  hand. Found: `-554` item 5's "at APPROVAL" cannot be built without a new decrypt (the approve route holds no plaintext mobile; approval is one
  of four ways into `active`) ⇒ **QA1 (ASK)**; the login SMS is awaited (TR32); the OTP bucket is the plain number (TR33); no member
  select-Pariwar screen exists (F24, KD13); the root guard locks a worker out as written (AC11's table); the phone-only language choice leaks
  (TR34); the parent's 24-hour snapshot and offline-definition precedents were wrong (F28, AC10); no shared touch constant (F29); 13.1e must
  clear the new rows explicitly (KD10). `-555` Q2 A's refusal lines and Q3 A's keys carried as ratified. Row `13-3a` backlog → ready-for-dev.
  No code.
- **v1.1 — 2026-12-07 — QA1 ANSWERED; Task 0.2 and 0.3 DONE.** BigDev: *"At registration (Recommended)"*. Author-commit `2026-12-07-557`
  (`f6959f57`) committed ALONE — supersedes `-554` item 5's "at APPROVAL" clause by name; the backfill covers every worker row. AC1, AC8,
  Task 1.4, Names, Dev Notes rewritten to registration in this same commit ([[feedback_spec_edits_must_propagate_to_tasks]]); TR37 added. Ledger
  2026-12-07f. No code.
