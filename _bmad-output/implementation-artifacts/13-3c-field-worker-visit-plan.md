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
- Decisions: this row's author-commits are `2026-12-08-565` (`a270ef0f`, Task 0.3) and `2026-12-08-566` (`27d714c8`, the validation's
  400 / 422 split) ⇒ any LATER decision (e.g. at code review) is **>= `2026-12-08-567`** — re-grep every ref first.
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
(A)); "locations" is the worker's reporting district AT PLANNING TIME, copied in when the plan is made — never where the visit is.
**Nobody but the worker reads what a plan holds** (parent §0 edge 9); the Auditor's audit-log report sees that an act happened, WHICH
act (planned / changed / completed / cancelled, and each list read), its visit id and when — never the date, kind or counts — as the
Panel was told (`-555` Q3 A's cost; recorded in `-566`). Every write needs a network; the last good plan list is viewable offline (parent QE8 (A)). The home gains the next few visits.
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
| Domain | `packages/domain/src/field-worker/visit-plan-{events,state,commands,project,read,cursor}.ts` (the `move-request-*` file family); `mayPlanVisits(state)` in `state.ts` (parent QE13); the id brand `fieldWorkerVisitId = uuidBrand('FieldWorkerVisitId')` in `packages/domain/src/ids/index.ts` (*"Branding is mandatory on a new ID's first PR"*; precedent `fieldWorkerMoveRequestId`) |
| Routes (`apps/api/src/modules/field-worker-self/visits.ts`, registered by the module's `index.ts`) | `GET /api/v1/field-worker/me/visits?view=upcoming\|past&cursor=&limit=` · `POST /api/v1/field-worker/me/visits` (plan) · `POST /api/v1/field-worker/me/visits/:visitId/change` · `…/complete` · `…/cancel` (C2) |
| `/me` widening | `nextVisits` — up to 3 `planned` visits with `planned_on >= today_IST`, soonest first (`-554` item 1: *"`GET /api/v1/field-worker/me` widens by a deliberate schema edit in each"*) |
| Key | `field_worker.self_plan` (existing) for every `/me/visits` route; `field_worker.self_read` (existing) for `/me` and its `nextVisits` |
| Errors (NEW) | 404 `field_worker.visit_not_found` · 409 `field_worker.visit_closed` (C3) · 422 `field_worker.visit_invalid` (the IST window / complete before the date ONLY — C7) · 422 `field_worker.visit_limit` (QC2) |
| Audit | writes: a CHAINED line per act, `action` = the event type, locator `field_worker/<fieldWorkerId>/visit/<visitId>`, ids only — `requestPayloadHash` over ids + act only (I6); a HANDLER refusal writes NO chained visit line (refused before the wrapper, I3); list read: emit `field_worker.self_visits_read` (NEW in the `AuthAuditEventType` union) |
| Contracts | `packages/contracts/src/field-workers/self.ts` — `FieldWorkerVisitKind`, `FieldWorkerVisit`, `FieldWorkerVisitParams`, `FieldWorkerVisitPlanBody`, `FieldWorkerVisitChangeBody`, `FieldWorkerVisitCompleteBody`, `FieldWorkerVisitCancelBody`, `FieldWorkerVisitResponse`, `FieldWorkerVisitsQuery`, `FieldWorkerVisitsPage`, `FieldWorkerNextVisit`; `FieldWorkerSelfHome` gains `nextVisits` — all `.strict()`; the KEYS of each are fixed under "DTO keys" (QC2 (h)) |
| Client | `createFieldWorkerClient` gains `visits(view, cursor?)`, `planVisit(body, key)`, `changeVisit(id, body, key)`, `completeVisit(id, body, key)`, `cancelVisit(id, key)`; `fieldWorkerApi` (`apps/mobile/lib/field-worker-api.ts`) the same through `workerCall` |
| Mobile libs (NEW) | `apps/mobile/lib/field-worker-visits-snapshot.ts` (the offline copy: `clearFieldWorkerVisitsSnapshot(id)` and its OWN `purgeStaleFieldWorkerVisitsSnapshots` / `clearAllFieldWorkerVisitsSnapshots` / `clearOtherFieldWorkerVisitsSnapshots` — AC10), `apps/mobile/lib/future-date.ts` (`parseFutureDisplayDate`), `apps/mobile/lib/field-worker-visits-cache.ts` (`fieldWorkerVisitsQueryKey(id, view)` = `['field-worker', id, 'visits', view]` with `{ retry: false, gcTime: 0 }`; `FIELD_WORKER_VISIT_MUTATION_OPTIONS` with the CONSTANT key `['field-worker', 'visit']` — I9) |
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

**Checked against the Niyamavali:** 2026-12-08, over `niyamavali.md` and `niyamavali.hi.md` (main checkout, absolute path
`/Users/dev/Developer/projects/TWT/docs/legal/`). ⚠ v1.0's command (`grep -ci "field worker|visit|फील्ड"`, basic regex) could never match —
`|` is a literal there. Re-run at validation (v1.2) as `grep -ciE` over the nouns field worker, worker, recruit, visit, agent, volunteer,
फील्ड, कार्यकर्ता, भ्रमण, दौरा, स्वयंसेवक: **0 relevant hits** (only दौरान, "during", and a general conduct rule). **Result: SILENT** on field
workers and their work plans. The Niyamavali is a rulebook, not a spec, and never a blocker ([[feedback_niyamavali_rulebook_not_spec]]).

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
- **`-554` "Not decided here"**: *"counsel's questions (… retention of visit plans) — recorded, ⛔ asked"* ⇒ roster Row 64 (c).
  (`-565` "Not covered" adds the retention of the `field_worker_visit.*` EVENTS — KD3.)
- **`2026-12-06-555` Q2 A** (Trustee-ratified): a worker who is not `active` is told only *"You cannot sign in. Please ask your District
  Admin."* — no state, no reason (built by 13.3a as 403 `field_worker.not_active`).
- **`-555` Q3 A** (Trustee-ratified): *"Confirm all three, as being built, each limited to the worker's OWN data and held by field workers
  only"* — `field_worker.self_plan` is confirmed (Row 48 (i), 13.3's contribution discharged).
- **The 13-3b `-563` / `-564` entries are NOT built on** (they govern the people list and its switch only).
- **This row's own author-commits:** `2026-12-08-565` (QC1, QC2, C1–C6) and `2026-12-08-566` (C7: a malformed request is 400
  `request.validation`; 422 `visit_invalid` is only the IST window and "complete before the date" — supersedes `-565` item 2's codes by
  name; records the audit-log report's reach). ⚠ Two known slips in the committed `-566`, to be noted (never edited) at the next
  entry: item 1 cites `isRealCalendarDate` in `certificate-reminder.ts` (it is DEFINED in `contact-ladder.ts` — F28); its headline and
  "recorded" paragraph understate the report's reach ("THAT an act happened" — the `action` column also shows WHICH act). The headline's
  "`metPeople` present" was already 400 in v1.0; only the parent's table had 422 (its Supersedes paragraph names that correctly).

### Whose decision is each edge (template §0, re-run for this row)

| # | Edge | Whose | Why |
|---|---|---|---|
| 1 | What a plan holds (closed fields) | author — **decided** (`-554` item 11) | no third-party data, no reader but the worker ⇒ no disclosure about a person (parent §0 edge 9) |
| 2 | Any reader of a worker's plan CONTENT other than the worker (an officer view, analytics) | ⭐ the PANEL — **not built** | a disclosure about the WORKER (`-459` Q2 / `-517` treat officers' reads of a worker that way); KD2. The Auditor's audit-log report already sees that an act happened, WHICH act, its visit id and when — told to the Panel (`-555` Q3 A cost), recorded in `-566`; it must never see the content (I6) |
| 3 | How long plans are kept | COUNSEL + BigDev — **Row 64 (c)**, open | a retention question; nothing is deleted by this row |
| 4 | Whether this row needs its own go-live switch (QC1) | author | how the row reaches production; changes nothing a person sees or is owed. ⚠ A NEW FLAG would be a capability-bar entry needing a Trustee attestation (footgun #80) — so (B) carries a Panel attestation question |
| 5 | Route shape, error codes, event names, the open-plan cap, paging (QC2); the list read `GET /me/visits` under `self_plan` (parent QE14 put "own next visits" under `self_read` — kept for `/me`'s `nextVisits`; both keys are held by field workers only, at `self`) | author | implementation |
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
- **F11** IST: `fieldWorker.istToday(client)` (`commands.ts`, transaction-start `now()`) — USE THIS. (`TODAY_IST_SQL` in
  `member-attribution/read.ts` is a module-private `const`, not exported; inline the same SQL in the visit read if a query needs it.)
- **F12** Gates: `login-wall.spec.ts` counts routes carrying `FIELD_WORKER_SESSION_GUARD` as guarded (no edit for new guarded routes);
  `forced-pagination.spec.ts` flags any GET whose 200 body is an array or `{ items: [] }` and demands a `limit` with a numeric `maximum`;
  the nothing-money scan (`apps/api/tests/unit/field-worker-identity-query-path.test.ts`, `MONEY = /₹|commission|earned|pending payment|
  qualified|credit|payment/i`) scans `modules/field-worker-self/**`, the auth module, the guard, `contracts/.../self.ts` and
  `domain/src/member-attribution/**` — **a new domain file is not scanned unless added**; the same file bans `users` / `role_grants` /
  `field_worker_logins` queries in the two modules. ⚠ `field-worker-sign-in.spec.ts`'s route loop is the list of MEMBER / ADMIN routes a
  WORKER token must get 401 on — never add worker routes to it; the member token is tested once, on `GET /me` (just after that loop), and
  the officer-cookie leg lives in `field-worker-people.spec.ts` (the admin-cookie request on `/me/members`). OpenAPI is emitted by `packages/contracts/scripts/emit-openapi.ts` into the committed `openapi/v1.yaml`, byte-identical on
  re-emit (`check-openapi-determinism.ts`; [[project_openapi_yaml_anchor_renumbering]]).
- **F13** Rate limits: `namedRateLimits(deps)` uses `perSessionKey` = `request.session?.userId ?? request.ip` — for a worker (no
  `@fastify/session`) that is the **IP**. The member-route precedent is `perMemberKey` (`requestContext.actorId ?? ip`) with
  `hook: 'preHandler'` (`apps/api/src/modules/modules-shelf/routes.ts`: `const write: RouteRateLimit = { max: deps.config.writeRateMax,
  timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' }`) ([[project_rate_limit_prehandler_hook_order]]).
  `perMemberKey` is exported from `apps/api/src/plugins/rate-limit/index.ts`. `writeRateMax` defaults to 30 / minute in production
  (`config.ts`); the integration env sets `WRITE_RATE_MAX: '100000'` (`apps/api/tests/integration/_setup.ts`), so a 100-plan cap test
  through HTTP is fine; AC14 lowers it per app (`createTestApp({ env: { WRITE_RATE_MAX: '2' } })`, `life-events/workplace.spec.ts`).
- **F25** The audit ORDER (house shape, `apps/api/src/modules/field-worker/lifecycle-handlers.ts` `act()` header steps 2–3):
  `withCompensatingAudit` (`packages/domain/src/audit/compensating.ts`) writes the INTENT line in its own `servicePool` transaction BEFORE
  `mutate` runs, and `${action}_rolled_back` on any throw — so a refusal raised inside `mutate` leaves TWO audit lines. The house refuses
  *"BEFORE the wrapper (I7): no audit line for an act that will not be attempted"*. The house hashes the BODY into `requestPayloadHash`
  (`payloadHash({ field_worker_id, ...opts.hashShape })`, `hashShape` = body fields) — this row must NOT (I6).
- **F26** Keyset cursor precedent for a (date, id) order: `encodeAppealEligibleCursor` / `decodeAppealEligibleCursor` in
  `packages/domain/src/field-worker/read.ts` (strict `decodeFieldWorkerCursor`, throws `FieldWorkerCursorInvalidError` → the existing 400
  `field_worker.cursor_invalid`). ⚠ `member-attribution/cursor.ts` (13.3b) carries the id ONLY, typed to `MemberAttributionId`, because a
  timestamp there would leak `captured_at` — not this row's shape.
- **F27** Side-aggregate authoring gates: `scripts/field-worker-move-request-invariant/` and `scripts/field-worker-ending-appeal-invariant/`
  (projector-only writer), each wired in root `package.json`, `scripts/ci-local.sh` and `.github/workflows/ci.yml`.
- **F28** Params / ids / dates: the house params schema is `FieldWorkerMoveRequestParams` (`apps/api/src/modules/field-worker/routes.ts`);
  a non-UUID id otherwise raises `InvalidBrandedIdError` or a 22P02 → 500 and an aborted transaction. A real-date refine exists:
  `isRealCalendarDate`, DEFINED and exported in `packages/contracts/src/claims/contact-ladder.ts` (re-exported by `correction-chase.ts`;
  `certificate-reminder.ts` only imports it — `-566` item 1 names that file; import from `contact-ladder.ts`) — a regex-only `YYYY-MM-DD` lets `2026-02-31` through to
  a `::date` cast → 500.
- **F29** Sibling tests that assert the WHOLE `/me` body (`toEqual({ district, code, counts })`) and go red when `nextVisits` is added:
  `apps/api/tests/integration/field-worker-people.spec.ts` (six sites), `apps/api/tests/integration/field-worker-sign-in.spec.ts` (the `/me`
  answers), `packages/api-client/tests/field-worker-people-client.test.ts` (the `me()` fixture, parsed strict), and on the phone
  `tests/unit/field-worker-screens-render.test.ts` (the snapshot `data`), `tests/unit/field-worker-snapshot.test.ts` (exact `data`),
  `tests/unit/field-worker-people-render.test.ts`, `tests/unit/field-worker-api.test.ts`. Re-grep `toEqual({ district` at Task 0.1.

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
  `raiseWorkerSessionLost`); `worker-session-context.tsx` `useWorkerSession()`; `forgetWorker(id)` clears both snapshots (home + people)
  when the id is known — its NULL branch clears the people copies only (`clearAllFieldWorkerPeopleSnapshots()`) — and
  `queryClient.removeQueries({ queryKey: ['field-worker'] })` — ⚠ **it does NOT remove MUTATIONS** (compare `clearOffersCache` in
  `components/offer-shelf/offers-cache.ts`, which walks `getMutationCache()` and matches `mutationKey?.[0]`).
  ⚠ **The only sweep is the PEOPLE copy's** (`lib/field-worker-people-snapshot.ts`, prefix `field-worker-people:`): the provider calls
  `clearAllFieldWorkerPeopleSnapshots` / `purgeStaleFieldWorkerPeopleSnapshots` in its load effect, `purgeStale…` in its `onAppForeground`
  effect, and `clearOtherFieldWorkerPeopleSnapshots` in `signInWorker`; the home mount also purges. The HOME copy is never swept
  (`tests/unit/worker-session-context.test.ts` pins that a no-session launch leaves `field-worker-home:<id>`).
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
  `['field-worker', id, 'me' | 'people']` with `retry: false, gcTime: 0` (the Provider's dehydrate skips `gcTime === 0`:
  `components/peer-request/peer-request-cache.ts` `shouldDehydrateQuery: … query.options.gcTime !== 0` — a worker query WITHOUT `gcTime: 0`
  lands in the 7-day plaintext persister; `meta.persist` is read for paused MUTATIONS only — parent TR6).
- **F21** Dates: `apps/mobile/lib/peer-request.ts` — `asciiDigits`, `parseDisplayDate(input, todayIst)` (**rejects the future**:
  `if (iso > todayIst || iso < '1900-01-01') return null`), `toDisplayDate`, `todayInIst`. No date-picker exists. Typed-date input
  pattern: `components/workplace/WorkplacePicker.tsx` (`keyboardType="numbers-and-punctuation"`, error after blur or 10 characters) —
  ⚠ its `height={48}` is below `FIELD_TOUCH_TARGET`.
- **F22** Write-form template: Offers (12.3) — `components/offer-shelf/offers-cache.ts` (`{ mutationKey: ['offers'], gcTime: 0,
  networkMode: 'always', meta: { persist: false } }`), `useOfferQueries.ts` `interestFailure(err)` (`CallTimeoutError` ⇒ unknown, keep key, hold
  back; any other non-ApiError (a `TypeError`) ⇒ keep key, `holdBack: false`; 5xx / 429 ⇒ busy, keep key — this row holds Back for BOTH
  timeout and offline-class, a deliberate difference, AC9), `app/(offers)/offer/[moduleId]/interest.tsx` (a key ref, `keyKept` freezes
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
  t(key, params, { locale, namespace: 'field_worker_app' })`). ⚠ The HOME's harness is `apps/mobile/tests/unit/field-worker-screens-render.test.ts`
  (it can mutate `mock.workerSession` and `rerender` the same tree — AC11); its `react-native` mock has NO `AppState`, so an `AppState`
  listener added to the home breaks every home test (extend the mock). The jsdom tamagui mock drops `accessible`, so "one labelled unit"
  needs a SOURCE pin (the `field-worker-people-route.test.ts` shape), proven on the device.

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
- **C7 — 400, not 422, for a malformed request (`2026-12-08-566`, superseding `-565` item 2's codes by name).** The parent's 422 for
  *"`met_people` missing on complete or present elsewhere"* and QC2 (a)'s 422 for a bad `kind` / a count outside 0–999 become 400
  `request.validation` (the strict schemas, before any handler, audit line or transaction). 422 `field_worker.visit_invalid` is ONLY the
  IST window and "complete before the date"; 422 `field_worker.visit_limit` is the cap.

## ❓ Build decisions — ANSWERED 2026-12-08 (BigDev, verbatim: QC1 *"No switch (Recommended)"*; QC2 *"Accept all (Recommended)"*); recorded in [`2026-12-08-565`](../../.decision-log.md#decision-2026-12-08-565) (author-commit, alone, `a270ef0f`)

> ⭐ **QC1 = (A), QC2 = the set as written below, C1–C6 as written above.** No STOP fires: no flag, no capability-bar edit, no Panel question.
> **v1.2:** QC2 (a)'s dated 400 / 422 note and C7 are `2026-12-08-566`; QC2 (h) is a specification added by the validation — neither is
> part of `-565`'s accepted set.


⭐ **QC1 — ANSWERED (A): does the visit plan get its own go-live switch?** (A) **No switch — recommended.** Row 64 (c) — *"the recruitment form's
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

  > ⭐ **2026-12-08 (`-566`, C7) — read the "Rules" column this way:** `kind` ∈ the four, `expected_people` / `met_people` 0–999,
  > `met_people` present / absent, `plannedOn` a real date, `:visitId` a UUID, cancel's empty body — all **400 `request.validation`** by
  > the strict schemas. 422 `field_worker.visit_invalid` only for the window (plan, change) and the stored date after `today_IST`
  > (complete). The table above is left as accepted; this note governs.

  `done` / `cancelled` are FINAL: any act on them is 409 `field_worker.visit_closed`. A `:visitId` that is not this worker's — another
  worker's in this Pariwar or another, or none — is 404 `field_worker.visit_not_found` (never 403, never "closed": the existence check runs
  BEFORE the status check, scoped to the worker id from the grant). `district` = the worker's `field_workers.district` at `plan`, copied;
  a later move or ending changes no plan.
- **(b) A planned visit whose date has passed** stays `planned` — no sweep, no expiry. The app shows it under "Date passed" with the same
  three acts (mark done; change to a new date in the window; cancel).
- **(c) Views** — `view=upcoming`: `status = 'planned'`, ordered `planned_on ASC, visit_id ASC` (date-passed ones first, then today, then
  later); `view=past`: `done` / `cancelled`, ordered `planned_on DESC, visit_id DESC` (a cancelled visit dated in the future appears
  here too). `view` is REQUIRED (no default). Keyset cursor — **v1.2: the (date, id) shape of `encodeAppealEligibleCursor` (F26), NOT
  13.3b's id-only `member-attribution/cursor.ts`**: the cursor CARRIES `(planned_on, visit_id)` (the worker's own data — nothing is
  disclosed), in its own `visit-plan-cursor.ts`, so a page-1 visit that is changed, completed or cancelled before "Show more" never
  invalidates the cursor (no anchor lookup); a malformed cursor is the EXISTING 400 `field_worker.cursor_invalid`, raised before any
  audit line, as `people.ts` does; page 25, `clampLimit` (`packages/domain/src/pagination.ts`; TR11).
- **(d) The cap** — at most 100 `planned` visits per worker (counted in the write transaction under the worker-row lock of I3). 100 in a
  90-day window is more than one a day; the cap bounds the upcoming view, the offline copy and misuse.
- **(e) Concurrency** — no `expectedVersion`: the plan is one person's; two phones racing → **v1.2 (mechanism):** both acts take the
  worker-row `FOR UPDATE` lock first (I3), so they SERIALISE; the second reads the visit AFTER the lock (never before it), sees `status <>
  'planned'` and gets 409 `visit_closed` from the status check. The projector's version check and the trigger's OLD-status rule are the
  backstops (a projector `(stream_id, event_version)` 23505 maps to 409 `visit_closed`, never 500). Two changes both land (the later
  wins, both recorded).
- **(f) Rate limit** — every `/me/visits` route carries a per-WORKER limit (F13: `perMemberKey`, `hook: 'preHandler'`; writes
  `writeRateMax`, the read `readRateMax`). `/me` and `/me/members` are untouched (no scope creep).
- **(g) `nextVisits`** — up to 3, `planned` and `planned_on >= today_IST`, soonest first, `{ visitId, plannedOn, kind, expectedPeople }`;
  never null (an empty array, `.max(3)`); read under `field_worker.self_read` in `/me`'s transaction; no extra audit line (the home's emit
  covers it).
- **(h) DTO keys — a v1.2 SPECIFICATION from the validation (BigDev "All"), not part of `-565`'s accepted set** (I1 / AC7 pin "exactly
  its keys"; camelCase on the wire, as `self.ts` is):
  - `FieldWorkerVisit` = `{ visitId, plannedOn, kind, expectedPeople, status, metPeople (number | null) }` — NO `district`, NO
    timestamps (the worker's own district is on the home; the server keeps it).
  - `FieldWorkerVisitParams` = `{ visitId: UUID }`; `FieldWorkerVisitPlanBody` = `FieldWorkerVisitChangeBody` = `{ plannedOn, kind,
    expectedPeople }`; `FieldWorkerVisitCompleteBody` = `{ metPeople }`; `FieldWorkerVisitCancelBody` = `{}` (strict — refuses
    `{ metPeople }`); `plannedOn` = `YYYY-MM-DD` + `isRealCalendarDate` (F28).
  - Every write answers `FieldWorkerVisitResponse` = `{ visit: FieldWorkerVisit }` — 201 for plan, 200 for change / complete / cancel.
  - `FieldWorkerVisitsQuery` = `{ view: 'upcoming' | 'past', cursor?, limit? (1–25) }`; `FieldWorkerVisitsPage` = `{ items:
    FieldWorkerVisit[], nextCursor: string | null }`.

## Invariants (I) — this row's

- **I1 — closed fields only (parent I10).** `field_worker_visit_plans` has exactly: `pariwar_id`, `visit_id`, `field_worker_id`,
  `planned_on` (date), `kind` (text, CHECK the four), `district` (text), `expected_people` (int, CHECK 0–999), `status` (text, CHECK
  `planned` / `done` / `cancelled`), `met_people` (int NULL, CHECK 0–999, and CHECK `(status = 'done') = (met_people IS NOT NULL)`),
  `state_event_version` (`bigint`, as 0205), `created_at`, `updated_at`. **No `audit_id` column** (the move-request projector writes one;
  this table does not — the projector copied must drop it). No text column a person could type into. A live test pins the column set
  (`information_schema.columns`) and the contracts test pins each DTO `.strict()` with exactly its keys; event payloads are `.strict()` and
  carry the same closed fields + ids, never a name, mobile or code.
- **I2 — the worker's own, and only theirs (parent I3).** Every route takes the worker id from the grant and the Pariwar from the token;
  `:visitId` is looked up `WHERE pariwar_id = $1 AND field_worker_id = $2 AND visit_id = $3`. The adversarial test (two workers, two
  districts, two Pariwars) reads and acts on each other's visits: every attempt 404, never data; RED against a mutant that drops the
  `field_worker_id` predicate.
- **I3 — state inside the write (C5).** Each write, inside its own write transaction, locks the worker's row with the EXISTING exported
  `lockFieldWorkerRow(client, pariwarId, fieldWorkerId)` (`field-worker/commands.ts`: `SELECT … FOR UPDATE`; `twt_app` holds SELECT,
  INSERT, UPDATE on `field_workers` since `0200` — footgun #79(c) checked), the worker FIRST and the visit row second (the 13.1d order),
  reads `currentState` (and `district` for `plan`) from the LOCKED row (`lockFieldWorkerRow` returns them camelCase, or `null`), and
  refuses 403 `field_worker.not_active` (body identical to the guard's — `notActiveError()`, `field-worker-auth.service.ts`) unless
  `mayPlanVisits`.
  ⭐ **v1.2 — the ORDER (F25; makes AC4's "no audit line" true):** inside `tenantWrite`'s `run`, on the SAME `scopeTx`, BEFORE
  `withCompensatingAudit`: (1) `lockFieldWorkerRow` + `mayPlanVisits` → 403; (2) for change / complete / cancel, read the visit scoped
  by worker, AFTER the lock → 404 `visit_not_found`; (3) its status → 409 `visit_closed`; (4) the IST window / complete-before-the-date →
  422 `visit_invalid`; (5) for plan, the cap → 422 `visit_limit`. Only then the wrapper, whose `mutate` runs ONLY the projector and the
  COMMIT. The lock is held until that COMMIT, so nothing the checks read can change (holding it across the intent write — the audit
  chain's advisory lock on `servicePool` — cannot deadlock: that lock's holder never waits on a `field_workers` row). Every refusal of
  the HANDLER therefore writes NO chained visit line, no row and no event. (The guard, the permission hook and the rate limiter keep
  their own emits — `field_worker.session_refused`, `authz.denied`, `rate_limit.exceeded`.) The domain splits the command so the writer
  cannot run unchecked: `checkVisitAct(client, …)` (in `visit-plan-commands.ts`) takes the lock, runs (1)–(5) and returns an OPAQUE
  `CheckedVisitAct` (the locked row's version, `today_IST`, the district, the visit's head version — a branded type only it can make);
  the APPLY functions take that token and nothing else can construct it; a domain test pins that APPLY without a token does not
  compile (`@ts-expect-error`) and that the token's fields are not exported.
  The test: hold the worker's row `FOR UPDATE` in a SECOND connection while the request waits on it, suspend the worker there, commit,
  and assert the 403, no row, no event and ZERO audit lines (`AppDeps` has no such test seam — do not invent one). Accepted residual:
  the re-check reads `field_workers.current_state` only; a `users.status` deactivated between the guard and the write is not
  re-checked (the guard's own check, `field-worker-session-guard.ts`, covers the next request).
- **I4 — own stream (C1).** Visit events are appended on `stream_id = visit_id` only; a test asserts `getFieldWorkerStateAt` and
  `listFieldWorkerEvents` are unchanged by a planned + completed visit, and that the lifecycle coverage test is untouched.
- **I5 — `mayPlanVisits` is its own predicate.** `export function mayPlanVisits(state: FieldWorkerState): boolean { return state ===
  'active'; }` with its own doc-block and test; NOT an alias of `mayUseWorkerApp` or `acceptsNewAttributions`; neither of those changes.
- **I6 — audit (parent I8, C1).** Each write: ONE chained line via `withCompensatingAudit`, `action` = the event type, `actorRole:
  'field_worker'`, locator `field_worker/<fieldWorkerId>/visit/<visitId>`, **ids only** — no date, kind or counts in the audit row (the
  audit chain must not become a second reader of the plan, §0 edge 2). ⭐ **v1.2:** `requestPayloadHash: payloadHash({ field_worker_id,
  visit_id, act })` — ids and the act ONLY, never `hashShape` = the body (F25: ~91 × 4 × 1000 inputs — a body hash is reversible by
  enumeration). A refused act writes NO chained visit line (I3's order); a test asserts zero `field_worker_visit.*` audit rows for each
of the in-write 403, 404, 409 and 422. The list
  read: ONE emit `field_worker.self_visits_read`, locator `field_worker:<fieldWorkerId>`. Never both for one act
  ([[project_compensating_audit_plus_emit_writes_two_prod_rows]]: pin the sink count). Note: the intent line commits in its OWN
  `servicePool` transaction before the write — "one transaction" (AC1) means the row and the event, not the audit line.
- **I7 — nothing decrypted, nothing money.** No KMS call on any `/me/visits` route (a KMS spy asserts zero DECRYPT and zero HMAC); the
  SOURCE money scan (`field-worker-identity-query-path.test.ts`) covers every new server, contracts and domain file, and the copy scan
  every new key/value. ⚠ No mobile SOURCE money scan exists — the new visits / visit render tests carry a RENDERED-TEXT money leg (the
  `field-worker-screens-render.test.ts` shape).
- **I8 — no reader of the content but the worker.** No officer, analytics, export or job reads `field_worker_visit_plans` or
  `field_worker_visit.*` events — a source scan over `apps/*/src` AND `packages/*/src`, excluding `field-worker-self/visits.ts` and
  `index.ts`, `packages/domain/src/field-worker/visit-plan-*`, the schema, the RLS policy module, the migration, the events registry and
  `contracts/.../self.ts`. (The Auditor's audit-log report reads audit rows generically — the act, the locator, the time — never the
  table or the events; it is the disclosed reach, `-566`.)
- **I9 — writes are never queued.** Visit mutations use `FIELD_WORKER_VISIT_MUTATION_OPTIONS` = `{ mutationKey: ['field-worker',
  'visit'], gcTime: 0, networkMode: 'always', meta: { persist: false } }` (a CONSTANT, the `['offers']` / `['peer-requests']` precedent;
  with `networkMode: 'always'` a mutation never pauses, so it is never dehydrated); `forgetWorker` removes MUTATIONS whose
  `mutationKey?.[0] === 'field-worker'` (the `clearOffersCache` walk) as well as the queries; no write is replayed after a restart. The
  visits QUERY uses `fieldWorkerVisitsQueryKey(id, view)` with `{ retry: false, gcTime: 0 }` (F20 — parent TR6), pinned by source.
- **I10 — the installed-client premise (13.3b I12).** `/me` gains `nextVisits`, so a 13.3a / 13.3b build fails to parse it. Premise
  (already recorded, Row 64's 2026-12-08 line: *"Row `13-3c`'s `nextVisits` meets the same premise"*): no earlier worker build reaches a
  worker in production before this row's build. Restated in Task 9's records; nothing is in production. On the phone, the reverse
  holds for the SAVED copy only (a live `/me` answer without `nextVisits` fails the strict client parse and shows the home's error
  state — `nextVisits` is required on the wire): a SAVED home copy without `nextVisits` (a 13.3b-era snapshot) reads `nextVisits` as ABSENT — the "Your
  visits" section shows only its entry button, never "No visits planned" from it — and is NOT malformed (the 13.3a-shaped snapshot leg
  is the precedent). A `nextVisits` that is present but malformed makes the whole snapshot malformed (cleared).

## Acceptance Criteria

1. **Plan.** Given an `active` worker, `POST /api/v1/field-worker/me/visits` with `{ plannedOn, kind, expectedPeople }` and an
   `Idempotency-Key` creates a `planned` visit with the worker's district copied, appends `field_worker_visit.planned` on the visit's own
   stream (the row and the event in ONE write transaction) and one chained audit line (its intent line commits in its own transaction
   first — I6), and returns `201 { visit }`; a replay with the same key returns the same `visitId` and writes nothing; `plannedOn` outside
   `today_IST … today_IST + 90` (judged by the DB's IST day — TR9) is 422 `field_worker.visit_invalid`; a 101st `planned` visit is 422
   `field_worker.visit_limit`; a body with `metPeople`, an unknown key, a `kind` outside the four, a count outside 0–999 or an unreal
   date (`2026-02-31`) is 400 `request.validation` (C7). Every handler refusal writes no row, no event and NO chained visit line (I3's
   order). Every
   401 / 403 / 404 test leg sends a VALID body (schema validation runs before the preHandler hooks). *(QC2 (a), (d); C7; I1, I3, I6)*
2. **Change / complete / cancel.** Each POST action route applies QC2 (a)'s row read with C7: change re-checks the window; complete needs
   the stored `plannedOn ≤ today_IST` (else 422) and `metPeople` 0–999 (else 400); cancel takes a strict `{}` (`{ metPeople }` is 400); a
   non-UUID `:visitId` is 400; any act on `done` / `cancelled` is 409 `field_worker.visit_closed`; complete-vs-cancel racing leaves
   exactly one terminal state and one 409 — the leg FORCES the interleaving: hold the worker row `FOR UPDATE` in a second connection,
   fire complete and cancel, wait until BOTH are blocked (`pg_stat_activity`, `wait_event_type = 'Lock'`, count 2), commit the second
   connection, and assert one terminal state and exactly one 409 `visit_closed`; it is RED against a mutant that reads the visit BEFORE
   `lockFieldWorkerRow` (both read `planned`; the second then fails on the trigger / projector backstop with a non-409). Each act answers
   `{ visit }`, is idempotent by key and audited once (a handler refusal: zero chained visit lines).
3. **Own data only.** I2's adversarial test passes and is RED against its mutant; a member token (401 `auth.session_required`, a new leg
   per visit route beside `field-worker-sign-in.spec.ts`'s member-token check on `GET /me` — NEVER inside its worker-token loop, F12) and
   an officer cookie (the `field-worker-people.spec.ts` admin-cookie shape) are refused on every `/me/visits` route; a worker without
   `field_worker.self_plan` would get 403 `authz.forbidden` (the hook, at `self`).
4. **State on the write.** I3: a worker suspended after the guard ran is refused inside the write with 403 `field_worker.not_active` and
   no row, event or audit line; the app then shows the neutral line (13.3a's path, unchanged).
5. **Own stream, own vocabulary.** The four `field_worker_visit.*` types are registered with `.strict()` payload schemas and their own
   coverage test; `field-worker-registry-coverage.test.ts` is unchanged and green; I4's reader test passes.
6. **Read.** `GET /me/visits?view=upcoming|past&cursor=&limit=` returns `{ items, nextCursor }` per QC2 (c), clamped, with one
   `field_worker.self_visits_read` emit; `forced-pagination.spec.ts` sees the bounded `limit`. `GET /me` returns `nextVisits` per QC2 (g);
   `FieldWorkerSelfHome` stays `.strict()` and its contracts test is updated deliberately (I10).
7. **Closed fields (I1)** — the column test and the strict DTO / payload tests are RED against a mutant adding a `place` or `note` field.
8. **The planner on the phone.** `<FieldWorkerVisitPlanner>`: the home gains a "Your visits" section OUTSIDE the counts block (F15) showing
   `nextVisits` filtered AT RENDER to `plannedOn >= todayInIst(now)` (an offline copy may be a day old) (or "No visits planned"; a SAVED
   copy without `nextVisits` — I10 — shows the entry only) and an entry "Plan and see visits"; the visits screen shows the upcoming view ("Date passed",
   "Today", later — judged by the IST day AT RENDER) and a "Past visits" view, each paged by "Show more", empty / loading / error states
   OUTSIDE the list (TR7); "Plan a visit" opens the form: a typed `DD-MM-YYYY` date (Devanagari digits accepted; `parseFutureDisplayDate`,
   Task 6.1), the kind as four large choices, expected people (number pad, 0–999); an existing visit offers Change, Mark done (asks people
   met, 0–999 — offered ONLY when `plannedOn <= todayInIst(now)`, judged at render; a 422 from clock skew near midnight shows its own
   `visit.error_*` line) and Cancel (asks first). The form for an existing visit takes its data from ROUTE PARAMS `{ visitId, plannedOn,
   kind, expectedPeople }` (there is no single-visit GET and the list is `gcTime: 0`); missing or malformed params ⇒ go back by path. Hindi first; operational numbers in Latin digits; `FIELD_TOUCH_TARGET` on every control; TalkBack
   reads each visit as ONE labelled unit; every announcement through `lib/announce.ts`.
9. **Writes need a network; a timeout is unknown (QE8, TR13).** Every write control is disabled with the plain line *"You need a network to
   change your visits."* while the visits screen's CURRENT view query's last read failed offline-class (`isOfflineFailure`); the form
   (`visit.tsx`, which makes no read) receives that offline flag as a ROUTE PARAM from the screen that opened it (a `gcTime: 0` query
   with no observer is removed at once, so the form cannot consult it). A write's failure is classified by
   `visitFailure(err)`:

   | Failure | Key | Form | Copy |
   |---|---|---|---|
   | `CallTimeoutError`, or offline-class (`TypeError`) | KEPT | LOCKED (inputs frozen, Back held) | "Try again" resends the SAME payload with the SAME key |
   | 5xx, 429, 409 `idempotency_in_progress` | KEPT | not locked | busy line; "Try again" same key |
   | 404 / 409 `visit_closed` / 422 | released | not locked | its `visit.error_*` line |
   | 400 | released | not locked | generic error (the phone's schemas should make it unreachable) |
   | 403 `not_active` / a dead 401 | — | lock CLEARED | 13.3a's path (`workerCall` raises it): the guard leaves the screen |

   A 2xx releases the key; the user choosing to discard after a definite failure releases it; a new payload mints a new key (F22). ⚠
   The `beforeRemove` listener (on a ref, TR8) prevents ONLY back actions (`e.data.action.type` `GO_BACK` / `POP` / `POP_TO` /
   `POP_TO_TOP` — React Navigation 7) — never the root guard's `REPLACE` to the refusal or sign-in screen — and the lock is cleared when
   `workerSession` becomes null; the form clears its lock ref BEFORE its own post-2xx "go back" (itself a `GO_BACK` — the `interest.tsx`
   lesson).
10. **Offline view (QE8, C6).** The upcoming view's page 1 and the home's `nextVisits` are saved per worker (MMKV `field-worker-visits:<id>`
    and the widened home snapshot), 24 h TTL, malformed / future-dated discarded, shown with "last updated" when the live read fails
    offline-class; cleared by `forgetWorker` (sign-out, refused refresh, neutral refusal, session lost, worker change): the visits copy in
    the id branch AND the null branch; the HOME copy (now holding `nextVisits`) in the id branch only, as today — its null-branch /
    no-session-launch survival is UNCHANGED and pinned (`worker-session-context.test.ts`), and it expires at its 24 h TTL read (an
    accepted residual: the worker's own plan, on the worker's own phone, read only under that worker's id). ⚠ There is NO existing sweep to join (F17: only the people copy is swept): `field-worker-visits-snapshot.ts` brings
    its OWN `purgeStaleFieldWorkerVisitsSnapshots` / `clearAllFieldWorkerVisitsSnapshots` / `clearOtherFieldWorkerVisitsSnapshots` on its
    own prefix `field-worker-visits:`, called beside each people call: the provider's load effect, its `onAppForeground` effect,
    `forgetWorker`'s null branch, `signInWorker`, and the home mount; `worker-session-context.test.ts` gains the matching legs.
11. **13.3b-F-R4-1.** The home's saved copy is read whenever the worker id becomes known (not once, in a `useState` initialiser). Tests in
    the HOME harness `field-worker-screens-render.test.ts` (F24), with the API offline: (a) render with `fieldWorkerId` null, then set it
    (`rerender`), and assert the saved CODE is shown — written and RED against the current initialiser BEFORE the snapshot is widened
    (Task 5.1's order); (b) after the widening, the same with `nextVisits`; (c) the offline line is announced EXACTLY ONCE across rerenders.
    The item's cause is recorded as NOT proven; the device pass repeats its repro (font 2.0 + `wm density 480` while offline). Task 9
    writes "Closed by" ONLY if that repro passes on the device; otherwise the item stays open with this row's evidence.
12. **Nothing else moves.** `acceptsNewAttributions`, `mayUseWorkerApp` (its BODY — its doc-block's *"Story 13.3c adds its own
    `mayPlanVisits`"* is updated to "built"), the `field_workers` guard, the attribution-code door and its fence, `/me/members`, the people
    list and its switch, the catalog (68) and the capability bar (8, under QC1 (A)) are unchanged; 13.1–13.3b tests green — no EXISTING
    assertion changes except adding `nextVisits` (`[]` or the seeded value) to the whole-`/me` assertions and fixtures of F29; the new
    legs, cleanup lines, scan-list entries and mock extensions ordered by Tasks 1.5, 2.1, 3.2, 3.3, 5 and 6.4 are ADDITIONS; `ci:local`
    green on a FRESH container.
13. **Records.** At landing (Task 9): Row 64 leg (d) `13-3c` landed (and whether (d) is now MET), a dated line that 13-3c has no
    off-switch of its own (QC1 (A); go-live waits on (c) and (e) with worker sign-in), and the I10 premise restated; Row 53 (a) a dated
    line re-stating 13.3a's observation now that `field_worker_visit_plans`, the `field_worker_visit.*` events and the MMKV
    `field-worker-visits:<id>` copy are BUILT; `epics.md` 13.3c block → built with C1–C7 named, a Story 13.3 VARIANCES line for the epic's
    *"records dispatch activity for analytics"* (not built — KD2), and the 13.1e dated line (KD1) correcting *"built by `13-3a` / `13-3c`"*
    to `13-3c` only; deferred-work 13.1 C8 a dated line *"`mayPlanVisits` BUILT"* with the commit, and 13.3b-F-R4-1 per AC11; KD lines.
14. **Rate limit (QC2 (f)).** A live leg sends writes past `writeRateMax` (set low via `createTestApp({ env: { WRITE_RATE_MAX } })`) and
    gets `[2xx…, 429]` for that worker while a SECOND worker on the same IP is untouched (the 6.36a `workplace.spec.ts` template).

## Tasks / Subtasks

- [ ] **Task 0 — preflight** (all ACs)
  - [ ] 0.1 `git fetch origin`; re-read every F by FUNCTION at the current `origin/main`; re-grep the decision floor (`-565` / `-566` are
    this row's; any new one `>= -567`), the migration floor (`0234`), the catalog (68) and `governance_boundary.yaml` (`count: 8`) on every
    ref; re-quote the decisions above by id; re-grep F29's whole-`/me` assertions.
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
    (`app.field_worker_visit_writer`) that rejects an unguarded write, an INSERT that is not `status = 'planned'`, `state_event_version = 1`,
    `met_people IS NULL` (0205's opening-INSERT rule), any change to `visit_id` / `pariwar_id` / `field_worker_id` / `district` /
    `created_at` (`updated_at` stays mutable), any UPDATE of a row whose OLD `status` is not `planned`, and a non-increasing
    `state_event_version`;
    no-delete / no-truncate triggers (0205 — 13.1e will replace them, KD1); indexes `(pariwar_id, field_worker_id, status, planned_on,
    visit_id)` for both views and the cap count. Drizzle schema + `schema/index.ts` export; RLS policy module + `policies/index.ts` export;
    the live policy spec.
  - [ ] 1.2 `visit-plan-events.ts` (the four types, `.strict()` payloads: ids + the closed fields; actor `field_worker`), registry entries in
    `packages/events/src/registry.ts`, and `field-worker-visit-registry-coverage.test.ts` (set equality on `field_worker_visit.`).
  - [ ] 1.3 `visit-plan-state.ts` (the reducer: `planned → planned | done | cancelled`, terminal final) + `mayPlanVisits` in `state.ts` with
    its own test (I5).
  - [ ] 1.4 `visit-plan-project.ts` (the only writer — the `move-request-project.ts` shape: on the OPEN path a SAVEPOINT, `SET LOCAL
    app.field_worker_visit_writer = 'on'`, INSERT `events_log` with `event_version` = head + 1, then the table; on the TRANSITION path the
    `head == locked state_event_version` check, and the setting back to `'off'` in `finally`; NO `audit_id` — I1) and
    `visit-plan-commands.ts`, split per I3's order: CHECK functions (`lockFieldWorkerRow` + `mayPlanVisits`, the visit read scoped by worker
    AFTER the lock, status, the IST day via `istToday`, the window, the cap — typed domain errors — returning the opaque
    `CheckedVisitAct` token, I3) and APPLY functions (`planVisit`, `changeVisit`, `completeVisit`, `cancelVisit` — the projector call
    only, each REQUIRING that token). `visit-plan-cursor.ts`: the (date, id) codec (F26).
    `visit-plan-read.ts`: `listVisits(q, { pariwarId, fieldWorkerId, view, cursor, limit })` (keyset, `clampLimit`), `nextVisits(q,
    { pariwarId, fieldWorkerId })` (≤ 3), `getVisit` scoped by worker. Barrel exports — ⚠ NOT `visit-plan-project.ts` (the barrel header
    bars re-exporting projectors; specs import it by path). `fieldWorkerVisitId` brand in `ids/index.ts`.
  - [ ] 1.5 Fixture cleanup: every harness that `DELETE FROM field_workers` (16 files at `c105f49b` — grep them all; the four in F10 are
    examples) deletes the visit plans AND the `events_log` rows on the visit streams first — harnesses run under `session_replication_role
    = 'replica'` (FKs and triggers off; `_registration-harness.ts`'s cleanup is the shape).
  - [ ] 1.6 Lockstep pins: the kind tuple lives in the migration CHECK, the domain tuple and the contracts enum — pin the CHECK in the
    live policy spec and the enum with the contracts sync-guard (`packages/contracts/tests/field-workers.test.ts`'s shape). A
    projector-only authoring gate `scripts/field-worker-visit-plan-invariant/` (F27), wired in root `package.json`,
    `scripts/ci-local.sh` and `.github/workflows/ci.yml` beside the move-request one.
- [ ] **Task 2 — contracts and OpenAPI** (AC 1, 2, 6, 7)
  - [ ] 2.1 The schemas in Names with the keys of QC2 (h) (all `.strict()`; `plannedOn` `YYYY-MM-DD` + `isRealCalendarDate`; `kind` enum
    `school_visit` · `teacher_meetup` · `union_hall` · `other`; ints 0–999; `FieldWorkerVisitParams` a UUID; `FieldWorkerVisitCancelBody`
    a strict empty object; `nextVisits` `.max(3)` — C7: every one of these refusals is 400); `FieldWorkerSelfHome` + `nextVisits` (a
    deliberate edit, its test updated — I10; F29's api-client fixture too). Contracts tests pin each key set and reject `place` / `note` /
    `name` (AC 7) ([[project_contracts_tests_outside_tsc]]).
  - [ ] 2.2 `emit-openapi.ts` registrations (each new error code in the response descriptions); regenerate `openapi/v1.yaml`; determinism
    check green.
- [ ] **Task 3 — the routes** (AC 1–4, 6, 14; I2, I3, I6, I7, QC2 (f))
  - [ ] 3.1 `field-worker-self/visits.ts`: `FIELD_WORKER_SELF_PLAN_KEY`; five routes with `[session, requirePermissionHook(deps,
    FIELD_WORKER_SELF_PLAN_KEY, selfTarget)]` and the per-worker rate limit; writes through `createFieldWorkerWriteSupport(deps).tenantWrite`
    with namespace `` (p, a) => `field_worker_visit.${act}:${p}:${a}:${fieldWorkerId}:${visitId ?? 'new'}` `` (the BRANDED, lower-cased
    `visitId` from the params schema); inside `run`, I3's CHECKS first (a refusal throws before any audit line), then
    `withCompensatingAudit` with `requestPayloadHash: payloadHash({ field_worker_id, visit_id, act })` (I6 — never the body) whose `mutate`
    runs ONLY the APPLY function and COMMITs, then the result is recorded (F6); a visit error mapper (domain errors → the four NEW codes;
    the projector's TYPED stream-concurrency error (the `FieldWorkerMoveRequestStreamConcurrencyError` shape, `field-worker/errors.ts`)
    and a `(stream_id, event_version)` 23505 → 409 `visit_closed`; everything else to `mapFieldWorkerError`). `visitId` for `plan` is
    minted inside `run` (so a replay returns the recorded one).
  - [ ] 3.2 `/me` adds `nextVisits` (QC2 (g)); `self_visits_read` joins `AuthAuditEventType` and its status mapping test.
  - [ ] 3.3 Integration specs (live DB): AC 1–4, 6, 14 incl. the IST boundary with `today` READ FROM THE DB (TR9), the cap at 100, the
    forced-interleaving race (AC2), replays, the two-worker adversarial + mutant, the mid-request
    suspension (the second-connection lock — I3), zero chained `field_worker_visit.*` audit rows on each handler refusal (I6), the KMS spy (I7), the sink count (I6), the reader
    test (I4), the member-token and officer-cookie legs (AC3 — NOT the sign-in spec's worker-token loop), I8's source scan, the cancel leg
    injected with `content-type: application/json` and body `'{}'` ([[project_fastify_empty_json_body_400]]); F29's whole-`/me`
    assertions gain `nextVisits`. Add the new domain files to the nothing-money scan list (F12). Heavy live tests get their own timeout
    (TR20).
- [ ] **Task 4 — client** (AC 6, 9)
  - [ ] 4.1 `createFieldWorkerClient`: the five methods — `visits(view, cursor?)` a GET; the four writes POST with `extraHeaders:
    { 'idempotency-key': key }` (cancel sends `{}`); `fieldWorkerApi` through `workerCall` (do not wrap `withTimeout` again — F18);
    api-client tests (and F29's `me()` fixture gains `nextVisits`).
- [ ] **Task 5 — the home** (AC 8, 10, 11)
  - [ ] 5.1 Fix 13.3b-F-R4-1 FIRST, with its RED test (AC11 (a), the HOME harness): derive the snapshot from the CURRENT worker id with
    `useMemo(() => (fieldWorkerId ? readFieldWorkerSnapshot(fieldWorkerId) : null), [fieldWorkerId])` — ⚠ NOT a plain read at render: the
    home's announce effect is keyed on `[offline, failed, snapshot]`, so a fresh object each render re-announces every render (and
    `announce()` makes repeats distinct); also re-key that effect on `snapshot !== null` (the `people.tsx` shape) and add AC11 (c). Then
    widen the home snapshot's writer and reader by `nextVisits` (field by field; I10's absent / malformed rule) and update F29's mobile
    snapshot tests.
  - [ ] 5.2 The "Your visits" section between the counts block and Share, OUTSIDE `counts !== null` (F15): up to 3 lines (date
    `DD-MM-YYYY`, kind, expected) filtered to `plannedOn >= todayInIst(now)` at render, or "No visits planned" (absent `nextVisits` ⇒
    the entry only — I10); the entry button (D1 wrapping recipe). Update the home header comment. If the home needs an IST-midnight
    re-render, the home harness's `react-native` mock gains `AppState` first (F24).
- [ ] **Task 6 — the planner** (AC 8–10)
  - [ ] 6.1 `lib/future-date.ts` `parseFutureDisplayDate(input, todayIst, maxDays = 90): string | null` — reuse `asciiDigits` and
    `todayInIst`; the same separators and real-date check as `parseDisplayDate` (refactor its private regex / validity part into a shared
    helper rather than copy it; `parseDisplayDate`'s behaviour and tests unchanged); its own tests (today, +90 accepted; −1, +91, 31-02,
    Devanagari digits, IST midnight).
  - [ ] 6.2 `visits.tsx`: the two views through `fieldWorkerVisitsQueryKey(id, view)` with `{ retry: false, gcTime: 0 }` (I9 — pinned by
    source), "Show more", the IST day judged at render (timer at IST midnight + `AppState`, the people-screen pattern), each visit one
    accessible unit (source-pinned — F24), "Mark done" only for `plannedOn <= todayInIst(now)` (AC8), the offline line and disabled
    controls (AC 9), the snapshot (AC 10); "Try again" from the offline copy uses the people screen's `retryingOffline` recipe (a v5
    `refetch()` with no data resets to pending). No FlatList (TR7). A rendered-text money leg (I7).
  - [ ] 6.3 `visit.tsx` (plan / change / mark done / cancel): data for an existing visit, and the opener's offline flag, from ROUTE
    PARAMS (AC8, AC9; missing ⇒ back by path);
    `FIELD_WORKER_VISIT_MUTATION_OPTIONS` (I9) with `mutateAsync` + a `flight` ref (`mutate` callbacks fire for the latest call only, and
    `onSettled` runs before `onSuccess`), key-per-payload, `visitFailure(err)` per AC9's table, the lock on an unknown outcome, "Try
    again" with the same key, `beforeRemove` on a ref preventing ONLY back actions and cleared when `workerSession` is null (TR8, AC9),
    explicit `accessibilityState={{ disabled }}` (TR12); the date field at `FIELD_TOUCH_TARGET` (not the 48 of F21). After a 2xx:
    invalidate the visits queries (`['field-worker', id, 'visits']` — the screen under is a visits screen), and update the HOME's cache
    WITHOUT a refetch — `queryClient.setQueryData(fieldWorkerHomeQueryKey(id), …)` re-deriving `nextVisits` from the answer, or
    `invalidateQueries({ queryKey: fieldWorkerHomeQueryKey(id), refetchType: 'none' })` — ⚠ NEVER a plain invalidate of `me`: the
    still-mounted home refetches at once and a failed refetch announces "offline" over this screen (13.3b round 4, `people.tsx`); a test
    asserts the hidden home announces nothing. Then go back by path. Route literals pinned by a route test (the 13.3b shape; bar
    `router.replace('/')` — TR10).
  - [ ] 6.4 `forgetWorker` also removes `['field-worker', …]` MUTATIONS (I9) and the visits copy (id branch: `clearFieldWorkerVisitsSnapshot`;
    null branch: `clearAllFieldWorkerVisitsSnapshots`); the visits copy's OWN sweep wired at every people-sweep call site (AC10 — there is
    no shared sweep); `worker-session-context.test.ts` legs.
  - [ ] 6.5 Copy: the new FLAT keys in `hi` and `en` (equal key sets); stubs call the real `t()` ([[feedback_stub_must_call_not_transcribe]]);
    the new files added BY NAME to `microcopy.yaml` `code_globs`; the money scan green. ⚠ Copy-gate traps: `field_worker_app.json` is in
    `copy_globs`, so the Hindi tone patterns apply (`पीछे\s*रह`, `अभी\s*कर` fail — e.g. do not write "पीछे रह गई" for "Date passed");
    `report` is matched as `\breport\b`; `future-date.ts` (in `code_globs`) must hold no literal Devanagari digit range — reuse
    `asciiDigits` (TR17).
- [ ] **Task 7 — gates** (AC 12)
  - [ ] 7.1 Fence / door pins unchanged (the visit code names no code registry); `login-wall`; `forced-pagination`; microcopy;
    `catalog-registration`; friction-budget — a "Story 13.3c disposition" block in `friction-budget.md` (13.3a / 13.3b each wrote one
    saying "⛔ A form, ⛔ a confirm"; this row ADDS the plan form and the cancel confirm — decide and record whether they are a new row,
    payer: field worker, optional), hand-formatted, no `--write` ([[project_prettier_not_enforced]]); the new invariant gate (Task 1.6);
    typed routes generated and
    `tsc` run with and without `.expo/types` ([[project_mobile_typed_routes_worktree]]); the API typecheck at its 4 GB heap.
  - [ ] 7.2 `ci:local` on a FRESH container; record every attempt ([[project_live_db_test_gotchas]], [[project_ci_flakes_seen_2026_12_02]]).
- [ ] **Task 8 — device pass (run it yourself, record per screen — [[feedback_run_emulator_pass_without_asking]])** (AC 8–11)
  - [ ] 8.1 Rebuild the debug APK if the native tree is stale ([[project_installed_debug_apk_cannot_reach_metro]]). Pixel_9, Hindi, TalkBack
    text via TAB / D-pad with TTS off: home "Your visits" → visits → plan (today +90 accepted, +91 and yesterday refused) → change → mark
    done (a past-dated one) → cancel (asks first) → past view → offline: cold start twice with the network off (copies shown, controls
    disabled) → a write with the proxy held (lock, Back held, Try again same key) → the lock with the worker SUSPENDED by an officer
    meanwhile, then Try again ⇒ the neutral line, never stuck on the form (AC9) → 13.3b-F-R4-1's repro (font 2.0 + `wm density 480`
    offline; the result decides AC11's "Closed by") → TalkBack: the offline line spoken once → sign out (copies gone); font 2.0 and 360 dp
    (`wm size` / `wm density`, reset after); BigDev reads the Hindi.
- [ ] **Task 9 — records at landing** (AC 13) — written AFTER the fast-forward (the 13.3a / 13.3b precedent): Row 64 (d) + the QC1 (A)
  line + the I10 premise; Row 53 (a); `epics.md` 13.3c → built, C1–C7 named, the 13.3 VARIANCES "analytics" line, the 13.1e correction;
  deferred-work 13.1 C8 (`mayPlanVisits` built) and 13.3b-F-R4-1 (per AC11); KD lines; row `review` → `done`.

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
| 400 | `request.validation` (existing) | schema failure (C7, `-566`): a `kind` outside the four, a count outside 0–999, `metPeople` on plan / change or missing on complete, any key on cancel, an unreal date, a non-UUID `:visitId`, an unknown key, a bad / missing `view` or `limit` |
| 400 | `field_worker.idempotency_key_required` (existing) | a write without the header |
| 400 | `field_worker.cursor_invalid` (existing — `people.ts`, `field-worker/errors.ts`) | a tampered cursor |
| 401 | `auth.session_required` (existing) | no / wrong token |
| 403 | `field_worker.not_active` (existing) | the guard, or the in-transaction re-check (I3) |
| 403 | `authz.forbidden` (existing) | the permission hook |
| 404 | `field_worker.visit_not_found` (NEW) | not this worker's visit, or none |
| 409 | `field_worker.visit_closed` (NEW) | an act on `done` / `cancelled`; also the race backstops (the projector's typed stream-concurrency error and a `(stream_id, event_version)` 23505 — unreachable under I3's lock; they fail inside `mutate`, so they leave an intent + `_rolled_back` pair) |
| 409 | `field_worker.idempotency_in_progress` (existing) | the same key in flight |
| 422 | `field_worker.visit_invalid` (NEW) | date outside the window; complete before the date |
| 422 | `field_worker.visit_limit` (NEW) | a 101st `planned` visit |
| 429 | the rate limiter's (existing) | QC2 (f) |

The four NEW codes are the only new ones (footgun #78(c)); the phone maps each to plain copy (`visit.error_*`). The HANDLER's refusals
(the 400s, the in-write 403, 404, 409 `visit_closed` from the status check, 422) write NO chained visit line (I3, I6); the guard's 401 /
403, the permission hook's 403 and the 429 keep their existing emits (`field_worker_login.failure`, `field_worker.session_refused`,
`authz.denied`, `rate_limit.exceeded`).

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
- **TR21 — refuse BEFORE the audit wrapper** (F25, I3): a throw inside `mutate` writes an intent line AND a `_rolled_back` line.
- **TR22 — never hash the body into the audit row** (F25, I6).
- **TR23 — an empty JSON body is a Fastify 400** — inject cancel with `'{}'` and the JSON content type ([[project_fastify_empty_json_body_400]]).
- **TR24 — never a plain `invalidateQueries` of `me` from a screen pushed over the home** (Task 6.3; 13.3b round 4).
- **TR25 — TanStack v5**: `mutate` callbacks fire for the latest call only; `onSettled` before `onSuccess`; `refetch()` with no data resets
  to pending ([[project_tanstack_mutate_callbacks_latest_only]], [[project_tanstack_onsettled_before_success]],
  [[project_tanstack_refetch_resets_pending_without_data]]).
- **TR26 — announce-after-heading race** — `waitFor` the announce in tests ([[project_mobile_announce_after_heading_race]]).

### Carried to other owners (KD)

- **KD1 — row 13-1e** (the 8-year removal): must reach `field_worker_visit_plans` rows AND the `field_worker_visit.*` events (append-only
  `events_log`); this row's FK is `ON DELETE no action` and its no-delete trigger must be replaced there. A dated line under 13.1e in
  `epics.md` (Task 9).
- **KD2 — any reader of a worker's plans other than the worker** (an officer view, activity analytics, "records dispatch activity for
  analytics" in the epic AC) — the Panel's (§0 edge 2); no owner (observed, not planned). Story 13.4's create-story should know it.
- **KD3 — retention of visit plans AND of the `field_worker_visit.*` events** (`-565` "Not covered") — Row 64 (c) (counsel + BigDev),
  unchanged.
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
  `packages/domain/src/policies/field-worker-visit-plans-rls.ts`; `packages/domain/src/field-worker/visit-plan-*.ts` (incl. `-cursor`);
  `packages/events/tests/field-worker-visit-registry-coverage.test.ts`; `scripts/field-worker-visit-plan-invariant/`;
  `apps/api/src/modules/field-worker-self/visits.ts`;
  `apps/mobile/app/(field-worker)/field-worker/visits.tsx` + `visit.tsx`; `apps/mobile/lib/future-date.ts`,
  `field-worker-visits-snapshot.ts`, `field-worker-visits-cache.ts`; tests beside each.
- Edited: `field-worker/state.ts` (+`mayPlanVisits`), `field-worker/index.ts` (barrel), `schema/index.ts`, `policies/index.ts`,
  `events/src/registry.ts`, `field-worker-self/index.ts` (register + `nextVisits`), `audit-sink.ts`, `contracts/.../self.ts` (+ index),
  `emit-openapi.ts`, `openapi/v1.yaml`, `api-client/src/index.ts`, `mobile/lib/field-worker-api.ts`, `field-worker-snapshot.ts`,
  `worker-session-context.tsx`, `(field-worker)/field-worker/index.tsx`, `lib/peer-request.ts` (shared date helper only), both locale files,
  `microcopy.yaml`, `field-worker-identity-query-path.test.ts` (scan list), `field-worker-sign-in.spec.ts` (member-token legs + the `/me`
  answers), `field-worker-people.spec.ts` (officer-cookie legs + the `/me` answers), the cleanup harnesses (all 16), `ids/index.ts`,
  `state.ts`'s `mayUseWorkerApp` doc-block line, root `package.json` + `scripts/ci-local.sh` + `.github/workflows/ci.yml` (the gate),
  `friction-budget.md`, `packages/api-client/tests/field-worker-people-client.test.ts`, and on the phone
  `tests/unit/field-worker-screens-render.test.ts`, `field-worker-snapshot.test.ts`, `field-worker-people-render.test.ts`,
  `field-worker-api.test.ts`, `worker-session-context.test.ts` (F29).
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
- **v1.2 — 2026-12-08 — VALIDATED** (`bmad-create-story validate 13.3c`; BigDev: *"All (Recommended)"*, *"Format = 400 (Recommended)"*).
  Three fresh read-only verifiers at `c105f49b` (server + DB + governance; mobile; adversarial consistency + footguns), every HIGH and
  most MEDIUMs re-checked by hand. Author-commit `2026-12-08-566` committed ALONE (`27d714c8`): C7 — a malformed request is 400, 422
  `visit_invalid` only the window / complete-before-the-date; the audit-log report's reach recorded. HIGH: refusals ran inside the audit
  wrapper (an intent + `_rolled_back` pair against AC4's "no audit line") — I3's order now refuses BEFORE the wrapper; the visits copy
  had no sweep to join — its own sweep at every people call site (AC10). MEDIUM: the audit hash reversible (ids + act only); "nobody
  but the worker" narrowed to the content; F29's whole-`/me` tests named; AC3 pointed at the wrong list; the cursor (date, id), not
  13.3b's; the visits query `gcTime: 0` (parent TR6); no plain `me` invalidate; `beforeRemove` back-only; the form's data from route
  params; DTO keys, params, brand, real date (QC2 (h)); the F-R4-1 fix via `useMemo` + effect keyed on presence, its test split, "Closed
  by" only on the device; five more records (AC13); friction-budget; the invariant gate; "Mark done" only when due; AC14 rate limit.
  LOW: race mechanism, trigger rules, barrel, 16 cleanup files, lockstep pins, the test seam, floors, the Niyamavali grep (`-E`; still
  SILENT), quotes, KD3, copy-gate traps, TR21–TR26. Then a fresh review of the PATCH itself (13 findings, all applied): AC10's home
  copy is not cleared by the null branch (narrowed, residual recorded); AC12's "only allowed edits" vs the Tasks' additions; the Errors
  table's "no audit line" scoped to the handler (the guard / hook / limiter keep their emits; the backstops leave a pair); AC2's race leg
  forces the interleaving; I10's absent rule for the SAVED copy only; the CHECK / APPLY split via an opaque token; `isRealCalendarDate`
  lives in `contact-ladder.ts`; the integration env's `WRITE_RATE_MAX` is 100000; the QC banner; the form's offline flag by route param;
  the report shows WHICH act; `POP_TO` / `POP_TO_TOP` and clear the lock before the post-2xx back; a Names nit. Status stays
  `ready-for-dev`.
