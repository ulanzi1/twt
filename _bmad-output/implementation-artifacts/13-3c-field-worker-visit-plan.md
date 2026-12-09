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

Status: done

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
  > ⭐ **2026-12-09 (`-567`, code review D1) — "never null" is SUPERSEDED BY NAME, and ONLY those words:** `nextVisits` is `array (≤ 3) | null`
  > and stays a REQUIRED key. `null` means the list could not be read just now — a DATABASE failure of this one read, run under a SAVEPOINT
  > with a 2 s budget (`next-visits.ts`, on the shared `guarded-read.ts`) — and `[]` still means none planned. Every other clause of (g) stands.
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
  > ⭐ **2026-12-09 (`-567`):** the KEY stays required (a 13.3b-shaped body without it still fails — pinned in the contracts and in the client's
  > parse); `null` is allowed, and the phone reads it like an ABSENT list: the entry only, ⛔ "No visits planned"; the saved copy omits it.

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
   > ⭐ **2026-12-09 (code review, P18b) — read the race leg's "non-409" this way:** `FieldWorkerVisitStreamConcurrencyError` is mapped to
   > 409 `visit_closed` (Task 3.1, QC2 (e)), so the pre-lock-read mutant ALSO answers `[200, 409]` and the leg's status assertion cannot tell
   > it apart. What does is the audit assertion: the LOSER's intent line plus its `_rolled_back` twin (exactly one non-`planned` line is
   > expected). The code followed Task 3.1; the parenthetical above is left as written, and this note governs.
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
   > ⭐ **2026-12-09 (`-567`):** `nextVisits` may be `null` when its read fails in the database — 200 with the code, the district and the
   > counts, the emit written, one error log line naming only the class and the SQLSTATE; a bug in our own code stays a 500.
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
   > ⭐ **2026-12-09 (code review rounds 1–2):** the "No visits planned" line is shown only when the list cannot be hiding a later visit — a
   > list cut at three, or derived from one after a write (the phone's `nextVisitsPartial` marker), that now filters to nothing shows the
   > entry only, as does `null`. The home's list after a write stays a PREFIX of the true one (short, ⛔ wrong). Mark done and cancel name the
   > visit (date, kind, people expected) as one labelled unit; a 422 on mark done says the visit's date has not come yet (`visit.error_not_yet`).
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
   > ⭐ **2026-12-09 (code review rounds 1–2) — read the table this way:** (1) an UNKNOWN outcome stays open (`unresolved`) until a DEFINITE
   > answer, so a busy answer to ITS retry is ⛔ "not locked": the lock holds, "Leave without saving" is hidden, and the line says the busy line
   > AND "we could not tell if this was saved". Under a persistent server fault the only exit is ending the app, and the in-memory key goes
   > with it — the accepted consequence of TR13. (2) "Try again" resends the KEPT payload (TR4), and no field error is shown or said beside it.
   > (3) A 404 / 409 `visit_closed` refreshes the visits list. (4) On the visits screen a failed refetch with the list on screen — offline-class
   > (the writes off) or not (the writes on) — shows its line and "Try again", says each NEW failure, shows progress, and turns the button off
   > while it runs.
10. **Offline view (QE8, C6).** The upcoming view's page 1 and the home's `nextVisits` are saved per worker (MMKV `field-worker-visits:<id>`
    and the widened home snapshot), 24 h TTL, malformed / future-dated discarded, shown with "last updated" when the live read fails
    offline-class; cleared by `forgetWorker` (sign-out, refused refresh, neutral refusal, session lost, worker change): the visits copy in
    the id branch AND the null branch; the HOME copy (now holding `nextVisits`) in the id branch only, as today — its null-branch /
    no-session-launch survival is UNCHANGED and pinned (`worker-session-context.test.ts`), and it expires at its 24 h TTL read (an
    accepted residual: the worker's own plan, on the worker's own phone, read only under that worker's id). ⚠ There is NO existing sweep to join (F17: only the people copy is swept): `field-worker-visits-snapshot.ts` brings
    its OWN `purgeStaleFieldWorkerVisitsSnapshots` / `clearAllFieldWorkerVisitsSnapshots` / `clearOtherFieldWorkerVisitsSnapshots` on its
    own prefix `field-worker-visits:`, called beside each people call: the provider's load effect, its `onAppForeground` effect,
    `forgetWorker`'s null branch, `signInWorker`, and the home mount; `worker-session-context.test.ts` gains the matching legs.
    > ⭐ **2026-12-09:** the writer leaves the list OUT of the saved copy when the cached answer's list is `null`, or is SHORT and carries the
    > partial marker (it would read back as complete); a full list is saved. The marker itself is never saved.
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

- [x] **Task 0 — preflight** (all ACs)
  - [x] 0.1 `git fetch origin`; re-read every F by FUNCTION at the current `origin/main`; re-grep the decision floor (`-565` / `-566` are
    this row's; any new one `>= -567`), the migration floor (`0234`), the catalog (68) and `governance_boundary.yaml` (`count: 8`) on every
    ref; re-quote the decisions above by id; re-grep F29's whole-`/me` assertions.
    `git log ed2001e1..origin/main -- packages apps` and read any sibling diff touching `field-worker*` (footgun #24).
  - [x] 0.2 Put **QC1** to BigDev (AskUserQuestion; (A) recommended) and **QC2** as a set. Record each answer verbatim here.
  - [x] 0.3 Author-commit `>= 2026-12-08-565` ALONE, before any code ([[feedback_governance_commits_precede_implementation]]): QC1, QC2,
    and C1–C6 as variances from the parent by name. If QC1 = (B): STOP — add the capability-bar admission and write the Panel attestation
    question from the template before Task 1.
    ✅ 2026-12-08: QC1 (A), QC2 accepted — recorded in `2026-12-08-565` (`a270ef0f`), committed alone. Task 0.1 still runs at dev start.
- [x] **Task 1 — migration `0234` and the domain** (AC 1, 2, 5, 7; I1, I4, I5)
  - [x] 1.1 `0234_field-worker-visit-plans.sql` + journal (`when` > 1797999780000): the table per I1; PK `visit_id`; UNIQUE `(pariwar_id,
    visit_id)`; composite FK `(pariwar_id, field_worker_id)` → `field_workers` `ON DELETE no action` (0232); GRANT SELECT, INSERT, UPDATE
    to `twt_app` (no DELETE); ENABLE + FORCE RLS; `_select` / `_insert` / `_update` policies (0205); a writer-setting guard trigger
    (`app.field_worker_visit_writer`) that rejects an unguarded write, an INSERT that is not `status = 'planned'`, `state_event_version = 1`,
    `met_people IS NULL` (0205's opening-INSERT rule), any change to `visit_id` / `pariwar_id` / `field_worker_id` / `district` /
    `created_at` (`updated_at` stays mutable), any UPDATE of a row whose OLD `status` is not `planned`, and a non-increasing
    `state_event_version`;
    no-delete / no-truncate triggers (0205 — 13.1e will replace them, KD1); indexes `(pariwar_id, field_worker_id, status, planned_on,
    visit_id)` for both views and the cap count. Drizzle schema + `schema/index.ts` export; RLS policy module + `policies/index.ts` export;
    the live policy spec.
  - [x] 1.2 `visit-plan-events.ts` (the four types, `.strict()` payloads: ids + the closed fields; actor `field_worker`), registry entries in
    `packages/events/src/registry.ts`, and `field-worker-visit-registry-coverage.test.ts` (set equality on `field_worker_visit.`).
  - [x] 1.3 `visit-plan-state.ts` (the reducer: `planned → planned | done | cancelled`, terminal final) + `mayPlanVisits` in `state.ts` with
    its own test (I5).
  - [x] 1.4 `visit-plan-project.ts` (the only writer — the `move-request-project.ts` shape: on the OPEN path a SAVEPOINT, `SET LOCAL
    app.field_worker_visit_writer = 'on'`, INSERT `events_log` with `event_version` = head + 1, then the table; on the TRANSITION path the
    `head == locked state_event_version` check, and the setting back to `'off'` in `finally`; NO `audit_id` — I1) and
    `visit-plan-commands.ts`, split per I3's order: CHECK functions (`lockFieldWorkerRow` + `mayPlanVisits`, the visit read scoped by worker
    AFTER the lock, status, the IST day via `istToday`, the window, the cap — typed domain errors — returning the opaque
    `CheckedVisitAct` token, I3) and APPLY functions (`planVisit`, `changeVisit`, `completeVisit`, `cancelVisit` — the projector call
    only, each REQUIRING that token). `visit-plan-cursor.ts`: the (date, id) codec (F26).
    `visit-plan-read.ts`: `listVisits(q, { pariwarId, fieldWorkerId, view, cursor, limit })` (keyset, `clampLimit`), `nextVisits(q,
    { pariwarId, fieldWorkerId })` (≤ 3), `getVisit` scoped by worker. Barrel exports — ⚠ NOT `visit-plan-project.ts` (the barrel header
    bars re-exporting projectors; specs import it by path). `fieldWorkerVisitId` brand in `ids/index.ts`.
  - [x] 1.5 Fixture cleanup: every harness that `DELETE FROM field_workers` (16 files at `c105f49b` — grep them all; the four in F10 are
    examples) deletes the visit plans AND the `events_log` rows on the visit streams first — harnesses run under `session_replication_role
    = 'replica'` (FKs and triggers off; `_registration-harness.ts`'s cleanup is the shape).
  - [x] 1.6 Lockstep pins: the kind tuple lives in the migration CHECK, the domain tuple and the contracts enum — pin the CHECK in the
    live policy spec and the enum with the contracts sync-guard (`packages/contracts/tests/field-workers.test.ts`'s shape). A
    projector-only authoring gate `scripts/field-worker-visit-plan-invariant/` (F27), wired in root `package.json`,
    `scripts/ci-local.sh` and `.github/workflows/ci.yml` beside the move-request one.
- [x] **Task 2 — contracts and OpenAPI** (AC 1, 2, 6, 7)
  - [x] 2.1 The schemas in Names with the keys of QC2 (h) (all `.strict()`; `plannedOn` `YYYY-MM-DD` + `isRealCalendarDate`; `kind` enum
    `school_visit` · `teacher_meetup` · `union_hall` · `other`; ints 0–999; `FieldWorkerVisitParams` a UUID; `FieldWorkerVisitCancelBody`
    a strict empty object; `nextVisits` `.max(3)` — C7: every one of these refusals is 400); `FieldWorkerSelfHome` + `nextVisits` (a
    deliberate edit, its test updated — I10; F29's api-client fixture too). Contracts tests pin each key set and reject `place` / `note` /
    `name` (AC 7) ([[project_contracts_tests_outside_tsc]]).
  - [x] 2.2 `emit-openapi.ts` registrations (each new error code in the response descriptions); regenerate `openapi/v1.yaml`; determinism
    check green.
- [x] **Task 3 — the routes** (AC 1–4, 6, 14; I2, I3, I6, I7, QC2 (f))
  - [x] 3.1 `field-worker-self/visits.ts`: `FIELD_WORKER_SELF_PLAN_KEY`; five routes with `[session, requirePermissionHook(deps,
    FIELD_WORKER_SELF_PLAN_KEY, selfTarget)]` and the per-worker rate limit; writes through `createFieldWorkerWriteSupport(deps).tenantWrite`
    with namespace `` (p, a) => `field_worker_visit.${act}:${p}:${a}:${fieldWorkerId}:${visitId ?? 'new'}` `` (the BRANDED, lower-cased
    `visitId` from the params schema); inside `run`, I3's CHECKS first (a refusal throws before any audit line), then
    `withCompensatingAudit` with `requestPayloadHash: payloadHash({ field_worker_id, visit_id, act })` (I6 — never the body) whose `mutate`
    runs ONLY the APPLY function and COMMITs, then the result is recorded (F6); a visit error mapper (domain errors → the four NEW codes;
    the projector's TYPED stream-concurrency error (the `FieldWorkerMoveRequestStreamConcurrencyError` shape, `field-worker/errors.ts`)
    and a `(stream_id, event_version)` 23505 → 409 `visit_closed`; everything else to `mapFieldWorkerError`). `visitId` for `plan` is
    minted inside `run` (so a replay returns the recorded one).
  - [x] 3.2 `/me` adds `nextVisits` (QC2 (g)); `self_visits_read` joins `AuthAuditEventType` and its status mapping test.
    > ⭐ 2026-12-09 (`-567`): through `nextVisitsOrNull` (a SAVEPOINT, a 2 s budget; a database failure ⇒ `null`), ⛔ the bare read — see QC2 (g)'s note.
  - [x] 3.3 Integration specs (live DB): AC 1–4, 6, 14 incl. the IST boundary with `today` READ FROM THE DB (TR9), the cap at 100, the
    forced-interleaving race (AC2), replays, the two-worker adversarial + mutant, the mid-request
    suspension (the second-connection lock — I3), zero chained `field_worker_visit.*` audit rows on each handler refusal (I6), the KMS spy (I7), the sink count (I6), the reader
    test (I4), the member-token and officer-cookie legs (AC3 — NOT the sign-in spec's worker-token loop), I8's source scan, the cancel leg
    injected with `content-type: application/json` and body `'{}'` ([[project_fastify_empty_json_body_400]]); F29's whole-`/me`
    assertions gain `nextVisits`. Add the new domain files to the nothing-money scan list (F12). Heavy live tests get their own timeout
    (TR20).
- [x] **Task 4 — client** (AC 6, 9)
  - [x] 4.1 `createFieldWorkerClient`: the five methods — `visits(view, cursor?)` a GET; the four writes POST with `extraHeaders:
    { 'idempotency-key': key }` (cancel sends `{}`); `fieldWorkerApi` through `workerCall` (do not wrap `withTimeout` again — F18);
    api-client tests (and F29's `me()` fixture gains `nextVisits`).
- [x] **Task 5 — the home** (AC 8, 10, 11)
  - [x] 5.1 Fix 13.3b-F-R4-1 FIRST, with its RED test (AC11 (a), the HOME harness): derive the snapshot from the CURRENT worker id with
    `useMemo(() => (fieldWorkerId ? readFieldWorkerSnapshot(fieldWorkerId) : null), [fieldWorkerId])` — ⚠ NOT a plain read at render: the
    home's announce effect is keyed on `[offline, failed, snapshot]`, so a fresh object each render re-announces every render (and
    `announce()` makes repeats distinct); also re-key that effect on `snapshot !== null` (the `people.tsx` shape) and add AC11 (c). Then
    widen the home snapshot's writer and reader by `nextVisits` (field by field; I10's absent / malformed rule) and update F29's mobile
    snapshot tests.
  - [x] 5.2 The "Your visits" section between the counts block and Share, OUTSIDE `counts !== null` (F15): up to 3 lines (date
    `DD-MM-YYYY`, kind, expected) filtered to `plannedOn >= todayInIst(now)` at render, or "No visits planned" (absent `nextVisits` ⇒
    the entry only — I10); the entry button (D1 wrapping recipe). Update the home header comment. If the home needs an IST-midnight
    re-render, the home harness's `react-native` mock gains `AppState` first (F24).
    > ⭐ 2026-12-09: the "No visits planned" rule and the list's prefix property are in AC8's note; `null` ⇒ the entry only (`-567`).
- [x] **Task 6 — the planner** (AC 8–10)
  - [x] 6.1 `lib/future-date.ts` `parseFutureDisplayDate(input, todayIst, maxDays = 90): string | null` — reuse `asciiDigits` and
    `todayInIst`; the same separators and real-date check as `parseDisplayDate` (refactor its private regex / validity part into a shared
    helper rather than copy it; `parseDisplayDate`'s behaviour and tests unchanged); its own tests (today, +90 accepted; −1, +91, 31-02,
    Devanagari digits, IST midnight).
  - [x] 6.2 `visits.tsx`: the two views through `fieldWorkerVisitsQueryKey(id, view)` with `{ retry: false, gcTime: 0 }` (I9 — pinned by
    source), "Show more", the IST day judged at render (timer at IST midnight + `AppState`, the people-screen pattern), each visit one
    accessible unit (source-pinned — F24), "Mark done" only for `plannedOn <= todayInIst(now)` (AC8), the offline line and disabled
    controls (AC 9), the snapshot (AC 10); "Try again" from the offline copy uses the people screen's `retryingOffline` recipe (a v5
    `refetch()` with no data resets to pending). No FlatList (TR7). A rendered-text money leg (I7).
  - [x] 6.3 `visit.tsx` (plan / change / mark done / cancel): data for an existing visit, and the opener's offline flag, from ROUTE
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
    > ⭐ **2026-12-09 (code review rounds 2–3):** this task ordered *"a test asserts the hidden home announces nothing"*. That assertion could not fail — the
    > home is not mounted in the form's harness — and was DELETED in round 2; what pins TR24 now is an ACTIVE `QueryObserver` on the home's `/me` that
    > must not be refetched (`me` not called, `isFetching` false) and a source pin that every cache call in the form names the visits prefix. The
    > hidden home itself is ⛔ asserted to say nothing: only the device pass can show that.
  - [x] 6.4 `forgetWorker` also removes `['field-worker', …]` MUTATIONS (I9) and the visits copy (id branch: `clearFieldWorkerVisitsSnapshot`;
    null branch: `clearAllFieldWorkerVisitsSnapshots`); the visits copy's OWN sweep wired at every people-sweep call site (AC10 — there is
    no shared sweep); `worker-session-context.test.ts` legs.
  - [x] 6.5 Copy: the new FLAT keys in `hi` and `en` (equal key sets); stubs call the real `t()` ([[feedback_stub_must_call_not_transcribe]]);
    the new files added BY NAME to `microcopy.yaml` `code_globs`; the money scan green. ⚠ Copy-gate traps: `field_worker_app.json` is in
    `copy_globs`, so the Hindi tone patterns apply (`पीछे\s*रह`, `अभी\s*कर` fail — e.g. do not write "पीछे रह गई" for "Date passed");
    `report` is matched as `\breport\b`; `future-date.ts` (in `code_globs`) must hold no literal Devanagari digit range — reuse
    `asciiDigits` (TR17).
- [x] **Task 7 — gates** (AC 12)
  - [x] 7.1 Fence / door pins unchanged (the visit code names no code registry); `login-wall`; `forced-pagination`; microcopy;
    `catalog-registration`; friction-budget — a "Story 13.3c disposition" block in `friction-budget.md` (13.3a / 13.3b each wrote one
    saying "⛔ A form, ⛔ a confirm"; this row ADDS the plan form and the cancel confirm — decide and record whether they are a new row,
    payer: field worker, optional), hand-formatted, no `--write` ([[project_prettier_not_enforced]]); the new invariant gate (Task 1.6);
    typed routes generated and
    `tsc` run with and without `.expo/types` ([[project_mobile_typed_routes_worktree]]); the API typecheck at its 4 GB heap.
  - [x] 7.2 `ci:local` on a FRESH container; record every attempt ([[project_live_db_test_gotchas]], [[project_ci_flakes_seen_2026_12_02]]).
- [x] **Task 8 — device pass (run it yourself, record per screen — [[feedback_run_emulator_pass_without_asking]])** (AC 8–11)
  - [x] 8.1 Rebuild the debug APK if the native tree is stale ([[project_installed_debug_apk_cannot_reach_metro]]). Pixel_9, Hindi, TalkBack
    text via TAB / D-pad with TTS off: home "Your visits" → visits → plan (today +90 accepted, +91 and yesterday refused) → change → mark
    done (a past-dated one) → cancel (asks first) → past view → offline: cold start twice with the network off (copies shown, controls
    disabled) → a write with the proxy held (lock, Back held, Try again same key) → the lock with the worker SUSPENDED by an officer
    meanwhile, then Try again ⇒ the neutral line, never stuck on the form (AC9) → 13.3b-F-R4-1's repro (font 2.0 + `wm density 480`
    offline; the result decides AC11's "Closed by") → TalkBack: the offline line spoken once → sign out (copies gone); font 2.0 and 360 dp
    (`wm size` / `wm density`, reset after); BigDev reads the Hindi.
  - **Pass 2, 2026-12-09 (the committed round-3 build): run, per leg in the Debug Log below ("Task 8 — device pass 2"); every leg run PASSED, two observations and three legs NOT run on the device are named there.**
- [x] **Task 9 — records at landing** (AC 13) — written AFTER the fast-forward (the 13.3a / 13.3b precedent): Row 64 (d) + the QC1 (A)
  line + the I10 premise; Row 53 (a); `epics.md` 13.3c → built, C1–C7 named, the 13.3 VARIANCES "analytics" line, the 13.1e correction;
  deferred-work 13.1 C8 (`mayPlanVisits` built) and 13.3b-F-R4-1 (per AC11); KD lines; row `review` → `done`.
  > ⭐ **DONE 2026-12-09, after the fast-forward (PR #384, `ed2001e1..54909b9a`, 16 commits, `scripts/land.sh 384`; `ci.yml` 42/42 on the PR tip, run 48256832112); `main`'s own run for the push, 48261913729: GREEN 42/42 on attempt 1 (completed 09:05 UTC, 32 min).** Written: roster Row 53 (a) (a fourth place — the visit plans, their events, the phone's `field-worker-visits:<id>` copy) and Row 64 (d) ✅ MET with the no-off-switch line (QC1 (A)) and the I10 premise restated; `epics.md` 13.3c → BUILT with C1–C7 and `-567` named, the Story 13.3 VARIANCES "analytics" line (KD2), the 13.1e dated line (KD1: `13-3c` only); deferred-work 13.1 C8 (`mayPlanVisits` BUILT, `8257bf7a`) and 13.3b-F-R4-1 — **Closed by `23dffef3`** with its caveat stated there (the device repro ran on the build before the code review's rounds and was NOT re-run on the landed tip; the cause stayed unproven); KD3 stays Row 64 (c), KD4 / KD5 have no owner (unchanged). Row `13-3c` `review` → `done`.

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

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 13.3c`, 2026-12-08, in the story's own worktree (`story/13-3c-field-worker-visit-plan`,
HEAD `4ef007b1`, NOT committed — the tree is the working copy; nothing pushed).

### Debug Log References

- **Task 0.1 (2026-12-08 21:1x IST):** `git fetch origin` — `origin/main` still `ed2001e1` (no sibling diff since the pin). Floors re-read on
  every local and `origin` ref: newest decision `2026-12-08-566` (this row's), newest migration `0233` ⇒ `0234`; catalog 68; capability bar
  `count: 8`. The worktree had NO `node_modules` (tests resolved the MAIN checkout's) ⇒ `pnpm install --frozen-lockfile` in the worktree
  (no tracked file changed).
- **Live DB:** every live spec ran on this row's OWN fresh PostgreSQL 16.16 container (`twt-13-3c-pg`, :5474, 234 migrations — 0234 applied
  clean), ⛔ the shared `twt-test-pg` (:5433). `ci:local` on a SECOND fresh container (`twt-13-3c-ci`, :5475).
- **Findings the new tests caught in my own code (fixed before any task was checked):**
  (1) AC14's leg went RED (`[201, 201, 201]`): ONE `preHandler` array was shared by the five visit routes and `@fastify/rate-limit` PUSHES
  its hook onto the route's own array, so the arrays collected every route's limiter — each route now gets its own array (`guards()`).
  (2) The form's "Try again" was DISABLED under an unknown-outcome lock (the send gate checked the whole lock) — the gate now blocks only a
  request in flight. (3) Two test-side slips in the domain spec (a back-dating helper that bumped the row version without an event — the
  projector's head check rightly refused the next act; a Pariwar-B registration on a Pariwar-A scope), fixed in the spec.
- **Mutants (RED required by the story), each run then restored byte-identical (`cmp` against a scratch backup):**
  I2 — the visit lock without its `field_worker_id` predicate ⇒ the adversarial leg RED (`409 visit_closed` where `404` is required).
  AC2 — the visit read (plain, unlocked) BEFORE `lockFieldWorkerRow` ⇒ the race leg RED (the second act's intent + `_rolled_back` audit
  pair). ⚠ Recorded honestly: the FIRST run of an equivalent race mutant came back GREEN, unexplained; the same mutant re-applied and run
  three more times was RED 3/3. I9 — `forgetWorker` without the mutation walk ⇒ the session leg RED. F-R4-1 — the AC11 (a) leg written
  first was RED against the `useState` initialiser (Task 5.1's order), green after the `useMemo` fix.
- **Gates run on the final tree:** domain typecheck; contracts / api-client / events / i18n typecheck; API typecheck at 4 GB; mobile `tsc`
  BOTH with freshly generated `.expo/types` (a short `CI=1 expo start`, stopped) and without them; ESLint over every changed `.ts` /
  `.tsx` per package (two errors in my test files fixed); `microcopy:check` (391 code files incl. the six new ones); `friction:check`;
  `domain-invariants:check`; `field-worker-visit-plan:test` (28) + `:check` (6 allowlisted writes SEEN — non-vacuous); `contracts:emit-
  openapi` + determinism (the YAML diff, anchors resolved, is exactly the 9 new schemas, `nextVisits`, the 4 new paths and `/me`'s
  description); live `forced-pagination.spec.ts` + `login-wall.spec.ts` (12/12).

- **Task 7.2 — `ci:local`, ATTEMPT 1, 2026-12-08 21:56:21–22:21:25 IST (25 min), on a FRESH PostgreSQL 16.16 container (`twt-13-3c-ci`,
  :5475, 234 migrations), the working tree (uncommitted): `ci:local PASSED — 42 job(s) green` (41 + the new
  `field-worker-visit-plan-invariant`), no re-run. Live-DB phase: domain 9566 (+1 skipped), api 3931 (+1 skipped), jobs 2466, mobile
  3398. The two skips are pre-existing (the same one-per-package skips 13.3a recorded). ⚠ The untracked device-pass seed script sat in
  `apps/api/` for under two minutes during this run (moved out at once); the run's lint and typecheck passed regardless. Container removed.
- **Task 8 — device pass, 2026-12-08 22:24–22:41 IST, Pixel_9 AVD (Android 15), Hindi, run by the session.** Staging: a throwaway
  PostgreSQL 16.16 (`twt-13-3c-pass`, :5476, 234 migrations); the dev API (`tsx src/index.ts`, the main checkout's git-ignored
  `apps/api/.env` copied in for the pass and removed after) on it; seeded by an UNTRACKED script using the dev API's own encryption deps
  (deleted right after it ran): P1, W1 (mobile 9876500313, code 613401, Patna, active), one DATE-PASSED visit (06-12, school visit, 15)
  and one later (14-12, union hall, 40), each with its matching `planned` event. The installed dev client is the 13.3b pass's (2026-12-08
  13:26; this row changes no native dependency); Metro `-c` from this worktree, the served bundle proved (21.9 MB, the new screens' test
  ids present), `adb reverse` :8081 / :3000, a pass-only `EXPO_PUBLIC_API_URL=http://localhost:3000`. Offline = the API frozen with
  `kill -STOP` (each call times out at the 15 s bound — offline-class). Sign-in through the real OTP (the dev code from the API log).
  Arrival state recorded and RESTORED (TalkBack off, Google TTS on, font 1.0, density 420); API, Metro, emulator and the container
  stopped; the pass-only `.env` files removed.
  - **A home (AC8) — PASS:** "आपके दौरे" OUTSIDE the counts (the people list is off here — no counts block), only the later visit (the
    date-passed one left out), one line "14-12-2026 · यूनियन हॉल · 40 लोगों के आने की उम्मीद", the entry "दौरे तय करें और देखें".
  - **B visits screen — PASS:** "तिथि निकल गई" (06-12 with Change / Mark done / Cancel) and "आगे" (14-12 with Change / Cancel, ⛔ Mark done).
  - **C plan — PASS:** +91 (09-03-2027) and yesterday (07-12-2026) refused with "आज से 90 दिन आगे तक की तिथि DD-MM-YYYY में लिखें।"; +90
    (08-03-2027) accepted; kind "शिक्षकों की बैठक" shown selected; 25; POST 201, back to the list, refetched, the new visit under "आगे".
  - **D change — PASS:** prefilled from route params (14-12-2026, यूनियन हॉल, 40) → today, 45: POST …/change 200; the visit moved to "आज"
    and gained Mark done.
  - **E mark done (a date-passed visit) — PASS:** 06-12, 12 met: POST …/complete 200; "पिछले दौरे" shows "पूरा हुआ · 12 लोगों से मिले", no acts.
  - **F cancel — PASS:** asks first ("क्या यह दौरा रद्द करें? इसे वापस नहीं किया जा सकता।", Yes / No); Yes → POST …/cancel 200; the visit left
    "तय दौरे".
  - **TR24 — PASS:** Back to the home: its next visit reads "08-12-2026 · यूनियन हॉल · 45 …" with NO second `GET /me` (1 in the API log).
  - **G offline, cold start ×2 — PASS:** the home shows the saved code, "आख़िरी बार अपडेट: 10:28 pm", the offline line, Try again and the
    SAVED next visit (the widened snapshot); the visits screen shows the saved copy, "last updated", "आप ऑफ़लाइन हैं। आपके सहेजे हुए दौरे दिखाए जा
    रहे हैं।" and "दौरे बदलने के लिए नेटवर्क चाहिए।"; Plan, Change, Mark done and Cancel all `enabled="false"` (uiautomator — the Tamagui
    buttons are not visibly dimmed, the known trait).
  - **H 13.3b-F-R4-1 repro — PASS:** offline with the saved copy on screen, font 2.0 + `wm density 480` (360 dp): after the configuration
    change the home still shows the saved code, "last updated", the offline line and the saved visit. ⇒ AC11's device condition is MET
    (Task 9 may write "Closed by"). Font 2.0 / 360 dp: the visits screen's act buttons wrap onto a second row, nothing clipped; the form's
    labels wrap and it scrolls.
  - **I held write — PASS:** a plan (10-12, अन्य, 3) sent with the API frozen → after 15 s "पता नहीं चल सका कि यह सेव हुआ या नहीं …"; date,
    kind, count and Back `enabled="false"`, the hardware Back HELD (still on the form), Try again live. API resumed → Try again: two POSTs
    both 201 (the frozen original, then the same key's replay), exactly ONE 10-12 row, and the `planned` audit lines 2 in all (the 08-03
    plan + this one) — the replay wrote nothing; the form left on success.
  - **J the lock with the worker SUSPENDED meanwhile — PASS:** a cancel locked the same way; the worker suspended in the DB while the API
    was frozen; resumed; Try again → both cancels 403 `field_worker.not_active`; the lock cleared and the root guard REPLACED the form with
    "आप लॉग इन नहीं कर सकते। कृपया अपने ज़िला एडमिन से पूछें।" — never stuck on the form (the back-only listener did not block the REPLACE).
    The visits copy was FORGOTTEN by that refusal: re-signed in (the worker reactivated) and offline again, the visits screen had no copy
    (the error line + needs-network, Plan off) although one existed before the refusal. (The MMKV FILE bytes still list the old keys —
    MMKV's append log keeps removed entries until it compacts — so the bytes prove nothing either way.)
  - **K announced once — PASS:** an offline cold start, `uiautomator events` (TalkBack off): exactly ONE TYPE_ANNOUNCEMENT, "आप ऑफ़लाइन हैं।
    आपका सेव किया हुआ कोड दिखाया जा रहा है।" (AC11 (c) on the device). The visits screen offline with no copy: "लोड हो रहा है…", then the
    error line, once each.
  - **L TalkBack text (TTS off, TAB focus, logcat) — PASS:** each visit ONE spoken unit — "08-12-2026, यूनियन हॉल, 45 लोगों के आने की उम्मीद",
    "10-12-2026, अन्य, 3 लोगों के आने की उम्मीद"; the selected view "selected. तय दौरे. Button".
  - **M sign out — PASS:** logout 204, the login screen.
  - **Observations (for BigDev / review, ⛔ defects against an AC):** O1 the mark-done and cancel forms do not name WHICH visit (date,
    kind); O2 the view switches are read as "Button", ⛔ "Tab" (`accessibilityRole="tab"` not surfaced by TalkBack); O3 TAB focus order
    jumps around the act-button grid (TAB is a proxy for the swipe order, not proven here); O4 disabled buttons are not visibly dimmed (the
    known Tamagui trait — `enabled` is right). ⚠ NOT attested: TalkBack SPEECH by ear; the IST-midnight re-render on an open screen;
    "Show more" on a device (fewer than 26 visits seeded). **BigDev read the Hindi (2026-12-08, after the pass), verbatim: *"hindi is fine"*** — the 56
    new keys stay as written ([[user_bigdev_reads_hindi_member_copy]]).

- **Task 8 — device pass 2 (the COMMITTED round-3 build), 2026-12-09 11:2x–12:20 IST, Pixel_9 AVD (Android 15), Hindi, run by the session**
  (BigDev: *"do the device pass"*). Why a second pass: the 2026-12-08 pass above ran the PRE-review build; rounds 1–3 changed the visit
  form (named visit, locks, kept payload), the list (Try again, "Show more" errors) and the home (`nextVisits: null`), and D1 (`-567`) is
  new. Staging: a fresh throwaway PostgreSQL (`twt-13-3c-pass2`, :5476, migrated), the dev API on it (the main checkout's git-ignored
  `.env` files copied in for the pass and REMOVED after), seeded by an UNTRACKED script with the API's own encryption deps (deleted):
  W (9876500313, code 731118, Patna) + 30 visits; sign-in through the real OTP routes; a fault proxy :3000 → :3010 (pass / status /
  reset / hold per rule); Metro `-c` from this worktree with the bundle proved to contain the new test ids and keys. Announcements were
  read as `TYPE_ANNOUNCEMENT` events with TalkBack OFF; TalkBack speech with TalkBack ON, Google TTS disabled, from the logcat
  `SpeechControllerImpl` text. Full per-leg log: scratchpad `dev/results.md`; screenshots `dev/shots/01…31`.
  - **A home — PASS.** "आपके दौरे" outside any counts block; the next three planned visits soonest first (09, 10, 11-12; the overdue 07-12
    left out); entry "दौरे तय करें और देखें"; code 731118, district Patna.
  - **E0/E1/E2/E3 "Show more" — PASS.** 30 visits = 25 + 5: the cursor request loads the rest, announced "और दौरे दिखाए गए।" once. A real
    500 on the cursor request ⇒ "और नहीं दिखाए जा सके। कृपया फिर से प्रयास करें।" announced, the Show-more button relabelled
    "पुनः प्रयास करें", NO screen-level Try again. After that failure, a write whose plain refetch is HELD in flight (inside the 15 s call
    window): announced only "सेव हो रहा है…" / "सेव हो गया।", NO phantom list error, the Show-more error still the standing one. A stale LIST
    error (a 500 on the refetch) then "Show more" held in flight: the button's own spinner "लोड हो रहा है…", NO "could not load more"
    paragraph, NO list-level line; released as a 500 ⇒ the Show-more error only.
  - **D1/D2/D3 a write, then the list refetch fails — PASS.** Dropped (offline-class): "सेव हो रहा है…" → "सेव हो गया।" → "दौरे बदलने के
    लिए नेटवर्क चाहिए।"; the OLD list kept, Plan disabled, "पुनः प्रयास करें". Try again held in flight: "लोड हो रहा है…" announced ONCE, the
    spinner shown, the button disabled; a second failure announced again. 500 (not offline-class): the generic line + Try again, Plan
    ENABLED, announced.
  - **F/F2 the form names the visit — PASS.** Mark done and Cancel each show `field-worker-visit-which` as ONE accessible unit
    ("09-12-2026, शिक्षकों की बैठक, 12 लोगों के आने की उम्मीद"); Cancel asks first ("क्या यह दौरा रद्द करें? इसे वापस नहीं किया जा सकता।", "हाँ…" / "नहीं, रहने दें").
  - **F1–F4 unknown outcome → busy — PASS.** A POST held past the 15 s call timeout ⇒ "पता नहीं चल सका कि यह सेव हुआ या नहीं। …" announced; date / kind /
    count / Back disabled, hardware BACK held. Try again answered 503 ⇒ ONE string "सेवा अभी व्यस्त है। … पता नहीं चल सका …", still locked, NO
    "Leave without saving", Back still held. Released ⇒ 201 with the SAME Idempotency-Key on all three attempts: exactly ONE row and ONE
    `field_worker_visit.planned` event, the form left. A plain 503 on a FIRST attempt ⇒ only the busy line, "सेव किए बिना वापस जाएँ" offered
    and it leaves with 0 rows saved.
  - **G/G2 the date window — PASS.** Today (IST, read from the DB) 09-12-2026 and +90 (09-03-2027) accepted (Save enabled once kind and
    count are in); +91 (10-03-2027) and yesterday refused with the date error, Save disabled; a date-passed visit's Change opens with the
    prefilled date refused and the error announced ONCE.
  - **H/H2/H3 D1 (`-567`) — PASS.** With `field_worker_visit_plans` renamed in the pass DB (SQLSTATE 42P01 on the visits read) `/me` answered
    200 and the home showed the greeting, district, code 731118 and the entry only — NO next-visit rows, NO "no visits planned"; the API log
    carried ONE error-level "[field-worker-self] the next visits failed; the home answers without them" with `sqlstate: 42P01` (no id, no
    name). The list screen, reading the same table, showed its OWN generic error + Try again (a 500). Table restored ⇒ the list loads and the
    home shows the three visits again.
  - **I1/I2 offline cold start — PASS.** Every request reset, app force-stopped and relaunched (token still valid): the home shows the saved
    code and district, "आप ऑफ़लाइन हैं। आपका सेव किया हुआ कोड दिखाया जा रहा है।" and the SAVED three visits; the visits list shows the saved
    first page with "आप ऑफ़लाइन हैं। आपके सहेजे हुए दौरे दिखाए जा रहे हैं।", the needs-network line, Try again; Plan / Change / Mark done / Cancel
    disabled.
  - **J1–J5 font 2.0 + `wm density 480` (360 dp) — PASS with one observation.** Home (visits wrap to two lines, entry and Share intact), list
    (chips, Plan, groups; row actions wrap, nothing clipped), Plan form (kind buttons one line each, Save one line) and Mark done (the named
    unit on three lines) all lay out. OBSERVATION: the stock Tamagui `H1` title "दौरा पूरा हुआ दर्ज करें" wraps to two lines at 2.0 and the reph
    over "ज" of "दर्ज" is clipped at the top; at font 1.0 it is one line and intact. Not checked on other screens' Hindi titles — an
    app-wide `H1` pattern, no 13.3c-specific cause found; recorded, not fixed here.
  - **K1/K2/K4 TalkBack ON — PASS (speech from logcat; focus by TAB; activation by a quick double tap, `ENTER` / `DPAD_CENTER` do not
    activate a focused Pressable).** Mark done: Back → the named unit as ONE stop ("07-12-2026, स्कूल का दौरा, 15 लोगों के आने की उम्मीद") →
    "Editing. आप कितने लोगों से मिले?. Edit box" → "सेव करें. Button. disabled" (the disabled state IS spoken). Home: the district, the code
    "7 3 1 1 1 8", each next visit ONE stop, "दौरे तय करें और देखें. Button". List (offline, saved copy): "दौरा तय करें. Button. disabled" →
    "पुनः प्रयास करें. Button" → each visit ONE stop; the disabled row actions are not TAB stops.
  - **K3 / K3b / K3c — OBSERVED, NOT DIAGNOSED.** With TalkBack ON the list sat on "लोड हो रहा है…" for ≈ 3 minutes after a dropped list GET
    (the proxy logged ONE reset, no retry; the query client has `retry: 1`) before the needs-network + saved-copy state appeared; the SAME step
    with TalkBack OFF took 7 s. The emulator under TalkBack plus ~40 s uiautomator dumps was very slow, so this is NOT read as a 13.3c
    defect — but its cause (starved timers vs an app-focus-paused retry) was not found. A cold start with every request reset and an
    EXPIRED access token lands on the claim-entry "checking" gate (the session cannot be restored offline) — the existing bootstrap, not a
    13.3c screen.
  - **NOT RUN ON THE DEVICE (stated, not claimed).** The IST-midnight crossing (no `adb root`, so no clock change — covered by the jsdom
    clock legs only); the 404 / 409 "visit already closed" invalidation (live API + jsdom legs only); heading navigation under TalkBack; the
    busy / unknown speech with TalkBack ON (captured as `TYPE_ANNOUNCEMENT` events with TalkBack OFF); the Hindi of the Plan form was not
    re-read by BigDev this pass (the one new line, `visit.error_not_yet`, was: *"Hindi is fine"*).
  - **Dev-client noise.** The "Open debugger to view warnings" toast is two pre-existing "Require cycle" warnings in `lib/session-context.tsx`
    — none from the 13.3c files.
  - **Restored / torn down.** font 1.0, density reset (420), `accessibility_enabled 0`, services null, Google TTS enabled — the arrival state
    recorded at the start; API, proxy, Metro and the emulator stopped; the pass container removed; the seed script and the copied `.env`
    files deleted; the worktree clean.

### Completion Notes List

- **Server (Tasks 1–3).** Migration `0234` (I1's exact column set; kinds / statuses as CHECKs; the 0205-shape guard trigger — opening
  INSERT `planned` / v1 / no people met, final rows frozen, identity + district immutable, version strictly increasing; no-delete /
  no-truncate triggers; one index for both views and the cap). Domain `visit-plan-{events,state,commands,project,read,cursor}.ts`: the four
  `field_worker_visit.*` events on the visit's own stream (C1), `mayPlanVisits` its own predicate (I5), `checkVisitAct` → an OPAQUE token
  (a `WeakMap`-backed brand: single-use, bound to its act and its client; `@ts-expect-error` legs pin that APPLY without it does not
  compile) running I3's five refusals in order BEFORE the audit wrapper, the APPLY functions running the projector only. Routes
  `field-worker-self/visits.ts` (five, `field_worker.self_plan` on `self`, per-WORKER `perMemberKey` limits), `/me` + `nextVisits`, the
  `field_worker.self_visits_read` emit. Audit rows: `action` = the event type, locator `field_worker/<w>/visit/<v>`, hash over ids + act.
- **Tests (server).** Domain unit (19), domain live (policy 11 + commands/reads 10, incl. I4's reader test), events coverage (3), contracts
  (DTO key sets, strict refusals of place / note / name, C7's 400s, the sync-guard), api-client (3 new + the `me()` fixture), API live
  `field-worker-visits.spec.ts` (16: AC1–AC4, AC6, AC14, I2 adversarial over two districts and two Pariwars, the forced race, the
  mid-request suspension under a second connection's lock, zero chained visit lines on every handler refusal, the KMS spy, the emit
  count, I4), API unit (the sink status, the money-scan reach, I8's reader scan). F29's whole-`/me` assertions gained `nextVisits: []`
  (10 API sites + the api-client fixture) — the only edit to existing assertions. Fixture cleanup at all 13 harness sites that delete
  workers (Task 1.5).
- **Phone (Tasks 4–6).** `fieldWorkerApi` + five calls through `workerCall`. Home: F-R4-1 fixed (`useMemo` on the worker id; the announce
  keyed on the snapshot's PRESENCE); the snapshot widened by `nextVisits` field by field (absent for a 13.3b-era copy, I10; present but
  malformed ⇒ cleared); "Your visits" outside the counts block, filtered at render by the IST day. `visits.tsx` (two views, IST-day
  groups, Mark done only when due, offline copy + every write control disabled with the plain line, Show more, announcements),
  `visit.tsx` (plan / change / mark done / cancel from route params; key per payload; `visitFailure` = AC9's table; the back-only
  `beforeRemove` lock on a ref, cleared when the session ends and before the post-2xx back; the home's `me` updated with `setQueryData`).
  Libs: `future-date.ts` (the date parse shared with `parseDisplayDate` via `displayDateToIso`, its behaviour and tests unchanged),
  `field-worker-visits-snapshot.ts` (its OWN sweep), `field-worker-visits-cache.ts` (I9 constants), `field-worker-visit-form.ts`.
  `forgetWorker` clears the visits copy (id and null branches; the HOME copy's null-branch survival unchanged) and the `['field-worker', …]`
  MUTATIONS; the visits sweep runs beside every people sweep. 56 new copy keys per language (BigDev reads the Hindi at the device pass).
- **Tests (phone).** Libs (28), API wrapper (+3), session provider (+4), home harness (+6: F-R4-1 (a)–(c), "Your visits"), visits + form
  render (20, real `t()` + real TanStack), source pins (9). Full mobile suite 168 files / 3398 tests green.
- **Variances (for review / BigDev):** V1 — `visits.tsx`'s two views are labelled "Planned" / "Past visits" (`visits.upcoming` = "Planned"
  — "Upcoming" would be wrong for the date-passed group it holds). V2 — a 2xx re-derives the home's `nextVisits` locally (`withVisit`); when
  more than 3 visits are planned, a visit leaving the list is not back-filled from the 4th until the home's next `/me` (an accepted
  residual; the list is never wrong, only short). V3 — an answer that does not parse (a non-`ApiError`, not offline-class) is an UNKNOWN
  outcome WITHOUT the lock (key kept, inputs frozen, Back open) — a row AC9's table does not list. V4 — the visits screen's "Past visits" has
  no offline copy (C6 saves "Planned" page 1 only); offline there shows the error line + Try again, with the write controls off.
  V5 — a form helper module `lib/field-worker-visit-form.ts` (not in Names) and the copy key `visit.discard` ("Leave without saving").
- **F29 sites that needed NO edit:** the phone's `field-worker-snapshot.test.ts`, `field-worker-people-render.test.ts` and the home's
  existing legs mock `/me` without `nextVisits`; the widened writer omits an absent list, so their exact-`data` assertions still hold.

### File List

- `.github/workflows/ci.yml`
- `_bmad-output/implementation-artifacts/13-3c-field-worker-visit-plan.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/field-worker-self/index.ts`
- NEW `apps/api/src/modules/field-worker-self/visits.ts`
- `apps/api/tests/integration/field-worker-people.spec.ts`
- `apps/api/tests/integration/field-worker-sign-in.spec.ts`
- NEW `apps/api/tests/integration/field-worker-visits.spec.ts`
- `apps/api/tests/integration/field-worker/_registration-harness.ts`
- `apps/api/tests/integration/member-attribution/assisted-code.spec.ts`
- `apps/api/tests/unit/audit-log-sink.test.ts`
- `apps/api/tests/unit/field-worker-identity-query-path.test.ts`
- NEW `apps/api/tests/unit/field-worker-visit-readers.test.ts`
- `apps/jobs/tests/field-worker-code-sms-live.test.ts`
- `apps/jobs/tests/field-worker-login-index-backfill-live.test.ts`
- `apps/jobs/tests/field-worker-move-request-escalation-live.test.ts`
- `apps/jobs/tests/field-worker-notice-emails-live.test.ts`
- `apps/jobs/tests/sms-delivery-correlator-live.test.ts`
- `apps/mobile/app/(field-worker)/field-worker/index.tsx`
- NEW `apps/mobile/app/(field-worker)/field-worker/visit.tsx`
- NEW `apps/mobile/app/(field-worker)/field-worker/visits.tsx`
- `apps/mobile/lib/field-worker-api.ts`
- `apps/mobile/lib/field-worker-snapshot.ts`
- NEW `apps/mobile/lib/field-worker-visit-form.ts`
- NEW `apps/mobile/lib/field-worker-visits-cache.ts`
- NEW `apps/mobile/lib/field-worker-visits-snapshot.ts`
- NEW `apps/mobile/lib/future-date.ts`
- `apps/mobile/lib/peer-request.ts`
- `apps/mobile/lib/worker-session-context.tsx`
- `apps/mobile/tests/unit/field-worker-api.test.ts`
- `apps/mobile/tests/unit/field-worker-screens-render.test.ts`
- NEW `apps/mobile/tests/unit/field-worker-visits-lib.test.ts`
- NEW `apps/mobile/tests/unit/field-worker-visits-render.test.ts`
- NEW `apps/mobile/tests/unit/field-worker-visits-route.test.ts`
- `apps/mobile/tests/unit/worker-session-context.test.ts`
- `friction-budget.md`
- `microcopy.yaml`
- `openapi/v1.yaml`
- `package.json`
- `packages/api-client/src/index.ts`
- `packages/api-client/tests/field-worker-people-client.test.ts`
- NEW `packages/api-client/tests/field-worker-visits-client.test.ts`
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/contracts/src/field-workers/index.ts`
- `packages/contracts/src/field-workers/self.ts`
- `packages/contracts/tests/field-worker-self.test.ts`
- `packages/contracts/tests/field-workers.test.ts`
- NEW `packages/domain/migrations/0234_field-worker-visit-plans.sql`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/field-worker/errors.ts`
- `packages/domain/src/field-worker/index.ts`
- `packages/domain/src/field-worker/state.ts`
- NEW `packages/domain/src/field-worker/visit-plan-commands.ts`
- NEW `packages/domain/src/field-worker/visit-plan-cursor.ts`
- NEW `packages/domain/src/field-worker/visit-plan-events.ts`
- NEW `packages/domain/src/field-worker/visit-plan-project.ts`
- NEW `packages/domain/src/field-worker/visit-plan-read.ts`
- NEW `packages/domain/src/field-worker/visit-plan-state.ts`
- `packages/domain/src/ids/index.ts`
- NEW `packages/domain/src/policies/field-worker-visit-plans-rls.ts`
- `packages/domain/src/policies/index.ts`
- NEW `packages/domain/src/schema/field_worker_visit_plans.ts`
- `packages/domain/src/schema/index.ts`
- NEW `packages/domain/tests/field-worker/visit-plan.test.ts`
- `packages/domain/tests/integration/attribution-code/allocate-concurrency.spec.ts`
- `packages/domain/tests/integration/field-worker/code-sms.spec.ts`
- `packages/domain/tests/integration/field-worker/read.spec.ts`
- `packages/domain/tests/integration/field-worker/stream-concurrency.spec.ts`
- NEW `packages/domain/tests/integration/field-worker/visit-plan.spec.ts`
- NEW `packages/domain/tests/integration/rls/field-worker-visit-plans-policy-regression.spec.ts`
- `packages/events/src/registry.ts`
- NEW `packages/events/tests/field-worker-visit-registry-coverage.test.ts`
- `packages/i18n/locales/en/field_worker_app.json`
- `packages/i18n/locales/hi/field_worker_app.json`
- `scripts/ci-local.sh`
- NEW `scripts/field-worker-visit-plan-invariant/README.md`
- NEW `scripts/field-worker-visit-plan-invariant/check.ts`
- NEW `scripts/field-worker-visit-plan-invariant/lib.test.ts`
- NEW `scripts/field-worker-visit-plan-invariant/lib.ts`
- `apps/api/tests/unit/field-worker-visit-route-guards.test.ts` (code review 2026-12-09, P7 — the new source pin)
- Also touched by the code review 2026-12-09, by name: `apps/mobile/lib/field-worker-snapshot.ts` (the writer leaves a short partial list out of the saved copy), `packages/i18n/locales/{en,hi}/field_worker_app.json` (`visit.error_not_yet`), `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml`, `packages/domain/src/field-worker/visit-plan-commands.ts` (a doc block only).
- Round 2 + D1 (2026-12-09): NEW `apps/api/src/modules/field-worker-self/guarded-read.ts` (the guard extracted from `people-counts.ts`), `apps/api/src/modules/field-worker-self/next-visits.ts`, `apps/api/tests/unit/field-worker-next-visits.test.ts`. Also touched, by name (⚠ NOT in the original build's list above): `apps/api/src/modules/field-worker-self/people-counts.ts` (a thin caller now), `apps/api/src/context.ts` (the seam `fieldWorkerNextVisitsRead`), `apps/api/tests/integration/_setup.ts`, `packages/api-client/src/index.ts` (`NonNullable`), `packages/domain/src/field-worker/visit-plan-read.ts` (a doc line), `apps/mobile/lib/field-worker-visits-snapshot.ts` (`NEXT_VISITS_MAX`), `.decision-log.md` (entry `-567`, committed alone as `e1a77da4`).

- Round 3 (2026-12-09): NEW `apps/api/tests/unit/field-worker-guarded-read.test.ts`. Also touched, by name: `apps/api/src/modules/field-worker-self/guarded-read.ts` (the budget's upper bound, the DELIBERATE label), `next-visits.ts` and `people-counts.ts` (the budget arithmetic, said honestly), `index.ts` (a header), `apps/api/tests/integration/field-worker-people.spec.ts` (the two both-guards legs), `packages/contracts/tests/field-worker-self.test.ts` (a comment), and the mobile `visits.tsx`, `visit.tsx`, `index.tsx` (a header) and their tests.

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
- **v1.3 — 2026-12-08 — IMPLEMENTED** (`bmad-dev-story 13.3c`) on `story/13-3c-field-worker-visit-plan` (uncommitted working tree): Tasks
  0.1–8 done — migration 0234, the domain visit plan (CHECK → opaque token → APPLY), events, contracts + OpenAPI, five routes + `/me`'s
  `nextVisits`, the client, the home (13.3b-F-R4-1 fixed; "Your visits"), the visits screen and the form, the visits copy's own sweep,
  56 copy keys per language, the invariant gate, the friction row. `ci:local` 42/42 on attempt 1 (fresh container). Device pass 13 legs
  PASS (incl. F-R4-1's repro — "Closed by" may be written at Task 9), four observations. Two defects caught by the new tests and fixed
  (the shared preHandler array; "Try again" disabled under the lock). Variances V1–V5 recorded. BigDev read the Hindi: *"hindi is fine"*
  (no key changed). Owed: code review, Task 9 at landing. Status `review`.
- **v1.4 — 2026-12-09 — CODE REVIEW** (`bmad-code-review 13.3c`: Blind Hunter, Edge Case Hunter, Acceptance Auditor, read-only, in parallel, over the code slice — 77 files, 7,625 diff lines — against baseline `ed2001e1`, the working tree unchanged before and after). 1 decision (D1: should `GET /me` degrade when the visits read fails — OPEN, BigDev will answer later), 18 patches (ALL applied the same day, every leg mutation-proven RED), 14 dismissed, 0 deferred; no HIGH; V2 not accepted as written (P1 makes it true); V1, V3, V4, V5 accepted. BigDev then read the new Hindi line (*"Hindi is fine"*). Owed: a device pass, `ci:local`, a fresh review of the patch diff, D1. Status `in-progress` (an unresolved MEDIUM decision remains).

- **v1.5 — 2026-12-09 — CODE REVIEW ROUND 2 + D1.** BigDev: *"run the adversarial review on patches applied"*, then *"1"* (apply every patch). Three fresh read-only layers over the 18 patches' diff (19 files, 1,194 lines): no HIGH, no regression against any AC or trap, P7's disposition judged honest; the reviewer's own mutants showed three legs could not fail and the notes overclaimed. 9 patches + D1 — ALL applied and built the same day (D1 = option 2: `GET /me` answers `nextVisits: null` when the visits read fails; decision `2026-12-09-567`, which supersedes QC2 (g)'s "never null" BY NAME; COMMITTED ALONE as `e1a77da4`; the 13.3b counts guard EXTRACTED into `guarded-read.ts`). 12 dismissed. AC8, AC9, AC10, I10, AC6, QC2 (g), Tasks 3.2 and 5.2 annotated by name. Status `review` (every finding is closed; what is owed is a device pass, `ci:local`, the commit of the build and an independent review of the round-2 patch diff).

- **v1.6 — 2026-12-09 — CODE REVIEW ROUND 3.** BigDev: *"yes, run the review on the round-2 patches"*, then *"apply all the patches"*. Three fresh read-only layers over the round-2 diff (24 files, 1,234 lines): no HIGH, no regression, D1 matches `-567` clause by clause, and the counts guard's EXTRACTION is behaviour-preserving (all three layers, against the committed BEFORE). The reviewer RAN the claimed survivors and reproduced both "Show more" defects. 9 patches (3 MEDIUM), 7 dismissed, 0 decisions — ALL applied. ⚠ Corrections to the record: the round-2 notes' "every leg proven RED" and "64 files linted", the 2026-12-09c ledger line, the five / six / seven counts. Status `review`; owed: `ci:local`, a device pass, the commit of the build, an independent review of the round-3 patch diff.
- **v1.7 — 2026-12-09 — DEVICE PASS 2 (the committed round-3 build).** BigDev: *"do the device pass"*. Pixel_9 AVD, Hindi, run by the session; recorded per leg in the Debug Log (Task 8, pass 2). PASS on every leg run; two things OBSERVED and not diagnosed (the TalkBack-only ~3 min "loading" after a dropped list GET; the stock H1 title clipping a reph at font 2.0) and three legs NOT run on the device (IST midnight, the 404 / 409 closed-visit invalidation, TalkBack heading navigation) are said so. No code or copy changed in this pass. Row stays `review`.
- **v1.8 — 2026-12-09 — LANDED and Task 9.** BigDev: *"fast-forward main once CI is green"*, then *"yes, write the Task 9 records"*. PR #384, `ed2001e1..54909b9a`, 16 commits, `scripts/land.sh 384`; `ci.yml` 42/42 on the PR tip, run 48256832112 (the decision `-568` and the ledger lines rode the same push). `main`'s own run for the push, 48261913729: GREEN 42/42 on attempt 1 (completed 09:05 UTC, 32 min). Records: Row 53 (a), Row 64 (d) ✅ MET, `epics.md` (BUILT, the VARIANCES line, 13.1e), deferred-work (13.1 C8; 13.3b-F-R4-1 Closed by `23dffef3`, caveat stated), the ledger. Status `done`. Owed, unchanged: `ci:local` on a fresh container; the optional independent look at the round-3 patch diff; the pre-launch accessibility audit is ⛔ scheduled by anything here.
- **v1.9 — 2026-12-09 — a CORRECTION of the owed list.** BigDev asked *"github ci passed, what's need of ci:local ?"* and then *"yes, add the note and push it to main"*. `ci:local` is NOT owed. It ran once on this row (Task 7.2 attempt 1, 2026-12-08, 42/42, a fresh PostgreSQL 16.16 container, the tree before the code review's rounds); a re-run on the post-review tip was never done and is not required (ADR-0047 cl.2 / cl.3); GitHub's run at the exact tip (48256832112, 42/42) and `main`'s push run (48261913729, 42/42) are the proof. Corrected: v1.8's "Owed, unchanged: `ci:local` on a fresh container" and the ledger's 2026-12-09i line read as if `ci:local` had never been run on this row, and as an open obligation — it had (Task 7.2), and it is not. Dated notes sit under the round 2 and round 3 OWED lists. Records only; no code changed. Still optional, unchanged: an independent look at the round-3 patch diff.

### Review Findings

**2026-12-09 — bmad-code-review (Blind Hunter + Edge Case Hunter + Acceptance Auditor), one pass over the code slice (77 files, 7,625 diff lines; the records and the generated `openapi/v1.yaml` left out), HEAD `4ef007b1` PLUS the uncommitted working tree, baseline `ed2001e1` (= `origin/main` after `git fetch`).** Three layers, all read-only, run in parallel; the tree fingerprint (the `git status --porcelain` hash and both diffs) was identical before and after. The reviewer read the code behind every finding before rating it; each severity below is the reviewer's, not a layer's. `openapi/v1.yaml` was checked separately: with the YAML anchors resolved it differs from the baseline by 13 additions and 2 changes (the five visit operations, the `FieldWorkerVisit*` schemas, `nextVisits` and its `required` entry), and `contracts:check-openapi-determinism` passed (re-emitted byte-identical, tree unchanged after). `ci:local` 42/42, the mutant RED runs and the 13-leg device pass in the story are the story's claims; this review re-ran none of them. No layer failed.

The Panel-routing gate (template section 0) was applied to every finding. None turns on what the Trust discloses about a person, what it owes a member, a legal basis, or two ratified clauses that conflict. D1 is BigDev's own call (it would supersede BigDev's accepted QC2 (g) line by name), not the Panel's. Checklist families touched: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13; the REAL GAPs are all findings below (family 2 = P2; 3 = P7; 7 = P5; 8 = P8; 10 = P1; 13 = P3, P14; I10 = P6).

**Variances V1-V5 (the story asked review to rule):** V1 accepted. **V2 NOT accepted as written** — "the list is never wrong, only short" is false (P1); the fix makes the sentence true. V3 accepted: an unparseable 2xx replays the same unparseable answer under the same key, so a lock would never release. V4 accepted (C6). V5 accepted.

**Dismissed (14) — recorded so they are not re-found:** (1) *"the form is locked with no way out while offline"* and *"a 401 followed by an unreachable refresh is classed unknown"* — the lock without an exit is TR13 and AC9's table and BigDev's standing rule; the 401 case writes nothing and the same-key retry is safe. (2) *"a visit write re-stamps the home copy as fresh"* — cosmetic; the copy's `nextVisits` ARE fresh as of the write. (3) *"continuation after the session ended"* — unproven; the guard replaces the screen and the root guard bounces a stray `replace`. (4) *"a worker with only date-passed visits sees 'No visits planned'"* — QC2 (g) (`planned_on >= today`) and AC8's literal copy, both accepted. (5) *"the offline copy is page 1 only"* and *"90 / 100 are hard-coded on the phone"* — C6 accepted; the server is the authority. (6) *"a stream-version conflict reports visit_closed on `plan`"* — QC2 (e) specifies the mapping; the path is unreachable under the worker lock. (7) *"the offline snapshot is read in render"* — idempotent. (8) *"the form's `offline` route param is always '0'"* — AC9 orders the param; every opener is already disabled, so it is defence in depth. (9) the O2 observation (`tab` read as "Button") — a TalkBack platform limit, recorded in the story. (10) fixed 20 ms `settle()` in the new render tests — a flake risk, not a false green. (11)-(13) informational: no `<FieldWorkerVisitPlanner>` symbol (a header comment only); AC3's refusal legs sit in the new spec, not the sign-in / people specs; Task 9 unchecked (written at landing, by design). (14) the Edge layer's "unparseable 2xx leaves Back open" duplicate of V3.

- [x] [Review][Decision] **DECIDED 2026-12-09 — BigDev: *"go with option 2"*; BUILT the same day (decision `2026-12-09-567`, COMMITTED ALONE as `e1a77da4`, before the build's own commit — which does not exist yet).** **MEDIUM** — `GET /me` answers 500 and hides the worker's own code if the new visits read fails [apps/api/src/modules/field-worker-self/index.ts:65]. `nextVisitsForHome` is awaited bare in the scope transaction; the contract makes `nextVisits` required and NEVER null (QC2 (g); `self.ts:137-145`), so no degraded form exists. Any error in that one statement (an RLS or grant fault on the new table, a statement timeout, the API deployed ahead of migration 0234) fails the whole home: the phone shows the generic error line and no saved copy (`index.tsx`: the snapshot covers only an offline-class failure), so the code, district and counts are all hidden. 13.3b's own round-1 review fixed the same shape for `counts` as a MEDIUM patch (SAVEPOINT, `counts: null`). Two layers raised it; it is a decision, not a patch, because the only degraded form needs `nextVisits` to become nullable, which supersedes a line BigDev accepted. **Options:** (A) keep as built — cost: a visits-table fault takes down the whole home, and the failure is honest (an error, never a false "No visits planned"); the read is one indexed single-table `LIMIT 3`, so the realistic trigger is infrastructure only. (B) SAVEPOINT + `nextVisits: null` on failure — cost: an author-commit superseding QC2 (g)'s "never null" BY NAME, committed alone BEFORE the edits; `FieldWorkerSelfHome.nextVisits` `.nullable()`; the OpenAPI re-emitted; the api-client type; the phone treats `null` as the absent saved copy (entry only — already built and tested; the snapshot writer already omits an absent list); new legs (a faulted read ⇒ 200 with the code, `nextVisits: null`). **Our reading: B** — it is 13.3b's own precedent and the phone half exists; but A is defensible, and the choice is yours.

- [x] [Review][Patch] **MEDIUM** — The home's next-visits list can be WRONG, not just short, and the wrong list is then saved as the 24 h offline copy; V2's "never wrong, only short" is false (checklist 10, closure honesty) [apps/mobile/lib/field-worker-visit-form.ts:80; saved by apps/mobile/app/(field-worker)/field-worker/index.tsx:87]. `withVisit` rebuilds the list from the three cached items plus the written visit, knowing nothing of a 4th planned visit. Worker holds d1..d4, home shows d1-d3; change d1 to a date after d4 → `[d2, d3, d1']`: it shows a visit that is not among the next three and omits d4, until the next `/me` (the home's `staleTime` is 1 h and it is not remounted). Fix: when the cached list is full (3), include the written visit only if it sorts at or before the OLD last item (every hidden visit sorts after it); otherwise leave it out. Short stays accepted (V2), wrong does not. Legs: change-later with a 4th hidden; plan-earlier displaces the last; list under 3 derives fully.
- [x] [Review][Patch] **MEDIUM** — A "busy" answer to the retry of an unknown outcome clears the lock and offers "Leave without saving" [apps/mobile/app/(field-worker)/field-worker/visit.tsx:159; apps/mobile/lib/field-worker-visit-form.ts:66] (checklist 2). A timeout locks the form (`lock: true`); "Try again" runs `setFailure(null)`; if the same-key retry then meets 409 `idempotency_in_progress` (the first request is still running — `withTimeout` abandons, it does not abort), 5xx or 429, `visitFailure` returns `lock: false`, Back and the discard button return, and the first attempt may still commit; the worker leaves, re-plans under a NEW key, and a duplicate visit exists (for change / complete / cancel the worker never learns the outcome). Fix: an "unresolved" flag set on an unknown outcome and cleared only by a DEFINITE answer (a 2xx, or a refusal that releases the key); busy keeps the lock while it is set, and "Leave without saving" appears only when it is clear. Leg: unknown → retry busy → still locked, no discard.
- [x] [Review][Patch] **MEDIUM** — With the list on screen, a failed background refetch disables every write control with no Retry button and nothing announced (checklist 13 (d), AC9) [apps/mobile/app/(field-worker)/field-worker/visits.tsx:105-107, 131, 253]. Every 2xx write invalidates the visits query; if that refetch fails offline-class, TanStack keeps the data, `needsNetwork` is true (Plan / Change / Mark done / Cancel all disabled, the line shown), but `offline` and `failed` both require `pages === undefined`, so the Retry button (`failed || offline`) is not rendered and the announce effects (keyed on `offline` / `failed`) stay silent; `refetchOnReconnect` and `refetchOnWindowFocus` are off, so only leaving the screen or switching the tab recovers; the list shown is the pre-write one. Fix: Retry shown whenever `needsNetwork`; the needs-network line announced when it appears over live pages; legs for both.
- [x] [Review][Patch] **MEDIUM** — The TR24 / Task 6.3 test cannot fail [apps/mobile/tests/unit/field-worker-visits-render.test.ts:277-287; apps/mobile/tests/unit/field-worker-visits-route.test.ts:63] (gate scope = semantics). `expect(mock.me).not.toHaveBeenCalled()` runs with NO home observer mounted (the test only `setQueryData`s the key), so a plain `invalidateQueries` of the home key also leaves `me` uncalled and the leg stays green; the source pin is the literal `invalidateQueries({ queryKey: fieldWorkerHomeQueryKey` and misses a literal key array or a bare `invalidateQueries()`. Task 6.3's "a test asserts the hidden home announces nothing" has no test. The code is correct today (`visit.tsx:176`). Fix: mount an ACTIVE observer on the home key (queryFn = `mock.me`), assert `me` is not called and nothing is announced after a write, widen the source pin to any `invalidateQueries` / `refetchQueries` whose key is not the visits prefix, and prove the leg RED against a mutant.
- [x] [Review][Patch] **MEDIUM** — `nextVisitsForHome`'s `status = 'planned'` predicate is pinned by no test (checklist 7, REAL GAP) [packages/domain/src/field-worker/visit-plan-read.ts:128; apps/api/tests/integration/field-worker-visits.spec.ts:555; packages/domain/tests/integration/field-worker/visit-plan.spec.ts:271]. Both legs seed only `planned` visits (one backdated); I2's test unions `upcoming + past + nextVisits` into a Set, so a leak cannot show. A mutant dropping the predicate keeps a cancelled or done visit on the home as a "next visit". Fix: a done and a cancelled visit dated today-or-later, absent from `nextVisits` (domain leg and the `/me` leg).
- [x] [Review][Patch] **MEDIUM** — Nothing proves `nextVisits` is REQUIRED on the wire (I10, AC6) [packages/contracts/tests/field-worker-self.test.ts:67-76]. The old negative (a body missing `counts`) was rewritten to carry `nextVisits: []`; no leg parses `{ district, code, counts }` and expects a throw, and `nextVisits: null` throws under `.optional()` too. A mutant `.optional()` or `.default([])` passes every suite, and the installed-client premise (a 13.3a / 13.3b build must fail to parse it) is I10's whole point. Fix: add the missing-key negative, and the same on the api-client's parse.
- [x] [Review][Patch] **MEDIUM** — The `field_worker.self_plan` permission hook has no runtime-denial test (checklist 3, REAL GAP) [apps/api/src/modules/field-worker-self/visits.ts:124-127]. `grep self_plan apps/api/tests` finds only the roles catalog tests; deleting `permission` from `guards()` leaves every test green. AC3 states the 403 `authz.forbidden` conditionally ("would get"). Fix: a leg for each of the five routes with a worker whose grant lacks the key (delete the role-grant row in the test), or say honestly in the story why that is not constructible.
- [x] [Review][Patch] **MEDIUM** — No write test pins the audit-sink count (I6, checklist 8; `project_compensating_audit_plus_emit_writes_two_prod_rows`) [apps/api/tests/integration/field-worker-visits.spec.ts:190, 298]. `t.auditSink` is read only on the GET legs (529-566); the write legs assert the chained lines but never that the sink saw ZERO emits, and a `CapturingAuditSink` hides the second production row (chain + emit for one act). Fix: assert zero emits across a write on all four acts.
- [x] [Review][Patch] **MEDIUM** — The mark-done and cancel forms do not say WHICH visit (the device pass's own O1, AC8) [apps/mobile/app/(field-worker)/field-worker/visit.tsx:198-221]. Cancel is final ("This cannot be undone") and is opened from a list of several visits; the form shows a title and "Cancel this visit?" only. The date and kind are already route params. Fix: show the visit (date, kind, expected people) with the existing copy keys on change / complete / cancel — no new key, so no new Hindi to read; a TalkBack leg for the label.
- [x] [Review][Patch] **LOW** — A "complete before the date" 422 (phone clock ahead of the server's IST day) shows "This date cannot be used. Check the date and try again." on a form with no date field [apps/mobile/lib/field-worker-visit-form.ts:75; apps/mobile/app/(field-worker)/field-worker/visit.tsx:62]. AC8 says the skew 422 "shows its own `visit.error_*` line". Fix: in `complete` mode a 422 maps to a new line (EN: "This visit's date has not come yet. Try again later."), key in both languages and a real-`t()` leg. ⚠ The Hindi is NEW copy: show BigDev the draft before it lands.
- [x] [Review][Patch] **LOW** — The home can say "No visits planned" when it does not know [apps/mobile/app/(field-worker)/field-worker/index.tsx:112, 231]. The list is filtered at render by the IST day; a full list (3) whose every item is now in the past — the app kept alive past IST midnight (no timer on the home, `staleTime` 1 h), or an offline copy up to 24 h old — filters to empty and prints the "none" line while a 4th visit may exist. Fix: when the stored list had 3 items and the filter empties it, show the entry only (as for an absent saved list, I10); under 3 stored items "none" stays true.
- [x] [Review][Patch] **LOW** — "Try again" recomputes the payload instead of resending the kept one [apps/mobile/app/(field-worker)/field-worker/visit.tsx:129-146, 157]. After an unknown outcome the form is locked and `canSend` needs a non-null payload; `plannedOn` is re-parsed against the CURRENT IST day, so a plan dated "today" whose retry comes after IST midnight parses to `null`, "Try again" is disabled and the lock holds Back until the app is killed (the in-memory key is then lost, and a `plan` that did commit is re-planned as a duplicate). TR4 says the SAME payload under the SAME key. Fix: when a key is kept, send `keyRef.current.body`; a stale date then meets the server's window and comes back as a definite 422 that releases the lock.
- [x] [Review][Patch] **LOW** — A definite 404 / 409 `visit_closed` does not refresh the list underneath [apps/mobile/app/(field-worker)/field-worker/visit.tsx:163-168]. Only a 2xx invalidates the visits query, so after a refusal that proves the list is stale (another phone cancelled it; TR5's lost answer) Back shows the visit as planned with Change / Mark done / Cancel buttons that each end in the same refusal. Fix: invalidate the visits prefix on 404 and 409 `visit_closed`.
- [x] [Review][Patch] **LOW** — The form's field errors appear silently (checklist 13 (d)) [apps/mobile/app/(field-worker)/field-worker/visit.tsx:131-132]. `visit.date_invalid` and `visit.count_invalid` render on blur or at length; Send goes disabled and no live region or `announce()` says why, so a TalkBack user hears nothing. Fix: announce each once when it appears (an effect keyed on the boolean, `lib/announce.ts`), with a leg.
- [x] [Review][Patch] **LOW** — The forced-interleaving legs wait on a database-wide, unscoped condition [apps/api/tests/integration/field-worker-visits.spec.ts:363, 481]. `count(*) ... wait_event_type = 'Lock' AND query ILIKE '%FROM field_workers%FOR UPDATE%'` is satisfied by ANY other session blocked on a worker row, so the holder can commit before this test's own requests are blocked and the leg passes without the interleaving (AC2 ordered the shape, not the scoping). Fix: count only sessions blocked BY the holder (`pg_blocking_pids(pid)` contains the holder's `pg_backend_pid()`).
- [x] [Review][Patch] **LOW** — Two statements in the contract do not match the code [packages/contracts/src/field-workers/self.ts:75-83; packages/contracts/scripts/emit-openapi.ts:6338]. The docstring says "`metPeople` is a number IFF `done`" while the schema is `metPeople: VisitPeople.nullable()` (the phone's snapshot validator enforces the pairing; the contract does not, and the DB CHECK is the only guarantee); the GET `/me/visits` 403 text reads "(also re-checked inside the write)" — a read has no write. Fix: say what the schema enforces (the DB CHECK is the guarantee) and give the read its own 403 text; re-emit the OpenAPI.
- [x] [Review][Patch] **LOW** — Four small test gaps the story's own orders name [apps/mobile/tests/unit/field-worker-screens-render.test.ts; apps/api/tests/integration/field-worker-visits.spec.ts:298; apps/mobile/tests/unit/field-worker-visits-render.test.ts]. (a) AC10's home-mount call of the visits sweep has no leg (the people sweep's leg exists, `field-worker-visits:` appears only in the provider test). (b) AC2 says "replays write nothing" but only `plan` and `change` replay; the `complete` and `cancel` per-act key namespaces are unpinned. (c) TR25's "Try again from the offline copy" (`retryingOffline`) and a failed "Show more" are never exercised. (d) I7's rendered-text money leg exists for the visits screen and the home, not the form.
- [x] [Review][Patch] **LOW** — Two record-and-doc mismatches [apps/api/src/modules/field-worker-self/visits.ts; packages/domain/src/field-worker/visit-plan-commands.ts:127; AC2 above]. (a) I3's accepted residual — "a `users.status` deactivated between the guard and the write is not re-checked" — is written only in the story; checklist 9 wants a DELIBERATE doc block beside the code, with a re-examination trigger. (b) AC2 says the pre-lock-read mutant fails "with a non-409", but Task 3.1 / QC2 (e) map the stream-version conflict to 409 `visit_closed`, so the `[200, 409]` assertion cannot tell the mutant apart; only the loser's intent + `_rolled_back` lines do. Fix: the doc block; annotate AC2 (by name, dated) with which assertion discriminates. The story's own note of one unexplained GREEN run of an equivalent mutant stays a claim until the mutant run is repeated.

**Applied 2026-12-09 — all 18 patches (BigDev: "apply all the patches, I will answer the question later"); D1 is LEFT OPEN and unchecked.** Nothing was committed. ⚠ **CORRECTED by round 2 below — this sentence originally claimed EVERY leg; it is ⛔ true of every leg (six legs were not proven — listed under Round 2 — and three of them SURVIVED their mutants).** Most new or changed legs were proven RED against their own mutant (the fix undone, the leg run, the file restored byte for byte): P1 3 mutants, P2, P3 3, P4, P5 (API and domain), P6 3 (contracts and client), P7, P8, P9, P10, P11 2, P12, P13, P14 2, P15, P17a, P17b (the per-act key), and the saved-copy rule 2. ⚠ ONE mutant SURVIVED the first leg — the "old last item" boundary taken after the visit was removed (it only shortens the list, so it is safe, but the leg did not tell it apart); the leg was strengthened (a visit moved to just before its old place) and the mutant is then RED.
- **P1** `withVisit` now keeps the home's list a PREFIX of the true one: a visit enters only if it sorts at or before the OLD last item when the list may be cut, and the answer says whether the list is still partial. ⭐ The patch review found that the first design — compare against the old last item only — was NOT enough: once a cancel shrinks a full list to two, "fewer than three" stops meaning "complete", and a later visit would be let in ahead of a hidden sooner one. So the cached `/me` carries ONE phone-only marker, `nextVisitsPartial` (set by `withVisit`, dropped by the next real answer, never saved as such: `writeFieldWorkerSnapshot` leaves a SHORT list that carries it out of the offline copy, because it would read back as complete). V2's sentence is now true. P11 reads the same marker.
- **P2** an `unresolved` flag set by an unknown outcome and cleared only by a definite answer; a busy answer keeps the lock and hides "Leave without saving". **P3** Retry whenever the writes are off, the line announced once when it appears over a live list (and not twice beside a failed "Show more"). **P4** the TR24 leg now runs against an ACTIVE `QueryObserver` of the home's `/me`; the source pin requires every `invalidateQueries` / `refetchQueries` / `resetQueries` in the form to be exactly the visits-prefix form.
- **P5 / P6 / P8 / P15 / P17** the `nextVisits` terminal-visit legs (API and domain), the missing-key negatives (contracts and the client's parse), zero audit-sink emits across every write and handler refusal, the lock-wait helper counting only the sessions behind ITS holder (walking the waiter chain — the second waiter waits on the first — with a leg that shows the old database-wide poll was satisfied by another holder's waiters), the home-mount visits sweep, `complete` / `cancel` replays and the per-act key, `retryingOffline`, a failed "Show more", the form's money leg.
- **P7 — DISPOSED DIFFERENTLY from the finding.** A runtime 403 `authz.forbidden` is NOT constructible with data: the session guard admits a worker only through ONE `self` grant of role `field_worker` (whose scope value is the worker's id), and that role holds `self_plan` (`roles.test.ts`). Deleting the grant is a 401 from the GUARD — the first leg written here failed exactly that way — and no row can subtract a permission from a role. What is pinned instead is the chain: `apps/api/tests/unit/field-worker-visit-route-guards.test.ts` (a source pin: the hook asks `field_worker.self_plan` of the worker's own `self` scope; all five routes run `[session, permission]` from their own array; no route has another `preHandler`), beside the catalog legs. Checklist 3 verdict for this hook: not constructible with data; the chain and the catalog are pinned.
- **P9** mark done and cancel show the visit (date, kind, people expected) as one labelled unit, with existing copy keys. **P10** a 422 on mark done says the date has not come yet: NEW key `visit.error_not_yet` in both languages (57 new keys per language now, not 56). ⭐ **BigDev read the new Hindi line (2026-12-09, verbatim: *"Hindi is fine"*):** EN *"This visit's date has not come yet. Try again on that date."* / HI *"इस दौरे की तिथि अभी नहीं आई है। तिथि आने पर फिर से प्रयास करें।"* **P11** the home shows the entry only (never "No visits planned") when a list that may be cut filters to nothing. **P12** "Try again" resends the kept payload. **P13** a 404 / 409 `visit_closed` refreshes the visits list. **P14** the two field errors are announced when they appear — ⭐ which includes opening Change on a DATE-PASSED visit (its prefilled date cannot be used, and that is now said at once; pinned on purpose).
- **P16** the contract docstring says what the schema enforces (the DB's `field_worker_visit_plans_met_people_pair` is the guarantee); the GET's 403 text no longer says "inside the write"; `openapi/v1.yaml` re-emitted — one resolved change against the pre-patch file; `contracts:check-openapi-determinism` passes. **P18** a DELIBERATE doc block on `checkVisitAct` (I3's accepted residual, with its re-examination trigger); AC2 annotated above.
- **Evidence this session (not `ci:local`):** `tsc --noEmit` clean in mobile, api, contracts, domain, api-client, i18n; ESLint clean on every changed file; `microcopy:check`, `field-worker-visit-plan:check`, `friction:check` and their tests pass; mobile 168 files / 3,426 tests; i18n 135; contracts 1,944; api-client 66; events 56; API unit suite 1,383 passed with the 172 DB-gated files skipped; API field-worker and sibling INTEGRATION specs 24 files / 301 tests, and domain field-worker + the table's policy-regression spec 29 files / 612 tests, both LIVE on a FRESH `postgres:16.16-alpine` (migrations to 0234, 0 stale fixtures — the shared `twt-test-pg` was left alone: it is at 232 migrations, has no `field_worker_visit_plans`, and holds 205 `clause_versions` rows).
- **OWED, not done:** (1) DONE — BigDev read the new Hindi line (P10): *"Hindi is fine"* (2026-12-09). (2) A DEVICE pass for the changed UI — the visit named on mark done / cancel, the two announcements, the Retry button over a live list, the form errors on TalkBack — jsdom proves none of focus, layout at font 2.0 or TalkBack. (3) `ci:local` on a fresh container. (4) A fresh three-layer review of the PATCH diff: the patches were reviewed by the author of this pass only ([[feedback_review_the_fix_diff_before_commit]]), and that review found two holes (the shrink trap in the first design, and the saved copy of a short list); a fresh three-layer review of it has since been RUN — see Round 2. (5) D1.

**Round 2 — the three layers over the PATCH diff (2026-12-09; BigDev: "run the adversarial review on patches applied"). Blind, Edge, Auditor, read-only, in parallel, over 19 files / 1,194 lines (code, tests, copy; the records and the generated `openapi/v1.yaml` left out), against the tree as it stood after the 18 patches; the tree fingerprint (`git status` hash and the source hash) was identical before and after.** No HIGH; the Auditor found no regression against any original AC, invariant or trap, and judged P7's different disposition honest and sufficient; the Edge layer could not break the `unresolved` / `keptBody` state machine, the hook order, the `withVisit` prefix or the marker through structural sharing. The reviewer verified the "this test cannot fail" claims by RUNNING the mutants, not by reading: three survived (V1 the retry-from-copy "loading", V2 the `<= 0` boundary, V3 `accessible` on the new unit) — so the Applied notes above OVERCLAIMED. ⭐ **Correction to the Applied notes:** "every new or changed leg was proven RED against its own mutant" is ⛔ true. It holds for the other legs (P1–P8, P10–P15, the API / contracts / domain legs); it is NOT true for these, found here: P17c's "says it is loading", P9's `accessible`, `withVisit`'s equality boundary, the TR24 "hidden home says nothing" assertion (the home is not mounted, so it cannot fail), a successful cancel's sink count, and the P17d form money leg (never mutated). The patch review also found TWO holes in the first patches, not one (the shrink trap, and the saved copy of a short list).
The Panel-routing gate was applied again: nothing here turns on what the Trust discloses or owes. D1 is no longer open as a question — **BigDev: *"go with option 2"* (2026-12-09)** — and was NOT BUILT when this paragraph was written: the decision entry was a draft (`-567` — not yet in `.decision-log.md`), no code of it existed. ⭐ Since, the same day: built, and `-567` COMMITTED ALONE as `e1a77da4` (see the round-2 applied notes).

**Dismissed (12) — recorded so they are not re-found:** (1) *"an unparseable answer is an unknown outcome the lock does not cover"* — V3, accepted; the `visitFailure` docstring's "⛔ locked" is this file's register for NOT (the Edge layer read it as "locked"). (2) *"a late `/me` answer can overwrite the derived list"* — it needs the home's first `/me` still in flight when the form's 2xx arrives; typing a date takes longer than the phone's 15 s call timeout. (3) *"a replayed answer re-inserts a visit another phone cancelled"* — cross-device and unproven; the visits screen self-heals through its invalidate, the home at its next `/me` (TR24). (4) *"the home stays short all session; a true 'none' is hidden after the worker's own cancels"* — "short is accepted" (V2), and the worker did it. (5) *"`discard()` does not clear `unresolved`"*, (6) *"the continuation after a write has no session guard"*, (7) *"a one-frame window after `setFailure(null)`"* — each needs a state the screen cannot reach, or is unproven. (8) *"every home change re-stamps the saved copy"* — round 1's dismissal stands. (9) *"the home's cache still lists a visit a refusal proved closed"* — TR24 by design. (10) the OpenAPI 403 `authz.forbidden` beside the unit pin's header — a declared response, not a promise it is constructible. (11) the Hindi retry label "पुनः प्रयास करें" beside "फिर से प्रयास करें" — the neighbours already differ. (12) `TODAY` / `dayPlus(0)` read at module load — TR9, acknowledged.

- [x] [Review][Patch] **MEDIUM** — D1 is DECIDED (option 2); BUILT 2026-12-09 (see the round-2 applied notes): `GET /me` answers 200 with the code, district and counts and `nextVisits: null` when the visits read fails [apps/api/src/modules/field-worker-self/index.ts:65; packages/contracts/src/field-workers/self.ts:149; the phone's `nextVisits` readers]. Order, per BigDev's governance rule: the decision entry `-567` (draft in the scratchpad) committed ALONE first, then the contract (`.nullable()`, still a required key), the OpenAPI, the api-client, the savepoint helper with a budget (the shape of `people-counts.ts`), the phone (`null` read as an absent list), and legs: a faulted read ⇒ 200 + code + `null` + one error log line; a scope mismatch ⇒ still 500; the phone's `null`; QC2 (g), AC6, AC8, I10, Tasks 3.2 and 5 annotated by name.
- [x] [Review][Patch] **MEDIUM** — A failed refetch that is NOT offline-class leaves a stale list on screen with no sign of it [apps/mobile/app/(field-worker)/field-worker/visits.tsx:105-109, 259-264]. A 2xx write refetches the covered visits screen; a 5xx, a 401 or a parse failure keeps the old pages, `needsNetwork` is false and `failed` needs `pages === undefined`, so there is no line, no Retry, no announcement, the writes stay on, and the new visit is missing — the worker can plan it again. P3 handled only the offline-class case. Fix: with pages on screen, any refetch error that is not a failed "Show more" shows the existing generic error line and "Try again" and announces it (no new copy); the writes stay on.
- [x] [Review][Patch] **MEDIUM** — "Try again" over a live list gives no progress, says nothing on a second failure, and a failed offline "Show more" shows TWO "Try again" controls (checklist 13 (d)) [visits.tsx:154-161, 134-140, 260, 317]. With data on screen TanStack keeps `status: 'error'` during a refetch, so `needsNetwork` never flips; the announce effect is keyed on `[staleOnScreen]` only; the button is not disabled in flight and each tap cancels and restarts the request. Fix: say "loading" on the press and show the spinner while it runs, disable the button in flight, announce each new failure (key on the error's update), and hide the screen-level "Try again" while the "Show more" button is already one.
- [x] [Review][Patch] **MEDIUM** — An unknown outcome kept open across a busy answer holds the worker with only "The service is busy" — not told why Back is dead — and no way out under a persistent server fault; the file header still says a busy answer "offers to leave" [apps/mobile/app/(field-worker)/field-worker/visit.tsx:11-13, 98-100, 113, 375]. The lock is BigDev's rule (TR13), so it stays; the app kill is the exit, and the in-memory key is lost with it. Fix: while `unresolved`, show the unknown line beside the busy line and announce both (existing keys); correct the header comment; record the consequence in the AC9 annotation.
- [x] [Review][Patch] **LOW** — After IST midnight the date (and count) error is shown and announced on a FROZEN form whose "Try again" will send the kept, valid payload — the P14 and P12 patches interact [visit.tsx:139-141, 158-159, 164-171]. `dateError` is computed from the live field. Fix: no field error while a kept payload is being resent; the TR4 midnight leg asserts the error is absent and not announced.
- [x] [Review][Patch] **MEDIUM** — The marker's wiring through the form and the saved copy is pinned only in pieces: no leg runs "cancel from a full list, then plan a later visit" through `visit.tsx`, and none proves the home's effect writes a short partial list WITHOUT `nextVisits` [apps/mobile/tests/unit/field-worker-visits-render.test.ts; field-worker-screens-render.test.ts:518-547]. Dropping the 4th argument of `withVisit`, or hand-building the object the writer gets, leaves every test green (checklist 6 / 10). Fix: a two-write leg through the form on one `QueryClient`; the home-harness leg reads `mock.store` and asserts the saved copy has no list.
- [x] [Review][Patch] **MEDIUM** — Seven weak places in the new tests (five legs that cannot fail, two source pins with blind spots) — three of the legs CONFIRMED by running the mutant [tests named]. (a) TR25 "says it is loading": the mount already announced it (`mock.announce` is not cleared before the press) — deleting the `retryingWithCopy` effect stays green. (b) `withVisit`'s boundary: no leg has `byDate(item, oldLast) === 0` (editing the old last item's people count) — `<= 0` → `< 0` stays green. (c) `accessible` on the "names the visit" unit: the jsdom mock drops it and no source pin names it — removing it stays green (checklist 13 (a)). (d) TR24's `not.toContain(error_generic)`: the home is not mounted, so the success path cannot produce it. (e) a SUCCESSFUL cancel has no sink-count window (only its 409 does). (f) the TR24 source pin only sees the receiver `queryClient.` — an alias, `useQueryClient().`, `removeQueries`, `cancelQueries` or `clear()` pass it. (g) the route-guard pin counts only `r.get(` / `r.post(`. Fix: `mockClear()` before the press; the equality leg; a source pin for `accessible` on the unit; delete (d); a sink window around a cancel; widen (f) and (g); each proven RED by its mutant (⚠ round 3: the form money leg was NOT mutated in round 2; it was verified in round 3 — see there).
- [x] [Review][Patch] **LOW** — Test hygiene [field-worker-visits-render.test.ts; field-worker-visits.spec.ts]. The "definite refusal after an unknown outcome closes it: … and the key too" leg asserts only the lock (the key release is unproven); the `it.each` titles for the 409 / 404 cases print the same `ApiError`; one assertion echoes a constant (`fieldWorkerVisitsPrefix('w-1')`); the lock-wait self-test's `finally` awaits the waiters BEFORE releasing its connections, so a rejecting waiter leaks one with an open transaction.
- [x] [Review][Patch] **LOW** — The snapshot lib keeps the literal `3` twice (`v.length > 3` in the reader's validator, `next.length < 3` in the writer) while only `NEXT_VISITS_MAX` is pinned to the contract [apps/mobile/lib/field-worker-snapshot.ts:56, 98]. Fix: one constant (in `field-worker-visits-snapshot.ts`, which already carries a lockstep pin) used by all three.
- [x] [Review][Patch] **MEDIUM** — The records contradict the code and overclaim (checklist 10, REAL GAP) [this story; sprint-status]. The Applied notes' "every leg proven RED" (corrected above); "found one hole" (two); AC9's table still says a busy answer is "not locked" (it is, after an unknown outcome); AC8's "No visits planned" is no longer shown for a cut or stale list; AC10 does not say the writer omits a short partial list; the 2026-12-09a ledger line repeats the overclaim. Fix: dated annotations under AC8, AC9 and AC10 by name (as AC2 has), the Applied notes' sentence and OWED (4) corrected, and a new ledger line.

**Applied 2026-12-09 (round 2) — all nine patches and D1 (BigDev: "1" = apply every patch; D1 *"go with option 2"*).** Nothing is committed — ⭐ EXCEPT the `-567` entry, committed alone as `e1a77da4` AFTER these notes were written (BigDev: *"yes, commit the -567 entry alone first"*). Round 2's own legs were proven RED against their mutants one by one (the fix undone, the leg run, the file restored byte for byte): R2-1; R2-2 four ways (progress, the second failure, the duplicate control, the button left live); R2-3 (⚠ round 3: only the busy copy IGNORING `unresolved`; the over-broad mutant SURVIVES); R2-4; R2-5 both (the form dropping the marker argument, the home handing the writer a hand-built object); R2-6 the three that had survived (retry-from-copy "loading", the `<= 0` boundary, `accessible` on the unit), the sink on a successful cancel, a second receiver spelling in the TR24 pin, a sixth route; R2-7 (the key released); R2-8 (the cap drifting from the contract); and D1 eight ways (below). ⚠ NOT mutation-proven: the `Promise.allSettled` cleanup in the lock-wait self-test (reasoned only), and two deletions (the TR24 `not.toContain(error_generic)` assertion, a constant-echo assertion) which have nothing to mutate.
- **R2-1 / R2-2 (`visits.tsx`).** Any failed refetch with the list on screen is a state: offline-class ⇒ the writes off and the plain line; anything else ⇒ the generic error line with the writes ON (the new visit may be missing; no new copy). Both show "Try again", say each NEW failure (keyed on the error's stamp, ⛔ the boolean), show a spinner and say "Loading…" on the press, and turn the button off while it runs. Beside a failed "Show more" there is one "Try again", not two.
- **R2-3 / R2-4 (`visit.tsx`).** While `unresolved`, a busy answer says BOTH lines (the existing `visit.busy` and `visit.unknown`) and announces both; the stale header comment is corrected. ⚠ The lock itself is unchanged — it is BigDev's rule (TR13) — so under a persistent server fault the only exit is ending the app, and the in-memory key goes with it: recorded as the accepted consequence, under AC9. No date or count error is shown or said while a kept payload is being resent (P12 × P14).
- **R2-5 / R2-6 / R2-7 / R2-8.** A two-write leg through the form on one cache (cancel from a full list, then plan a later visit: the hidden 4th is not jumped); the home's effect → the writer → the store, end to end; the legs that could not fail now can (the announce log cleared before the press; the equality boundary; a source pin for `accessible` on the "names the visit" unit; a sink window around a successful cancel and the replays; the TR24 pin sees every receiver and `removeQueries` / `cancelQueries` / `clear()`; the route-guard pin sees every verb and any `app.*` route); the unknown-then-refusal leg now proves the key is released; the `it.each` titles name their cases; ONE `NEXT_VISITS_MAX` in `field-worker-visits-snapshot.ts` for the saved copy's reader and writer and the form, pinned to the contract.
- **D1 BUILT (decision `2026-12-09-567`, COMMITTED ALONE as `e1a77da4` on this branch — BigDev's rule "alone, before the code"; the build itself is still UNCOMMITTED).** `GET /me` answers 200 with the code, district and counts and `nextVisits: null` when the visits read fails in the DATABASE; a bug in OUR code stays a 500. ⭐ **The mechanism was EXTRACTED** (BigDev's "a second consumer" rule): `guarded-read.ts` holds the savepoint, the budget, the shape test and the log-before-rollback order; `people-counts.ts` (13.3b) is now a thin caller with its own budget, savepoint name and log line — its 18 unit tests (the exact SQL order) and the live people spec pass unchanged, which is the proof the move changed nothing. `next-visits.ts` has a 2 s budget (one indexed `LIMIT 3`, two statements; `/me` already carries the counts' two 5 s budgets and the phone gives up at 15 s). The seam `deps.fieldWorkerNextVisitsRead` mirrors the counts'. The contract is `.nullable()` and the KEY stays required (I10); OpenAPI — one resolved change (`type: [array, null]`) plus the prose; the client's `FieldWorkerNextVisitItem` is `NonNullable<…>`. The phone reads `null` like an ABSENT list: the entry only, ⛔ "No visits planned"; the saved copy omits it; a write's local re-derivation treats it as unknown (empty and partial). Legs: a real failing statement ⇒ 200 + the code + `null` + one error line naming only the class and the SQLSTATE, and the next home healthy; a TypeError ⇒ still 500; the helper on a REAL aborted transaction (`SELECT 1` works after) and a REAL 150 ms timeout against a 2 s sleep (answers `null` in time, the cap reverted); the helper's own unit test (the SQL order, the 2 s budget, four database classes degrade, four non-database errors do not); the route's source pin. D1's eight mutants, all RED: the route calling the bare read, no `ROLLBACK TO` on failure, swallowing every error, mapping `null` to `[]`, the budget never reverted, the budget never applied, the form treating a `null` list as complete, the writer saving `null` as `[]`.
- **Evidence this session (not `ci:local`):** `tsc --noEmit` clean in mobile, api (4 GB), contracts, domain, api-client, i18n; ESLint clean on 71 of the 74 changed TypeScript files (⚠ CORRECTED by round 3: this said all 64 — `apps/jobs` and `packages/events` are now linted clean too; the 3 files under `scripts/` are NOT linted); `microcopy:check`, `field-worker-visit-plan:check`, `friction:check` and their tests pass; `contracts:check-openapi-determinism` passes; mobile 168 files / 3,432 tests; i18n 135; contracts 1,944; api-client 66; events 43 passed (13 DB-gated skipped); API unit suite 1,397 passed with the 172 DB-gated files skipped; API field-worker + sibling INTEGRATION specs (including 13.3b's people spec, which now runs through the extracted guard) 24 files / 306 tests and domain field-worker + the table's policy-regression 29 files / 612 tests, both LIVE on a FRESH `postgres:16.16-alpine` (migrations to 0234, 0 stale fixtures; the shared `twt-test-pg` left alone).
- **OWED, not done:** (1) `ci:local` on a fresh container. (2) A DEVICE pass for the changed UI — the Retry button's spinner and announcements over a live list, the generic error line, the busy + "could not tell" line, the visit named on mark done / cancel, the form errors, the home when `nextVisits` is `null` (jsdom proves none of focus, layout at font 2.0 or TalkBack). (3) Committing the build: the `-567` entry is DONE (`e1a77da4`, alone); the rest is not. (4) An independent review of the ROUND-2 patch diff — offered, not run. (5) Task 9 at landing.
  - ⭐ **2026-12-09 (after landing) — item (1) is not carried further.** `ci:local` ran once on this row — Task 7.2 attempt 1 (above): 42/42 on a fresh PostgreSQL 16.16 container, on the tree BEFORE the code review's rounds. A re-run on the post-review tip was never done and is not required: ADR-0047 cl.2 (*"not required, and its absence is not a process violation"*) and cl.3 (recommended, not required, for a migration, a gate-script edit or an edit to `ci-local.sh` — all three apply to this row). The proof is GitHub's: the PR run 48256832112 at the exact tip `54909b9a`, 42/42 (including `integration-tests`, which runs the migration, and `field-worker-visit-plan-invariant`, wired in both `ci.yml` and `ci-local.sh`), and `main`'s push run 48261913729, 42/42. Recorded so the line above is not read as an open obligation.

**Round 3 — the three layers over the ROUND-2 patch diff (2026-12-09; BigDev: "yes, run the review on the round-2 patches").** Blind, Edge, Auditor, read-only, in parallel, over 24 files / 1,234 lines (code, tests, copy; the records and the generated `openapi/v1.yaml` left out) — the nine round-2 patches and D1's build — against the tree as it stood after round 2 (the committed `-567` is `e1a77da4`); the tree fingerprint (the `git status` hash, the source hash, the committed log's hash) was identical before and after, and the main checkout was clean (one layer reported a `cd` into it that the permission classifier denied; nothing changed). No HIGH; no regression against any AC, invariant or trap; D1 is built as `-567` orders, clause by clause; and ⭐ the EXTRACTION of the counts guard is behaviour-preserving — all three layers compared `guarded-read.ts` + the thin `people-counts.ts` against the committed BEFORE (the SQL and its order, the budget statement, the shape test, the log line before the rollback, the `RangeError` text, the savepoint name, the exports) and found no difference; 13.3b's 18 unit tests and its live people spec are the proof. The reviewer VERIFIED the layers' claims by running them: the plain-busy mutant of `outcomeText` and a second, separate `NEXT_VISITS_MAX` both SURVIVE their legs (GREEN); the form money leg DOES bite (a rupee sign in the form turns four legs RED — it was never mutated before); and a temporary test copy reproduced BOTH "Show more" defects. ⭐ **Corrections to the round-2 Applied notes and the 2026-12-09c ledger line:** "R2-3 … proven RED" holds only for the opposite mutant (the busy copy ignoring `unresolved`), not for the over-broad one; "ESLint clean on all 64 changed TypeScript files" was 64 of 74 — `apps/jobs` (5) and `packages/events` (2) are now linted clean too, and the 3 files under `scripts/` are NOT linted (the root ESLint config cannot resolve its package from the worktree root); the API-unit "+14" is not reproduced by the diff (12 tests were added; only the totals are measured); "every finding is closed" and "every new leg proven RED" overstated what jsdom and the mutants show (the device pass is owed).
The Panel-routing gate was applied again: nothing turns on what the Trust discloses or owes. No decision is open.

**Dismissed (7):** (1) *"the snapshot writer's `data.nextVisits === null ? undefined : …` is dead"* — an EQUIVALENT mutant (`nextVisitsOf(null)` is `false`, which omits too); the explicit branch names the decision and stays. (2) *"`-567` says nothing is built, the commit says alone, the story says the build existed"* — commit order is right (the build is still uncommitted) and the story says so. (3) *"the source pins miss an aliased receiver, or `const read = fieldWorker.nextVisitsForHome`"* — a source pin has a bounded reach; the wider regexes under R3-4 close the cheap spellings. (4) the 20 ms `settle()` — the existing pattern. (5) the retry Spinner carries a label without `accessible` — a leaf, the same pattern as the existing spinners. (6) the home does not say when `nextVisits` is `null` — `-567`'s accepted cost 2. (7) `countError`'s `keptBody === null` guard is unreachable (the inputs are frozen) — an equivalent mutant.

- [x] [Review][Patch] **MEDIUM** — R2-3's pin cannot tell the over-broad mutant: every plain busy answer could say "We could not tell if this was saved" and no test would notice (confirmed by running it) [apps/mobile/app/(field-worker)/field-worker/visit.tsx:132; apps/mobile/tests/unit/field-worker-visits-render.test.ts:447-465]. `outcomeText` appends `visit.unknown` only when `unresolved && busy`; the plain-busy leg (a 503 on the FIRST attempt) asserts only a substring `toHaveTextContent(visit.busy)`. Dropping `unresolved &&` tells a worker whose request was REFUSED that it may have been saved — false, and beside a "Leave without saving" button. Fix: the plain-busy leg asserts `not.toHaveTextContent(visit.unknown)` and the announce log holds exactly the busy line; proven RED by that mutant.
- [x] [Review][Patch] **MEDIUM** — The visits screen mis-attributes a "Show more" error to the list, and a list error to "Show more" (checklist 13 (d); confirmed by a temporary test, both ways) [apps/mobile/app/(field-worker)/field-worker/visits.tsx:113, 142-153]. TanStack keeps `status: 'error'` with data and resets `fetchMeta` on every new fetch, so `moreFailed` (`isFetchNextPageError`) follows the CURRENT fetch's direction, not the error's origin. (a) After a failed "Show more" (5xx), a plain refetch STARTING — the one every 2xx write begins — flips `moreFailed` false while `isError` stays true: the generic list error line and a disabled "Try again" appear, `error_generic` and "Loading…" are announced (often right after "Saved"), and the refetch then usually succeeds. (b) With a stale LIST error showing, tapping "Show more" makes `isFetchNextPageError` true while it loads: "could not load more" and a "Retry" button appear beside the spinner. Fix: record which error is the "Show more" one by its own `errorUpdatedAt` (stamped only when `isFetchNextPageError && !isFetchingNextPage`), derive `moreFailed` from that stamp, and keep the list error out while a "Show more" is in flight; legs for both sequences and for the `isFetchingNextPage` clause (which no test reaches), each proven RED.
- [x] [Review][Patch] **LOW** — A field error is shown and announced while an in-flight FIRST attempt crosses IST midnight [apps/mobile/app/(field-worker)/field-worker/visit.tsx:147-151]. `keptBody` is non-null only after a failure; during the first attempt `failure` is null and `unresolved` false, so a plan dated "today" at 23:59:5x IST re-parses to `null` once the day turns and "date invalid" appears (and is said) over a write that is already in flight. Fix: no field error while `send.isPending` either; a leg with a pending request and the clock moved.
- [x] [Review][Patch] **LOW** — The "ONE constant" pin is value equality, and the route-guard pin has holes (the first confirmed by running it) [apps/mobile/tests/unit/field-worker-visits-lib.test.ts (the cap leg); apps/api/tests/unit/field-worker-visit-route-guards.test.ts:36-39]. `form.NEXT_VISITS_MAX === v.NEXT_VISITS_MAX` is `3 === 3`: a separate `export const NEXT_VISITS_MAX = 3` back in the form (or a literal `3` in the saved copy's reader or writer) stays green. The guard pin counts only the receivers `r` and `app`, and its second new assertion (`not.toMatch(/\bapp\.…/)`) can never fail alone — `routes.length` fails first. Fix: a source pin — `NEXT_VISITS_MAX` is DEFINED once across `apps/mobile/lib` and every other file imports it; the route count matches any receiver and `).get(`-style chains; the redundant line goes.
- [x] [Review][Patch] **LOW** — The new guard's tests transcribe instead of calling, and two real paths have no test [apps/api/tests/unit/field-worker-next-visits.test.ts; apps/api/tests/integration/field-worker-visits.spec.ts; apps/api/tests/integration/field-worker-people.spec.ts]. (a) The "scope-mismatch" case is `Object.assign(new Error(…), { name: … })`, not the real `FieldWorkerVisitScopeMismatchError` (the counts' test uses the real class); no test drives the real `assertScope` through `nextVisitsOrNull` on a connection with no scope (a `PariwarScopeMissingError` must stay loud). (b) The harness read ignores `(client, input)`: `(c) => read(c, wrongInput)` passes every DB-free test. (c) The route-level "TypeError stays 500" leg asserts only `status === 500` — any other cause satisfies it. (d) There is no direct test of `guardedRead` (its options: the savepoint name, the log text, the `RangeError` name) and no LIVE leg with BOTH guards on one scope transaction in the new orders: counts healthy + visits failing, and both failing (`field-worker-people.spec.ts` covers only "counts fails, visits healthy"). Fix: the real classes; the read's arguments asserted; the route leg asserts the logged message; a unit test of `guardedRead`; two live legs in the people spec.
- [x] [Review][Patch] **LOW** — The budget: no upper bound, a stale comment, a thin timing margin and an unlabelled deliberate rule [apps/api/src/modules/field-worker-self/guarded-read.ts:64, 68; next-visits.ts:9-10; people-counts.ts:12; apps/api/tests/integration/field-worker-visits.spec.ts:794]. `budgetMs` need only be an integer above 0: a value above 2^31−1 passes the `RangeError` guard and `$1::int` then raises 22003 inside the `try` — logged and degraded on EVERY request (unreachable today: both callers pass constants). `next-visits.ts` says "at worst 4 s … the phone gives up at 15 s" and `people-counts.ts` still says "ten seconds of room": counts (2 × 5 s) plus visits (2 × 2 s) is 14 s of guarded budget against a 15 s call timeout (the realistic worst case is about 7 s — each read's first statement is the trivial scope check). The live timeout leg asserts `< 1500 ms` against a 150 ms budget and a 2 s sleep — about half a second each way on a loaded `ci:local`. "Degrade EVERY database class" has a rationale but no DELIBERATE label or re-examination trigger (checklist 9). Fix: reject a budget above 2 147 483 647 (a unit leg, both callers); state the 14 s and the 7 s honestly in both files; a 5 s sleep with a 3.5 s bound; the DELIBERATE label and its trigger in `guarded-read.ts`.
- [x] [Review][Patch] **LOW** — Text that says "never null" after `-567` [apps/api/src/modules/field-worker-self/index.ts:8-10; packages/contracts/tests/field-worker-self.test.ts:65-66; apps/mobile/app/(field-worker)/field-worker/index.tsx:5-9]. The route's header, a contracts test comment beside a leg that now asserts `null` parses, and the home's header (which names only the empty and the absent list, not `null` or the partial rule). Fix: say what is true.
- [x] [Review][Patch] **LOW** — Two sibling forced-interleaving legs leak an open transaction on failure [apps/api/tests/integration/field-worker-visits.spec.ts:436, 589]. `finally { holder.release(); }` with no `ROLLBACK`: if the poll throws, the pooled client goes back idle-in-transaction still holding `FOR UPDATE` on the worker row and `afterAll`'s `DELETE FROM field_workers` blocks until the 60 s hook timeout, hiding the original failure — the class round 2 fixed in the new self-test. Fix: `ROLLBACK` before `release`.
- [x] [Review][Patch] **MEDIUM** — The records still overclaim, contradict themselves and under-list (checklist 10, REAL GAP) [this story; sprint-status]. The 2026-12-09c ledger line repeats "every new leg proven RED … every finding is closed"; the round-1 correction counts five, six and seven legs in three places and lists the form money leg in none of the proven lists (it is now proven: a rupee sign in the form turns four legs RED); "64 changed TypeScript files" was 64 of 74; the API-unit delta is not reproduced; Task 6.3's "a test asserts the hidden home announces nothing" has no such assertion any more (the `me`-not-called observer is the proxy) and is not annotated; the File List calls `people-counts.ts`, `context.ts` and `_setup.ts` "already listed above" (they are only named in that line). Fix: one correction line in the ledger, the lists unified (six legs; three survived), Task 6.3 annotated, the lint scope stated (71 of 74; `scripts/` not linted), the File List worded to what it lists.

**Applied 2026-12-09 (round 3) — all nine patches (BigDev: "apply all the patches").** Nothing new is committed (the `-567` entry is `e1a77da4`, alone; everything else is still the working tree). ⭐ **The lists below are exact on purpose** — round 2's notes said "every leg proven RED" and were wrong. **PROVEN RED** (the fix undone, the leg run, the file restored byte for byte; 24 mutants): R3-1 the busy copy ALSO saying "could not tell if this was saved" (this mutant SURVIVED the first form of the leg — green — and is RED now); R3-2 three ways (`moreFailed` following the current fetch's direction again; the "Show more" stamp taken while it is still in flight; a stale list error left on screen while "Show more" loads); R3-3 a field error over a first attempt in flight; R3-4 five ways (a literal 3 in the saved copy's writer; a literal 3 in its reader's validator; a SECOND separate `NEXT_VISITS_MAX` in the form — green before, RED now; a CHAINED route with no hook; an ALIASED receiver route); R3-5 six ways (the guard swallowing every error — red in the REAL-read live leg and the unit leg; the read getting the wrong input; a 500 from ANOTHER cause — ⚠ the first mutant was inert (conditional on a header the tests never send) and was redone unconditionally; the caller's name hard-coded; the caller's savepoint ignored; the counts guard without `ROLLBACK TO` against the new both-guards live legs in the people spec); R3-6 no upper bound on the budget. ⚠ **NOT mutation-proven:** R3-8's `ROLLBACK` in the two sibling holder legs (it needs an injected failing poll; reasoned only); R3-6's timing change (a 5 s sleep and a 3.5 s bound); `guardedRead`'s `failureMessage` option (the log text is pinned only through the two wrappers' exact strings); and every comment and record edit (R3-6, R3-7, R3-9). The form money leg (I7), which round 2 left unaccounted for, WAS verified this round: a rupee sign in the form turns four legs RED.
- **R3-1 / R3-3 (`visit.tsx`).** The plain busy leg now asserts the extra sentence is ⛔ shown and ⛔ said; no field error while the first attempt is in flight (a leg moves the clock past IST midnight under a pending request).
- **R3-2 (`visits.tsx`).** "Which error is this" now comes from the error's own stamp, taken only once a "Show more" has SETTLED; nothing list-level is said or shown while one is in flight. Two legs reproduce, and pin, the two sequences the reviewers found: after a failed "Show more", a plain refetch starting is ⛔ a list failure (no line, nothing said, no spinner) — and when that refetch really fails, it is; with a stale list error showing, a "Show more" in flight is ⛔ "could not load more". A view name I had put in the key was REMOVED: no leg could reach it.
- **R3-4 / R3-5 / R3-6 / R3-7 / R3-8.** One definition of the cap, imported by the reader, the writer and the form, pinned as SOURCE; the route-guard pin counts any receiver and chain; the guard's tests call the real scope-mismatch error, assert the read's arguments, drive the real read on a connection with no scope (it stays loud), assert the logged cause of the 500, and `guardedRead` has its own unit test; two live legs in the 13.3b people spec run BOTH guards on one scope transaction in the new orders (counts healthy + visits failing; both failing); the budget is rejected above a Postgres `int`, the arithmetic is said honestly in `next-visits.ts` and `people-counts.ts` (14 s of guarded budget against a 15 s call timeout; about 7 s realistic), "degrade every database class" carries a DELIBERATE label and its re-examination trigger, the live timeout leg sleeps 5 s against a 3.5 s bound; the stale "never null" text is fixed in the route's header, a contracts test and the home's header; the two sibling forced-interleaving legs end their transaction on a failure.
- **Evidence this session (not `ci:local`):** `tsc --noEmit` clean in mobile, api (4 GB), contracts, domain, api-client, i18n, events and jobs; ESLint clean on 72 of the 75 changed TypeScript files (mobile 17, api 19, jobs 5, contracts 5, domain 21, api-client 3, events 2) — ⚠ the 3 under `scripts/` are NOT linted (the repo's lint is `turbo run lint` per package, `scripts/` is no package, and the root ESLint config cannot resolve its package from the worktree root); round 3's own two lint errors (unused mock parameters in the new unit tests) were found by that run and fixed; `microcopy:check`, `field-worker-visit-plan:check`, `friction:check` and their tests pass; `contracts:check-openapi-determinism` passes; mobile 168 files / 3,436 tests; i18n 135; contracts 1,944; api-client 66; events 43 passed (13 DB-gated skipped); API unit suite 118 files / 1,401 tests passed with the 172 DB-gated files skipped; API field-worker + sibling INTEGRATION specs 24 files / 309 tests and domain field-worker + the table's policy-regression spec 29 files / 612 tests, both LIVE on a FRESH `postgres:16.16-alpine` (migrations to 0234, 0 stale fixtures; the shared `twt-test-pg` left alone). Counts before this round are not restated as deltas — only measured totals are claimed.
- **OWED, not done:** (1) `ci:local` on a fresh container. (2) A DEVICE pass for the changed UI — the "Show more" sequences (a failed one, then a write; a stale list error, then "Show more"), the busy + "could not tell" line, the midnight cases, the home with `nextVisits: null`; jsdom proves none of focus, layout at font 2.0 or TalkBack. (3) Committing the build (the `-567` entry is already `e1a77da4`; the rest is not). (4) An independent review of the ROUND-3 patch diff — offered, not run. (5) Task 9 at landing. ⚠ Every finding of rounds 1–3 has a disposition; that is ⛔ the same as "the screen-reader behaviours are verified" — their evidence is jsdom only.
  - ⭐ **2026-12-09 (after landing) — item (1) is not carried further.** `ci:local` ran once on this row — Task 7.2 attempt 1 (above): 42/42 on a fresh PostgreSQL 16.16 container, on the tree BEFORE the code review's rounds. A re-run on the post-review tip was never done and is not required: ADR-0047 cl.2 (*"not required, and its absence is not a process violation"*) and cl.3 (recommended, not required, for a migration, a gate-script edit or an edit to `ci-local.sh` — all three apply to this row). The proof is GitHub's: the PR run 48256832112 at the exact tip `54909b9a`, 42/42 (including `integration-tests`, which runs the migration, and `field-worker-visit-plan-invariant`, wired in both `ci.yml` and `ci-local.sh`), and `main`'s push run 48261913729, 42/42. Recorded so the line above is not read as an open obligation.
