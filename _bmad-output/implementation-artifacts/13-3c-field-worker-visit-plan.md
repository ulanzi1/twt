---
baseline_commit: ed2001e1
---

<!--
PINNED: `ed2001e1` = `origin/main` (2026-12-08, after `git fetch origin`; the 13.3b landing records). The story lives on branch
`story/13-3c-field-worker-visit-plan` in its OWN worktree (`.claude/worktrees/13-3c-field-worker-visit-plan`), cut with `--no-track`
from `origin/main`. A peer session (twt-b3) works in the main checkout — never `cd` there ([[feedback_worktree_session_never_cd_to_main_checkout]]).

SOURCE. This row is built from the PARENT RECORD, Story 13.3
(`_bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md`) — QE6, QE7, QE8,
QE13, QE14, I3, I8, I10, AC11–AC14 and Tasks 1.4 / 3.2 (`/me/visits`) / 7 — cut to this row by its QE1 split table (`13-3c | 11, 12, 13,
14 | the visit table, mayPlanVisits, 1.4, /me/visits, 7 | + nextVisits`), and from what Stories 13.3a (PR #380) and 13.3b (PR #381)
ACTUALLY built. The parent is the record of WHY; this file is the record of WHAT 13-3c builds. Where they differ, THIS file wins for
13-3c and says so by name ("Corrections to the parent").

PROVENANCE. v1.0: two fresh read-only research passes at `ed2001e1` (server + DB + events + audit + gates; the mobile client), every
design-changing claim re-checked by hand in this session (the event-prefix coverage test, the api-client's method union, the 409 message,
the forced-pagination detector, the `/me` strict schema, the home's `useState` snapshot read, the rate-limit key generators, the error
vocabulary, `write-support.ts`). Treat every `apps/` / `packages/` line number as a perishable hint: re-locate by FUNCTION at Task 0.1.

GLYPH REGISTER: ⭐ = action / emphasis · ⚠ = hazard. Negations are written in PLAIN WORDS. (`⛔` appears only inside quotations of
rulings and code comments that use it, where it means NOT.)

ADDRESSING RULE: never cite a line number into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` — they are newest-first.
Cite the decision id + item, the item heading, or the row key.

LETTERS: F = facts re-verified for this row · C = corrections to the parent · QC = this row's build decisions · I = invariants ·
TR = traps · KD = carried to other owners. Parent labels are cited as "parent QE7", "parent I8". Sibling labels keep their story
("13.3b I12", "13.3b-F-R4-1").

NUMBERS — read 2026-12-08 across every local and `origin` ref. Each is a FLOOR; a number belongs to the first COMMIT on any branch.
- Decisions: newest on every ref is `2026-12-08-564` ⇒ this row's author-commit is **>= `2026-12-08-565`** — re-grep every ref first.
- Migrations: newest is `0233_member-attribution-by-code` (journal idx 233, `when` 1797999780000) ⇒ this row takes **`0234`**, journal
  `when` strictly greater (the house step +60000 ⇒ 1797999840000).
- Permission catalog: `PERMISSION_CATALOG_VERSION = 68`; `field_worker.self_plan` is ALREADY minted and ALREADY held by the
  `field_worker` role (13.3a minted all three; the Panel confirmed them, `-555` Q3 A) ⇒ **NO catalog bump, NO new key**.
- Roster: highest row is 64 ⇒ this row mints NO row.
- Capability bar: `governance_boundary.yaml` `count: 8` ⇒ unchanged under QC1 (A).
-->

# Story 13.3c: A Field Worker Plans Their Own Visits

Status: ready-for-dev

## ⭐⭐ WHAT THIS STORY IS, IN ONE PARAGRAPH

A signed-in field worker (Stories 13.3a / 13.3b, landed) can see their code and the people who joined with it, but has nowhere to
organise their week. This row gives them a **visit plan of their own**: they plan a visit (a date in the next 90 days, a kind — school
visit, teachers' meeting, union hall, other — and how many people they expect), change it, mark it done (with how many people they met)
or cancel it. The plan holds **closed fields only** — no place name, no person's name, no free text, no GPS (`-554` item 11, parent QE7
(A)); "locations" is the worker's own reporting district, copied in when the plan is made. **Nobody but the worker reads it** (parent §0
edge 9). Every write needs a network; the last good plan list is viewable offline (parent QE8 (A)). The home gains the next few visits.
Three engineering facts shape the build, each a correction to the parent: the visit events need their **own `field_worker_visit.*`
prefix** on their own stream (a test pins `field_worker.*` to the eight lifecycle events); the phone's client **cannot send PATCH**, so
change / complete / cancel are POST action routes, as the officers' lifecycle routes are; and a finished visit needs its **own 409** (the
module's `illegal_transition` message speaks of the worker). This row also owns **13.3b-F-R4-1** (the home loses its saved copy after a
configuration change while offline), because it is the next row that edits the home.

## ⭐ Names at a glance

| Thing | Name |
|---|---|
| Component | `<FieldWorkerVisitPlanner>` (the epic's scheduler, `-554` item 8; UX-DR48's `<FieldWorkerDispatchScheduler>` keeps its helpline meaning, unbuilt) — the screen `apps/mobile/app/(field-worker)/field-worker/visits.tsx` and the form `apps/mobile/app/(field-worker)/field-worker/visit.tsx` (route files, the 13.3b people-screen shape) |
| Table | `field_worker_visit_plans` (migration `0234_field-worker-visit-plans.sql`) — the PROJECTION of the visit's own stream; the projector is its only writer (the `field_worker_move_requests` / `0205` shape) |
| Events | `field_worker_visit.planned` · `.changed` · `.completed` · `.cancelled` — `stream_id = visit_id` (C1) |
| Domain | `packages/domain/src/field-worker/visit-plan-{events,state,commands,project,read}.ts` (the `move-request-*` file family); `mayPlanVisits(state)` in `state.ts` (parent QE13) |
| Routes (`apps/api/src/modules/field-worker-self/visits.ts`, registered by the module's `index.ts`) | `GET /api/v1/field-worker/me/visits?view=upcoming\|past&cursor=&limit=` · `POST /api/v1/field-worker/me/visits` (plan) · `POST /api/v1/field-worker/me/visits/:visitId/change` · `…/complete` · `…/cancel` (C2) |
| `/me` widening | `nextVisits` — up to 3 `planned` visits with `planned_on >= today_IST`, soonest first (`-554` item 1: *"`GET /api/v1/field-worker/me` widens by a deliberate schema edit in each"*) |
| Key | `field_worker.self_plan` (existing) for every `/me/visits` route; `field_worker.self_read` (existing) for `/me` and its `nextVisits` |
| Errors (NEW) | 404 `field_worker.visit_not_found` · 409 `field_worker.visit_closed` (C3) · 422 `field_worker.visit_invalid` · 422 `field_worker.visit_limit` (QC2) |
| Audit | writes: a CHAINED line per act, `action` = the event type, locator `field_worker/<fieldWorkerId>/visit/<visitId>`, ids only (I6); list read: emit `field_worker.self_visits_read` (NEW in the `AuthAuditEventType` union) |
| Contracts | `packages/contracts/src/field-workers/self.ts` — `FieldWorkerVisitKind`, `FieldWorkerVisit`, `FieldWorkerVisitPlanBody`, `FieldWorkerVisitChangeBody`, `FieldWorkerVisitCompleteBody`, `FieldWorkerVisitsQuery`, `FieldWorkerVisitsPage`, `FieldWorkerNextVisit`; `FieldWorkerSelfHome` gains `nextVisits` — all `.strict()` |
| Client | `createFieldWorkerClient` gains `visits(view, cursor?)`, `planVisit(body, key)`, `changeVisit(id, body, key)`, `completeVisit(id, body, key)`, `cancelVisit(id, key)`; `fieldWorkerApi` (`apps/mobile/lib/field-worker-api.ts`) the same through `workerCall` |
| Mobile libs (NEW) | `apps/mobile/lib/field-worker-visits-snapshot.ts` (the offline copy), `apps/mobile/lib/future-date.ts` (`parseFutureDisplayDate`), `apps/mobile/lib/field-worker-visits-cache.ts` (`FIELD_WORKER_VISIT_MUTATION_OPTIONS`) |
| Copy | `packages/i18n/locales/{hi,en}/field_worker_app.json` — new FLAT keys `home.visits_*`, `visits.*`, `visit.*` (the namespace is registered; `catalog.ts` unchanged) |

## Story

As **a field worker**,
I want **to plan my visits — a school, a teachers' meeting, a union hall — change them, and mark them done or cancelled, on my own phone,
in Hindi**,
so that **I can organise my week without paper, and the Trust keeps nothing about anyone else in my plan**.

## 📜 Policy meaning (AI-10-1)

**This story introduces NO predicate, and changes NO predicate, that gates a member's access to a benefit.** It adds one predicate,
`mayPlanVisits(state)` (`state === 'active'`), which gates a WORKER's own tool — whether a field worker may plan, change, complete or
cancel their own visits. In the worker's terms: *"While you are an active field worker you can plan your own visits; while you are
suspended or your work has ended, the app does not open and nothing can be planned."* `acceptsNewAttributions` (who is credited for a
join) and `mayUseWorkerApp` are unchanged. Nothing a member receives, is eligible for, or is told changes; a plan names no member.

**Checked against the Niyamavali:** 2026-12-08, `grep -ci "field worker|visit|फील्ड"` over `niyamavali.md` and `niyamavali.hi.md` (main
checkout, absolute path `/Users/dev/Developer/projects/TWT/docs/legal/`): **0 hits each. Result: SILENT** on field workers and their work
plans. The Niyamavali is a rulebook, not a spec, and never a blocker ([[feedback_niyamavali_rulebook_not_spec]]).

## The decisions this story builds on (quoted — re-quote at Task 0.1 by decision id)

- **`2026-12-06-554` item 1** (author-commit): *"`13-3c` — the visit plan (AC11). Each gets its own create-story built from 13.3;
  `GET /api/v1/field-worker/me` widens by a deliberate schema edit in each."*
- **`-554` item 8 (QE6 (A))**: *"The epic's scheduler is the WORKER'S OWN VISIT PLAN, built as `<FieldWorkerVisitPlanner>`; UX-DR48's
  `<FieldWorkerDispatchScheduler>` (the helpline's next-available-worker scheduler for a claimant visit) keeps its name and stays unbuilt
  with ⛔ owner row (observed, ⛔ planned)."*
- **`-554` item 11 (the set)**: *"visit plans hold closed fields only — ⛔ free text, ⛔ person's name, ⛔ GPS (QE7); offline is view-only,
  writes need a network (QE8); … `mayUseWorkerApp` / `mayPlanVisits` gate sign-in and planning, each its own predicate, ⛔ an alias of
  `acceptsNewAttributions` … (QE13); three keys `field_worker.self_read`, `field_worker.self_read_members`, `field_worker.self_plan`, used
  at `self` … (QE14)."* Item 11 adopts QE7 (A) **"as written in story v1.1"** — the parent's rules table (reproduced under QC2's base).
- **`-554` consequence 4**: *"`13-3b` / `13-3c` take the next free numbers at their own create-story"* ⇒ `0234`.
- **`-554` "Not decided here"**: counsel's questions incl. *"retention of visit plans — recorded, ⛔ asked"* ⇒ roster Row 64 (c).
- **`2026-12-06-555` Q2 A** (Trustee-ratified): a worker who is not `active` is told only *"You cannot sign in. Please ask your District
  Admin."* — no state, no reason (built by 13.3a as 403 `field_worker.not_active`).
- **`-555` Q3 A** (Trustee-ratified): *"Confirm all three, as being built, each limited to the worker's OWN data and held by field workers
  only"* — `field_worker.self_plan` is confirmed (Row 48 (i), 13.3's contribution discharged).
- **The 13-3b `-563` / `-564` entries are NOT built on** (they govern the people list and its switch only).

### Whose decision is each edge (template §0, re-run for this row)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | What a plan holds (closed fields) | author — **decided** (`-554` item 11) | no third-party data, no reader but the worker ⇒ no disclosure about a person (parent §0 edge 9) |
| 2 | Any reader of a worker's plans other than the worker (an officer view, analytics) | ⭐ the PANEL — **not built** | a disclosure about the WORKER (`-459` Q2 / `-517` treat officers' reads of a worker that way); KD2 |
| 3 | How long plans are kept | COUNSEL + BigDev — **Row 64 (c)**, open | a retention question; nothing is deleted by this row |
| 4 | Whether this row needs its own go-live switch (QC1) | author | how the row reaches production; changes nothing a person sees or is owed. ⚠ A NEW FLAG would be a capability-bar entry needing a Trustee attestation (footgun #80) — so (B) carries a Panel attestation question |
| 5 | Route shape, error codes, event names, the open-plan cap, paging (QC2) | author | implementation |
| 6 | Kind words in Hindi / English | author | the worker's own tool copy; no member, no promise; BigDev reads the Hindi at the device pass ([[user_bigdev_reads_hindi_member_copy]] — courtesy, not a gate) |

**No Panel question is planned.** If any edge moves (e.g. BigDev asks for a free-text place, parent PQ5), STOP: it becomes the Panel's.

## 🔎 Facts re-verified for this row (F) — re-check each by FUNCTION at Task 0.1

**Server**
- **F1** `apps/api/src/modules/field-worker-self/` = `index.ts`, `people.ts`, `people-counts.ts`, `people-switch.ts`; registered at
  `server.ts` (`registerFieldWorkerSelfModule(app, deps)`). Routes are literal `/api/v1/field-worker/me` and `/me/members` (no
  `/p/:pariwarId`). Gates: `const session = requireFieldWorkerSession(deps)`; `selfTarget = { dimension: 'self', resolveValue: (req) =>
  req.fieldWorker!.fieldWorkerId }`; `preHandler: [session, requirePermissionHook(deps, KEY, selfTarget)]`. Key constants
  `FIELD_WORKER_SELF_READ_KEY`, `FIELD_WORKER_SELF_READ_MEMBERS_KEY` — **no `self_plan` constant yet**. Neither route declares a rate limit.
- **F2** The guard (`apps/api/src/modules/auth/shared/field-worker-session-guard.ts`) sets `request.scopeTx`, `scopeGrants`,
  `requestContext.actorId = token.sub`, `requestContext.pariwarId`, `request.fieldWorker = { fieldWorkerId }`, and checks
  `mayUseWorkerApp` **in its own read transaction**. Handlers read `ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId)` and
  `ids.pariwarId(scopeTx.pariwarId)`.
- **F3** `/me` (`index.ts`): `fieldWorker.getFieldWorker(scopeTx.tx, …)` → district; `readAttributionCodeForRequest(request, scopeTx,
  { fieldWorkerId })` → code; `counts` via `peopleListOnOrClosed` + `peopleCountsOrNull` (SAVEPOINT, 5 s); `emitAuthAudit(deps, request,
  'field_worker.self_home_read', { resourceLocator: \`field_worker:${id}\` })`; reply `{ district, code, counts }`, `Cache-Control: no-store`.
- **F4** Contract `FieldWorkerSelfHome = z.object({ district, code: /^\d{6}$/, counts: FieldWorkerSelfCounts.nullable() }).strict()`
  (`packages/contracts/src/field-workers/self.ts`); the people query is `z.object({ cursor, limit: z.coerce.number().int().min(1).max(25)
  .optional() }).strict()`. Pinned by `packages/contracts/tests/field-worker-self.test.ts`.
- **F5** RBAC: `field_worker.self_plan` in the catalog (version 68, 102 keys) and on the `field_worker` role only (`roles.ts`,
  `scopeCeiling: 'self'`); pinned by `packages/domain/tests/rbac/roles.test.ts` / `permissions.test.ts`. `mayUseWorkerApp` in
  `packages/domain/src/field-worker/state.ts` (`return state === 'active'`); its doc-block says *"Story 13.3c adds its own
  `mayPlanVisits`"* — **not built**.
- **F6** Idempotent writes (`apps/api/src/modules/field-worker/write-support.ts`): `requireIdempotencyKey` (header `idempotency-key`, 1–200,
  else 400 `field_worker.idempotency_key_required`); `withIdempotency` (a replay returns the RECORDED result — **no body-hash check**: a
  reused key with a different body replays the first result; 409 `field_worker.idempotency_in_progress`; TTL 24 h); `tenantWrite(request,
  namespace, prepare, run)` = key → `releaseHookTx` (the guard's transaction is COMMITTED here) → claim → `prepare` (no tx) →
  `openScopeTx` → `run` → `finally closeScopeTx(false)` → `mapFieldWorkerError`. COMMIT happens inside `withCompensatingAudit`'s `mutate`
  (`closeScopeTx(ctx.scopeTx, true)`), then `recordResult` ([[project_idempotent_write_handler_shape]]). Namespace precedent:
  `` (p, a) => `field_worker.${which}:${p}:${a}:${fieldWorkerId}` `` (`lifecycle-handlers.ts`).
- **F7** Audit: `audit.withCompensatingAudit(deps.servicePool, { auditIntent, mutate })` writes the intent line first; on failure
  `${action}_rolled_back`. Officer lifecycle writes use `action` = the event type (13.1 QE6). The emit union (`apps/api/src/audit/
  audit-sink.ts`, `AuthAuditEventType`) holds `field_worker.self_home_read` and NOT `self_visits_read`; its status mapping is pinned in
  `apps/api/tests/unit/audit-log-sink.test.ts`. Emit locators must match `/^[a-z0-9][a-z0-9:_.-]{0,127}$/` (no `/`) ⇒ `field_worker:<id>`.
- **F8** Events: `events_log` has no aggregate-type column — "its own aggregate" means its own `stream_id`. `event_type` is free text.
  ⚠ `packages/events/tests/field-worker-registry-coverage.test.ts` asserts that the registry keys starting `'field_worker.'` EQUAL
  `fieldWorker.FIELD_WORKER_EVENT_TYPES` (the eight lifecycle types) and that each description names *"the FIELD WORKER stream"*. Side
  aggregates use their own prefix and own coverage test: `field_worker_move_request.*` (`move-request-events.ts`, its projection
  `move-request-project.ts` writes `events_log` + the table in a SAVEPOINT under `SET LOCAL app.field_worker_move_request_writer = 'on'`;
  test `field-worker-move-request-registry-coverage.test.ts`) and `field_worker_ending_appeal.*`. Readers of the worker's stream
  (`getFieldWorkerStateAt`, `listFieldWorkerEvents` in `read.ts`) filter by `stream_id = field_worker_id` ⇒ visit events on a visit-id
  stream never reach them. (Integration specs that count `event_type LIKE 'field_worker.%'` do not match `field_worker_visit.…` — the
  `.` after `worker` is literal.)
- **F9** Errors (`apps/api/src/modules/field-worker/errors.ts`, `mapFieldWorkerError`): passes `ApiError` through; 409
  `field_worker.illegal_transition` reads *"This field worker cannot be changed from their current state"*. **No error-code registry
  exists** (`packages/contracts/src/errors/index.ts` is `export {};`); codes are documented in `emit-openapi.ts` descriptions. Existing
  codes reused here, grep-verified 2026-12-08: `field_worker.cursor_invalid`, `request.validation`, `authz.forbidden`, `auth.session_required`, `field_worker.not_active`,
  `field_worker.idempotency_key_required`, `field_worker.idempotency_in_progress`.
- **F10** Migrations: latest `0233`; `0232`'s table shape (CREATE → composite FK `("pariwar_id", "field_worker_id")` onto `field_workers`
  `ON DELETE no action` → GRANT → ENABLE + FORCE RLS → one policy per command `TO "twt_app" USING (pariwar_id = nullif(current_setting(
  'app.pariwar_id', true), '')::uuid)` → indexes); `0205`'s UPDATE-able projection (an `_update` policy, CHECKs not pg enums, a writer-
  setting guard trigger with immutable identity columns and a strictly increasing `state_event_version`, no-delete / no-truncate triggers).
  A new table also needs: the Drizzle schema + export (`schema/index.ts`), an RLS policy module + export (`policies/index.ts`; pattern
  `policies/field-worker-login-rls.ts`), a live policy spec (pattern `tests/integration/rls/field-worker-move-requests-policy-regression.spec.ts`),
  and the FK-order cleanup in test harnesses that `DELETE FROM field_workers` (`apps/api/tests/integration/field-worker/_registration-harness.ts`,
  `field-worker-sign-in.spec.ts`, `field-worker-people.spec.ts`, `apps/jobs/tests/field-worker-*-live.test.ts`). No global RLS-coverage
  test, no data-export / retention / erasure map reaches workers (13.1e is unbuilt).
- **F11** IST: `fieldWorker.istToday(client)` (`commands.ts`, transaction-start `now()`), and `TODAY_IST_SQL` in `member-attribution/read.ts`.
- **F12** Gates: `login-wall.spec.ts` counts routes carrying `FIELD_WORKER_SESSION_GUARD` as guarded (no edit for new guarded routes);
  `forced-pagination.spec.ts` flags any GET whose 200 body is an array or `{ items: [] }` and demands a `limit` with a numeric `maximum`;
  the nothing-money scan (`apps/api/tests/unit/field-worker-identity-query-path.test.ts`, `MONEY = /₹|commission|earned|pending payment|
  qualified|credit|payment/i`) scans `modules/field-worker-self/**`, the auth module, the guard, `contracts/.../self.ts` and
  `domain/src/member-attribution/**` — **a new domain file is not scanned unless added**; the same file bans `users` / `role_grants` /
  `field_worker_logins` queries in the two modules; `field-worker-sign-in.spec.ts` keeps an explicit list of worker routes a member token
  must not open; OpenAPI is emitted by `packages/contracts/scripts/emit-openapi.ts` into the committed `openapi/v1.yaml`, byte-identical on
  re-emit (`check-openapi-determinism.ts`; [[project_openapi_yaml_anchor_renumbering]]).
- **F13** Rate limits: `namedRateLimits(deps)` uses `perSessionKey` = `request.session?.userId ?? request.ip` — for a worker (no
  `@fastify/session`) that is the **IP**. The member-route precedent is `perMemberKey` (`requestContext.actorId ?? ip`) with
  `hook: 'preHandler'` (`apps/api/src/modules/modules-shelf/routes.ts`: `const write: RouteRateLimit = { max: deps.config.writeRateMax,
  timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' }`) ([[project_rate_limit_prehandler_hook_order]]).

**Mobile**
- **F14** Route group: `apps/mobile/app/(field-worker)/_layout.tsx` (a plain Stack); home `field-worker/index.tsx`; people
  `field-worker/people.tsx` (component in the route file; helpers in `lib/`). The root guard (`app/_layout.tsx`) admits a signed-in worker
  to any file in the group — no guard edit. The home links to people with `router.push('/(field-worker)/field-worker/people')`; back is
  `router.canGoBack() ? router.back() : router.replace('/(field-worker)/field-worker')`; both literals pinned by
  `tests/unit/field-worker-people-route.test.ts` (which also bars `router.replace('/')` and a FlatList import).
- **F15** Home layout (`index.tsx`): H1 greeting → when `shown !== null`: district, code, "last updated" (snapshot), offline line + Try
  again, the four counts **with "See the people" INSIDE the `counts !== null` block**, Share → spinner → error block → Sign out. Header
  comment: *"⛔ Money, ⛔ visit plans (13-3c)."* and *"⛔ A list (TR7 — every state is a plain stack)."*
- **F16** ⚠ **13.3b-F-R4-1's suspect line:** `const [snapshot] = useState(() => (fieldWorkerId ? readFieldWorkerSnapshot(fieldWorkerId)
  : null))` — read ONCE; a remount before the worker id is known never reads it again.
- **F17** Session: `apps/mobile/lib/worker-session.ts` (SecureStore `twt.fw.*`, an epoch, `raiseWorkerNotActive` /
  `raiseWorkerSessionLost`); `worker-session-context.tsx` `useWorkerSession()`; `forgetWorker(id)` clears both snapshots and
  `queryClient.removeQueries({ queryKey: ['field-worker'] })` — ⚠ **it does NOT remove MUTATIONS** (compare `clearOffersCache` in
  `components/offer-shelf/offers-cache.ts`, which walks `getMutationCache()`).
- **F18** `apps/mobile/lib/field-worker-api.ts` `workerCall(fn)` already applies `withTimeout(…, CALL_TIMEOUT_MS)` (so never wrap twice);
  a 403 `not_active` raises the refusal; a 401 forces one bounded refresh — then a refresh timeout rethrows `CallTimeoutError`,
  `transient` throws `new TypeError('worker refresh unreachable')`, `dead` rethrows the 401, `none` raises session-lost; else ONE retry.
- **F19** `packages/api-client/src/index.ts` `call(path, schema, body, auth, method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'POST',
  bearerOverride?, extraHeaders?, signal?)` — **no PATCH**; the idempotency key rides `extraHeaders` as `{ 'idempotency-key': key }`.
  `createFieldWorkerClient` has `selectPariwar`, `logout`, `me`, `people`.
- **F20** Snapshots: home `lib/field-worker-snapshot.ts` (MMKV `field-worker-home:<id>`, value `{ writtenAt, data: { district, code,
  counts } }` copied FIELD BY FIELD in both writer and reader, 24 h TTL, future-dated = expired, malformed cleared; `isOfflineFailure(e) =
  e instanceof TypeError || e instanceof CallTimeoutError`; `formatUpdatedAt` judges the PHONE's local day). People `lib/field-worker-
  people-snapshot.ts` (page 1, 24 h, an IST-day display rule for names, sweeps at launch / foreground / home mount). Query keys
  `['field-worker', id, 'me' | 'people']` with `retry: false, gcTime: 0` (the Provider's dehydrate skips `gcTime === 0`).
- **F21** Dates: `apps/mobile/lib/peer-request.ts` — `asciiDigits`, `parseDisplayDate(input, todayIst)` (**rejects the future**:
  `if (iso > todayIst || iso < '1900-01-01') return null`), `toDisplayDate`, `todayInIst`. No date-picker exists. Typed-date input
  pattern: `components/workplace/WorkplacePicker.tsx` (`keyboardType="numbers-and-punctuation"`, error after blur or 10 characters) —
  ⚠ its `height={48}` is below `FIELD_TOUCH_TARGET`.
- **F22** Write-form template: Offers (12.3) — `components/offer-shelf/offers-cache.ts` (`{ mutationKey: ['offers'], gcTime: 0,
  networkMode: 'always', meta: { persist: false } }`), `useOfferQueries.ts` `interestFailure(err)` (`CallTimeoutError` / non-ApiError ⇒
  unknown, keep key, hold back; 5xx / 429 ⇒ busy, keep key), `app/(offers)/offer/[moduleId]/interest.tsx` (a key ref, `keyKept` freezes
  inputs, a `flight` ref for one press at a time, "Check again" with the same key, explicit `accessibilityState={{ disabled }}`, and the
  `beforeRemove` listener on a ref). Key per payload: `WorkplacePicker.tsx` (`if (keyRef.current?.body !== serialized) keyRef.current =
  { body: serialized, key: newIdempotencyKey() }`). Worker precedent for a locked "Try again": `components/field-worker/WorkerPariwarSelect.tsx`.
- **F23** Copy: `field_worker_app.json` uses FLAT dotted keys (38 each, matching); hook `useFieldWorkerT()`; the microcopy gate's
  `code_globs` list every worker file BY NAME (*"a glob ending in `**` matches nothing — F31"*); `copy_globs` lists both locale files; the
  money scan `packages/i18n/tests/field-worker-app-money-scan.test.ts` (English values + keys; `ALLOWED = {'home.not_a_payment_statement'}`).
  `FIELD_TOUCH_TARGET = 56` (`lib/touch-targets.ts`); one-line buttons `style={{ minHeight }} noTextWrap` + own `Text`; wrapping buttons
  `height="auto" minH={FIELD_TOUCH_TARGET} py="$2" noTextWrap`; announcements only via `lib/announce.ts`, in effects keyed on STATE.
  Number inputs: `keyboardType="number-pad"` (e.g. `app/(life-events)/medical.tsx`); counts display through `lib/format-count.ts`.
- **F24** Mobile test harness with the REAL `t()`: `apps/mobile/tests/unit/field-worker-people-render.test.ts` (jsdom; mocked mmkv,
  announce, worker-session-context, field-worker-api, expo-router, safe-area, lucide, react-native, tamagui; `fw = (key, locale, params) =>
  t(key, params, { locale, namespace: 'field_worker_app' })`).

## ⚠ Corrections to the parent (13.3) — by name, for this row

- **C1 — event names.** The parent's `field_worker.visit_planned / _changed / _completed / _cancelled` would break the lifecycle coverage
  test (F8), and adding them to `FIELD_WORKER_EVENT_TYPES` would put them in the lifecycle reducer and the officers' log contract enum.
  ⇒ **`field_worker_visit.planned` · `.changed` · `.completed` · `.cancelled`**, `stream_id = visit_id`, with their OWN coverage test
  `packages/events/tests/field-worker-visit-registry-coverage.test.ts` (the move-request test's shape). The audit action is the event type
  (13.1 QE6), so the parent I8's action names change with them; the list-read emit keeps the parent's `field_worker.self_visits_read`.
- **C2 — route shape.** The parent's `PATCH …/me/visits/:visitId { action }` cannot be sent by the phone's client (F19), and the module's
  own acts are POST action routes. ⇒ **`POST /me/visits/:visitId/change`, `/complete`, `/cancel`** — one route, one act, one event.
  (Adding PATCH to the shared client's union was the alternative; it widens a shared type for one module.)
- **C3 — the 409.** The parent's 409 `field_worker.illegal_transition` carries a message about the WORKER (F9). ⇒ **409
  `field_worker.visit_closed`** — *"This visit is already marked done or cancelled"*.
- **C4 — the list body.** A `{ items: [] }` body must declare a bounded `limit` (F12) ⇒ `FieldWorkerVisitsQuery` = `{ view, cursor?,
  limit? (1–25) }`, the 13.3b `/me/members` shape. The parent's unpaged "plan list" is replaced by two keyset views (QC2).
- **C5 — the state check on a write.** The parent's I2 says state is checked "on every request" — the guard does, but in a transaction
  `tenantWrite` COMMITS before the write (F2, F6). ⇒ each write re-reads the worker's `current_state` INSIDE its write transaction and
  refuses with the existing 403 `field_worker.not_active` unless `mayPlanVisits` (I3).
- **C6 — offline "plan list".** The parent's AC13 snapshots "the plan list"; under QC2 that is **page 1 of the `upcoming` view**, plus
  `nextVisits` inside the home snapshot (whose writer AND reader copy field by field — F20 — so both change).

## ❓ Build decisions — ANSWERED 2026-12-08 (BigDev, verbatim: QC1 *"No switch (Recommended)"*; QC2 *"Accept all (Recommended)"*); recorded in [`2026-12-08-565`](../../.decision-log.md#decision-2026-12-08-565) (author-commit, alone, `a270ef0f`)

> ⭐ **QC1 = (A), QC2 = the set as written below, C1–C6 as written above.** No STOP fires: no flag, no capability-bar edit, no Panel question.


⭐ **QC1 — ASK: does the visit plan get its own go-live switch?** (A) **No switch — recommended.** Row 64 (c) — *"the recruitment form's
purposes … re-checked against the worker's app sign-in, the activity audit and visit plans, and how long visit plans are kept"* — is ONE
leg and *"Gates `13-3a` (sign-in, audit) and `13-3c` (plans)"*; 13.3a has no off-switch and goes live with the member login, which Row 64's
2026-12-08 line says needs (c) MET first. So plans cannot reach production before (c) is met, as written. *(A) cost:* if counsel later
answers the sign-in half of (c) but not retention, the worker app cannot go live at all until retention is answered too (or a switch is
added then, by a later row). (B) a flag `field_worker_visit_plan`, default OFF, per Pariwar. *(B) cost:* a capability-bar entry —
`governance_boundary.yaml` `allow` + count 8 → 9 + a re-pinned `EXPECTED_BAR_HASH` + a **Trustee attestation** (an un-attested admission
and a Panel question, the `-563` / `-564` shape — footgun #80), a seam, tests, and a hidden home section; for a tool that shows nobody
anything about anyone.

**QC2 — accept as a set** (each the author's; recommended as written):
- **(a) The rules of a plan** — the parent QE7 (A) table, with C1–C3 applied:

  | Act | Route | From → to | Rules (422 `field_worker.visit_invalid` unless noted) | Event |
  |---|---|---|---|---|
  | plan | `POST /me/visits` | — → `planned` | `today_IST ≤ planned_on ≤ today_IST + 90`; `kind` ∈ the four; `expected_people` 0–999; `met_people` absent (400 by schema); fewer than 100 `planned` visits held (else 422 `field_worker.visit_limit`) | `field_worker_visit.planned` |
  | change | `POST …/:visitId/change` | `planned` → `planned` | the same bounds on the NEW `planned_on`, `kind`, `expected_people` (all three sent; a no-op change is allowed and recorded) | `field_worker_visit.changed` |
  | complete | `POST …/:visitId/complete` | `planned` → `done` | the STORED `planned_on ≤ today_IST`; `met_people` REQUIRED 0–999 | `field_worker_visit.completed` |
  | cancel | `POST …/:visitId/cancel` | `planned` → `cancelled` | none (empty body `{}`) | `field_worker_visit.cancelled` |

  `done` / `cancelled` are FINAL: any act on them is 409 `field_worker.visit_closed`. A `:visitId` that is not this worker's — another
  worker's in this Pariwar or another, or none — is 404 `field_worker.visit_not_found` (never 403, never "closed": the existence check runs
  BEFORE the status check, scoped to the worker id from the grant). `district` = the worker's `field_workers.district` at `plan`, copied;
  a later move or ending changes no plan.
- **(b) A planned visit whose date has passed** stays `planned` — no sweep, no expiry. The app shows it under "Date passed" with the same
  three acts (mark done; change to a new date in the window; cancel).
- **(c) Views** — `view=upcoming`: `status = 'planned'`, ordered `planned_on ASC, visit_id ASC` (date-passed ones first, then today, then
  later); `view=past`: `done` / `cancelled`, ordered `planned_on DESC, visit_id DESC`. Keyset cursor (opaque, the 13.3b shape —
  `packages/domain/src/member-attribution/cursor.ts`; a bad cursor is the EXISTING 400 `field_worker.cursor_invalid`, raised before any
  audit line, as `people.ts` does), page 25, `clampLimit` (`packages/domain/src/pagination.ts`; TR11).
- **(d) The cap** — at most 100 `planned` visits per worker (counted in the write transaction under the worker-row lock of I3). 100 in a
  90-day window is more than one a day; the cap bounds the upcoming view, the offline copy and misuse.
- **(e) Concurrency** — no `expectedVersion`: the plan is one person's; two phones racing → each transition is an `UPDATE … WHERE status =
  'planned'` through the projector's version check, so the second of complete-vs-cancel gets 409 `visit_closed`, and two changes both land
  (the later wins, both recorded).
- **(f) Rate limit** — every `/me/visits` route carries a per-WORKER limit (F13: `perMemberKey`, `hook: 'preHandler'`; writes
  `writeRateMax`, the read `readRateMax`). `/me` and `/me/members` are untouched (no scope creep).
- **(g) `nextVisits`** — up to 3, `planned` and `planned_on >= today_IST`, soonest first, `{ visitId, plannedOn, kind, expectedPeople }`;
  never null (an empty array); read under `field_worker.self_read` in `/me`'s transaction; no extra audit line (the home's emit covers it).

## Invariants (I) — this row's

- **I1 — closed fields only (parent I10).** `field_worker_visit_plans` has exactly: `pariwar_id`, `visit_id`, `field_worker_id`,
  `planned_on` (date), `kind` (text, CHECK the four), `district` (text), `expected_people` (int, CHECK 0–999), `status` (text, CHECK
  `planned` / `done` / `cancelled`), `met_people` (int NULL, CHECK 0–999, and CHECK `(status = 'done') = (met_people IS NOT NULL)`),
  `state_event_version` (int), `created_at`, `updated_at`. No text column a person could type into. A live test pins the column set
  (`information_schema.columns`) and the contracts test pins each DTO `.strict()` with exactly its keys; event payloads are `.strict()` and
  carry the same closed fields + ids, never a name, mobile or code.
- **I2 — the worker's own, and only theirs (parent I3).** Every route takes the worker id from the grant and the Pariwar from the token;
  `:visitId` is looked up `WHERE pariwar_id = $1 AND field_worker_id = $2 AND visit_id = $3`. The adversarial test (two workers, two
  districts, two Pariwars) reads and acts on each other's visits: every attempt 404, never data; RED against a mutant that drops the
  `field_worker_id` predicate.
- **I3 — state inside the write (C5).** Each write, inside its own write transaction, locks the worker's row with the EXISTING exported
  `lockFieldWorkerRow(client, pariwarId, fieldWorkerId)` (`field-worker/commands.ts`: `SELECT … FOR UPDATE`; `twt_app` holds SELECT,
  INSERT, UPDATE on `field_workers` since `0200` — footgun #79(c) checked), the worker FIRST and the visit row second (the 13.1d order),
  reads `current_state` (and `district` for `plan`) from the LOCKED row, and refuses 403 `field_worker.not_active` (body identical to the guard's) unless `mayPlanVisits`. A test
  suspends the worker between the guard and the write (a hook in the test seam) and asserts the 403 and no row.
- **I4 — own stream (C1).** Visit events are appended on `stream_id = visit_id` only; a test asserts `getFieldWorkerStateAt` and
  `listFieldWorkerEvents` are unchanged by a planned + completed visit, and that the lifecycle coverage test is untouched.
- **I5 — `mayPlanVisits` is its own predicate.** `export function mayPlanVisits(state: FieldWorkerState): boolean { return state ===
  'active'; }` with its own doc-block and test; NOT an alias of `mayUseWorkerApp` or `acceptsNewAttributions`; neither of those changes.
- **I6 — audit (parent I8, C1).** Each write: ONE chained line via `withCompensatingAudit`, `action` = the event type, `actorRole:
  'field_worker'`, locator `field_worker/<fieldWorkerId>/visit/<visitId>`, **ids only** — no date, kind or counts in the audit row (the
  audit chain must not become a second reader of the plan, §0 edge 2). The list read: ONE emit `field_worker.self_visits_read`, locator
  `field_worker:<fieldWorkerId>`. Never both for one act ([[project_compensating_audit_plus_emit_writes_two_prod_rows]]: pin the sink count).
- **I7 — nothing decrypted, nothing money.** No KMS call on any `/me/visits` route (a KMS spy asserts zero DECRYPT and zero HMAC); the
  nothing-money scans cover every new server, contracts, domain and mobile file and every new copy key/value.
- **I8 — no reader but the worker.** No officer, analytics, export or job reads `field_worker_visit_plans` or `field_worker_visit.*`
  events (a source scan over `apps/` outside `field-worker-self/` and `packages/domain/src/field-worker/visit-plan-*`).
- **I9 — writes are never queued.** Visit mutations use `{ mutationKey: ['field-worker', workerId, 'visit'], gcTime: 0, networkMode:
  'always', meta: { persist: false } }`; `forgetWorker` removes those MUTATIONS as well as the queries; no write is replayed after a
  restart.
- **I10 — the installed-client premise (13.3b I12).** `/me` gains `nextVisits`, so a 13.3a / 13.3b build fails to parse it. Premise
  (already recorded, Row 64's 2026-12-08 line: *"Row `13-3c`'s `nextVisits` meets the same premise"*): no earlier worker build reaches a
  worker in production before this row's build. Restated in Task 9's records; nothing is in production.

## Acceptance Criteria

1. **Plan.** Given an `active` worker, `POST /api/v1/field-worker/me/visits` with `{ plannedOn, kind, expectedPeople }` and an
   `Idempotency-Key` creates a `planned` visit with the worker's district copied, appends `field_worker_visit.planned` on the visit's own
   stream and one chained audit line, in ONE transaction, and returns `201 { visit }`; a replay with the same key returns the same
   `visitId` and writes nothing; `plannedOn` outside `today_IST … today_IST + 90` (judged by the DB's IST day — TR9) is 422
   `field_worker.visit_invalid`; a 101st `planned` visit is 422 `field_worker.visit_limit`; a body with `metPeople` or an unknown key is
   400 `request.validation`. *(QC2 (a), (d); I1, I6)*
2. **Change / complete / cancel.** Each POST action route applies QC2 (a)'s row: change re-checks the window; complete needs the stored
   `plannedOn ≤ today_IST` and `metPeople` 0–999; cancel takes `{}`; any act on `done` / `cancelled` is 409 `field_worker.visit_closed`;
   complete-vs-cancel racing leaves exactly one terminal state and one 409 (QC2 (e)); each act is idempotent by key and audited once.
3. **Own data only.** I2's adversarial test passes and is RED against its mutant; a member token and an officer cookie are refused on every
   `/me/visits` route (add them to `field-worker-sign-in.spec.ts`'s list); a worker without `field_worker.self_plan` would get 403
   `authz.forbidden` (the hook, at `self`).
4. **State on the write.** I3: a worker suspended after the guard ran is refused inside the write with 403 `field_worker.not_active` and
   no row, event or audit line; the app then shows the neutral line (13.3a's path, unchanged).
5. **Own stream, own vocabulary.** The four `field_worker_visit.*` types are registered with `.strict()` payload schemas and their own
   coverage test; `field-worker-registry-coverage.test.ts` is unchanged and green; I4's reader test passes.
6. **Read.** `GET /me/visits?view=upcoming|past&cursor=&limit=` returns `{ items, nextCursor }` per QC2 (c), clamped, with one
   `field_worker.self_visits_read` emit; `forced-pagination.spec.ts` sees the bounded `limit`. `GET /me` returns `nextVisits` per QC2 (g);
   `FieldWorkerSelfHome` stays `.strict()` and its contracts test is updated deliberately (I10).
7. **Closed fields (I1)** — the column test and the strict DTO / payload tests are RED against a mutant adding a `place` or `note` field.
8. **The planner on the phone.** `<FieldWorkerVisitPlanner>`: the home gains a "Your visits" section OUTSIDE the counts block (F15) showing
   `nextVisits` (or "No visits planned") and an entry "Plan and see visits"; the visits screen shows the upcoming view ("Date passed",
   "Today", later — judged by the IST day AT RENDER) and a "Past visits" view, each paged by "Show more", empty / loading / error states
   OUTSIDE the list (TR7); "Plan a visit" opens the form: a typed `DD-MM-YYYY` date (Devanagari digits accepted; `parseFutureDisplayDate`,
   Task 6.1), the kind as four large choices, expected people (number pad, 0–999); an existing visit offers Change, Mark done (asks people
   met, 0–999) and Cancel (asks first). Hindi first; operational numbers in Latin digits; `FIELD_TOUCH_TARGET` on every control; TalkBack
   reads each visit as ONE labelled unit; every announcement through `lib/announce.ts`.
9. **Writes need a network; a timeout is unknown (QE8, TR13).** Every write control is disabled with the plain line *"You need a network to
   change your visits."* while the screen's last read failed offline-class (`isOfflineFailure`); a write that fails offline-class or times
   out LOCKS the form (inputs frozen, Back held by a `beforeRemove` listener on a ref) and offers "Try again", which resends the SAME
   payload with the SAME key; a 2xx, a 404 / 409 / 422, or the user choosing to discard after a definite failure releases the key; a new
   payload mints a new key (F22).
10. **Offline view (QE8, C6).** The upcoming view's page 1 and the home's `nextVisits` are saved per worker (MMKV `field-worker-visits:<id>`
    and the widened home snapshot), 24 h TTL, malformed / future-dated discarded, shown with "last updated" when the live read fails
    offline-class; cleared with the other worker copies by `forgetWorker` (sign-out, refused refresh, neutral refusal, session lost, worker
    change) and swept with them at launch / foreground.
11. **13.3b-F-R4-1 closed.** The home's saved copy is read whenever the worker id becomes known (not once, in a `useState` initialiser):
    a test renders the home with `fieldWorkerId` null, then set, with the API offline, and asserts the saved home (code AND `nextVisits`) is
    shown — RED against the current initialiser; the device pass repeats the item's repro (font 2.0 + `wm density 480` while offline).
12. **Nothing else moves.** `acceptsNewAttributions`, `mayUseWorkerApp`, the `field_workers` guard, the attribution-code door and its
    fence, `/me/members`, the people list and its switch, the catalog (68) and the capability bar (8, under QC1 (A)) are unchanged; 13.1–
    13.3b tests green; `ci:local` green on a FRESH container.
13. **Records.** At landing (Task 9): Row 64 leg (d) `13-3c` landed (and whether (d) is now MET); the I10 premise restated; `epics.md`
    13.3c block → built with C1–C6 named; deferred-work 13.3b-F-R4-1 "Closed by" with the commit; KD lines written.

## Tasks / Subtasks

- [ ] **Task 0 — preflight** (all ACs)
  - [ ] 0.1 `git fetch origin`; re-read every F by FUNCTION at the current `origin/main`; re-grep the decision floor (`>= -565`), the
    migration floor (`0234`), the catalog (68) and `governance_boundary.yaml` (`count: 8`) on every ref; re-quote the decisions above by id.
    `git log ed2001e1..origin/main -- packages apps` and read any sibling diff touching `field-worker*` (footgun #24).
  - [x] 0.2 Put **QC1** to BigDev (AskUserQuestion; (A) recommended) and **QC2** as a set. Record each answer verbatim here.
  - [x] 0.3 Author-commit `>= 2026-12-08-565` ALONE, before any code ([[feedback_governance_commits_precede_implementation]]): QC1, QC2,
    and C1–C6 as variances from the parent by name. If QC1 = (B): STOP — add the capability-bar admission and write the Panel attestation
    question from the template before Task 1.
    ✅ 2026-12-08: QC1 (A), QC2 accepted — recorded in `2026-12-08-565` (`a270ef0f`), committed alone. Task 0.1 still runs at dev start.
- [ ] **Task 1 — migration `0234` and the domain** (AC 1, 2, 5, 7; I1, I4, I5)
  - [ ] 1.1 `0234_field-worker-visit-plans.sql` + journal (`when` > 1797999780000): the table per I1; PK `visit_id`; UNIQUE `(pariwar_id,
    visit_id)`; composite FK `(pariwar_id, field_worker_id)` → `field_workers` `ON DELETE no action` (0232); GRANT SELECT, INSERT, UPDATE
    to `twt_app` (no DELETE); ENABLE + FORCE RLS; `_select` / `_insert` / `_update` policies (0205); a writer-setting guard trigger
    (`app.field_worker_visit_writer`) that rejects an unguarded write, any change to `visit_id` / `pariwar_id` / `field_worker_id` /
    `district` / `created_at`, any UPDATE of a row whose OLD `status` is not `planned`, and a non-increasing `state_event_version`;
    no-delete / no-truncate triggers (0205 — 13.1e will replace them, KD1); indexes `(pariwar_id, field_worker_id, status, planned_on,
    visit_id)` for both views and the cap count. Drizzle schema + `schema/index.ts` export; RLS policy module + `policies/index.ts` export;
    the live policy spec.
  - [ ] 1.2 `visit-plan-events.ts` (the four types, `.strict()` payloads: ids + the closed fields; actor `field_worker`), registry entries in
    `packages/events/src/registry.ts`, and `field-worker-visit-registry-coverage.test.ts` (set equality on `field_worker_visit.`).
  - [ ] 1.3 `visit-plan-state.ts` (the reducer: `planned → planned | done | cancelled`, terminal final) + `mayPlanVisits` in `state.ts` with
    its own test (I5).
  - [ ] 1.4 `visit-plan-project.ts` (the only writer: SAVEPOINT, `SET LOCAL app.field_worker_visit_writer = 'on'`, INSERT `events_log` with
    `event_version` = head + 1, then the table — the `move-request-project.ts` shape) and `visit-plan-commands.ts` (`planVisit`,
    `changeVisit`, `completeVisit`, `cancelVisit`: the worker-row lock + `mayPlanVisits` (I3), the IST day via `istToday`, the window and
    cap rules, typed domain errors). `visit-plan-read.ts`: `listVisits(q, { pariwarId, fieldWorkerId, view, cursor, limit })` (keyset,
    `clampLimit`), `nextVisits(q, { pariwarId, fieldWorkerId })` (≤ 3), `getVisit` scoped by worker. Barrel exports.
  - [ ] 1.5 Fixture cleanup: every harness that `DELETE FROM field_workers` deletes visit plans first (F10); grep them all.
- [ ] **Task 2 — contracts and OpenAPI** (AC 1, 2, 6, 7)
  - [ ] 2.1 The schemas in Names (all `.strict()`; `plannedOn` `YYYY-MM-DD`; `kind` enum `school_visit` · `teacher_meetup` · `union_hall`
    · `other`; ints 0–999); `FieldWorkerSelfHome` + `nextVisits` (a deliberate edit, its test updated — I10). Contracts tests pin each key
    set and reject `place` / `note` / `name` (AC 7) ([[project_contracts_tests_outside_tsc]]).
  - [ ] 2.2 `emit-openapi.ts` registrations (each new error code in the response descriptions); regenerate `openapi/v1.yaml`; determinism
    check green.
- [ ] **Task 3 — the routes** (AC 1–4, 6; I2, I3, I6, I7, QC2 (f))
  - [ ] 3.1 `field-worker-self/visits.ts`: `FIELD_WORKER_SELF_PLAN_KEY`; five routes with `[session, requirePermissionHook(deps,
    FIELD_WORKER_SELF_PLAN_KEY, selfTarget)]` and the per-worker rate limit; writes through `createFieldWorkerWriteSupport(deps).tenantWrite`
    with namespace `` (p, a) => `field_worker_visit.${act}:${p}:${a}:${fieldWorkerId}:${visitId ?? 'new'}` ``; `withCompensatingAudit`
    whose `mutate` runs the command and COMMITs, then the result is recorded (F6); a visit error mapper (domain errors → the four NEW codes;
    everything else to `mapFieldWorkerError`). `visitId` for `plan` is minted inside `run` (so a replay returns the recorded one).
  - [ ] 3.2 `/me` adds `nextVisits` (QC2 (g)); `self_visits_read` joins `AuthAuditEventType` and its status mapping test.
  - [ ] 3.3 Integration specs (live DB): AC 1–4, 6 incl. the IST boundary with `today` READ FROM THE DB (TR9), the cap at 100, the race,
    replays, the two-worker adversarial + mutant, the mid-request suspension, the KMS spy (I7), the sink count (I6), the reader test (I4),
    `field-worker-sign-in.spec.ts`'s route list, I8's source scan. Add the new domain files to the nothing-money scan list (F12).
- [ ] **Task 4 — client** (AC 6, 9)
  - [ ] 4.1 `createFieldWorkerClient`: the five methods (POST with `extraHeaders: { 'idempotency-key': key }`); `fieldWorkerApi` through
    `workerCall` (do not wrap `withTimeout` again — F18); api-client tests.
- [ ] **Task 5 — the home** (AC 8, 10, 11)
  - [ ] 5.1 Fix 13.3b-F-R4-1 FIRST, with its RED test: derive the snapshot from the CURRENT worker id (re-read when it changes — e.g. a
    `useMemo` / state keyed on `fieldWorkerId`, or read at render as the people screen does), then widen the home snapshot's writer and
    reader by `nextVisits` (field by field).
  - [ ] 5.2 The "Your visits" section between the counts block and Share, OUTSIDE `counts !== null` (F15): up to 3 lines (date
    `DD-MM-YYYY`, kind, expected), or "No visits planned"; the entry button (D1 wrapping recipe). Update the home header comment.
- [ ] **Task 6 — the planner** (AC 8–10)
  - [ ] 6.1 `lib/future-date.ts` `parseFutureDisplayDate(input, todayIst, maxDays = 90): string | null` — reuse `asciiDigits` and
    `todayInIst`; the same separators and real-date check as `parseDisplayDate` (refactor its private regex / validity part into a shared
    helper rather than copy it; `parseDisplayDate`'s behaviour and tests unchanged); its own tests (today, +90 accepted; −1, +91, 31-02,
    Devanagari digits, IST midnight).
  - [ ] 6.2 `visits.tsx`: the two views, "Show more", the IST day judged at render (timer at IST midnight + `AppState`, the people-screen
    pattern), each visit one accessible unit, the offline line and disabled controls (AC 9), the snapshot (AC 10). No FlatList (TR7).
  - [ ] 6.3 `visit.tsx` (plan / change / mark done / cancel): `FIELD_WORKER_VISIT_MUTATION_OPTIONS` (I9), key-per-payload, the lock on an
    unknown outcome, "Try again" with the same key, `beforeRemove` on a ref (TR8), explicit `accessibilityState={{ disabled }}` (TR12);
    the date field at `FIELD_TOUCH_TARGET` (not the 48 of F21); after a 2xx: invalidate `['field-worker', id, 'visits']` and `['field-worker',
    id, 'me']`, then go back by path. Route literals pinned by a route test (the 13.3b shape; bar `router.replace('/')` — TR10).
  - [ ] 6.4 `forgetWorker` also removes `['field-worker']` MUTATIONS (I9) and the visits copy; the launch / foreground sweep covers it.
  - [ ] 6.5 Copy: the new FLAT keys in `hi` and `en` (equal key sets); stubs call the real `t()` ([[feedback_stub_must_call_not_transcribe]]);
    the new files added BY NAME to `microcopy.yaml` `code_globs`; the money scan green.
- [ ] **Task 7 — gates** (AC 12)
  - [ ] 7.1 Fence / door pins unchanged (the visit code names no code registry); `login-wall`; `forced-pagination`; microcopy;
    `catalog-registration`; friction-budget (hand-format, no `--write` — [[project_prettier_not_enforced]]); typed routes generated and
    `tsc` run with and without `.expo/types` ([[project_mobile_typed_routes_worktree]]); the API typecheck at its 4 GB heap.
  - [ ] 7.2 `ci:local` on a FRESH container; record every attempt ([[project_live_db_test_gotchas]], [[project_ci_flakes_seen_2026_12_02]]).
- [ ] **Task 8 — device pass (run it yourself, record per screen — [[feedback_run_emulator_pass_without_asking]])** (AC 8–11)
  - [ ] 8.1 Rebuild the debug APK if the native tree is stale ([[project_installed_debug_apk_cannot_reach_metro]]). Pixel_9, Hindi, TalkBack
    text via TAB / D-pad with TTS off: home "Your visits" → visits → plan (today +90 accepted, +91 and yesterday refused) → change → mark
    done (a past-dated one) → cancel (asks first) → past view → offline: cold start twice with the network off (copies shown, controls
    disabled) → a write with the proxy held (lock, Back held, Try again same key) → 13.3b-F-R4-1's repro (font 2.0 + `wm density 480`
    offline) → sign out (copies gone); font 2.0 and 360 dp (`wm size` / `wm density`, reset after); BigDev reads the Hindi.
- [ ] **Task 9 — records at landing** (AC 13) — written AFTER the fast-forward (the 13.3a / 13.3b precedent): Row 64 (d) + the I10 premise;
  `epics.md` 13.3c → built, C1–C6 named; deferred-work 13.3b-F-R4-1 "Closed by"; KD lines; row `review` → `done`.

## Dev Notes

### Current state (what this story changes, what it must preserve)

- **Today:** a worker can sign in (13.3a), see their district, code and (switch ON) counts and people (13.3b). No visit table, route,
  event, key constant, screen or copy exists; the only traces are comments (`permissions.ts`, `roles.ts`, `scope.ts`, `state.ts`, the home
  header).
- **Changes:** one table + events + domain files; five routes and `/me`'s `nextVisits`; one emit type; contracts + OpenAPI; five client
  methods; the home section and its snapshot; two screens; a future-date parser; the visits copy; `forgetWorker` also clears mutations;
  the home's snapshot read (13.3b-F-R4-1).
- **Preserves:** the guard and its neutral line; `mayUseWorkerApp`; `acceptsNewAttributions`; the `field_workers` guard (no column); the
  lifecycle event vocabulary and its coverage test; the officers' log; `/me/members`, its switch and the people screen; the catalog and the
  capability bar; the code door and fence; the member app.

### Errors (routes this row adds or edits)

| Status | Code | When |
|---|---|---|
| 400 | `request.validation` (existing) | schema failure: bad enum, `metPeople` on plan / change, unknown key, bad `view` / `limit` |
| 400 | `field_worker.idempotency_key_required` (existing) | a write without the header |
| 400 | `field_worker.cursor_invalid` (existing — `people.ts`, `field-worker/errors.ts`) | a tampered cursor |
| 401 | `auth.session_required` (existing) | no / wrong token |
| 403 | `field_worker.not_active` (existing) | the guard, or the in-transaction re-check (I3) |
| 403 | `authz.forbidden` (existing) | the permission hook |
| 404 | `field_worker.visit_not_found` (NEW) | not this worker's visit, or none |
| 409 | `field_worker.visit_closed` (NEW) | an act on `done` / `cancelled` |
| 409 | `field_worker.idempotency_in_progress` (existing) | the same key in flight |
| 422 | `field_worker.visit_invalid` (NEW) | date outside the window; complete before the date |
| 422 | `field_worker.visit_limit` (NEW) | a 101st `planned` visit |
| 429 | the rate limiter's (existing) | QC2 (f) |

The four NEW codes are the only new ones (footgun #78(c)); the phone maps each to plain copy (`visit.error_*`).

### Traps (TR)

- **TR1 — the lifecycle prefix is pinned** (F8, C1). Never register a `field_worker.` event here; never touch `FIELD_WORKER_EVENT_TYPES`.
- **TR2 — no PATCH in the client** (F19, C2).
- **TR3 — the guard's transaction is gone by the write** (F2, F6, C5): re-check state inside the write.
- **TR4 — a reused key replays** (F6): the phone mints a new key whenever the payload changes; the server does not compare bodies.
- **TR5 — `recordResult` after COMMIT can fail** (F6): the key is released and a retry re-executes — for `plan` that is a SECOND visit.
  Accepted residual (the house shape); the cap bounds it; note it in the code comment, do not invent a new envelope.
- **TR6 — the rate-limit key is the IP for a worker unless you choose `perMemberKey` + `hook: 'preHandler'`** (F13).
- **TR7 — Fabric `FlatList` empty→populated crash** — plain stacks; states outside the list ([[project_fabric_flatlist_empty_populated_crash]]).
- **TR8 — never `usePreventRemove`** — `beforeRemove` on a ref ([[project_use_prevent_remove_fabric_pop_crash]]).
- **TR9 — IST vs UTC** — the window is judged by the DB's IST day; tests read `today` from the DB ([[project_ist_vs_utc_test_date_window]]);
  the phone judges "Date passed / Today" by `todayInIst` at render (not the phone's local day — F20's `formatUpdatedAt` uses local; leave it).
- **TR10 — never route to `'/'`** ([[project_expo_router_slash_resolves_to_claim_index]]); go home by `'/(field-worker)/field-worker'`.
- **TR11 — clamp every `.limit()`** with `clampLimit` ([[project_domain_limit_clamp_and_savepoint_retry]]).
- **TR12 — Tamagui `Button`**: `noTextWrap` + own `Text`; explicit `accessibilityState={{ disabled }}`; check at font 2.0
  ([[project_tamagui_button_text_one_line]], [[project_tamagui_disabled_a11y_state_stale]]).
- **TR13 — a timeout is an unknown outcome** ([[feedback_timeout_is_unknown_outcome_not_failure]]).
- **TR14 — TalkBack drops an identical announcement** — `lib/announce.ts` only ([[project_talkback_drops_identical_announcement]]).
- **TR15 — `gcTime: 0` blinds removal tests** — assert in the press tick ([[project_query_gctime_blinds_removal_tests]]).
- **TR16 — Markdown in JSDoc** — `**cl.3**` contains `**/` ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR17 — Unicode escapes land raw** — build Devanagari test digits with `String.fromCharCode` ([[project_unicode_escapes_written_raw]]).
- **TR18 — DB clock ties** — one transaction ⇒ equal `now()`; compare in SQL ([[project_db_clock_ordering_tests_tie]]).
- **TR19 — FK + TRUNCATE CASCADE deadlocks** in live suites ([[project_fk_truncate_cascade_deadlock]]); delete visit plans before workers.
- **TR20 — heavy live-DB tests need their own budget** (the domain package has no `testTimeout`; 13.3b-CI1).

### Carried to other owners (KD)

- **KD1 — row 13-1e** (the 8-year removal): must reach `field_worker_visit_plans` rows AND the `field_worker_visit.*` events (append-only
  `events_log`); this row's FK is `ON DELETE no action` and its no-delete trigger must be replaced there. A dated line under 13.1e in
  `epics.md` (Task 9).
- **KD2 — any reader of a worker's plans other than the worker** (an officer view, activity analytics, "records dispatch activity for
  analytics" in the epic AC) — the Panel's (§0 edge 2); no owner (observed, not planned). Story 13.4's create-story should know it.
- **KD3 — retention of visit plans** — Row 64 (c) (counsel + BigDev), unchanged.
- **KD4 — a free-text place / note** (the UX spec's *"visit notes saveable without network"*) — parent KD7 / PQ5; no owner.
- **KD5 — UX-DR48's claimant-visit scheduler** — parent KD6; no owner; NOT a field worker's.

### Testing standards

- vitest; live-DB suites on a FRESH container (`ci:local`); a killed run ⇒ rebuild the container ([[project_live_db_test_gotchas]]).
- The fence lives in `apps/api`'s unit suite — run it ([[project_source_fence_lives_in_api_unit_suite]]).
- Contracts tests sit outside `tsc` ([[project_contracts_tests_outside_tsc]]); domain never imports a contracts helper ([[project_contracts_domain_bundle_boundary]]).
- Mobile: jsdom keeps disabled focus ([[project_jsdom_disabled_button_keeps_focus]]); prove focus / announcements on the device; `vitest -t`
  is a regex ([[project_vitest_t_filter_regex_false_green]]).

### Project Structure Notes

- New: `packages/domain/migrations/0234_field-worker-visit-plans.sql`; `packages/domain/src/schema/field_worker_visit_plans.ts`;
  `packages/domain/src/policies/field-worker-visit-plans-rls.ts`; `packages/domain/src/field-worker/visit-plan-*.ts`;
  `packages/events/tests/field-worker-visit-registry-coverage.test.ts`; `apps/api/src/modules/field-worker-self/visits.ts`;
  `apps/mobile/app/(field-worker)/field-worker/visits.tsx` + `visit.tsx`; `apps/mobile/lib/future-date.ts`,
  `field-worker-visits-snapshot.ts`, `field-worker-visits-cache.ts`; tests beside each.
- Edited: `field-worker/state.ts` (+`mayPlanVisits`), `field-worker/index.ts` (barrel), `schema/index.ts`, `policies/index.ts`,
  `events/src/registry.ts`, `field-worker-self/index.ts` (register + `nextVisits`), `audit-sink.ts`, `contracts/.../self.ts` (+ index),
  `emit-openapi.ts`, `openapi/v1.yaml`, `api-client/src/index.ts`, `mobile/lib/field-worker-api.ts`, `field-worker-snapshot.ts`,
  `worker-session-context.tsx`, `(field-worker)/field-worker/index.tsx`, `lib/peer-request.ts` (shared date helper only), both locale files,
  `microcopy.yaml`, `field-worker-identity-query-path.test.ts` (scan list), `field-worker-sign-in.spec.ts` (route list), the cleanup harnesses.
- NOT touched: `apps/admin` (no reader — I8); `governance_boundary.yaml` (QC1 (A)); the permission catalog.

### References

- `_bmad-output/implementation-artifacts/13-3-field-worker-mobile-first-dispatch-app-field-worker-dispatch-scheduler.md` — QE6–QE8, QE13,
  QE14, §0, I3, I8, I10, AC11–AC14, Tasks 1.4 / 3.2 / 7, TR6–TR13, KD6–KD10
- `_bmad-output/implementation-artifacts/13-3a-field-worker-sign-in-and-own-code.md`, `13-3b-field-worker-people-who-joined.md` (I12, the
  people-screen / snapshot patterns)
- `_bmad-output/planning-artifacts/epics.md` — Story 13.3 (its 2026-12-06 variance lines), Story 13.3c, Story 13.1e (the 2026-12-06 and
  2026-12-08 lines)
- `.decision-log.md` — `2026-12-06-554` (items 1, 8, 11; consequence 4; "Not decided here"), `2026-12-06-555` (Q2 A, Q3 A)
- `docs/launch-gate-inventory/inventory-roster.md` — Row 64 (c), (d) and its 2026-12-08 lines; Row 48 (i)
- `_bmad-output/implementation-artifacts/deferred-work.md` — "13.3b-F-R4-1"
- PRD FR-53 (*"offline-capable for view …; writes require network"*; *"Audit log records each field worker session + attribution-related
  action"*); PRD §2.4 (Vikram's *"target list of teacher meet-ups, school visits, and union halls"*)

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

### Change Log

- **v1.0 — 2026-12-08 — CREATED** by `bmad-create-story 13.3c` on `story/13-3c-field-worker-visit-plan` in its own worktree, cut with
  `--no-track` from `origin/main` `ed2001e1`. Two read-only research passes (server; mobile), design-changing claims re-checked by hand.
  Six corrections to the parent (C1 event prefix, C2 POST action routes, C3 own 409, C4 paged views, C5 state re-check in the write, C6
  the offline copy); QC1 (switch) ASKED and QC2 (the set) at Task 0.2; owns 13.3b-F-R4-1. No Panel question planned. Status
  `ready-for-dev`. Ultimate context engine analysis completed - comprehensive developer guide created.
- **v1.1 — 2026-12-08 — Task 0.2 / 0.3 DONE.** BigDev: QC1 *"No switch (Recommended)"*, QC2 *"Accept all (Recommended)"*; author-commit
  `2026-12-08-565` (alone, `a270ef0f`). Status stays `ready-for-dev`.
