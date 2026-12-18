---
baseline_commit: 29d4fa50
---

<!--
PINNED: `29d4fa50` = `origin/main` (`git fetch origin` 2026-12-18, at authoring — Story 14.7's landing records). Authored in its OWN
worktree `/Users/dev/Developer/projects/TWT/.claude/worktrees/14-7a-log-contract`, branch `story/14-7a-observability-log-contract`
(cut from `origin/main`; upstream UNSET — first push with an explicit refspec, [[project_story_branch_upstream_is_main]]). ⛔ Peer branch,
worktree or remote ref claimed 14.7a (`git branch -a`, `git worktree list`, `git ls-remote`; the only other worktree is
`story/3-14b-…`, which holds ⛔ decision / roster / migration number). Every `apps/` / `packages/` / `infra/` / `docs/` claim below was
traced at `29d4fa50` by three read-only passes (logging code; log sink + infrastructure; governance record) and the load-bearing ones
re-checked by hand (`server.ts` logger block, `requestContextHook`, the exact-key-set spec, `compose.yaml`, architecture §5.3 / §5.6 /
"Logging format + levels", Row 62 (c), installed fastify / pino / pg-boss versions). Re-locate by FUNCTION, ⛔ by line number.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): this story
builds TWT's OWN logger configuration and authors (⛔ applies) the log sink architecture §5.6 already chose. Every DL below is the
AUTHOR's (which implementation; which key list; which lint scope; how long an operational log is kept within the ceilings already on
record). Checked against the §0 list: (a) DISCLOSURE — the sink is Google Cloud Logging on the SAME platform that already holds every
member record (Cloud SQL, Cloud Storage, KMS in `asia-south1`). Whether that platform's own log store RECEIVES members' personal data in
ADR-0048 rule (iii)'s sense is ⛔ the author's to settle: **14.7-CR1-W4** (owner counsel + the Trustee Panel; re-trigger *"the first
proposed vendor that receives logs, crash reports or flag context"*) names exactly *"the platform log sink (Cloud Logging) … unclassified;
Tier-3 and pseudonymous ids undecided"*, and the 14.7 re-send note's read-with line says the "no lawyer" sentence *"is true of OUR OWN
logger"* while *"how the hosting platform's own log store is classed, are open (`14.7-CR1-W4`)"* (⚠ that line was added AFTER the note
was sent and ruled — the Panel saw only *"the system logs (built by us)"* need no lawyer; `-609` dated correction). The lines DL8 retains carry pseudonymous
member ids, and Fastify's request lines carry `req.url` and the client IP (DL4). ⇒ a MIXED question (footgun #83 (a)): the build is the
author's, the classification is W4's owners' — **DL11** puts the handling to BigDev. ⚠ ANY sink run by a company other than the existing
cloud platform is rule (iii) outright (counsel + a Panel ruling) — that is why no such option is offered. (b) RETENTION — DL8 is bounded
by Row 62 (c) (*"a member id with a module id must not outlive 90 days in any log"*) and sets an OPERATIONAL log retention below it; ⚠ the
retention matrix (architecture §2.12, *"a governed policy artifact"*, kept out of repo, owner BigDev) gets the row — BigDev's own artefact.
(c) ⛔ ratified clause is superseded, narrowed or extended: ADR-0050 contract 1 is BUILT as written. ⇒ DL1–DL10 and DL12 are the author's;
DL11 decides whether a Panel note is written (TR11) — ANSWERED A (`-609` item 13): the W4 note is written.

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / recommended; `⚠` a hazard. ⛔ No `file:NNN` into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (newest-first / growing files): cite the decision id, the item's phrase or
the row key. In AC and Task text, ⛔ is ALWAYS followed by the thing negated ("⛔ raw `console.*`" = no raw console) — never "⛔ HALT".

NUMBERS (⛔ claimed by this file — each is "the next free AT THE COMMIT THAT TAKES IT"; the value in brackets is only the value at
authoring): newest decision on every ref `2026-12-18-608` ⇒ the decision placeholder [`-609`] — TAKEN: `-609` (`25e23f8b`, 2026-12-18);
the placeholder now reads `-609` throughout. Roster: highest Row 72 — ⛔ new row (this story discharges
part of Row 72 (g) and points at Row 62 (c)). ADRs: ⛔ new ADR (ADR-0050 is BUILT, ⛔ amended; DL7 stays inside §5.6's choice). Migrations:
⛔ migration (highest `0240`). Ledger: newest `2026-12-18f` ⇒ this creation's line `2026-12-18g`. ⛔ Permission-catalog bump, ⛔ flag
(footgun #80: a flag would be a capability-bar entry), ⛔ route, ⛔ member copy.

LETTERS: **G** = found facts (G1–G23); **DL** = decisions (DL1–DL12, ANSWERED `-609` — every one ⭐ A; DL11 is the mixed one);
**TR** = traps (TR1–TR18); **AC1–AC12**.

COUNT COMMANDS (TR10 — every count below was produced by one of these at `29d4fa50`; re-run them, ⛔ quote a count without its command):
- CALL lines: `git grep -naP '^(?!\s*(//|/?\*)).*\bconsole\.[a-z]+\(' -- <path> ':!**/*.test.ts' ':!**/*.spec.ts' ':!**/tests/**'
  ':!**/test-utils/**'` (`-l` for files). `(//|/?\*)` skips `//`, ` * ` AND `/** … */` comment lines (v1.0's `(//|\*)` counted the JSDoc
  line `scheduler/memorial-takedown-overdue.ts` *"Default `console.warn(…)`"*). ⚠ `-P`, ⛔ `-E`: Apple Git's `-E` ignores `\s` / `\b` and silently matches nothing.
- console as a VALUE: the same pathspecs with `'^(?!\s*(//|/?\*)).*(?:[:=(,]|\?\?|\|\|)\s*console\s*(?:[,);}]|$)'` — returns exactly the
  two `log: console` lines of the CLI files today. (A bare `\bconsole\b` matches comment prose such as "verifier-console" — ⛔ use it.)
- MENTIONS (ADR-0050's Corrections 234 / 85): `grep -o 'console\.[a-z]*'` — a different count of a different thing.
-->

# Story 14.7a: Observability Log Contract — Structured, Request-Bound, Redacted Logs from `apps/api` and `apps/jobs`, Levels by Configuration, and a Per-Class Retention Sink Authored for Go-Live

Status: review

## Story

As **the Solo Builder on call for production (architecture §5.10)**,
I want **every line the API and the jobs worker write to be structured JSON from one shared logger — carrying the request id (or the job's
queue and id) without anyone passing it by hand, with every Tier-1 and Tier-2 field censored by the logger itself, at a level set by
configuration, and routed to the platform's log sink with a retention per log class**,
so that **a production incident can be diagnosed from the logs alone, a member's name, mobile number or identity number can never reach a
log line by construction, and roster Row 72 leg (g) — the last BUILD that go-live waits on for observability — can be met (ADR-0050
contract 1, items 1.1–1.5, `-603` item 4, `-605` item 1, `-608` item 2)**.

## 📜 Policy meaning (AI-10-1)

**This story introduces ⛔ predicate that gates a member's access to a benefit, and changes ⛔ existing one.** It changes how the servers
WRITE operational log lines (format, bound ids, censoring, level, destination); ⛔ request is refused, admitted or routed differently
because of it, and ⛔ member-visible response, error envelope or copy changes (AC10 pins this — the `x-request-id` header and the error
envelopes' `traceId` keep their current values and derivation). ⛔ Niyamavali read needed — nothing here is a rule about members.

## The sources this story builds on

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| ADR-0050 contract 1 (`docs/adr/ADR-0050-observability-capability-bar.md`) | 1.1 *"Structured JSON from EVERY server process — `apps/api` AND `apps/jobs`; ⛔ raw `console.*` in a deployed path."* 1.2 *"The request id (`x-request-id`) is BOUND to every log line emitted while serving that request — by the logger, ⛔ passed by hand; a job run carries its own run / job id the same way."* 1.3 *"A redaction list covering every Tier-1 and Tier-2 field (architecture §2.7) applied by the logger; ⛔ Tier-1 PII in a log line by construction (§4.13) — internal ids are logged, never names, mobile numbers or identity numbers."* 1.4 *"Levels with a production default; a level change needs ⛔ code change."* 1.5 *"Lines land in the platform's log sink with a per-class retention (§5.6 "per-log-class retention policy committed per data class")."* Pivot path: *"the log contract writes to stdout JSON (any sink can ingest it)"*. Contract 3: *"The request id IS the trace id end to end (api → jobs → database spans)"* (post-launch; design 1.2 compatible with it) | **Trustee-ratified** (`-604`, superseded by `-606`, ratified again `-607`) — BUILT here, ⛔ edited |
| `-603` item 4 (DL4 (d) A, author-commit) | *"the LOG CONTRACT (structured logs from `apps/api` and `apps/jobs`, a redaction list, the request id bound to every line of a request) is built BEFORE GO-LIVE — ⛔ vendor needed … Sprint row `14-7a-observability-log-contract` (`backlog`) is MINTED here"*; Costs (5): *"`apps/jobs` keeps raw `console.*` and the API keeps an unbound request id until `14-7a` lands"* | author-commit |
| `-605` item 1 (D4 A, author-commit) | leg (g) = *"ALL FIVE sub-items 1.1–1.5"*; ⚠ *"1.5 leans on a log sink … the follow-up story's creation must trace what "the platform's log sink" is at that moment … and, if the answer is a build, say so in its scope."* | author-commit — G12 is that trace; DL7 is the build |
| `-608` item 2 (D7 1, author-commit) | *"(g) is MET when `14-7a-observability-log-contract` has LANDED … AND a log line from `apps/api` and one from `apps/jobs` have been recorded in the PRODUCTION log sink with its per-class retention set — a dated line in Row 72's `notes` naming the sink, the two lines (by request id / job name, ⛔ their content) and the retention. Go-live then waits on the production environment existing"* | author-commit — ⇒ landing this story does ⛔ by itself meet (g) (N5) |
| `-607` item 1 (Trustee-ratified on Q1 A — the Cloudflare question) | a ⇒ line under the ruling: *"the note recorded that three of the five areas (feature switching, the list component, the logs) need no lawyer at any point because no outside company receives members' data"*. READ WITH the re-send note's own read-with line (code review round 2, `a0f1349b` — added AFTER the note was SENT `0290acb2` and RULED `-607`, so the Panel has ⛔ seen it; `-609` dated correction): that sentence *"is true of OUR OWN logger"*; *"how the hosting platform's own log store is classed, are open (`14.7-CR1-W4`)"* | the NOTE's statement as recorded in `-607`, ⛔ a ruling on the platform log store — narrowed by the read-with line; ⛔ quote one half without the other (DL11) |
| 14.7-CR1-W4 (`deferred-work.md`) | *"rule (iii)'s "RECEIVES personal data" has no threshold; the platform log sink (Cloud Logging) and contract 4's "last N user actions" are unclassified; Tier-3 and pseudonymous ids undecided. Owner: counsel + the Trustee Panel. Re-trigger: the first proposed vendor that receives logs, crash reports or flag context."* | OPEN — DL11 |
| architecture "Data residency" + ADR-0050 contract 5 | *"Data residency: PII in India per DPDPA posture; final scope per counsel."*; contract 5 (any observability vendor): *"India-region or DPDPA-compatible processing; retention ≤ the per-class policy; data exportable in an open format (⛔ lock-in) …"* | binds DL7 (iii): every log bucket `location = var.region` (`asia-south1`), as `infra/gcp/audit-mirror.tf` does — `_Default` / `_Required` are GLOBAL |
| architecture "Implementation Patterns → Communication patterns → Logging format + levels" | *"Structured JSON logs: `{level, time, msg, requestId, pariwarId, ...context}`."* *"Levels: `trace \| debug \| info \| warn \| error \| fatal`. `info` is default production level."* *"PII discipline: never log Tier 1 PII fields (per §2.7). Log internal IDs; resolve display names at render time."* | architecture — ⚠ ADR-0050 cites this as *"§4.13"*; §4.13 is **Form draft persistence** (G16) |
| architecture §2.7 | Tier 1: *"Mobile, email, Aadhaar number, DOB, address, nominee bank account, nominee IFSC, medical disclosures."* Tier 2: *"eHRMS ID, member name (for search and dedup)"* (member name = Tier-1 ciphertext + Tier-2 blind index) | architecture — the redaction list's SOURCE (DL4) |
| architecture §5.6 | *"Managed (metrics + logs + alerting): GCP Cloud Monitoring (metrics + alerts) + Cloud Logging (structured logs). Cloud-native integrations with Cloud SQL + Cloud Storage + Cloud Run. Cost scales with log volume; per-log-class retention policy committed per data class."* | chosen in text; ⛔ built; ⛔ authored (G12) |
| architecture §5.3 | *"Dokploy v1 (per Step 3 commitment); migration path to Cloud Run or GKE Autopilot"* | the v1 RUNTIME — ⛔ Cloud Run (G12) |
| ADR-0011 (ratified) | GitHub Actions → Artifact Registry `asia-south1` → Dokploy API; *"A Cloud Run/GKE `kubectl` deploy is the §5.3 migration end-state, not v1."*; the dev agent WIRES, the operator APPLIES | ratified |
| roster Row 62 (c) (`module-shelf-live`) | *"the production log sink's retention checked for the shelf routes (12.3 KC-2; 12.5b KB-2: a member id with a module id must not outlive 90 days in any log)"* | open leg — the CEILING on DL8 |
| `-538` (Story 12.3) and the 12.3 / 11b / PM21 route pins | three route groups set `logLevel: 'warn'` so Fastify's `info` request line (which carries `req.url`) never pairs a member with an id or code | built — PRESERVED (AC10) |
| `2026-06-14-047` DD-5 | *"provider-fluid observability sink + alerter seams; live wiring deferred"* — `IntegrityObservabilitySink` / `IntegrityAlerter` with structured-log fakes, `INTEGRITY_OBSERVABILITY_MODE` fake\|live (`live` fails closed) | `[PRIMITIVE]` author-commit, *"Ratifying trustees: _pending_"* — its console FAKES move onto the logger; `live` stays failing closed (⛔ this story's) |

## ⭐ THE INVARIANTS

- **N1 — Ratified text is never edited.** ADR-0050 (and every other ratified ADR) stays byte-identical. Mis-citations found (G16) are
  recorded in `deferred-work.md`, ⛔ by a correction line in the ADR (`-606` item 3 allowed dated correction lines for the corrections it
  ruled on; ⛔ read it as a standing licence — 14.7-CR2-W3: *"`-606` Q3 A's grant … has no stated limit"*, owner BigDev, open).
- **N2 — Behaviour a member can see is unchanged.** `x-request-id` keeps its derivation (incoming header sanitised to printable ASCII
  0x20–0x7E, ≤128 chars, else `randomUUID()`), its echo on every response, and its value in error envelopes and audit rows. ⛔ Error
  envelope, ⛔ status code, ⛔ copy changes.
- **N3 — One derivation of the request id.** The value Fastify binds to the request logger and the value in `request.requestContext.traceId`
  are the SAME string, computed ONCE (DL2). ⛔ second `randomUUID()`.
- **N4 — Censoring is the logger's, ⛔ the call site's.** A call site may log any object; the logger removes every listed key at any depth
  before the line is written (DL4). Free TEXT is the one thing a key-censor cannot see — so ⛔ message string, ⛔ error message is built from
  a member's input or a decrypted value (TR3).
- **N5 — Landing ≠ (g) MET.** This story BUILDS 1.1–1.4 and AUTHORS 1.5; `-608` item 2 makes (g) MET only when production lines with
  retention set are RECORDED by BigDev. ⛔ record says (g) MET at landing ([[feedback_record_unattested_no_backfill]],
  [[project_not_in_production_merge_is_not_golive]]).
- **N6 — Authored ≠ applied.** `infra/` changes are written and validated, ⛔ applied by the dev agent (ADR-0011; `infra/gcp/README.md`:
  *"The dev agent runs NONE of the above"*).
- **N7 — ⛔ new vendor, ⛔ new flag.** pino is already the runtime logger (Fastify's); making it a direct dependency adds ⛔ vendor. ⛔
  feature flag (footgun #80).

## Found facts (traced 2026-12-18 at `29d4fa50`)

- **G1 — The API logger is Fastify's default pino, configured only by level.** `apps/api/src/server.ts` `buildServer`:
  `logger: opts.logStream !== undefined ? { level: 'trace', stream: opts.logStream } : deps.config.nodeEnv === 'test' ? false : { level:
  process.env['LOG_LEVEL'] ?? 'info' }`, `trustProxy: true`. ⛔ `redact`, `genReqId`, `requestIdHeader`, `requestIdLogLabel`,
  `childLoggerFactory`, `serializers`, `mixin`, `loggerInstance`, `disableRequestLogging` anywhere in `apps/api/src` or `apps/jobs/src`.
  `BuildServerOptions.logStream` is TEST-ONLY and refused unless `nodeEnv === 'test'` (pinned by
  `apps/api/tests/unit/correction-chase-error-mapping.test.ts`). The block's comment says the raw-logger ban lands *"at Story 1.10"* — it
  did not (G9).
- **G2 — Versions.** `fastify@5.8.5` (`apps/api/package.json` `^5.8.0`); `pino@10.3.1` only as Fastify's transitive dependency;
  `pg-boss@12.19.1`. `.npmrc` sets `node-linker=hoisted`, so `import pino from 'pino'` resolves TODAY as a PHANTOM dependency — nothing
  flags it. Fastify 5 takes a built pino instance as **`loggerInstance`** (⛔ `logger`); `requestIdLogLabel`, `genReqId`,
  `requestIdHeader` are server options in 5.8.5; the newer `LogController` class is ⛔ in 5.8.5 (checked in `node_modules/fastify/fastify.d.ts`).
- **G3 — The request id lives in ALS, ⛔ bound to the logger.** `apps/api/src/middleware/request-context/index.ts`:
  `requestContextStorage = new AsyncLocalStorage<RequestContext>()`; `TRACE_HEADER = 'x-request-id'`; `sanitizeTraceId` (printable ASCII,
  ≤128); `requestContextHook` derives `traceId`, sets `request.requestContext`, `requestContextStorage.enterWith(ctx)`, enters the domain
  `encryptionContextStorage`, and echoes the header. It is the SECOND `onRequest` hook (after the security-headers hook,
  `plugins/security-headers/index.ts`) — both run AFTER Fastify has created
  `request.log` and after Fastify's own *"incoming request"* line. Fastify's defaults apply: `requestIdHeader: false`,
  `requestIdLogLabel: 'reqId'` (a `req-<base36>` counter, unrelated to `x-request-id`). The 404 handler reads
  `request.requestContext?.traceId`.
- **G4 — Five lines pass the trace id by hand.** `apps/api/src/middleware/error-mapping/index.ts` ×3 (one is *"unhandled error"*; the
  value is `request.requestContext?.traceId ?? 'unknown'`) and `apps/api/src/modules/life-events/handlers.ts` ×2. ⇒ ⛔ "on no line"; ⛔
  "bound" (ADR-0050's own wording, correct).
- **G5 — Logger usage in the API.** ~255 `request.log` / `reply.log` / `app.log` references across ~62 non-test files; `request.log` is
  passed as a `FastifyBaseLogger` parameter into `claims/close-claims-of-paid-death.ts`, `claims/peer-request-core.ts`,
  `known-people/names.ts`, `kyc-documents/erasure.ts`, `memorial/erasure.ts`, `public-pages/memorial-public-read.ts`;
  `member-pool/pool-identity.ts` `requestLogSink` adapts `request.log` into the domain's `PoolIdentityLogSink` (whose default is a console
  sink). ⛔ `.child(` anywhere.
- **G6 — Raw console in DEPLOYED paths (the CALL-lines command in the header; reachability traced from the Docker `CMD` entry points).**
  `apps/api/src`: **60 lines in 33 files — 32 reachable from `src/index.ts`**, + `audit/audit-sink.ts` (its `consoleAuthAuditSink` is
  only TYPE-imported — a dead export; migrate or delete it) (boot `index.ts`/`deps.ts`; audit fallbacks `audit/audit-log-sink.ts`,
  `modules/tone-review/index.ts`; handlers e.g. `public-pages/handlers.ts` ×7, `member-auth.service.ts` ×5). `apps/jobs/src`: **213
  lines in 59 files** — **187 in 48 files reachable from `boot.ts`** (largest `scheduler/contribution-notify-triggers.ts` ×21,
  `wa-webhook-processor.ts` ×16, `boot.ts` ×9 incl. `logError`); **19 in 7 one-shot CLI files**, ⛔ in the image `CMD` (the six
  `apps/jobs/package.json` `tsx` scripts plus what only they import): `audit/cli.ts` ×3, `audit/integrity-cli.ts` ×2,
  `audit/mirror.ts` ×1, `contribution-projection-backfill.ts` ×6, `field-worker-login-index-backfill-cli.ts` ×2,
  `field-worker-number-overlap-report-cli.ts` ×3, `sms-otp-preflight-cli.ts` ×2. ⚠ **Jobs code that runs INSIDE the API:** the API imports
  the `@twt/jobs` barrel (`apps/jobs/src/index.ts`, 16 files load). Of those, 4 files are barrel-ONLY (7 lines:
  `audit/integrity-observability.ts` ×3, `scheduler/helpdesk-reply-notify.ts` ×2, `pool-spawn-trigger.ts`, `restoration-discipline.ts`)
  and 5 are reachable from BOTH entry points (counted above under `boot.ts`): `data-export.ts`, `scheduler/contribution-notify-triggers.ts`,
  `scheduler/contribution-notify.ts`, `scheduler/disaster-framing.ts`, `shepherd-notification-hook.ts` — the last RUNS in the API through
  `consoleShepherdAssignedNotificationHook` (`modules/claims/claims.shepherd.handlers.ts`). Packages that run in more than one process:
  `packages/domain/src` **27 lines in 18 files** (e.g. `notifications/delivery.ts` ×3, `notifications/push-invalidation.ts` ×3,
  `audit/kms-audit-hook.ts` ×3, `secrets.ts`, `db.ts`), `packages/queue/src/index.ts` ×1 (the default pg-boss `onError`),
  `packages/channels/src/audit.ts` ×1, `packages/edge/src/turnstile.ts` ×1. Deployed total to migrate: apps 60 + 187 + 7 = **254**, packages
  **30** ⇒ **284** (+ `apps/public` ×1, DL12 A). ⚠ `public-pages/abuse-rules.ts` reads as binary to grep — `-a`. ⚠ ADR-0050's
  Corrections give **234 / 85** — the MENTIONS command; the call-line count is **213 / 60**. Both are right for their command (TR10).
- **G7 — `console` is also passed as a VALUE and through string sinks.** `log: console` in `field-worker-login-index-backfill-cli.ts` and
  `field-worker-number-overlap-report-cli.ts`; ~14 jobs files take injected `log` / `alarm` / `onError` string-sink parameters that
  `boot.ts` wires to `console.*`; every scheduler's `onAlarm` defaults to `console.warn` (deferred-work: *"`onAlarm` unwired"*). A lint rule
  on `console.x(` catches the call, ⛔ the value — AC3 counts both.
- **G8 — `DRIZZLE_LOG_QUERIES=1` prints SQL WITH PARAMETERS to the console.** `packages/domain/src/db.ts`: `logger: options.logger ??
  process.env['DRIZZLE_LOG_QUERIES'] === '1'` → Drizzle's default console logger (query text + bound params: ciphertext, blind indexes).
  `packages/domain/.env.example` has `DRIZZLE_LOG_QUERIES=0`. A deployed path, behind an env var — in `apps/api` and `apps/public` only:
  `apps/jobs` `boot.ts` passes `logger: false` to `createDb`.
- **G9 — There is ⛔ console ban and ⛔ ever was one planned.** `no-console` appears in ⛔ ESLint config in the repo. The shared config's
  TODO (`packages/eslint-config-twt/index.js`) reads *"TODO Story 1.10 — ban raw `logger.error`; require the audit-log wrapper."* — a
  DIFFERENT rule (audit wrapper), ⛔ this story's (DL6 leaves it). All 15 packages + 5 apps extend `@twt/eslint-config-twt`
  (`apps/api/eslint.config.js` / `apps/jobs/eslint.config.js` are one-line re-exports); lint runs per package (`eslint .`, `pnpm turbo run
  lint`) so globs are cwd-relative ([[project_eslint_config_per_package_cwd]]). The `pg` carve-out precedent is by file role (`**/db.ts`,
  `**/test-utils/**`, `**/*.test.ts`, `**/*.spec.ts`, `**/tests/**`).
- **G10 — `apps/jobs` has ⛔ logger, ⛔ ALS, ⛔ generic run id.** One long-lived pg-boss worker (`boot.ts`; image `CMD node
  apps/jobs/dist/src/boot.js`): `createQueueClient(connectionString, { applicationName: 'twt-jobs' })`, ~41 `register*` functions,
  **69 `boss.work(` call sites in 42 files**, a health HTTP server, SIGTERM drain. `createQueueClient` (`packages/queue/src/index.ts`)
  returns the raw `PgBoss` instance. Per-file `job.id` is used as a claim token (17 scheduler files); some domains have run tables
  (`claim_correction_runs.run_id`). `JobEnvelope { requestId, pariwarId, actorId, traceId, payload }` carries the API trace id but is
  threaded by hand; `packages/queue/src/index.ts`'s comment *"the worker rehydrates ALS from `envelope` fields at job entry"* is FALSE —
  `apps/jobs/src/data-export.ts` says *"ALS is NOT rehydrated"*.
- **G11 — Redaction inputs: there is ⛔ single source today.** §2.7 is prose. `piiColumn(tier, fieldClass?)`
  (`packages/domain/src/encryption/column.ts`) annotates DB columns (`piiColumn(1` ×112, `(2` ×3, `(3` ×2 across 49 schema files) but ⛔ code
  introspects it, it names COLUMNS (`name_ciphertext`, `mobile_hash`) ⛔ the plaintext keys a log object carries (`name`, `mobile`,
  `fullName`), and it is incomplete for Tier 2 (~35 blind-index / hash columns are plain `text(...)`, e.g.
  `member_auth_otps.mobile_blind_index`, `recipient_number_hash` in 8 tables). `pnpm pii:check` checks the FR-74 public-pages matrix and by
  its own header *"DOES NOT CHECK TIER LEAKS"*. ⇒ the list is AUTHORED here (DL4) with a derivation test against `piiColumn`.
- **G12 — "The platform's log sink" (the `-605` / `-608` trace): CHOSEN in text, ⛔ AUTHORED, ⛔ APPLIED, and its path does not exist even
  on paper.** §5.6 chooses Cloud Logging and describes it through *"Cloud Run"* integrations; the v1 runtime is **Dokploy** (§5.3,
  ADR-0011) — `apps/api` and `apps/jobs` are long-running Docker services in `infra/dokploy/compose.yaml` (both `restart: unless-stopped`,
  `NODE_ENV: production`, ⛔ `logging:` block, ⛔ `LOG_LEVEL`). Cloud Logging collects stdout by itself only on Cloud Run / GKE / a VM with
  Google's agent; ⛔ logging driver, ⛔ agent, ⛔ Dokploy host is in Terraform. `infra/gcp/` (google provider `>= 5.10, < 6.0`) has Cloud SQL,
  KMS (dev), audit-mirror bucket, WIF, networking — ⛔ `google_logging_*`, ⛔ log bucket, ⛔ LOG retention (Cloud SQL has
  `transaction_log_retention_days`; `audit-mirror.tf` has a 7-year WORM `retention_policy` on the audit mirror — neither is an
  application log), ⛔ compute host, ⛔ `backend` block, ⛔ state. Deploy workflows (`deploy-staging.yml`, `deploy-prod.yml` → Dokploy API)
  have NEVER run (`gh run list` empty; ⛔ `release/*` branch). ⚠ **WHERE the Dokploy host runs (a Google VM or elsewhere) is recorded
  NOWHERE** — ADR-0011, `docs/runbooks/deploy.md`, architecture §5.3 / §5.10, `infra/` all silent — and it decides which sink mechanism
  can work at all (G20). ⇒ NOW RECORDED: a Google Compute Engine VM in `asia-south1` inside the project VPC (`-609` item 1). ⇒ 1.5 is a BUILD (authored here) plus a PROVISIONING act (BigDev's) — `-605` item 1's *"if the answer is a
  build, say so in its scope"*: it is, and DL7 says so.
- **G13 — ⛔ log class and ⛔ retention period is on record anywhere.** Architecture names none; §2.12's retention matrix (*"a governed
  policy artifact, named per data class"*) is out of repo (roster: *"BigDev, the out-of-repo retention matrix"*) and lists DATA classes,
  ⛔ log classes. The only number on record that binds logs is Row 62 (c)'s **90 days** (member id + module id). ⇒ DL8.
- **G14 — Route-level `logLevel: 'warn'` pins are PRIVACY controls.** `modules/member-home/routes.ts` (`MEMBER_HOME_SECTIONS_LOG_LEVEL`),
  `modules/modules-shelf/routes.ts` (QE13), `modules/claims/claims.peer-request.member.routes.ts` (PM21 (e)). They keep Fastify's `info`
  request line (with `req.url`) off those routes. Any level change must keep them (AC10).
- **G15 — Tests that capture logs.** `apps/api/tests/integration/_setup.ts` `createTestApp()` → `buildServer(td.deps, { logStream })`;
  without a stream the logger is `false` (footgun #73 (b): *"the value appears in no log line"* is VACUOUS without a captured stream + a
  positive control). ~21 API specs capture `logStream` and assert on lines (absent ids; `req.url` present in `known-people.spec.ts`;
  parsed keys in `one-payment-per-death-routes.spec.ts`, `correction-chase.spec.ts`). TWO specs pin an EXACT key set
  `['level','time','pid','hostname','reqId','msg','error','sqlstate']` (`field-worker-people.spec.ts`, `field-worker-visits.spec.ts`) —
  they fail on ANY added key, so they change with DL2 (`reqId` → `requestId`), DL7 (i) (`severity`), DL1 (`service`, `logClass`) AND
  DL10 (`pariwarId` — `field-worker-session-guard.ts` sets it on exactly these routes); `pid` / `hostname` disappearing does ⛔ fail them
  (pino `base` replaces both). `field-worker-visits.spec.ts` already FORCES a 500 (the `fieldWorkerNextVisitsRead` override throws a
  `TypeError`) and expects that TypeError's MESSAGE in the line — reuse it for AC4, and keep `message` for non-driver errors (DL4).
  Console SPIES / stubs: apps/api 11 sites in 9 files, apps/jobs 39 in 17 (+ the `console` stub in `field-worker-code-sms-live.test.ts`),
  ⚠ Corrected 2026-12-18 (code review CR1-P27): the baseline at `29d4fa50` has **41 spy sites in 18 jobs test files** ("39 in 17" is wrong); the diff touches 14 jobs test files.
  domain 3 in 3 — they change with DL6.
- **G16 — Two citation defects (recorded, ⛔ fixed in ratified text).** ADR-0050, ADR-0048 (shared rule (iii) *"this RESTATES
  architecture §4.13"* and register row (d)), `-603` item 5 and 14.7-CR1-W6 cite the PII logging rule as *"§4.13"*; architecture §4.13 is
  **Form draft persistence** — the rule is under *Implementation Patterns → Communication patterns → Logging format + levels*. And
  `packages/queue`'s ALS-rehydration comment (G10) is false.
- **G17 — Deferred items this story is the named home for (re-triggers fire).** `deferred-work.md`: **D5** (13.1 round 3, *"Error `cause`
  fields carry the driver error into the logs"* — *"The fix belongs in ONE place (… a redacting `err` serializer). Owner: NONE YET.
  Re-trigger: a log-hygiene pass"*); **W12** (3.5 Chunk B, *"`unknownCodes` in error message … appear in structured logs and the API error
  response. Re-trigger: PHI-scrubbing logging convention adoption"* — `apps/api/src/modules/medical/medical.handlers.ts`); **"Logging
  strategy is inconsistent across the three new notification modules"** (Group 3, 2026-07-24: `delivery.ts` / `push-invalidation.ts`
  hard-code console; re-trigger *"a dedicated logging-consistency pass"*); **KC-2** → Row 62 (c) (retention for the shelf routes; trigger
  *"the first production log sink is wired"* — fires at APPLY, ⛔ at landing). ⛔ Touched: AR-64 / the metric contract (14.7-CR1-W2), the
  `onAlarm` real alert transport (an alert, ⛔ a log), D2-1.11a (integrity `live` mode; its re-trigger *"Category 5 (§5.6 Cloud
  Monitoring …)"* is ⛔ fired by a log story — dated pointer only).
  ALSO OPEN and touching this story (each gets a dated line per DL9 — grep by title): **"Live feeds for the unwired detection signals"**
  (Deferred from story 14-3, `-467`; trigger *"the Category-5 observability story's create-story"* — FIRED by this creation; ⛔ owner field;
  ⛔ closed — this story builds logs, ⛔ signal feeds); **"actorId/traceId propagation onto child envelopes unasserted"** (ai-7-1 review;
  re-trigger *"a trace-context propagation audit across the jobs workers"* — DL3 BINDS an envelope's `traceId` to log lines but does ⛔
  propagate it onto child envelopes ⇒ ⛔ closed); **"The suspicion-notice sweep-tick's top-level catch logs via `console.error` instead of
  the injected `alarm()`"** (6.24b round 3; `claim-suspicion-notices.ts`, `claim-correction-reminders.ts`; trigger Row 22 (d)) — the DL6
  migration moves those `console.error`s to `logger.error`, ⛔ to `alarm()` (log vs alarm stays as built; ⛔ closed); **W11** of the 6.31
  round-2 review (*"AC11's ids-only capture runs in 8 of 23 live legs … captures only `onAlarm`, not the registration's `console.info` /
  `console.error`"*) — its REGISTRATION-lines half is closed only if Task 5.4's captured-logger rewrite asserts those lines; the
  "8 of 23 legs" half stays OPEN (⛔ "Closed" for the whole item); **6.27f-D1** (*"No leg pins the id written to a LOG line"*, the
  ground-inspection `request.log.warn` sites) — CLOSED only if AC6's API leg or a Task 4 spec pins those ids; otherwise pointer.

- **G18 — `apps/public` is a THIRD server process.** Astro `output: 'server'` (SSR), image `CMD node apps/public/dist/server/entry.mjs`,
  compose service `public`; it imports `@twt/domain` at runtime (`src/lib/db.server.ts` and other `src/lib/*.server.ts`, `*.astro`), so every domain file
  moved onto `@twt/logger` runs there too, and its Dockerfile COPY list (which has `packages/domain`) needs `packages/logger`. 1 console call
  line in `apps/public/src`. Its own `DATABASE_URL` / `PUBLIC_API_ORIGIN` are ⛔ wired in compose yet (a recorded deferred item). ADR-0050
  1.1 names *"`apps/api` AND `apps/jobs`"* ⇒ DL12.
- **G19 — Neither runtime image can run today, independent of this story.** The api and jobs `runtime` stages copy only `dist` +
  `package.json` (+ api `assets`) — ⛔ `node_modules`, so `pino` / `pg-boss` cannot resolve. Already recorded: deferred-work **D-14**
  (*"Dockerfile runtime stages lack node_modules"*) and **CR-D2-1.12** (*"`apps/jobs` Dockerfile runtime stage incomplete"*). ⇒ adding
  `packages/logger` to the deps-stage COPY lists keeps `pnpm install --frozen-lockfile` working; it does ⛔ make an image run — ⛔ claim it.
  Deps-stage lists also miss (record, ⛔ fix silently — TR8): api `packages/queue`, `channels`, `edge`, `validity-service`,
  `niyamavali-engine`, `apps/jobs/package.json` (api depends on `@twt/jobs`); jobs `channels`, `validity-service`, `measured-validation`,
  `niyamavali-engine`.
- **G20 — Dokploy → Cloud Logging: the mechanisms, as documented (cited 2026-12-18; Task 6.1 re-reads, ⛔ from memory).**
  (1) Docker **`gcplogs`** driver: each stdout line becomes `jsonPayload.message` as a STRING — the JSON is ⛔ parsed and ⛔ severity is set
  (moby `daemon/logger/gcplogs/gcplogging.go`: `dockerLogEntry{ Message string }`, `Log()` sets no Severity) ⇒ every entry lands
  `DEFAULT`, routing by a field INSIDE the line fails, only container LABELS route. Off a Google VM it needs `GOOGLE_APPLICATION_CREDENTIALS`
  on the Docker DAEMON (https://docs.docker.com/engine/logging/drivers/gcplogs/) — a long-lived service-account key, which ADR-0011 and
  `infra/gcp/wif.tf` (*"NO long-lived service-account key"*) rule out; and it is HOST config, ⛔ something `compose.yaml` can carry.
  `docker logs` keeps working via dual logging (https://docs.docker.com/engine/logging/dual-logging/). (2) Google's **Ops Agent** runs only on
  Google Compute Engine (*"not supported on … EC2 instances or on-premises machines"* — https://docs.cloud.google.com/logging/docs/agent/ops-agent),
  uses the VM's attached service account (keyless), and needs a `files` receiver on `/var/lib/docker/containers/*/*-json.log` + `parse_json`
  + a nested parse of Docker's `log` field + `modify_fields` to lift `jsonPayload.severity` into the entry's severity — a plain `severity`
  key is honoured automatically only on GKE / Cloud Run / App Engine (https://docs.cloud.google.com/logging/docs/structured-logging).
  (3) Cloud Logging: `_Default` retention 30 days, user buckets 1–3650 days, `_Required` 400 days (https://docs.cloud.google.com/logging/quotas);
  `google_logging_project_bucket_config`, `google_logging_project_sink` (with `exclusions`) and `google_logging_project_exclusion` exist at
  provider 5.10. ⇒ the host's LOCATION decides the mechanism (DL7).
- **G21 — pino 10.3.1 internals that decide DL4.** `lib/tools.js` `asJson`: `formatters.log(obj)` runs FIRST (line ~162), THEN
  `serializers[key]` (~169) — a censor in `formatters.log` sees the RAW Fastify `Request` / `Reply` (`{ req: request }`, `{ res: reply }`)
  and raw `Error`s. Fastify's `req` / `res` serializers (`fastify/lib/logger-pino.js`) read `url`, `ip`, `host`, `headers`, `statusCode`
  through PROTOTYPE GETTERS (`lib/request.js`, `lib/reply.js`): a censor that clones drops them; one that mutates rewrites the live
  `request.body`; a deep walk descends into `request.server` / `request.raw`. Child BINDINGS bypass `formatters.log`, AND `child()` RESETS
  `formatters.bindings` to the identity `resetChildingsFormatter` unless that child call passes its own `formatters` (`proto.js`, the
  `child` function) — Fastify's `app.log` is itself `loggerInstance.child({}, opts)` (`fastify/lib/logger-pino.js`) — so a root
  `formatters.bindings` censor sees only `base`; `logger.child({ mobile })` is censored only if `child` ITSELF is wrapped on the root
  (children inherit the wrapper through `Object.create`, and Fastify's `createChildLogger` calls it). `pino-std-serializers`' `err` builds
  `message` with `messageWithCauses` and `stack` with `stackWithCauses` — a driver error nested as `cause` has its message JOINED into the
  outer one. `proto.js` `write()`: with no message string, `logger.error(err)` sets `msg = err.message` AND `logger.error({ err })` sets
  `msg = obj.err.message` — both bypass any `err` serializer; Fastify's fallback `defaultErrorHandler` (`lib/error-handler.js`) passes
  `error?.message` as the message string. **drizzle-orm 0.45.2** `DrizzleQueryError` (`errors.js`) never sets `name` (`e.name ===
  'Error'`, `e.constructor.name === 'DrizzleQueryError'`), carries own `query` + `params`, its `message` is *`Failed query: <sql>\nparams:
  <params>`*, and its SQLSTATE `code` / `severity` / `routine` sit on its `cause`. Child
  bindings are a pre-serialised prefix string, so a key in bindings AND the mixin is written TWICE; mixin and the call object merge
  (`Object.assign`) without duplicating; the mixin receives the logger as its 3rd argument (it can read `logger.bindings()`);
  `formatters.level` may return `{ level, severity }`; serializers set on the instance override Fastify's.
- **G22 — pg-boss 12.19.1 uses true `#private` fields** (`dist/index.js`: `#manager`; `work(...args) { return this.#manager.work(...args) }`).
  A JS `Proxy` with the default `get` calls every method with `this` = the proxy ⇒ `TypeError` on `#manager` for `start`, `send`, `stop` —
  everything. `work` has THREE overloads (`dist/index.d.ts`): `(name, handler)`, `(name, options & { includeMetadata: true },
  handlerWithMetadata)`, `(name, options, handler)`; the handler receives an ARRAY. `fetch()` is the only other way to take jobs — unused in
  `src`. Only tests call `new PgBoss(` today; `src` gets it from `createQueueClient`.
- **G23 — Smaller facts the Tasks depend on.** (a) `requestContext.pariwarId` is SET in three places, all after `onRequest`:
  `middleware/scope-resolution/index.ts`, `modules/auth/shared/member-session-guard.ts`, `modules/auth/shared/field-worker-session-guard.ts`
  — they MUTATE the object `requestContextHook` stored with `enterWith`. (b) `buildServer` ends with `await app.ready()` — a spec cannot add
  a test route after it. (c) Nothing reads `request.id` today; the only other ALS is the domain `encryptionContextStorage`. (d) Flat-config
  rule OPTIONS do not merge: `@typescript-eslint/no-restricted-imports` carries the `pg` ban and is turned OFF for `**/db.ts`, tests and
  `test-utils` (`packages/eslint-config-twt/index.js`); a per-package exemption has to re-declare the whole rule — the reason the Story 3.3a
  ban is PARKED in that file; `index.test.js` pins the rule shapes (`PG_RULE`, `BASE_RULE`). (e) `packages/queue` tests are
  `describe.skipIf(!DATABASE_URL)` — a live leg can SKIP with rc 0. (f) Fastify's typings make the instance generic over the logger type;
  a pino `loggerInstance` may change `FastifyInstance<…, Logger>` against the many functions typed `FastifyInstance` / `FastifyBaseLogger`
  (⛔ compiled at authoring — TR15).

## Build decisions — ANSWERED (`-609`, 2026-12-18; ⭐ = recommended)

> **ANSWERED — `-609` (author-commit, `25e23f8b`): every DL is ⭐ A; the Dokploy host is a Google Compute Engine VM in `asia-south1`
> inside the project VPC (so DL7 A — the Ops Agent).** The B / C / D options below stay as the record of what was weighed and their
> costs — ⛔ build them. Where a cell says "if" about another DL, read it with that DL's A.

DL1–DL10 and DL12 are the author's (§0 above); DL11 is the MIXED one (its classification half belongs to W4's owners). Each answer is
recorded VERBATIM in `-609` (author-commit) BEFORE any code ([[feedback_governance_commits_precede_implementation]]); Task 0.3 then amends
this file's ACs to the answers (footgun #67 (e)). DL7 needs one FACT first — where the Dokploy host runs (G12) — asked with it at Task 0.2.

| DL | Question | Options (cost on every one) |
|---|---|---|
| **DL1** | Where the logger lives | ⭐ **A — a new `packages/logger` (`@twt/logger`)**, dependency `pino` EXACT `10.3.1` (Fastify 5.8.5's range `^9.14.0 \|\| ^10.1.0` resolves it), ⛔ `@twt/*` dependency (so `domain`, `queue`, `channels`, `edge`, both apps and `apps/public` import it with ⛔ cycle — [[project_contracts_domain_bundle_boundary]]). Exports: `createLogger({ service, destination?, level?, context? })`; the PROCESS logger `setProcessLogger(logger)` / `getLogger()` — shared code (every package, and the `@twt/jobs` files the API loads, G6) calls `getLogger()` AT CALL TIME, ⛔ at module load, so a line is labelled by the process it runs in (TR12); before `setProcessLogger` runs, `getLogger()` returns a logger with `service: 'unbound'` at `parseLogLevel(process.env)` (silent under `NODE_ENV=test`), and each entry point sets it FIRST; the jobs log-context ALS (`runWithLogContext`, `currentLogContext`); the censor, its key list and `CENSOR_DERIVATION_EXCEPTIONS` (DL4); the `err` serializer; `parseLogLevel`; a test helper `captureLogger()` (an in-memory destination returning parsed lines — what replaces the ~54 console spies). Two consumers exist at once ([[feedback_no_premature_package]] satisfied). *Cost:* one more workspace package — the deps-stage COPY lists of the api, jobs (and public, DL12) Dockerfiles + `pnpm-lock.yaml` (G19: keeps `pnpm install --frozen-lockfile` working; ⛔ makes an image run). **B** — inside `packages/platform-adapters`. *Cost:* that package depends on `@twt/*` packages, so `domain` cannot import it (cycle) — domain's 27 lines stay. **C** — a copy per app. *Cost:* censor lists drift; shared code still uncovered. |
| **DL2** | How the request id is bound (1.2, API) | ⭐ **A — Fastify derives it ONCE**: `requestIdHeader: false`, `genReqId(raw)` = the EXISTING sanitise-or-`randomUUID()` rule moved out of `requestContextHook` (exported, one function), `requestIdLogLabel: 'requestId'` (architecture's key name), `loggerInstance: createLogger({ service: 'api', context })`. `requestContextHook` sets `traceId = request.id` (N3). The API logger's `context` source reads `requestContextStorage.getStore()` and returns `{ requestId: traceId, pariwarId }` — so a line written through ANY logger inside the request (`getLogger()` in domain code, `app.log`, `@twt/jobs` code in the API) carries `requestId`, and the `pariwarId` the three guards set LATER on the same object (G23 (a)) appears on later lines with ⛔ extra call. Fastify's own *"incoming request"* / *"request completed"* lines carry `requestId` because `request.log` is created with it. *Cost:* every captured-log spec that reads `reqId` changes; the two exact-key-set specs change for FIVE keys (G15); the mixin must skip `requestId` when the logger's bindings already carry it (`logger.bindings()`, 3rd mixin argument — TR5). **B** — mixin only. *Cost:* Fastify's *"incoming request"* line is written BEFORE `onRequest` runs, so it carries ⛔ request id — 1.2's "every line" fails. **C** — `childLoggerFactory` reading the header. *Cost:* a second derivation (breaks N3) unless it calls the same function; ⛔ gain over A. |
| **DL3** | How a job run carries its id (1.2, jobs) | ⭐ **A — `createQueueClient` replaces `work` on the RETURNED INSTANCE** (through an exported seam `bindWorkLogContext(boss)`, so a test can apply it to a real instance) with an own-property function bound to the original (`const original = boss.work.bind(boss); boss.work = (...args) => original(...withLogContext(args))`) — ⛔ `Proxy` (G22: pg-boss's `#private` fields make every proxied method throw). All THREE overloads: the handler is always the LAST argument. Each run is `runWithLogContext({ queue: name, jobId \| jobIds, traceId? }, () => handler(jobs))` — `jobId` for one job, `jobIds` otherwise; `traceId` from a `JobEnvelope`-shaped `data.traceId` when present (contract 3's api→jobs link, ⛔ invented). The return type stays `PgBoss`. Fence (AC5): ⛔ `new PgBoss(` in `apps/**/src` / `packages/**/src` outside `packages/queue/src` (today only tests construct one). *Cost:* patching an instance method of a third-party class — a pg-boss upgrade that renames `work` or adds a fourth overload needs the wrapper changed (the queue spec pins all three). **B** — wrap at each of the 69 `boss.work(` sites. *Cost:* 69 edits, and the 70th forgets. **C** — bind only `queue`. *Cost:* two runs of one queue are indistinguishable — fails *"its own run / job id"*. |
| **DL4** | The redaction list and how it is applied (1.3) | ⭐ **A — a key-name CENSOR applied by the logger at THREE points** (G21): (1) `formatters.log` over the call object — COPY-ON-WRITE (⛔ mutate the caller's object), depth 6 + cycle bound; the keys a serializer owns (`req`, `res`, `err`, `error`) LEFT to that serializer; an error-like value (an `Error`, or own `message` + `stack`) at ANY other depth goes through the `err` serializer; `Date` / `Buffer` / a `toJSON` holder passes as is; any OTHER non-plain object (a class instance) is copied as its OWN ENUMERABLE properties — what `JSON.stringify` would write anyway — and censored (⛔ blind spot for a nested driver error or class instance); (2) the `err` / `error` serializer — a NON-Error value under `error` (the string the two field-worker specs log, G15) passes unchanged; (3) child bindings: `child` is WRAPPED on the root logger so every `child(bindings)` is censored before pino sees it (`formatters.bindings` is reset on each child — G21). MATCHING: a key is censored when its NORMALISED form (lower-case, `_` / `-` stripped) EQUALS a list entry, or equals a listed stem + a stored-form suffix (`ciphertext`, `hash`, `blindindex`) — ⛔ substring match (`text` would hit `context`, `note` would hit `noteid`). LIST (one exported `const`, each entry commented with its §2.7 tier or "credential"): Tier 1 + Tier 2 plaintext keys (mobile, phone, msisdn, email, aadhaar, dob, dateofbirth, address, bankaccount, accountnumber, ifsc, medical, conditioncodes, ehrms, ehrmsid, name, fullname, firstname, lastname, nomineename, membername …) + credentials (authorization, cookie, setcookie, otp, password, token, secret, xturnstileresponse …). Censored value `'[REDACTED]'`. KEPT and named in `-609` as what the logs carry (feeds DL11): `req.url` and `req.remoteAddress` on Fastify's request lines (specs read `req.url`; the three route `logLevel: 'warn'` pins stay the control for member-identifying URLs). The `err` serializer is OWN code (⛔ `messageWithCauses` / `stackWithCauses` — G21): a DRIVER error — pg: a SQLSTATE-shaped `code` (`/^[0-9A-Z]{5}$/`) TOGETHER with `severity` or `routine` (⛔ `code` alone: Node's `EPIPE` / `EPERM` are 5 characters too); Drizzle: `constructor.name === 'DrizzleQueryError'` or own `query` + `params` (it never sets `name` — G21); ⛔ `instanceof` across packages — logs `{ type, code, constraint, table, column, routine }` (for Drizzle, read from its `cause`) — ⛔ `message`, `detail`, `query`, `params`, `where`, `stack`; any OTHER error logs `{ type, message, stack, code? }` (G15 needs the TypeError message); `cause` recurses through the same serializer. `hooks.logMethod` supplies the message when a call carries an error and ⛔ message string — `logger.x(err)` and `logger.x({ err })` / `({ error: <Error> })` become `logger.x({ err }, err.name)` (pino would copy `err.message` into `msg` — G21); the API's own `setErrorHandler` (error-mapping) stays installed, so Fastify's `defaultErrorHandler` `error?.message` path is ⛔ reached — Task 1.5 pins that. PLUS the AC7 derivation test. *Cost:* a bounded per-line walk; a key spelled outside the list passes (AC7 narrows it); free TEXT is never seen (TR3); a class instance is logged as its own enumerable properties (prototype getters dropped — why `req` / `res` stay with their serializers). **B** — pino `redact` paths. *Cost:* exact paths + one-level `*` only: `a.b.mobile` at depth 3 passes; wildcards cost ~50% (pino docs); ⛔ touches `err` / `cause` text. **C** — A without the derivation test. *Cost:* the next Tier-1 column with a new key name passes silently. |
| **DL5** | Levels (1.4) | ⭐ **A — `LOG_LEVEL` for every server process**, read by `parseLogLevel(env)`: one of `trace \| debug \| info \| warn \| error \| fatal \| silent`; unset ⇒ `info` (architecture's production default); INVALID ⇒ the process REFUSES to start with a message naming `LOG_LEVEL` (pino would throw `unknown level` with ⛔ context). The API's choice is ONE pure exported function `resolveApiLoggerOptions({ nodeEnv, env, logStream, logLevel })`: production + `LOG_LEVEL=warn` ⇒ `warn`; test + no stream ⇒ `silent` (today's silence); test + stream ⇒ `trace` unless the TEST-ONLY `BuildServerOptions.logLevel` is given — refused outside `nodeEnv === 'test'` exactly like `logStream` (TR1). `compose.yaml`: `LOG_LEVEL: info` on `api`, `jobs` (and `public`, DL12); `apps/api/.env.example` documents it. A level change = env change + restart, ⛔ code change. The three route `logLevel: 'warn'` pins stay. *Cost:* a typo in `LOG_LEVEL` stops the service at deploy (seen at once, ⛔ mid-run). **B** — invalid ⇒ `info` + one `warn` line. *Cost:* a typo silently runs at the wrong level. |
| **DL6** | The console ban (1.1) — scope and enforcement | ⭐ **A — ESLint `no-console: 'error'` via a SERVER preset**: `@twt/eslint-config-twt` exports `serverConfig` (base + `no-console`); `apps/api`, `apps/jobs` and their runtime `dependencies` closure switch to it — at `29d4fa50`: `bank-parsers`, `channels`, `contracts`, `domain`, `edge`, `events`, `i18n`, `niyamavali-engine` (via `validity-service`), `platform-adapters`, `queue`, `tokens`, `ui` (both imported as VALUES — `memorial-public-text.ts`, `note-template.ts`), `validity-service`, + `logger` (and `apps/public`, DL12); `measured-validation` is a devDependency only (⛔ in). Task 3.1 RE-DERIVES the closure at the new tip and records it. Carve-outs by file role, cwd-relative: tests (`**/*.test.ts`, `**/*.spec.ts`, `**/tests/**`, `**/test-utils/**`), operator scripts (`**/scripts/**` — `domain`, `contracts`, `bank-parsers`, `i18n` have them), `**/drizzle.config.ts`, and the SEVEN jobs CLI files BY PATH (G6 — `audit/mirror.ts` and `contribution-projection-backfill.ts` are ⛔ named `*-cli`, so a `*-cli.ts` glob misses them). Every deployed call moves to the logger; `console` passed as a VALUE (G7) and the string sinks `boot.ts` wires to `console.*` move too; the default `onAlarm` / `onError` / queue `onError` log through `getLogger()`. `DRIZZLE_LOG_QUERIES` (G8): REFUSED when `NODE_ENV === 'production'`; otherwise a Drizzle logger writing query TEXT only, ⛔ params, through `getLogger()`. The `pino` import ban is a FENCE TEST in the API unit suite (⛔ `from 'pino'` outside `packages/logger/src`), ⛔ an ESLint rule (G23 (d): it would force re-declaring the `pg` ban — the parked-3.3a problem). *Cost:* 284 deployed call lines (G6) + ~54 console spies / stubs rewritten — the largest mechanical part. **B** — a fence test instead of lint. *Cost:* duplicates ESLint; per-package lint already runs in CI. **C** — apps only, packages later. *Cost:* domain's 27 lines stay raw in a deployed path — 1.1 unmet. |
| **DL7** | The sink (1.5) — FIRST the fact: where does the Dokploy host run (a Google Compute Engine VM, or elsewhere)? | ⭐ **A if the host is (or will be) a GCE VM — Cloud Logging via Google's Ops Agent, AUTHORED, ⛔ applied** (G20 (2)): (i) every line carries `severity` (`formatters.level` → `{ level: <number>, severity: 'INFO' \| 'WARNING' \| 'ERROR' \| … }`; the numeric `level` kept) and `logClass` (DL8) bound at `createLogger`; (ii) `infra/dokploy/ops-agent.yaml` (new): a `files` receiver on `/var/lib/docker/containers/*/*-json.log`, `parse_json` + a nested parse of Docker's `log` field, `modify_fields` lifting `jsonPayload.severity` into the entry's severity and `jsonPayload.logClass` into a label; `compose.yaml` keeps Docker's default `json-file` driver with `max-size` / `max-file` rotation on `api` / `jobs` (`docker logs` and the Dokploy view keep working); KEYLESS — the VM's attached service account with `roles/logging.logWriter`; (iii) `infra/gcp/logging.tf`: one user-defined bucket per class with `location = var.region` (`asia-south1` — data residency; `_Default` is global) and `retention_days` (DL8), one project sink per class filtering on the label, PLUS a catch-all sink for every other line the agent ships (the receiver tails EVERY container — Traefik, admin, Dokploy's own — and crash lines without `logClass`) into a regional `other` bucket, and an exclusion keeping the agent's whole log out of `_Default` (global) — so ⛔ line from the host lands outside `asia-south1`; where Docker's json-file metadata allows, scope the class sinks to the `api` / `jobs` (/ `public`) containers (Task 6.1); all in the project that hosts Dokploy (a variable); `terraform init -backend=false`, `terraform fmt -check`, `terraform validate` (the CLI is installed here); (iv) `docs/runbooks/` gains the apply + verify steps. *Cost:* needs a GCE host; the host is ⛔ in Terraform and the deploy has never run — go-live waits on BigDev provisioning it (already true under `-608` item 2: *"Go-live then waits on the production environment existing"*); an agent config lives outside compose. **B** — Docker's `gcplogs` driver. *Cost:* each line lands as a STRING in `jsonPayload.message` at `DEFAULT` severity (G20 (1)) — `severity` and field-based routing are lost, only container labels route; off GCE it needs a long-lived service-account key on the daemon, against ADR-0011 / `wif.tf`'s keyless posture ⇒ ⛔ without a separate decision on that posture. **C** — `json-file` with size rotation as "the sink". *Cost:* retention by SIZE, ⛔ per class in days; ⛔ §5.6's choice — needs an architecture change and leaves Row 62 (c) uncheckable. **D** (⭐ if the host's location is NOT decided yet) — build 1.1–1.4 and the `severity` / `logClass` fields here; move (ii)–(iv) to a provisioning row decided once the host exists. *Cost:* narrows `-605` item 1 for this story (BigDev's own author-commit, so BigDev may); go-live still waits on 1.5 under (g). |
| **DL8** | Retention per log class (1.5) | ⭐ **A — one class per server process: `api`, `jobs` (+ `public`, DL12), 30 days each.** Inside Row 62 (c)'s 90-day limit for *"a member id with a module id"* (the only log number on record; DL8 applies it to every class); Cloud Logging's `_Default` period (G20 (3)); long enough for an incident reported within a month. Recorded in `-609` as an operational setting; BigDev adds the rows to the out-of-repo retention matrix (§2.12 — BigDev's artefact; ⛔ a repo write). *Cost:* an incident first reported after 30 days cannot be read from logs. **B** — 90 days each. *Cost:* three times the stored volume of pseudonymous ids; sits exactly on Row 62 (c)'s limit with ⛔ margin. **C** — api 30 / jobs 90. *Cost:* jobs lines carry member ids too (delivery, claims) — the longer class holds the same kind of data longer with ⛔ stated reason. |
| **DL9** | Which deferred items this story closes | ⭐ **A — CLOSE D5** (the `err` serializer, DL4) **and the notification "logging strategy" item** (DL6 moves `delivery.ts` / `push-invalidation.ts`), each with a dated *"Closed by Story 14.7a"* line ([[feedback_closure_language_precision]]); **PARTLY**: W12 — log half only (Task 4.5; the API response keeps its text, N2 — W12 stays OPEN for the response half), W11 (6.31 round 2) — registration-lines half only if Task 5.4 asserts them, 6.27f-D1 — only if a spec pins those ids; **POINTERS only** (dated, ⛔ closed): KC-2 / Row 62 (c) (fires at APPLY), "Live feeds for the unwired detection signals" (its create-story trigger FIRED — say so; ⛔ owner on record), "actorId/traceId propagation onto child envelopes unasserted", the suspicion-notice `console.error` vs `alarm()` item, D2-1.11a, D-14 / CR-D2-1.12 (G19); a NEW item for G16 (incl. ADR-0048) and one for the Dockerfile deps-stage gaps (G19). *Cost:* several items stay half-open. **B** — also change W12's response text. *Cost:* a member-visible API change in a logging story (N2). |
| **DL10** | Where the new names live | ⭐ **A** — log keys: `requestId` (architecture), `pariwarId` (architecture's shape `{level, time, msg, requestId, pariwarId, ...context}`; a tenant id, ⛔ PII; from the API logger's `context` source, DL2 — ⛔ a call at each of the three setting sites), `traceId` (job envelope link), `queue`, `jobId` / `jobIds`, `logClass`, `service`, `severity`; component prefixes such as `[jobs:x]` become a bound `component` field via `logger.child({ component })` and the message keeps no prefix. *Cost:* searches for `[jobs:` stop matching (⛔ consumer exists — nothing is deployed). **B** — keep the bracket prefixes in `msg`. *Cost:* two ways to find a component. |
| **DL11** (MIXED) | How 14.7-CR1-W4 is handled now that a log sink is PROPOSED. ⚠ ADR-0048 register row (d) (ratified) already reads *"every observability vendor RECEIVES data ⇒ clause (iii) applies"* — whether Google's own log store, on the platform that already holds every member record, is such a "vendor" is exactly W4's open classification | ⭐ **A — treat W4's re-trigger as FIRED by DL7**: the dev agent WRITES a Trustee Panel note from the routing template (plain question, e.g. *"Our server logs — internal record numbers, the web address asked for and the visitor's internet address, kept 30 days in Google's log store in India, on the same Google account that already holds members' records — does that count as an outside company receiving members' data, needing the lawyer?"*; THE ONE FACT: Google already holds every member record for TWT); BigDev sends it (⛔ the dev agent); the BUILD and the AUTHORING go ahead; the APPLY — and so Row 72 (g) MET — waits on the ruling. *Cost:* one more Panel question on the go-live path; counsel may be asked. **B** — `-609` records W4's re-trigger as READ as ⛔ fired FOR THE BUILD AND THE APPLY (a reading, ⛔ a classification — it says nothing about whether the store "receives personal data"); W4 stays OPEN for its owners. *Cost:* the apply proceeds while the one question that decides whether rule (iii) — and ADR-0048 row (d)'s *"clause (iii) applies"* — binds it is open, and the Panel was told the logs need no lawyer *"at any point"* (the read-with line narrowing that was added after they ruled — `-609` dated correction); in practice the record leans on the author's side of a counsel + Panel item. **C** — say nothing. *Cost:* the apply happens with an open classification on record that nobody asked about. |
| **DL12** | `apps/public` (G18) | ⭐ **A — in scope as a server process**: its server sets `setProcessLogger(createLogger({ service: 'public' }))` at start-up (a module every SSR route loads, e.g. `src/lib/db.server.ts`, or Astro `src/middleware.ts` — Task 5.5 verifies which runs before the first domain call), its 1 console line moves, `serverConfig` lint, `LOG_LEVEL` in compose, log class `public` (DL8), `packages/logger` in its Dockerfile COPY list. *Cost:* a third service in the sink and runbook; an Astro entry point the API / jobs patterns do not cover. **B** — out of scope: domain lines in `apps/public` log through the `'unbound'` fallback; a deferred item records it. *Cost:* reads 1.1's *"EVERY server process"* as only the two it names; public lines carry no class and no retention. |

## Panel question

**One — the 14.7-CR1-W4 note (DL11 A, `-609` item 13).** Task 0.5 WRITES it from the template; BigDev sends it (⛔ the dev agent). The
build and the authoring go ahead; the APPLY of the sink (and so Row 72 (g) MET) waits on its ruling. Every other DL is the author's (§0).
The host is on the existing cloud platform (`-609` item 1), so §0's "another company" stop did ⛔ fire.

## Acceptance Criteria

> Amended to BigDev's recorded answers (`-609`: every DL ⭐ A; the host a GCE VM in `asia-south1`) at Task 0.3, before any code
> (footgun #67 (e)).

1. **AC1 — One logger, one per process.** `packages/logger` (`@twt/logger`) exists with `pino` as an EXACT direct dependency at the
   version Fastify resolves, ⛔ `@twt/*` dependency; `apps/api` builds Fastify with `loggerInstance: createLogger({ service: 'api', … })`;
   `apps/jobs` `boot.ts` creates `createLogger({ service: 'jobs' })` once; each entry point (api `index.ts`, jobs `boot.ts`, public per
   DL12) creates its logger and calls `setProcessLogger` as its FIRST act — before `deps.ts` / boot lines log — and the API passes that
   SAME instance as `loggerInstance`; when `buildServer` is given a `logStream` (tests) it sets the process logger to the test logger and
   the spec restores the previous one after; shared code calls `getLogger()` at call time — a spec shows a domain function imported
   BEFORE `setProcessLogger` still writes with the process's `service` after it. A FENCE TEST in the API unit suite fails on
   `from 'pino'` outside `packages/logger/src` (planted positive control). The api, jobs (and public) Dockerfiles' deps-stage COPY lists
   include `packages/logger`; `pnpm install --frozen-lockfile` passes. ⛔ claim an image runs (G19).
   ⚠ Pointer 2026-12-18 (code review round 2, CR2-P49): the jobs entry now creates its logger through `bootJobsLogger` (`apps/jobs/src/logger.ts`), which calls `parseLogLevel` and `createLogger` — `boot.ts` itself does ⛔ (a source pin forbids both calls there). The AC's intent (the logger is set first; an invalid `LOG_LEVEL` refuses to start) is met through the helper; the literal text is kept.
2. **AC2 — Structured JSON (1.1).** A line from each process, captured, parses as JSON and carries `level` (number), `severity`, `time`,
   `msg`, `service`, `logClass`. Fastify's `trustProxy`, `bodyLimit` and the test-only `logStream` refusal are unchanged.
3. **AC3 — ⛔ raw console in a deployed path (1.1).** `no-console: 'error'` is active for the server preset packages (DL6); `pnpm lint`
   is green. Run at the PR tip and pasted in the Debug Log with the commit: (a) the header's CALL-lines command over `apps/api/src`,
   `apps/jobs/src`, `apps/public/src` (DL12) and every server-preset package's `src` returns ONLY the carve-out files, each named;
   (b) the header's VALUE command over the same paths returns ONLY carve-out files (today: the two `log: console` CLI lines); (c) a
   planted `console.log` in a non-test server file fails lint (shown, then reverted). ⛔ `git grep -E` for either (header).
4. **AC4 — Request id bound by the logger (1.2, API).** One spec, captured stream, a request WITH `x-request-id: abc-123` and one WITHOUT,
   through an EXISTING route (`buildServer` calls `ready()` — ⛔ test routes, G23 (b)): EVERY line written while serving each request —
   Fastify's *"incoming request"* and *"request completed"*, a handler's `request.log` line, a line from a domain function that logs via
   `getLogger()` (Task 2.5 migrates one on that route's path first), and the *"unhandled error"* line of a forced 500 (the
   `fieldWorkerNextVisitsRead` override pattern in `field-worker-visits.spec.ts`, G15) — carries `requestId` equal to the response's
   `x-request-id` header, EXACTLY ONCE in the RAW line text (TR5). The incoming header is sanitised exactly as before (a value with a
   control character and a 200-char value: same result as `sanitizeTraceId` today) and `request.requestContext.traceId === request.id`
   (N3). On a member-session route, a line written AFTER the guard carries `pariwarId` and one written before it does ⛔ (DL10). The five
   hand-passed `traceId` arguments (G4) are removed. A line written OUTSIDE any request carries ⛔ `requestId` (control).
5. **AC5 — Job id bound by the logger (1.2, jobs).** The patch is an exported seam `bindWorkLogContext(boss)` that `createQueueClient`
   calls on the instance it constructs. A `packages/queue` unit spec over a STUBBED instance (⛔ `DATABASE_URL`-gated — a skipped leg
   exits 0, G23 (e)) drives the patched `work` through ALL THREE overloads and shows a line logged inside the handler
   carries `queue` and `jobId` (`jobIds` for a batch of 2) and `traceId` when the job data carries one; a line logged after the handler
   returns carries none of them (control); a SECOND leg applies `bindWorkLogContext` to a REAL, unstarted `new PgBoss({ … })`
   and shows `work` stays callable through `#manager` and the other methods are the originals — run once against a `Proxy`
   implementation (mutant) to show it goes RED on `#private` (G22), then restored. A fence test fails on `new PgBoss(` in `apps/**/src` or `packages/**/src` outside
   `packages/queue/src` (planted positive control + a stale-allowlist leg, the `receipt-valid-through-fence.test.ts` pattern).
   `packages/queue`'s false ALS comment (G10) is corrected to what the code does.
6. **AC6 — Censoring (1.3).** A unit spec over `@twt/logger` with `captureLogger()` plants, for EVERY key in the list, a unique sentinel
   at depth 1, at depth 4, inside an array element, inside a class instance, in a CHILD BINDING (`logger.child({ <key>: … })` on the
   root AND on a child of a child), inside `err.cause`, and in a REAL `new DrizzleQueryError(query, params, pgError)` imported from
   `drizzle-orm` (its `message` / `params`, and the pg error's `detail` / `parameters` on its `cause` — ⛔ a hand-built look-alike) — and
   asserts ⛔ sentinel appears in the written bytes, AND
   that a non-listed key's sentinel DOES appear (positive control — footgun #73 (b)). It also shows: the caller's object is UNCHANGED after
   the call (copy-on-write); `logger.error(err)` AND `logger.error({ err })` with no message write `err.name`, ⛔ `err.message`, for that
   Drizzle error; a non-driver `TypeError` keeps its `message`; a string under `error` passes unchanged. An API integration leg does the same through a real route with `logStream` (a mobile number
   in a request body that the handler logs as an object), and shows the *"incoming request"* line still carries `req.url` and
   `req.remoteAddress` (the serializers saw the real request — G21), so the censor is proven on the server's actual logger instance.
7. **AC7 — The list cannot silently fall behind (1.3).** A test finds EVERY `piiColumn(` call in any layout — the column name can sit on
   a later line (`nominee_determinations.ts`, `member_medical_disclosures.ts` ×2 put it after `)(`; `member_moderation_actions.ts` ×3 spread
   the whole call over lines), so parse with the TypeScript AST, ⛔ a line regex — and every `text('…_blind_index' | '…_hash')`
   column, derives each column's stem (`name_ciphertext` → `name`, `mobile_blind_index` → `mobile`; a bare `blind_index` → an explicit
   exception entry naming its table's subject), and FAILS naming the column when the stem is neither matched by the censor (DL4's
   matching rule — ⛔ substring) NOR listed in `CENSOR_DERIVATION_EXCEPTIONS`, each entry `{ column, kind, reason }`:
   - `kind: 'non-pii'` — the integrity / payload hashes (`audit_hash`, `prev_audit_hash`, `integrity_hash`, `member_state_hash`,
     `validity_payload_hash`, `params_hash`, `request_payload_hash`, `tone_signoff_content_hash`, `tone_review_content_hash` …);
   - `kind: 'stored-form-only'` — generic stems the censor must ⛔ catch as BARE keys because they collide with ordinary log keys
     (`code_hash` → `code` would hide the SQLSTATE `code` Task 4.4 relies on; `value` / `text` / `body` / `note` / `response` …). They
     ARE personal data where Tier 1, so the test ASSERTS each is censored in its stored form (`codeHash`, `valueCiphertext`).
   `aadhaar_masked_id` (tier 3) is covered by an explicit censor entry. Proven RED by deleting one censor entry AND one exception entry
   (shown in the Debug Log, then restored — [[feedback_say_proven_red_only_for_legs_actually_mutated]]).
8. **AC8 — Levels by configuration (1.4).** `parseLogLevel`: unset ⇒ `info`; each valid level ⇒ itself; `LOG_LEVEL=verbose` ⇒ throws
   naming `LOG_LEVEL`. `resolveApiLoggerOptions` (DL5) unit-tested: production + `LOG_LEVEL=warn` ⇒ `warn`; production + invalid ⇒ throws;
   test + no stream ⇒ `silent`; test + stream ⇒ `trace`; test + stream + `logLevel: 'warn'` ⇒ `warn`; `logLevel` outside test ⇒ refused.
   An integration leg builds with `logStream` + `logLevel: 'warn'` and shows an `info` line absent and a `warn` line present. Jobs `boot.ts`
   calls `parseLogLevel` before creating its logger. `compose.yaml` sets `LOG_LEVEL: info` on `api`, `jobs` (and `public`);
   `apps/api/.env.example` documents it.
   ⚠ Pointer 2026-12-18 (code review round 2, CR2-P49): `boot.ts` no longer calls `parseLogLevel` itself — `bootJobsLogger` does, and writes the refusal as a `jobs` fatal line; the API's is `bootApiLogger` (`resolveApiLoggerOptions` once). The literal text is kept.
9. **AC9 — Sink authored (1.5; DL7 A).** `infra/gcp/logging.tf` (+ variables, outputs, README section) defines one
   bucket per class with `location = var.region` and `retention_days` per DL8, the routing sinks and the `_Default` exclusion;
   `terraform init -backend=false`, `terraform fmt -check` and `terraform validate` pass (output pasted); `.terraform-plan-expectations.md`
   lists the new resources; `infra/dokploy/ops-agent.yaml` carries the receiver / parsers / `modify_fields` cited from Google's docs at
   Task 6.1; `compose.yaml` gives `api` and `jobs` `json-file` rotation; `docs/runbooks/` has the host-agent install, the apply and the
   verify steps, including how BigDev records `-608`'s two production lines (*"by request id / job name"*, ⛔ content) and the retention.
   ⛔ `terraform apply`, ⛔ deploy, ⛔ agent install by the dev agent (N6); the APPLY also waits on the W4 ruling (`-609` item 13).
10. **AC10 — Nothing else moved.** `x-request-id` echo, error envelopes' `traceId`, audit rows' trace id and every status code are
    unchanged (the existing request-context and error-mapping specs pass unedited, except the key changes DL1 / DL2 / DL7 / DL10 force —
    each edited assertion listed in the Debug Log with its reason; the two exact-key-set specs list the FIVE added / renamed keys, G15);
    the three route `logLevel: 'warn'` pins are unchanged and a spec still shows ⛔ `info` request line for one of them; every pre-existing
    `logStream` spec passes with its assertions kept or renamed, ⛔ weakened ([[feedback_gate_scope_semantic_coverage]]). Console spies and
    stubs in tests are replaced by `captureLogger()` assertions of the SAME fact. `pnpm typecheck` is green across every package that
    types a `FastifyInstance` / `FastifyBaseLogger` (TR15).
11. **AC11 — Records.** Governance FIRST: `-609` (author-commit, BigDev's DL answers verbatim, the host-location fact included) —
    DONE, committed ALONE (`25e23f8b`) before any code; the W4 Panel note WRITTEN from the template in its own commit, ⛔ sent (Task 0.5).
    Then, at
    completion: Row 72 `notes` — a dated line *"(g): 14.7a BUILT (1.1–1.4) and 1.5 AUTHORED; (g) stays OPEN until BigDev records the
    production lines + retention (`-608` item 2) and the W4 ruling (`-609` item 13)"* (N5; ⛔ MET); Row 62 — a dated pointer on (c)
    (retention authored at DL8's value, checked at apply); `deferred-work.md` — DL9's closures, partial closures and pointers (dated lines,
    ⛔ deletions) + new items for G16 (the §4.13 mis-citation in ADR-0050, ADR-0048, `-603` item 5, 14.7-CR1-W6) and G19 (deps-stage COPY
    gaps); architecture §5.6 — a dated pointer (log contract built; sink authored ⛔ applied; the Dokploy host's location as recorded in
    `-609` item 1); epics.md Story 14.7 — a dated pointer (the 14.7 precedent); `docs/adr/` index — a dated note on the `observability-stack-split`
    slot (log contract built); the sprint row + one ledger line. ⛔ Ratified file edited (N1).
12. **AC12 — Gates.** At the PR tip: `pnpm lint`, `pnpm typecheck`, `pnpm test` (unit + the API integration suites touched), `pnpm
    microcopy:check`, `pnpm pii:check`, `pnpm dlt-typed-variables:check` green; `ci.yml` green on the PR tip. Output pasted, ⛔ summarised.

## Tasks / Subtasks

- [x] **Task 0 — Preflight and governance (AC11)** — DONE 2026-12-18, before any code.
  - [x] 0.1 `git fetch origin`; confirm the pin `29d4fa50` is an ancestor of `origin/main`; re-run the header's count commands and G12's
        greps at the new tip; `git branch -a` / `git worktree list` / `ListAgents` for any peer claiming 14.7a, `-609`, `packages/logger`,
        `infra/gcp/logging.tf` or a W4 note. Re-read the newest decision id on every ref (`-609` = next free AT THE COMMIT).
  - [x] 0.2 Ask BigDev FIRST the fact DL7 needs (where the Dokploy host runs), then DL1–DL12 (AskUserQuestion; ⭐ first, each with its
        cost; DL11 framed as the mixed question it is). ⚠ If DL7's answer is a sink run by another company: stop and re-run §0 (rule (iii)).
        → DONE: every DL ⭐ A; host a GCE VM in `asia-south1` (BigDev asked first whether Oracle Cloud works — answered in `-609`'s
        Context); §0's stop did ⛔ fire. `origin/main` unmoved at `29d4fa50`, so the counts and greps stand as written.
  - [x] 0.3 Amend this file's ACs / Tasks / Dev Notes to the recorded answers (grep the OLD meaning after any change — footgun #71 (a)).
  - [x] 0.4 Write `-609` (AUTHOR-COMMIT, Story 14.7a DL1–DL12, answers verbatim; the host-location fact; what the logs carry (DL4's kept
        `req.url` / `remoteAddress`); retention under Row 62 (c); DL11's answer AS an answer to the handling, ⛔ a ruling on W4's
        classification); commit it ALONE (`decision(14.7a): …`). If the decision-log write is refused, ask once
        ([[project_decision_log_writes_user_inserted]]). → DONE: `-609`, `25e23f8b` (additive 35 / 0).
  - [x] 0.5 Write the W4 note (DL11 A) from `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` (§0 first, plain
        question, THE ONE FACT, options with costs, evidence LAST; English, like the 14.7 notes — it is a note to the trustees, ⛔ member
        copy); commit it alone; ⛔ send, ⛔ "shown to Panel" until BigDev says it went out ([[feedback_shown_to_panel_means_sent]]).
        → DONE: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-18-14-7a-log-store-w4.md`, WRITTEN, ⛔ sent, committed
        alone `4aa5743f` (A no lawyer — suggested / B lawyer first / C switch on, lawyer within 60 days); E4 commands run, as expected.
- [x] **Task 1 — `@twt/logger` (AC1, AC2, AC6, AC8)**
  - [x] 1.1 Scaffold `packages/logger` like `packages/queue` (package.json, tsconfig, eslint.config.js via `serverConfig`, vitest config);
        `pino` exact.
  - [x] 1.2 `createLogger({ service, destination?, level?, context? })`: pino with `base` `{ service, logClass }`, `formatters.level`
        (number + `severity`), `formatters.log` (censor) + a WRAPPED `child` (bindings censored — G21), `serializers.err` / `serializers.error` (DL4),
        `hooks.logMethod` (Error-without-message rewrite), `mixin` reading `context()` / the jobs log context (TR5 — ⛔ duplicate keys).
  - [x] 1.3 `setProcessLogger` / `getLogger` (+ the `'unbound'` fallback); `runWithLogContext` / `currentLogContext` (ALS, `run` — TR6);
        `parseLogLevel`; `captureLogger()`.
  - [x] 1.4 The censor (copy-on-write, depth / cycle bound, serializer-owned keys skipped, error-like values to the `err` serializer,
        class instances as own enumerable properties), the key list and
        `CENSOR_DERIVATION_EXCEPTIONS` (one exported `const` each, every entry commented); the `err` serializer (driver detection by shape —
        SQLSTATE + `severity` / `routine`; Drizzle by `constructor.name` or own `query` + `params` — ⛔ `instanceof`; ⛔ pino-std-serializers
        helpers; non-Error values unchanged).
  - [x] 1.5 Unit specs: AC6 (all planted positions + controls), AC8 (`parseLogLevel`), serializer, mixin, `getLogger` late binding; a
        spec that the API's error-mapping `setErrorHandler` is installed (so Fastify's `defaultErrorHandler` message path is ⛔ reached).
- [x] **Task 2 — API (AC1, AC4, AC8, AC10)**
  - [x] 2.1 Export the sanitise-or-uuid derivation from `middleware/request-context`; `resolveApiLoggerOptions` (DL5); `buildServer`:
        `loggerInstance`, `genReqId`, `requestIdHeader: false`, `requestIdLogLabel: 'requestId'`, the test-only `logLevel` option refused
        outside test like `logStream`; `index.ts` creates `createLogger({ service: 'api', context })` and calls `setProcessLogger` FIRST,
        then passes the same instance as `loggerInstance`; `buildServer` with a `logStream` sets the process logger to the test logger (AC1).
  - [x] 2.2 `requestContextHook`: `traceId = request.id`; the API logger's `context` source reads `requestContextStorage.getStore()` →
        `{ requestId, pariwarId }` (DL2 / DL10 — ⛔ edits at the three `pariwarId` sites). Remove the five hand-passed `traceId`s.
  - [x] 2.3 Typecheck FIRST after 2.1 (TR15) — before migrating call sites.
  - [x] 2.4 Move the 60 deployed console lines (G6) onto `request.log` / `app.log` / `getLogger()`; `pool-identity.ts`'s sink and the audit
        fallbacks included; `audit/audit-sink.ts`'s dead `consoleAuthAuditSink` migrated or deleted (say which).
  - [x] 2.5 Migrate one domain function on an existing route's path to `getLogger()` for AC4's domain leg; write AC4; update the two
        exact-key-set specs and every `reqId` reader (list them).
- [x] **Task 3 — Lint and fences (AC1, AC3)**
  - [x] 3.1 Derive the server-preset package set from the runtime `dependencies` closure of `apps/api` + `apps/jobs` (+ `apps/public`)
        at the tip and record it (DL6's list is the value at `29d4fa50`).
  - [x] 3.2 `serverConfig` in `@twt/eslint-config-twt` (`no-console: 'error'`; carve-outs cwd-relative incl. `**/scripts/**`,
        `**/drizzle.config.ts` and the seven CLI files BY PATH); extend `index.test.js` for the new preset; switch each server package's
        `eslint.config.js`. Leave the "TODO Story 1.10" line (⛔ this rule) and the `pg` rule untouched (G23 (d)).
  - [x] 3.3 The `pino`-import fence and the `new PgBoss(` fence in `apps/api/tests/unit/` (planted positive controls).
  - [x] 3.4 AC3 (a)(b)(c) evidence with the header's `-P` commands.
- [x] **Task 4 — Packages + censor derivation (AC3, AC7, DL9)**
  - [x] 4.1 AC7 derivation test + `CENSOR_DERIVATION_EXCEPTIONS` (prove RED both ways).
  - [x] 4.2 `packages/domain` console lines (27 in 18 files) → `getLogger()` (including `delivery.ts`, `push-invalidation.ts`, the
        `PoolIdentityLogSink` default); `queue` `onError` default; `channels`; `edge`.
  - [x] 4.3 `DRIZZLE_LOG_QUERIES` (G8): refused in production; text-only Drizzle logger otherwise; a spec for each.
  - [x] 4.4 D5: prove with a forced 23505 through a field-worker route (captured stream) that ⛔ blind index / ⛔ `DETAIL` / ⛔ params reach
        the line, and that `code` does (positive control).
  - [x] 4.5 W12 (log half): trace whether a 4xx `BadRequestError` message is logged at all; if yes, log its code ⛔ message; spec.
- [x] **Task 5 — Jobs and public (AC1, AC5, AC8)**
  - [x] 5.1 `bindWorkLogContext(boss)` + `createQueueClient` calling it: patch `work` on the instance (⛔ `Proxy`), all three overloads;
        the stubbed spec and the real-instance `#private` leg (AC5); correct the ALS comment.
  - [x] 5.2 `boot.ts`: `parseLogLevel`, one `createLogger({ service: 'jobs' })`, `setProcessLogger` first, children with `{ component }`;
        the 187 boot-reachable lines + the 7 barrel-only lines + the string sinks (`log` / `alarm` / `onError`) + `logError` onto the
        logger. In the 16 barrel-loaded files (G6) use `getLogger()` or an injected logger — ⛔ a module-level `createLogger` (TR12); the
        shepherd hook's console default included. CLI files keep console (carve-out) — ⛔ `log: console` passed into a deployed module.
  - [x] 5.3 Replace the 39 jobs console spies (+ the `field-worker-code-sms-live.test.ts` stub) with `captureLogger()` assertions of the
        same fact; W11's registration lines if asserted (DL9).
  - [x] 5.4 Domain console spies (3) likewise.
  - [x] 5.5 DL12 A: `apps/public` — verify which module runs before the first domain call in the Astro server build, set the process
        logger there with `service: 'public'`, move its 1 console line, `serverConfig` lint, Dockerfile COPY line.
- [x] **Task 6 — Sink authored (AC9)**
  - [x] 6.1 RE-READ (docs, ⛔ memory) the G20 sources for the chosen mechanism; cite them in the Debug Log (TR9). For DL7 A: the Ops
        Agent config that parses Docker's json-file lines into `jsonPayload` with `severity` lifted, and the agent's service-account role.
  - [x] 6.2 `compose.yaml` (`LOG_LEVEL`, `json-file` rotation); `infra/dokploy/ops-agent.yaml`; `infra/gcp/logging.tf` + variables /
        outputs / README / `.terraform-plan-expectations.md`; `terraform init -backend=false` / `fmt -check` / `validate`.
  - [x] 6.3 Runbook: install the agent, apply, then verify — one API line by request id and one jobs line by job name seen in each
        class's bucket, severity shown correctly, retention read back; the exact dated line BigDev writes into Row 72 `notes` (⛔ written
        by the dev agent).
- [x] **Task 7 — Records and gates (AC11, AC12)**
  - [x] 7.1 Row 72 / Row 62 / deferred-work / architecture §5.6 / epics.md / adr-index dated lines (AC11); sprint row
        `ready-for-dev → in-progress → review`; one ledger line (safe prepend — [[project_sprint_status_safe_prepend]]).
  - [x] 7.2 AC12 gates; File List; Change Log.
        ⚠ Corrected 2026-12-18 (code review CR1-P37): PARTLY done — the local gates ran, but AC12's *"`ci.yml` green on the PR tip"* is NOT met (no PR yet; one domain test is red against the unmigrated local dev DB). The tick stays; the `ci.yml` leg stays OPEN until the PR tip runs.

### Review Findings

> Code review ROUND 1, CHUNK 1 of 4, 2026-12-18 (`bmad-code-review 14.7a`; branch `main...HEAD` = `29d4fa50..060e0b0c`, 212 files, +4756/-801, ~10,500 diff lines, chunked by BigDev's choice). **Chunk 1 = `packages/logger` + `packages/queue` + `pnpm-lock.yaml` (20 files + lockfile, ~1,690 diff lines).** Chunks 2 (`apps/api` + `domain` / `edge` / `channels` wiring), 3 (`apps/jobs`, `apps/public`, the server ESLint preset and the `console` / `pino` / `new PgBoss(` fences) and 4 (`infra/gcp`, `infra/dokploy`, compose, runbook, records) are NOT YET REVIEWED. Blind Hunter + Edge Case Hunter + Acceptance Auditor in parallel, all read-only (raw: Blind 27, Edge 16, Auditor 4 + notes). Every finding re-checked against the code at `060e0b0c` and the story's DL / TR text before rating; reachability traced by grep (no deployed call site logs `{ req }` / `{ res }`, calls `setBindings`, passes a reserved key, uses a `%` format argument or `err.message` as the message string; every `boss.work` that sets `batchSize` sets 1). **0 decision-needed (§0 gate applied: every item is the author's — an implementation choice with no change to what a person sees or is owed), 8 patch, 3 defer (14.7a-CR1-W1..W3), 19 dismissed.** Checklist (AI-6-5): family 6 (projection / PII) — one REAL GAP, carried by P1; family 10 (closure honesty) — REAL GAP, carried by P6 + P7; family 2 / 3 covered by construction (Auditor); 9 covered (rationale comments present; no re-examination trigger on the `toJSON` pass-through — Info); 1, 4, 5, 7, 8, 11, 12, 13 untouched by this chunk. Mutant claims M1–M5, the stale-context guard and the two AC7 list deletions are supported by the tests (judged from the test code; ⛔ re-run by the reviewers).

- [x] [Review][Patch] **P1 (medium) — `req` / `res` skip the censor on a logger that has no `req` / `res` serializer.** `censorLogObject` leaves `SERIALIZER_OWNED_KEYS` (`req`, `res`, `err`, `error`) to "the serializer that runs next", but `createLogger` registers serializers for `err` and `error` ONLY; `req` / `res` serializers exist only on Fastify's request child. So `getLogger().warn({ req: { body: { mobile }, headers: { authorization } } })` in jobs / public / domain writes both raw (DL4's own sentence: *"leave `req` / `res` to their serializers"* — true only where one exists). ⛔ Reachable today (grep: no call site); latent, and no AC6 leg plants a sentinel under `req` / `res`. Fix: leave `req` / `res` alone only when the value is NOT a plain object (a Fastify `Request` / `Reply` is a class instance), censor it like any other key otherwise; add a leg planting a sentinel under `req` and `res` on `captureLogger`. [`packages/logger/src/censor.ts:116`] — sources blind + edge + auditor
- [x] [Review][Patch] **P2 (medium) — the logging path can throw or run away (the package's own invariant is "a log call must never throw", `process-logger.ts`).** (a) `formatters.log`, `serializeError` and the context mixin have no guard: a throwing own getter (`Object.defineProperty(o, 'x', { enumerable: true, get() { throw … } })`), a revoked Proxy, a throwing `message` / `stack` accessor, or an API context reader that throws makes `logger.error(…)` throw inside a `catch` — masking the original error. (b) `censorValue` deletes each object from `seen` on exit (ancestors only), so a shared-reference graph (a DAG, or a logged `socket` / `pool` / `client`) is walked once per path — roughly branching^6 nodes, with no node budget. Fix: wrap `censorLogObject` (and `censorBindings`), `serializeError` and the mixin in try / catch with a fail-closed fallback (`{ censorFailed: true }` / `{}`), and add a per-call node budget returning `[Truncated]`; a leg for each (throwing getter; a 20-wide diamond to depth 6 finishes in bounded time). [`packages/logger/src/censor.ts:64-102`, `packages/logger/src/create-logger.ts:33-55`] — sources blind + edge
- [x] [Review][Patch] **P3 (medium) — the default pg-boss `onError` no longer records what failed.** The old line wrote `code` and `err.message`; the new one writes `{ component, code: code ?? 'NO_CODE' }, 'pg-boss error'` and drops the error — most pg-boss errors (pool / connection) carry no `code`, so they log as `NO_CODE` with no type, message or stack. DL6 says the default `onError` logs through `getLogger()`, not that it drops the error; `{ err }` goes through the safe serializer (a driver error logs only its SQLSTATE fields). No test covers this default sink. Fix: log `{ component: 'queue', err }` (keep `code`); add a leg that emits an `error` on a real, unstarted client and asserts the captured line carries `err.type` + `err.message`, and for a pg-shaped error ⛔ the message. [`packages/queue/src/index.ts:700`] — sources blind + auditor
- [x] [Review][Patch] **P4 (low) — `setBindings` bypasses the child-bindings censor.** Only `child` is wrapped (G21); pino's `setBindings(newBindings)` writes `asChindings(…)` directly, so `log.setBindings({ mobile })` prefixes every later line uncensored. ⛔ Reachable today (grep: no caller). Fix: wrap `setBindings` the same way (`censorBindings`), with a leg beside the child-binding legs. [`packages/logger/src/create-logger.ts:100-104`] — source edge
- [x] [Review][Patch] **P5 (low) — a caller key (or a job / request context key) named like a line's own field writes it twice.** pino writes `level`, `severity`, `time` and the base bindings first and appends the merge-object keys, so `log.info({ severity: 'DEBUG' })`, `{ level }`, `{ time }`, `{ service }` or `{ logClass: 'public' }` produces a duplicate JSON key; under last-wins parsing (the Ops Agent's `parse_json`) a caller key can hide an ERROR or route a line to another class's bucket. The mixin dedupes only against `logger.bindings()` (covers `service` / `logClass`, ⛔ `level` / `severity` / `time`). ⛔ Reachable today (grep: no call site). Fix: `censorLogObject` renames a reserved key (`level`, `severity`, `time`, `service`, `logClass`) to `data_<key>`, the mixin skips them; one leg each. [`packages/logger/src/create-logger.ts:84-90`] — source edge
- [x] [Review][Patch] **P6 (low) — AC5's "Proxy mutant ⇒ 4 RED (`#private`)" is mis-attributed (closure honesty, family 10).** Every `bindWorkLogContext(boss)` leg ignores the RETURN value and uses the original `boss`; a Proxy-returning mutant leaves `boss` unpatched, so the legs go RED for "not patched", ⛔ for `#private`. The standalone "the mutant this design rules out" test shows only that `new Proxy(boss, {})` throws on a pg-boss private field — it exercises pg-boss, ⛔ the repo's code. Also the test header says "DATABASE_URL-gated" and no leg is gated. Fix: use the returned value in every leg (`const bound = bindWorkLogContext(boss)`), so a Proxy mutant fails ON `#private`; correct the header; amend the Debug Log line (*"AC5: a `Proxy` implementation … ⇒ 4 RED (`#private`)"*) by a dated line saying what actually went RED before the change. [`packages/queue/tests/bind-work-log-context.test.ts:45`, `:67`, `:86`] — sources auditor + blind
- [x] [Review][Patch] **P7 (low) — the AC6 "inside `err.cause`" leg cannot fail for the censor.** For every key except `name` the sentinel is an own property on an `Error` (`Object.assign(new Error('inner'), { [key]: … })`), and `serializeError` writes only `type`, `message`, `stack`, `code`, `cause` — so the sentinel is absent with the censor deleted. Fix: plant it on a plain-object cause for every key (keep the `Error` variant as the serializer's leg). [`packages/logger/tests/censor.test.ts:62`] — sources auditor + blind
- [x] [Review][Patch] **P8 (low) — `runWithLogContext`'s merge lets an explicit `undefined` erase an outer value.** `{ ...outer, ...context }` copies keys whose value is `undefined`, and `jobLogContext` always emits `jobId` / `traceId` keys; a nested run loses the outer `traceId` (the mixin then skips the undefined). ⛔ Reachable today (the only caller is the `work` wrapper; no nesting). Fix: skip `undefined` entries when merging; one leg. [`packages/logger/src/log-context.ts:14`] — sources blind + edge
> **P1–P8 APPLIED 2026-12-18 (uncommitted on the branch; chunk 1 only).** P1 `censorLogObject` leaves `req` / `res` only when the value is a class instance; P2 `censorLogObject` / `errSerializer` / the mixin fail closed (`{ censorFailed: true }` / no context) and `censorValue` / `serializeError` share a per-call node budget (`MAX_NODES` 5000); P3 the default `onError` logs `{ component, code, err }` (the `CreateQueueClientOptions.onError` comment corrected — it said "`code` + `message` only"); P4 `setBindings` wrapped like `child`; P5 a reserved key (`level`, `severity`, `time`, `service`, `logClass`) is renamed `data_<key>` by `formatters.log` — pino merges the mixin's result into the call object first, so a context key is renamed by the same line (a first draft also skipped them in the mixin; its leg stayed green with the skip deleted, so the redundant skip was removed); P6 every queue leg uses the RETURNED instance and the header no longer claims a DATABASE_URL gate; P7 a plain-object cause is planted for every key (line count 10 → 11); P8 `runWithLogContext` skips `undefined`. **Proven RED by mutation (each fix broken, the new leg fails; restored, 153 / 153 and 9 / 9 green):** P1 (`!isPlainRequestLike` → `true`), P2 fail-closed (rethrow in `censorLogObject` + `errSerializer` ⇒ 2 RED; mixin unguarded ⇒ 1 RED), P2 budget (decrement removed ⇒ 16 000 leaf reads vs the 10 000 bound — the first diamond (5 levels) was ⛔ a test: its leaf sat past `MAX_DEPTH` and was never read, found by this mutant, rebuilt at 3 levels with a reachability control), P3 (`err` dropped ⇒ 2 RED), P4 (setBindings unwrapped), P5 (rename removed ⇒ 3 RED), P6 (a `Proxy`-returning `bindWorkLogContext` ⇒ the REAL-instance leg RED on the private-member TypeError; the stub legs stay green by construction — a plain object has no `#private`), P8 (undefined-skip removed). ⛔ Isolated by a mutant: P7 — the plain-object cause is planted inside the same per-key test as the other positions, so a mutant that deletes the censor fails the test through every position at once; ⛔ shown that this one position alone goes RED. By construction it now reaches `serializeError` → `censorValue` (a plain object is not error-like), which the `Error` variant never did. Gates run at the tip of this edit: `@twt/logger` 153 / 153, `@twt/queue` bind-work-log-context 9 / 9, `tsc --noEmit` + `eslint .` clean on both packages, `apps/api` `tests/unit` 122 files / 1532 pass / 1 skipped. ⛔ Run: the DB-backed integration specs (AC4's exact-key-set legs, no database here), `apps/jobs`, the full `ci:local`. Environment note: the worktree had no `pino` installed; `pnpm install --frozen-lockfile --offline --ignore-scripts` was run in it (node_modules only — no tracked file moved).
- [x] [Review][Defer] **14.7a-CR1-W1 — a batch run drops the per-job `traceId`s and writes every id on every line.** `jobLogContext` binds `traceId` only for a run of ONE job; a batch of 2+ writes `jobIds` only (DL3: *"`jobId` for one job, `jobIds` otherwise"* — as built). ⛔ Reachable today: every `boss.work` that sets `batchSize` sets 1. [`packages/queue/src/index.ts:732`] — deferred; re-trigger: the first queue with `batchSize` > 1 (then `traceIds`, de-duplicated and capped, and a cap on `jobIds`).
- [x] [Review][Defer] **14.7a-CR1-W2 — `AggregateError.errors` is not serialized.** A pg-pool connect failure on a dual-stack `localhost` is an `AggregateError` with an empty message and the causes in `errors`; the line carries the type and the aggregate's own `code` only. DL4 names `cause` recursion, ⛔ `errors`. [`packages/logger/src/censor.ts:203`] — deferred; re-trigger: the first incident whose line says `AggregateError` and no cause.
- [x] [Review][Defer] **14.7a-CR1-W3 — the AC7 derivation scans `piiColumn(…)('x')` and `text('…_hash' | '…_blind_index')` only.** A plain `text('…_ciphertext')` outside `piiColumn`, a `varchar` / `bytea` hash column or a table outside `packages/domain/src` is invisible to it (one exists today, `member_identities.mobile_ciphertext`, and its stem `mobile` is covered by luck); the positive control is a hard-coded lower bound (`>= 96`, `>= 30`). AC7 as written does not ask for more. [`packages/logger/tests/censor-derivation.test.ts`] — deferred; re-trigger: the next stored-form column created outside `piiColumn`.

**Dismissed (19, merged across the three layers — each a design the story ANSWERED, a recorded item, or ⛔ reachable):** the key list is exact-match, so unlisted spellings (`memberMobile`, `mobileNo`, `x-auth-token`, dotted / spaced keys) pass, and `name` / `address` / `token` / `location` are censored at the bare key (DL4 A, *"a key spelled outside the list passes (AC7 narrows it)"*, listed in the answer); `toJSON` holders, `Buffer`s and typed arrays pass as they are (DL4 A, named in the answer); free text is never seen — a format argument, a message string, a generic error's `message` / `stack` (DL4 A / TR3; G15 needs the message; no call site passes a `%` argument or `err.message`); `msg` = the error's type, so a plain `Error` reads `Error` (DL4 A); `jobId` vs `jobIds` by batch size (DL3 A); `LOG_LEVEL` case-sensitive and `silent` accepted anywhere (DL5 A — invalid refuses to start; `silent` is in the answered list); the stale request context on a root / unbound logger (recorded: 14.7a-D3); a Drizzle error with a non-pg cause (its `code` string is kept; the message is the D5 point); `bindWorkLogContext` not idempotent (the only caller is `createQueueClient`); duplicate module copies of `@twt/logger` (one workspace copy; `main` is `./src/index.ts`); `bindings()` parsed per line (performance, no incident); `child(undefined)` (pino throws the same); `logClass` an unvalidated string (the `unbound` catch-all is deliberate); the fallback-logger test reads `NODE_ENV` (suite sets it); `passWithNoTests` in the script against `false` in the config (the repo's package convention — `packages/queue` carries the same script; positive controls exist); `tsconfig` includes tests / `dist` unused (convention); `captureLogger` and the exception list exported from the entry point (DL1 A names the helper); the lockfile importers that gain `@twt/logger` (all server packages — api, jobs, public, domain, edge, channels, queue). **Observed, not a finding:** `err.name` in AC6's text vs the constructor name written (better than the AC — `DrizzleQueryError`; the AC text is not amended); `time` / `msg` field names vs what the Ops Agent lifts (`infra/dokploy/ops-agent.yaml` — chunk 4's to read).

> **ROUND 1, CHUNK 2 of 4 — `apps/api` + `packages/domain` / `edge` / `channels` (2026-12-18; `main...HEAD`, 74 files, +931/-343, 2,991 diff lines, the story's header / Docker / `package.json` / ESLint-config files left to chunks 3–4; the chunk-1 patches P1–P8 are in the working tree, uncommitted).** Blind 24 / Edge 16 / Auditor 8 raw, three layers in parallel, read-only (the Auditor also ran the header's `-P` count commands at the tip and two throwaway Fastify probes — scratchpad, ⛔ in the repo). **Verified clean by the Auditor:** both COUNT commands return ZERO deployed `console.*` calls or values over `apps/api/src`, `domain`, `channels`, `edge`, `queue`, `logger` and the eight other server-preset packages (baseline at `29d4fa50`: api 60 lines in 33 files, domain 27 in 18, queue / channels / edge 1 each — G6 holds); `requestId` exactly once on the incoming / handler / completed lines and no `traceId` passed to any log call; the censor on the server's real logger at depth 1 and 2 with `req.url` / `req.remoteAddress` kept; DL5 / TR1 outcomes of `resolveApiLoggerOptions`; no interpolation of member input or ids into a message string (TR3); a sample of rewritten console-spy tests asserts the same fact with a positive control. **0 decision-needed (§0 gate applied — all engineering), 11 patch (P9–P19), 3 defer (14.7a-CR1-W4..W6), 17 dismissed.** Checklist: family 6 — one REAL GAP (P9: the censor has no API-level leg, and chunk-1 P1 just changed the `req` / `res` interplay it would guard); family 10 — REAL GAP (P9 + P17: AC6 / AC8 / Task 1.5 / 2.1 ticked `[x]` with no leg and no disclosure; count statements that do not match their commands); family 9 — covered with rationale comments, ⛔ re-examination triggers (P18); family 3 covered-by-test in-request, the API-level stale-context control is not mutation-proven (P17; recorded as 14.7a-D3); family 8 covered by construction (only the failure-reporting side channel of `audit-log-sink` / `kms-audit-hook` / `tone-review` / `channels/audit` changed; the audit writes and event pairs are untouched); 1, 2, 4, 5, 7, 11, 12, 13 untouched.

- [x] [Review][Patch] **P9 (medium) — AC6's API-level leg and AC8's API legs do not exist, though Task 1.5 / 2.1 and AC6 / AC8 are ticked `[x]`.** `git grep` for `REDACTED` and `remoteAddress` under `apps/api` returns nothing; no test imports `apps/api/src/logger.ts`, so `resolveApiLoggerOptions` has none of its cases, the new `logLevel` refusal (TR1) has no test (only `logStream`'s is pinned), no leg shows `logStream` + `logLevel: 'warn'` ⇒ info absent / warn present, and `deriveRequestId` has no direct test. Without them nothing guards the `formatters.log` / `req` / `res` serializer interplay on the server's real instance — exactly what chunk-1 P1 changed. The Auditor's probe shows the behaviour is correct today: missing proof, ⛔ a defect. Fix: `apps/api/tests/unit/api-logger.test.ts` — `resolveApiLoggerOptions` (production + `LOG_LEVEL=warn`; test, no stream ⇒ silent; test + stream ⇒ trace; + `logLevel`; `logLevel` / `logStream` outside test refused; invalid `LOG_LEVEL` naming it), `deriveRequestId` (absent / empty / over-long / control chars / non-ASCII / a number), and a real-Fastify leg with the SERVER's logger and Fastify options (`buildServer`'s `loggerInstance` / `genReqId` / `requestIdHeader: false` / `requestIdLogLabel`) — a route logging a mobile at depth 1 and 2 ⇒ `[REDACTED]`, the "incoming request" line keeps `req.url` + `req.remoteAddress`, `requestId` once on every line, a PLAIN `{ req: { body: { mobile } } }` censored (the chunk-1 P1 control), and `buildServer` rejects `logLevel` outside test next to the `logStream` leg in `correction-chase-error-mapping.test.ts`. [`apps/api/src/logger.ts`, `apps/api/tests/unit/`] — sources auditor + edge
- [x] [Review][Patch] **P10 (medium) — the test process-logger swap is not LIFO-safe.** `buildServer` captures `previous` and restores it on close; two apps alive at once (the `apps.push(app)` pattern of `field-worker-visits.spec.ts`) close in build order, so `restore` writes an already-closed app's logger back and, after the last close, the process logger is a dead app's `trace`-level logger writing into an orphan `Writable` — later `getLogger()` lines from domain code go there, nothing in that worker is silent, and an `h.logs()` PII sweep can pass for the wrong reason while two apps are open. Fix: a module-level list of live test loggers plus the pre-swap base; on close remove this app's logger and set the process logger to the newest remaining one, else the base; one leg with two apps closed in build order. (The throw-after-swap case is 14.7a-CR1-W6.) [`apps/api/src/server.ts:140-175`] — sources blind + edge
- [x] [Review][Patch] **P11 (medium) — an invalid `LOG_LEVEL` writes the one boot-refusal line as `service: 'unbound'`.** `main()` calls `parseLogLevel(process.env)` before `setProcessLogger`, so on a throw the `catch` at the bottom logs through the fallback logger: `logClass: 'unbound'` misses the `api` bucket the sink routes on (`jsonPayload.logClass`) and lands in the catch-all, and the line that explains why the API will not start is not where an operator looks. `main()` also bypasses `resolveApiLoggerOptions` (DL5: *"the API's choice is ONE pure exported function"*), so `NODE_ENV=test` + a bad `LOG_LEVEL` throws where the documented rule says it is ignored. Fix: `main()` calls `resolveApiLoggerOptions({ nodeEnv, env })` inside a try; on a throw it first sets an `api` logger at `info` as the process logger, then rethrows; one leg. [`apps/api/src/index.ts:25`, `:82`] — sources edge + blind
- [x] [Review][Patch] **P12 (low) — the turnstile default `onError` drops the error message.** `{ component, code }` only: a transport failure (timeout, DNS, TLS) has no `code`, so every one logs `NO_CODE` — the §5.8a "observable edge metrics" signal is gone. The hook's own contract says it never receives the token or secret and the message is our own transport text; same shape as chunk-1 P3. Fix: add `message: err.message`; a leg in `turnstile-verifier.test.ts` (a failing `fetch` ⇒ the default hook's line carries the message and not the token). [`packages/edge/src/turnstile.ts:135`] — sources blind + edge + auditor
- [x] [Review][Patch] **P13 (low) — the error response's `request_id` can be `'unknown'` while the log line carries a real id.** `errorMappingHandler` reads `request.requestContext?.traceId ?? 'unknown'`; the log call no longer passes `traceId` (it is the logger's), so when the context hook did not run (a 404 before it, a failing hook) the client sees `unknown` and no id to quote. Fix: `?? request.id` (Fastify's own, the value the logger bound); the not-found handler likewise. [`apps/api/src/middleware/error-mapping/index.ts:158`, `apps/api/src/server.ts` not-found handler] — source edge
- [x] [Review][Patch] **P14 (low) — a silent test logger does not silence a route pinned `logLevel: 'warn'`.** Reproduced by the Auditor: with the `silent` API logger and no stream, Fastify's per-route child at `warn` overrides the parent and writes JSON to real stdout (member-home, module-shelf, peer-request pinned routes), where the old `logger: false` was silent (DL5 / TR1: *"today's silence"*; TR7). Lines are censored — noise, ⛔ a leak. Fix: `resolveApiLoggerOptions` returns a discarding destination with `level: 'silent'` for test + no stream; a leg. [`apps/api/src/logger.ts:56`] — source auditor
- [x] [Review][Patch] **P15 (low) — `createDb`'s query logger can be bypassed or leaks the pool on refusal.** (a) `CreateDbOptions.logger: true` goes straight to Drizzle's default console logger, which prints bound parameters (ciphertext, blind indexes) — the thing G8 closes; (b) the production test is `NODE_ENV === 'production'`, while `config.ts` lowercases — `Production` passes it; (c) the refusal throws AFTER `new pg.Pool(…)` and `pool.on('error')`. Fix: map `logger: true` to the same text-only logger, compare lower-cased, resolve the logger before the pool; legs for each. [`packages/domain/src/db.ts:75-112`] — source edge
- [x] [Review][Patch] **P16 (low) — a caller's context can overwrite the log line's `component` / `action`.** `{ component: 'banner-audience', ...context }` (banners, surveys, news-blog audience; `marketplace/shelf`) and `{ component: 'alarm', action, ...ids }` (`questionnaire-versions/read`) spread the caller's object last, so a context key named `component` / `action` mislabels the line (the reserved line fields are renamed by chunk-1 P5; these two are not reserved). Fix: spread first, then `component` / `action`. [`packages/domain/src/banners/audience.ts:48`, `surveys/audience.ts:66`, `news-blog/audience.ts:69`, `marketplace/shelf.ts:105`, `questionnaire-versions/read.ts:55`] — sources edge + blind
- [x] [Review][Patch] **P17 (low) — comments and records that overstate (family 10).** (a) `deriveRequestId`'s comment says a repeated `x-request-id` *"arrives as an array — ignored"*; Node joins duplicates of a non-listed header into ONE string (`"a, b"`) and that string is used. Say so. (b) the AC4 "previous request's context on a later request's line" block in `field-worker-visits.spec.ts` reads as proof the stale-context guard works; the Debug Log itself records that mutant MC (guard removed) SURVIVES this API leg — the unit leg `logger.test.ts` carries it. Say so in the test. (c) Debug Log: *"At 29d4fa50 the same CALL command gave api 58 (G6's 60 counted index.ts's two…)"* — the command at the pin gives 60 in 33 files, and `index.ts`'s two lines are inside the 60 (G6 was right); the AC3 "pasted" output is a summary taken at `9fa19c9c`, ⛔ the tip; *"api 9 files"* of console spies replaced — the diff shows 6 replaced or removed and 3 kept as console-silence guards. Dated correcting lines, text kept. [`apps/api/src/middleware/request-context/index.ts:45`, `apps/api/tests/integration/field-worker-visits.spec.ts`, the story's Debug Log] — sources auditor + blind + edge
- [x] [Review][Patch] **P18 (low) — two deliberate censor bypasses have no re-examination trigger and nothing pins production silence (family 9).** `devCode` (`step-up-delivery.ts`) and `devResetToken` (`admin-auth.handlers.ts`) are named outside the censor list on purpose; each reaches a log only when `revealForDev` / `nodeEnv !== 'production'`. Production silence holds by construction (`deps.ts` `isProd`; `infra/dokploy/compose.yaml` sets `NODE_ENV: production` on both services) but no test fails if a branch is flipped. Fix: a unit leg — `createLogStepUpDelivery({ revealForDev: false })` writes no `devCode` (control: `true` writes it); a re-examination trigger in each comment (*"re-examine when a non-production environment is deployed on the logged host"* — see 14.7a-CR1-W4). [`apps/api/src/modules/auth/shared/step-up-delivery.ts:132`, `apps/api/src/modules/auth/admin/admin-auth.handlers.ts:205`] — sources auditor + blind + edge
- [x] [Review][Patch] **P19 (low) — test hygiene leftovers.** `packages/domain/tests/db.test.ts` restores `DRIZZLE_LOG_QUERIES` after the `expect` (a failing assertion leaks the variable into later tests — use `finally`); `ground-inspection-questionnaire.spec.ts` and `questionnaire-versions/write.spec.ts` keep a `try { … } finally { /* comment only */ }` where the `quiet` spy was removed — drop the empty wrapper. [`packages/domain/tests/db.test.ts:75`, `packages/domain/tests/integration/claim/ground-inspection-questionnaire.spec.ts`, `packages/domain/tests/integration/questionnaire-versions/write.spec.ts`] — sources blind + edge
> **P9–P19 APPLIED 2026-12-18 (uncommitted on the branch; chunk 2).** P9 NEW `apps/api/tests/unit/api-logger.test.ts` (18 legs: `resolveApiLoggerOptions` incl. the `logLevel` refusal, `deriveRequestId`, a real Fastify built from `fastifyLoggerOptions` — the SAME function `buildServer` now spreads, so test and server cannot drift — with the censor at depth 1 / 3, `req.url` + `remoteAddress` kept, `requestId` once per line, a plain `{ req }` censored, `buildServer` refusing `logLevel`); P10 `installTestProcessLogger` (live list + base; the swap moved out of `server.ts`); P11 `bootApiLogger` (`resolveApiLoggerOptions` once; an invalid `LOG_LEVEL` is refused by an `api` logger at `info`, ⛔ `unbound`); P12 turnstile default hook logs `message`; P13 `?? request.id` in the error handler and the 404 handler; P14 a discarding destination for test + no stream; P15 `logger: true` = the text-only logger, the production refusal lower-cased and BEFORE the pool; P16 spread order; P17 `deriveRequestId` comment, the visits-spec comment, two dated Debug Log corrections; P18 the step-up stub's production silence pinned + a re-examination trigger on both bypasses; P19 `finally` for the env var, the two empty `try` / `finally` wrappers removed. **Proven RED by mutation (fix broken, the leg fails; restored, green):** P9 (`requestIdLogLabel: 'reqId'` ⇒ 2 RED; the chunk-1 P1 mutant ⇒ the plain-`req` leg RED on the SERVER's own logger), P10 (the old `previous` restore), P11 (no fallback logger), P12 (message dropped), P13 (`'unknown'`), P14 (no destination), P15 (a — `logger: true` passed through, b — case-sensitive test, c — pool before logger: 3 RED), P18 (`devCode` always written). ⛔ Mutated: P16 (spread order — no leg: the five default sinks are closures, ⛔ exported), P17 (comments / records), P19 (hygiene; the two unwrapped integration specs are DB-backed and ⛔ run here — a syntactic unwrap only). Gates at this tip: `apps/api` `tests/unit` 123 files / 1550 pass / 1 skipped, `tsc` + `eslint` clean; `@twt/logger` 153 / 153; `@twt/edge` 13 / 13 (+ `tsc`, `eslint`); `@twt/domain` non-integration 255 files / 4821 pass / 1 skipped (+ `eslint`). ⛔ Run: the DB-backed integration specs (`apps/api/tests/integration`, `packages/domain/tests/integration`), `apps/jobs`, the full `ci:local`.
- [x] [Review][Defer] **14.7a-CR1-W4 — the dev OTP (`devCode`) and the admin password-reset token (`devResetToken`) are written as ordinary `info` lines in ANY non-production `NODE_ENV`, and `NODE_ENV` unset means `development`.** With the Cloud Logging sink they become a 30-day durable record; before, they went to the container's stdout. Today only production is deployed (`compose.yaml` sets `NODE_ENV: production` on both services) and the stub is pre-existing, so nothing leaks now. [`apps/api/src/config.ts:321`, `apps/api/src/deps.ts:328`] — deferred; re-trigger: the first deployed non-production environment on the logged host, or any compose without `NODE_ENV` (then gate on an explicit dev flag, ⛔ ¬ production).
- [x] [Review][Defer] **14.7a-CR1-W5 — a client-chosen `x-request-id` is trusted as the correlation id and the audit `traceId`.** Printable ASCII ≤128 is kept as sent: a caller can reuse another request's id, two ids sharing a 128-character prefix collide, a whitespace-only value is kept, and a repeated header arrives joined. AC4 says *"sanitised as before"* — the rule is unchanged by this story. [`apps/api/src/middleware/request-context/index.ts` `sanitizeTraceId`] — deferred; re-trigger: an audit-trace integrity requirement (then a server-generated id plus the client's as `clientRequestId`).
- [x] [Review][Defer] **14.7a-CR1-W6 — `buildServer` leaves the process logger swapped when it throws after the swap.** `onClose` never fires for a half-built app, so a failed `buildServer` in a test leaves its logger (and stream) as the process logger. Test-only; the failing test already fails. [`apps/api/src/server.ts:140-175`] — deferred; re-trigger: a suite that builds a server expecting it to throw and then logs.

**Dismissed (17):** `reason: outcome.reason` (`notifications/delivery.ts`) bypassing the `err` serializer — the censor routes an error-like value at ANY non-owned key through `serializeError` (`censor.ts`), so an `Error` under `reason` is serialized safely; the stale request context on the process / `app.log` logger — recorded as 14.7a-D3 (the guard needs a bound `requestId`); a second `pariwarId` key — the merge object wins over the mixin and is written once (chunk-1 leg); reserved keys in a spread context — chunk-1 P5; `LOG_LEVEL=silent` / `trace` accepted in production (DL5 A's answered list; `silent` hides audit-failure lines by choice — recorded cost); `index.ts` ignoring `NODE_ENV=test` (`main()` never runs under test — folded into P11's single resolver call); the `cycle-freeze` leg's `P0001` (the SAME leg then retries the request with the trigger gone and expects success, so a different failing cause fails the retry); the dropped per-member `debug` line (level semantics); `reqId` → `requestId`, dropped `[api]` prefixes and `traceId` fields (DL2 / DL10); `getLogger()` before `setProcessLogger` (DL1 A's `unbound` fallback); `consoleAuthAuditSink` deleted (`git grep`: no importer); the `as unknown as LogDestination` / `as FastifyBaseLogger` casts; the `console*`-named hooks now writing through the logger; the nested `context` of `consoleToneReviewAuditSink` (the censor walks nested keys); `@twt/logger` in `edge` / `channels` / `domain` (DL1 A names them); `requestContextHook` reading `request.id` (only `buildServer` builds it); the `number-role` console capture kept as a silence guard (its sweep also reads `h.logs()`). **Carried to chunk 3:** fence 1 (`from 'pino'`) misses `pino-*` packages, `createRequire` and `Fastify({ logger: true })`; fence 2 (`new PgBoss(`) misses an aliased import.

> **ROUND 1, CHUNK 3 of 4 — `apps/jobs`, `apps/public`, the SERVER ESLint preset (`packages/eslint-config-twt` + the per-package `eslint.config.js`), `apps/*/package.json`, and the fence tests (2026-12-18; `main...HEAD` at `4cde1bbc`, 98 files, +905/-450, 4,055 diff lines — over the 3,000-line threshold; kept as ONE chunk because the jobs source and its rewritten tests are read together).** Blind 31 / Edge 14 / Auditor 8 raw; three layers in parallel, read-only (the Auditor re-ran the header's `-P` COUNT commands at the tip and linted planted files; the Edge hunter ran ESLint with `serverConfig` over every preset package). **Verified clean:** the CALL command over `apps/jobs/src` + `apps/public/src` returns ONLY the seven CLI carve-out files (19 lines: `audit/cli.ts` 3, `audit/integrity-cli.ts` 2, `audit/mirror.ts` 1, `contribution-projection-backfill.ts` 6, `field-worker-login-index-backfill-cli.ts` 2, `field-worker-number-overlap-report-cli.ts` 3, `sms-otp-preflight-cli.ts` 2) and `apps/public/src` returns zero; the VALUE command returns exactly the two `log: console` lines; no bare `process.std*.write` / `globalThis.console` / `new Console(`; the preset closure re-derived from runtime `dependencies` of api, jobs and public = bank-parsers, channels, contracts, domain, edge, events, i18n, logger, niyamavali-engine, platform-adapters, queue, tokens, ui, validity-service — each carries `serverConfig`; admin, mobile, api-client and measured-validation (a devDependency of jobs and validity-service, imported by no `src`) keep the base; a planted `console.log` errors in `apps/jobs/src/scheduler/` and in a neighbour of the carve-outs, is silent in the seven CLI paths / `tests/` / `*.test.ts`, errors in `apps/public` for `.astro` and `.ts`; `pnpm exec eslint .` green in jobs and public; no module-level `getLogger()` / `createLogger` outside boot (TR12); no new message string interpolates `${…}` (TR3); both fences are AST-based, scan dot-directories, carry planted positive controls and a stale-allowlist leg; the `contribution-notify.ts` pin matches the file. **1 decision-needed (D1 — RESOLVED to option A, now P28; engineering scope; §0 gate applied: the answer changes no person-facing disclosure, it makes the `-610` premise TRUE; not the Panel's), 8 patch (P20–P27) + P28 from D1, 2 defer (14.7a-CR1-W7, W8), 16 dismissed.** Checklist: family 6 — REAL GAP (D1: ~84 alarm strings embed `String(err)` / `err.message` as FREE TEXT, which the censor and the `err` serializer never see); family 10 — REAL GAP (P20: six live specs assert "no secret in logs" through `console` spies that can no longer capture; P27: the "all spies replaced" / count statements and the D5 "closed in one place" wording); family 9 — partial (P23: the CLI carve-outs apply in every server package, no re-examination trigger); family 2 covered by construction (context bound per run with ALS `run`, no state touched here); family 8 covered by construction (log-only edits on `integrity-observability.ts` and the audit-failure alarms; no audit write moved); 3 untouched.

- [x] [Review][Decision] **RESOLVED 2026-12-18 -> option A (BigDev: *"A"*); applied as patch P28 below.** **D1 (medium) — the default alarm sink writes free-text error text into the structured log, past the censor and the `err` serializer.** About 84 sites in `apps/jobs/src` build an alarm string with `String(err)` / `err.message` (`matcher/matcher-worker.ts` ×5, `claim-ocr-parity.ts`, `claim-shepherd-assign.ts`, `data-export.ts`, `reports-export.ts`, `scheduler/claim-contact-ladder.ts`, `claim-correction-*.ts`, `contribution-notify-triggers.ts`, the survey / news publishers), and `boot.ts` wires no `onAlarm` (the deferred "onAlarm unwired" item), so `getLogger().warn(m)` is the production path. The call sites pre-date this story; this story makes them the structured-log path. A Drizzle write failure (statement timeout, an audit-insert error) has `message = "Failed query: <sql>\nparams: <bound values>"` (`drizzle-orm/errors.js`) — exactly the text DL4 / G21 says a log must never carry (ciphertext, blind indexes, bound parameters). `msg` is never censored (TR3), and the `err` serializer only sees an error under `err` / `error`. The story's "D5 closed in one place" is therefore true for `{ err }` calls and ⛔ for the alarm strings, and `-610` was ruled on facts put as *"no names, mobiles or Aadhaar"*. ⛔ Reachable in a log store today: the Cloud Logging sink is AUTHORED, not applied (Row 72 (g) waits on the apply), so this must be settled BEFORE the apply. Options: **A (recommended) — one central scrub in `@twt/logger`**: a message string and a non-driver error's `message` / `stack` are cut at Drizzle's `Failed query:` marker (`Failed query: [REDACTED]`), with a leg pinning the format against the INSTALLED `DrizzleQueryError` so a drizzle upgrade that changes it fails a test. *Cost:* a heuristic on one library's message format, and any OTHER free text (a `String(err)` of a non-Drizzle error that quotes a value) still passes; one place to maintain. **B — change the ~84 sites** to `errorClass(err)` / `err.name` + SQLSTATE (as the sms-delivery files already do). *Cost:* an 84-site mechanical edit with a regression risk in each alarm's wording and tests; a non-DB error's useful message is lost; the 85th site is written the old way. **C — defer and correct the wording**: record 14.7a-CR1-W9, amend the D5 "closed" lines and the Honest-gaps list, and make the apply of the sink wait on it. *Cost:* the leak path stays open in code; it depends on the apply ordering being kept. [`apps/jobs/src/**` alarm defaults; `packages/logger/src/create-logger.ts` `logMethod`] — source auditor (+ blind, edge on the shape)
- [x] [Review][Patch] **P20 (medium) — six live jobs specs still assert "no secret in logs" through `console` spies that can no longer capture anything (AC10, footgun #73 (b), family 10).** `claim-suspicion-staff-emails-live.test.ts` (340, 550), `field-worker-notice-emails-live.test.ts` (322), `memorial-takedown-approver-emails-live.test.ts` (230, 498) and `module-lead-handoff.test.ts` (931): the code under test logs through `getLogger()`, so `logs` is always empty and `expect(artifacts).not.toContain(address)` passes whatever is logged — no positive control. Fix: `captureLogs()` in each leg and assert a line WAS captured before the absence check. (Live specs are DB-gated — edited, ⛔ run here.) [`apps/jobs/tests/*-live.test.ts`, `module-lead-handoff.test.ts`] — source auditor
- [x] [Review][Patch] **P21 (medium) — an invalid `LOG_LEVEL` on the jobs boot is refused by a plain Node stack, and neither boot nor the public middleware has a test (AC1, AC8, DL12).** `boot.ts` creates the logger after ~150 static imports (the comment says "FIRST act of the module body"); on `LOG_LEVEL=DEBUG` (the parse is case-sensitive) it throws before any logger or `uncaughtException` handler exists — unstructured, no `service: 'jobs'`. Nothing pins `service: 'jobs'`, `setProcessLogger` being the first statement, or the refusal; nothing in `apps/public/tests` references `ensurePublicLogger`. Fix: `bootJobsLogger(env)` in `apps/jobs/src/logger.ts` (the api's `bootApiLogger` shape: an invalid level is refused BY a `jobs` logger at `info`), called from `boot.ts`; its unit legs; a source pin that `boot.ts` calls it before any other statement of the module body (the `module-lead-handoff.test.ts` pattern); the comment corrected; `apps/public/tests/logger-server.test.ts` (`service: 'public'`, idempotent, an invalid level throws naming `LOG_LEVEL`, `NODE_ENV=test` silent). [`apps/jobs/src/boot.ts:208`, `apps/public/src/lib/logger.server.ts`] — sources auditor + edge + blind
- [x] [Review][Patch] **P22 (medium-low) — `console` as a VALUE is not banned (AC3 (b), DL6, G7).** `no-console` reports member access only. Linted in `apps/jobs` with `serverConfig`: `{ log: console }`, `const c = console; c.log('x')`, `const { warn } = console` and `globalThis.console.log('x')` give ZERO errors (`console['log']`, `console.warn` as a value are flagged). The idiom `log: console` already exists in two CLI files and can be copied into a deployed one; AC3 (b) is one-time evidence, ⛔ a CI fence. Fix: `no-restricted-globals: ['error', 'console']` and `no-restricted-properties` for `globalThis.console` in the preset, switched off in the same carve-out blocks; `index.test.js` legs (each form errors in a deployed path, silent in a carve-out). [`packages/eslint-config-twt/index.js`] — sources edge + auditor
- [x] [Review][Patch] **P23 (low-medium) — the CLI carve-outs apply in every server package and carry no re-examination trigger (DL6, family 9).** `**/src/audit/cli.ts`, `**/src/audit/mirror.ts` and the other five by-path entries match in all 16 preset packages (`packages/domain/src/audit/` exists); `**/tests/**` / `**/scripts/**` / `**/test-utils/**` also match inside `src/`. `index.test.js` exercises them from the `apps/jobs` cwd only. `audit/mirror.ts` is a library (`console.warn`, line 150), not an entry point. Fix: the seven CLI entries move to `jobsServerConfig` (cwd-relative `src/…` — applied in `apps/jobs/eslint.config.js` only); `serverConfig` keeps the role carve-outs; a DELIBERATE doc block with the trigger (*"re-examine when a CLI file gains an importer in a deployed path"*); negative legs (`packages/domain/src/audit/cli.ts` ⇒ error; `apps/jobs/src/audit/cli.ts` ⇒ silent). [`packages/eslint-config-twt/index.js`, `apps/jobs/eslint.config.js`] — sources blind + edge + auditor
- [x] [Review][Patch] **P24 (low-medium) — fence gaps.** (a) `new PgBoss(` is matched by the identifier text, so `import { PgBoss as Boss } from 'pg-boss'; new Boss(…)`, a default import or `const C = PgBoss; new C()` escape (AC5 asks for the literal form — conforms; the alias is the cheap hole). (b) `Fastify({ logger: true })` / `logger: {…}` makes Fastify build its own pino with no censor or `severity`, and fence 1 never sees it. (c) an unguarded `statSync(full)` in `walk` throws at import on a dangling symlink and fails the whole suite. (d) no planted control for `import x = require('pino')`, `export * from 'pino'` or `.tsx`. Fix: resolve the local names bound to `PgBoss` from `'pg-boss'` imports (named, aliased, default) and flag `new <local>(`; a fence that no `Fastify(` call in `apps/*/src` carries a `logger` option other than `loggerInstance`; guard the `statSync`; the planted controls. [`apps/api/tests/unit/log-contract-fences.test.ts`] — sources blind + edge + auditor
- [x] [Review][Patch] **P25 (low) — log-object shape hazards in jobs.** (a) About 15 sites spread a result object AFTER `component` (`{ component: 'jobs', jobs: n, ...swept }`, `{ component: 'msg91-preflight', ...o }` with `o` supplied by the preflight) — a key named `component` in the spread replaces the label; spread first. (b) the MSG91 preflight's `notes: ['sms_type_unicode_for_gsm7']` is written `[REDACTED]` (`notes` is a Tier-1 censor key, `claim_ground_inspections`) — the informational observation is lost; log it as `observations`. (c) three email workers write `component: ALARM`, whose value carries the old `'[jobs] '` prefix (`'[jobs] field-worker-notice-email'`) — strip the prefix for the field. [`apps/jobs/src/boot.ts:842`, `apps/jobs/src/**` spread sites, `scheduler/field-worker-notice-emails.ts`, `memorial-takedown-approver-emails.ts`, `claim-suspicion-staff-emails.ts`] — sources blind + edge + auditor
- [x] [Review][Patch] **P26 (low) — test weakening and hygiene in the rewritten jobs specs.** `captureLogs().restore()` is not in a `finally` in `moderation-notify.test.ts` (3 tests), the `contribution-providers.test.ts` "bare origin" leg, `member-renewal-lifecycle-wrapper.test.ts` (2) and `member-renewal-fee-reader.test.ts` R17 (a failed assertion leaves the process logger replaced for the rest of the file); `moderation-notify.test.ts` no longer checks the job id is logged (the old assertion required the JSON carrying the id); `field-worker-code-sms.test.ts` "AC8 — nothing leaks" has no assertion that the capture saw a line (and four now-dead `vi.spyOn(console, 'error')` silencers); `claim-contact-ladder-live` checks only `raw[0]` for the leak. [`apps/jobs/tests/`] — sources blind + edge + auditor
- [x] [Review][Patch] **P27 (low) — closure honesty in the record (family 10).** AC10 / the Debug Log say every console spy that asserted a fact was replaced and give *"apps/jobs 39 in 17"* / *"jobs 15 + the live stub"*; the baseline at `29d4fa50` had 41 spy sites in 18 jobs test files, 30 were removed and 11 remained (the six live specs of P20 among them), and the diff touches 14 jobs test files. The Honest-gaps list omits the free-text alarm path (D1) and the CLIs running on the `unbound` process logger (W7). Dated correcting lines; D5's "closed in one place" wording qualified per D1's answer. [the story's AC10 / Debug Log / Honest gaps; `deferred-work.md` D5 line] — sources auditor
- [x] [Review][Patch] **P28 (medium) — D1 option A: one central scrub of Drizzle's failed-query text in `@twt/logger`.** A string cut at the marker `Failed query:` is written `Failed query: [REDACTED]` wherever the logger writes free text: the `msg` of a call, a string value at any depth of the call object (`censorValue`), and a non-driver error's `message` / `stack` (`serializeError`) — so `String(err)` / `err.message` in an alarm string, a `reason: String(err)` field and `new Error('x: ' + String(drizzleErr))` all lose the SQL and the bound parameters. The marker is ONE exported constant; a leg builds a REAL `DrizzleQueryError` (as `censor.test.ts` already does) and asserts its message STARTS with the marker, so a drizzle upgrade that changes the format fails a test instead of silently reopening the path. Legs: each position above ⇒ the sentinel absent, a control line without the marker written unchanged, (⛔ a leg through an `apps/jobs` default alarm sink: the sinks are inline closures, none exported — the central scrub is proven at the logger, where every sink writes). Cost accepted with the answer: a heuristic on one library's message format; any OTHER free text that quotes a value still passes. [`packages/logger/src/censor.ts`, `packages/logger/src/create-logger.ts`] — from D1 (option A)
> **P20–P28 APPLIED 2026-12-18 (uncommitted on the branch; chunk 3; D1 = option A).** P28 `scrubFreeText` + `DRIZZLE_FAILED_QUERY_MARKER` in `@twt/logger` — applied to the `msg` and every format argument (`logMethod`), a string value at any depth (`censorValue`), a string under `error`, and a non-driver error's `message` / `stack` (`serializeError`); the pin builds a REAL `DrizzleQueryError`; P22 `no-restricted-globals` + `no-restricted-properties` (`globalThis.console`) in the preset; P23 the seven CLI entries moved to `jobsServerConfig` (cwd-relative, `apps/jobs/eslint.config.js` only) with a DELIBERATE block + trigger; P21 `bootJobsLogger` (`apps/jobs/src/logger.ts`) — an invalid `LOG_LEVEL` is refused BY a `jobs` fatal line, the boot comment block moved above the "Health endpoint" comment it had split, a source pin that it is the first statement after the imports, NEW `apps/jobs/tests/boot-logger.test.ts` and `apps/public/tests/logger-server.test.ts`; P24 fence 2 resolves aliased / default / re-bound `PgBoss` through the `pg-boss` import, NEW fence 3 (no `Fastify({ logger })`), the dangling-symlink guard, six more planted controls; P25 `component` / `jobs` written AFTER the spread at 16 jobs sites, the MSG91 preflight's `notes` logged as `observations`, `component: ALARM` without the `[jobs] ` prefix; P20 six live specs on `captureLogs()` with a wiring control (`getLogger()` is the capture); P26 `captureLogs().restore()` is idempotent and an `afterEach` restores any capture a failed assertion left installed, the moderation-notify lines asserted to carry the job id, four dead console silencers deleted, the ladder leak check reads every captured line; P27 two dated Debug Log corrections and the Honest-gaps addition. **Proven RED by mutation (fix broken, the leg fails; restored, green):** P28 — the `logMethod` scrub, the `censorValue` string scrub, the `serializeError` message scrub, the string-under-`error` scrub (each ⇒ the combined position leg RED) and the marker changed (⇒ the PIN leg RED); P22 (`no-restricted-globals` removed ⇒ 3 value forms RED); P23 (a CLI entry put back in the shared list ⇒ RED); P21 (the refusing logger removed ⇒ 3 RED; `boot.ts` calling `createLogger` directly ⇒ the first-statement pin RED; the middleware's per-request call dropped ⇒ RED; the public `parseLogLevel` skipped ⇒ 2 RED); P24 (a planted aliased `PgBoss` file in `apps/jobs/src` ⇒ fence 2 RED; `logger: true` added to `apps/api/src/server.ts` ⇒ fence 3 RED; a planted dangling symlink ⇒ suite green). ⛔ Mutated: P20 (the six specs are DB-gated — edited, ⛔ run: the local dev DB at `:5432` is not migrated, `relation "marketplace_lead_handoffs" does not exist`, which also fails 24 live jobs files WITHOUT this change's involvement); P25 (spread order / `observations` / `ALARM` — no leg: the sweep-tick lines sit inside registered handlers and the preflight log is an inline closure); P26 (hygiene; the `afterEach` net cannot be observed by a passing test); P27 (records). Gates at this tip: `@twt/logger` 157 / 157, `@twt/eslint-config-twt` 29 / 29, `apps/jobs` with `DATABASE_URL` unset 72 files pass / 40 skipped (1687 tests pass, 878 skipped), `apps/public` 39 files / 830 tests, `apps/api` `tests/unit` 123 files / 1567 pass, `@twt/domain` (no DB) 261 files / 4840 pass, `@twt/queue` 10 / 3 skipped, `@twt/edge` 13; `tsc` + `eslint` clean on logger, jobs, public, api; `eslint .` clean in all 17 preset packages under the stricter rules. ⛔ Run: the DB-backed integration and live specs, the full `ci:local`.
- [x] [Review][Defer] **14.7a-CR1-W7 — the seven carved-out CLI files run on the `unbound` process logger.** `audit/integrity-cli.ts` never calls `setProcessLogger`, so its "CHAIN BROKEN" / ALERT lines (`createConsoleIntegritySink` / `createConsoleIntegrityAlerter`, `fake` mode — the default) are JSON with `service: 'unbound'`, silent under `NODE_ENV=test`, and an invalid `LOG_LEVEL` falls back to `info`; domain lines written by any CLI are `unbound` too. A log-based alert keyed on `service=jobs` misses them. [`apps/jobs/src/audit/integrity-observability.ts`] — deferred; re-trigger: the integrity CLI becomes an alerting path, or the first log-based alert is written.
- [x] [Review][Defer] **14.7a-CR1-W8 — `LOG_LEVEL` above `warn` silences every default alarm sink, the integrity ALERT and the boot `logError`.** DL5 A accepts `error` / `fatal` / `silent`; ~40 default sinks are `getLogger().warn(m)` and several comments say the alarms reach the logs ONLY until `onAlarm` names a person (the old `console.warn` always printed). An operator's choice, recorded as a cost — not a defect of the build. [`apps/jobs/src/**` default alarm sinks, `boot.ts`] — deferred; re-trigger: `onAlarm` still unwired when production first sets `LOG_LEVEL` above `warn` (then floor the alarm level, or wire the person).

**Dismissed (16):** `captureConsoleError().lines` as a getter (its callers use `logged.lines`, re-read on each access — ⛔ destructured); a bad `LOG_LEVEL` taking `apps/public` down and the comment's "per request" wording (recorded: 14.7a-D4 (b)); `NODE_ENV=test` ⇒ `silent` in `ensurePublicLogger` (the same rule as the api and the unbound fallback); `pino` externalised for `apps/public` (the repo uses `node-linker=hoisted`, `node_modules/pino` resolves from the built server); the Dockerfile COPY lists and compose `LOG_LEVEL` (chunk 4 / 14.7a-D2); `process.exit` truncating the last lines (pino's default stdout destination flushes on exit); the preset on `ui` / `i18n` / `tokens` (runtime dependencies of the apps; every preset package lints green); `@twt/measured-validation` unfenced (a devDependency only, imported by no `src`); test carve-outs missing `.tsx` / `__tests__` (none exist, lint is green); `err` passed where only a class was logged (the serializer is the policy — a driver error writes SQLSTATE fields only); the old `[jobs] …` message text changing (no log-based alert exists and the sink is not applied); the `console*`-named sinks and hooks; the AC5 import-list widening for `@twt/logger`; "one pin re-taken" (the Auditor verified the pin matches the file); `public` carrying no per-request context (DL12 installs the process logger only); `module-archive` / `claim-contact-ladder-live` `toMatchObject` (same fact, extra fields allowed); jobs code run in the API logging `component: 'jobs'` under `service: 'api'` and the flat `component: 'jobs'` (DL10).

> **ROUND 1, CHUNK 4 of 4 — `infra/gcp` (`logging.tf`, `variables.tf`, `outputs.tf`, README, plan-expectations), `infra/dokploy` (`ops-agent.yaml`, `compose.yaml`), `docs/runbooks/observability-log-sink.md`, the three app Dockerfile COPY lines, `apps/public/astro.config.mjs`, `pnpm-lock.yaml`, and the governance / record files (`.decision-log.md` `-609` / `-610` / the `-609` correction, the W4 routing note, adr-index, roster Row 72 / Row 62 lines, architecture / epics pointers, sprint-status, deferred-work) (2026-12-18; `main...HEAD` at `f4432d2e`, 939 diff lines excluding the story file).** Blind 20 / Edge 13 / Auditor 11 raw; three layers in parallel, read-only. **Re-run / verified LIVE (governance rule: a provider claim is checked, not assumed):** `terraform init -backend=false`, `fmt -check -recursive`, `validate` all pass (Terraform 1.15.6, on a COPY under the scratchpad; a plan with `app_log_retention_days = { api = 100 … }` stops at the variable validation); the plan count (3 class buckets + 1 other + 3 class sinks + 1 other sink + 1 exclusion = 9, 10 with the IAM member) matches `logging.tf`; `asia-south1` is on Google's log-bucket region list; `_Default` and `_Required` are global; a project exclusion applies to the `_Default` sink ONLY, user-defined sinks still receive the excluded entries; a sink and its bucket in one project need no writer-identity grant; the `google_logging_project_*` / `google_project_iam_member` argument names match the provider docs; the three Dockerfile COPY lines are exactly what `@twt/logger` needs — each deps stage was really installed with `pnpm install --frozen-lockfile` against its COPY list and succeeded (the other misses are the recorded 14.7a-D2; `apps/admin` depends on none of `@twt/domain` / `@twt/logger`, so its image is unaffected); `pino` resolves from the hoisted root `node_modules` (`.npmrc` `node-linker=hoisted`); the app's line shape (`level` number, `severity`, `time`, `msg`, `service`, `logClass`) matches the agent's two-stage parse; NO ratified text edited (`git diff main...HEAD` shows additions only for the decision log, architecture, epics, roster, deferred-work; `docs/adr/` untouched; the one trailing "." on the adr-index slot row is a slot-reserved row, not a ratified body); `-607`..`-610` all grep non-empty and every relative `.decision-log.md` link resolves; the dev agent wrote no `-608` evidence line. **1 decision-needed (D2 — RESOLVED to option A, now P38; a MIXED question, split below: the Panel's half is whether raw host lines are inside `-610`; the build half is how the catch-all routes), 10 patch (P29–P38), 2 defer (14.7a-CR1-W9, W10), 14 dismissed.** Checklist: family 9 — the `_Default` exclusion and the instance-id widening are deliberate, commented, covered by construction; REAL GAP on the catch-all filter (D2) and the retention ceiling (P30); family 10 — REAL GAP (P37: Task 7.2 ticked while AC12's `ci.yml` leg is unmet; the ledger says "gates green" beside a red test; two Dockerfile comments; P36: stale "waits" pointers); other families untouched.

- [x] [Review][Decision] **RESOLVED 2026-12-18 -> option A (BigDev: *"1 A"*); applied as patch P38 below — governance FIRST: an author-commit `-611` is committed ALONE before any file it governs.** **D2 (high) — the catch-all bucket is wrong two ways, and its scope is wider than the ruling `-610` was made on.** (1) **A line with a `logClass` that is not `api` / `jobs` / `public` is stored nowhere.** The three class sinks match those values only; the catch-all matches `NOT jsonPayload.logClass:*` (no `logClass` at all); the project exclusion removes every host line from `_Default`. A line carrying any OTHER `logClass` — `unbound` (`getLogger()` before `setProcessLogger`: the seven CLI files, `apps/public` under a bad `LOG_LEVEL`, a pre-boot line), a future service — fails all four filters and is lost. (Checked by reading `logging.tf` and `process-logger.ts`; three reviewers.) (2) **The receiver is `/var/lib/docker/containers/*/*-json.log` — EVERY container on the host — and every line without a `logClass` goes to the catch-all for 30 days, uncensored:** Traefik's access log (client IP + the full URL and query), Dokploy and its database, `admin`, raw Node / Astro stderr (an unhandled-rejection trace, a `pg` error whose text quotes a key value) and the VM's syslog. `@twt/logger`'s censor and the Failed-query scrub (chunk 3) apply to the lines the LOGGER writes; none of these pass through it. `-610` was ruled on *"the system's logs … record numbers, web addresses, IP addresses — no names, mobiles or Aadhaar"*; the W4 note told the Panel *"the system removes those itself before a line is written"* and never describes a catch-all. Both claims hold for TWT logger lines and are ⛔ true for raw host output. **§0 gate:** MIXED — which host output may sit in Google's store is a disclosure question (the Panel's: `-610` is read verbatim, ⛔ widened by the author — [[feedback_supersede_never_reinterpret]]); how the filters route what IS ruled is the author's. Options: **A (recommended) — build to the ruling.** The catch-all keeps ONLY lines the logger wrote under another class (`jsonPayload.logClass:* AND NOT logClass IN (the three)` — `unbound`, a future service; censored, inside `-610`); a line with NO `logClass` (Traefik, Dokploy, syslog, raw stderr, crash text) matches no sink and the exclusion keeps it out of `_Default`, so it is stored nowhere in Cloud Logging and stays in the host's local `json-file`; the runbook and records say so. *Cost:* operators lose raw crash traces, Traefik access lines and syslog in Cloud Logging (the host's `docker logs` still has them); a pre-logger crash of an app is visible on the VM only; the lines still REACH Google's ingestion before the exclusion discards them (nothing is stored, but they are not kept off the wire — an agent-side `exclude_logs` filter would, and is ⛔ built here: the filter syntax was not verified); and the catch-all can be widened later by a Panel note. **B — keep the catch-all for everything and ask the Panel.** The filter becomes `NOT logClass IN (the three)`; a new note tells the Panel the store will also hold raw host lines (Traefik IP + URL, Dokploy, syslog, stderr) 30 days, and the apply waits on that ruling. *Cost:* another note and another wait for a trustee pair; Row 72 (g) stays open longer; if the Panel says no, A is built then anyway. **C — keep everything and treat host lines as outside `-610`'s scope.** ⛔ Offered only to be refused: it reads a ratified ruling narrower than its words and ships raw URLs, IPs and stderr to a store the Panel was told held ids and IPs only. [`infra/gcp/logging.tf` sinks / exclusion; `infra/dokploy/ops-agent.yaml`; `.decision-log.md` `-610`] — sources blind + edge + auditor
- [x] [Review][Patch] **P29 (medium) — a wrong or stale `dokploy_host_instance_id` silently sends the host's lines to the GLOBAL `_Default` bucket.** The class sinks AND the exclusion all filter on `resource.labels.instance_id`; a typo, or the VM being rebuilt (a new numeric id), makes them stop matching at once — the regional buckets get nothing and the lines land in `_Default`, breaking "no line lands outside asia-south1". The variable has no validation. Fix: `^[0-9]+$` validation (null allowed), and a runbook step: re-run check 5 (nothing in `_Default`) after any VM change. [`infra/gcp/variables.tf`, `infra/gcp/logging.tf:30`, the runbook] — source edge
- [x] [Review][Patch] **P30 (low) — the 30 days `-610` ruled on is not what the validator enforces.** `variables.tf` accepts 1–90 days (Row 62 (c)'s ceiling, `-609` DL8 A) while `-610` says a change to the days *"goes back to the Panel"*; the variable description and error message do not say 31–90 needs the Panel. Fix: the description, the error message and the runbook banner state it (the validator stays — it IS Row 62 (c)'s ceiling, and `-609` DL8 A is not edited). [`infra/gcp/variables.tf`, the runbook] — sources blind + auditor
- [x] [Review][Patch] **P31 (medium) — the exclusion can take effect before the sinks, dropping lines in between (and on destroy).** The exclusion has no `depends_on` on the sinks / buckets; sinks and exclusions each take minutes to apply; the runbook has no "sinks are live" gate before the agent starts. Fix: `depends_on` the class sinks, the catch-all sink and the buckets; a runbook step *"confirm every sink shows in Logs Router before starting the agent"*. [`infra/gcp/logging.tf` exclusion, the runbook] — source edge
- [x] [Review][Patch] **P32 (medium) — the entry timestamp is the agent's read time, not the app's.** Neither `parse_json` sets `time_key` / `time_format`; the `files` receiver reads from the head, so on first install a host with existing `json-file` history (size-rotated, up to 250 MB per container, months old on a quiet one) is re-ingested STAMPED NOW and kept a fresh 30 days — a member id with a module id then outlives Row 62 (c)'s 90 days; lines replayed after an agent outage get the wrong time too. Also `msg` is never mapped to `message` (Logs Explorer's summary line). Fix: `time_key: time` + the Docker RFC3339 `time_format` on `docker_json` (checked against the agent docs before writing), `jsonPayload.message` ← `msg`; a runbook check that an entry's timestamp equals its line's own time. (Authored, ⛔ run: no agent here.) [`infra/dokploy/ops-agent.yaml`, the runbook] — sources edge + blind
- [x] [Review][Patch] **P33 (low) — `admin` has no `logging:` block, and the host-local copy is not covered by the 30 / 90 days anyone reads.** `compose.yaml` rotates api / jobs / public by SIZE (`50m` × 5); `admin` and the host's other containers keep Docker's default unlimited `json-file` (a full disk; their lines are also shipped); a quiet container keeps lines on the VM disk far past 90 days while Row 62 (c) says *"any log"* and the records speak of the Cloud buckets only. Fix: the same block on `admin`; a runbook / Row 62 (c) note naming the host-local copy and that it is ⛔ age-bounded (14.7a-CR1-W10). [`infra/dokploy/compose.yaml`, the runbook, roster Row 62 (c) dated line] — sources blind + edge + auditor
- [x] [Review][Patch] **P34 (low-medium) — runbook errors and gaps.** Check 1 curls `/api/v1/health`; the route is `/api/v1/_meta/health` (`apps/api/src/health.ts`) — the step would record a 404; check 6 ("query a planted field name") never says how to plant one in production and *"every hit"* passes with zero hits — reword to a query on the censor-key list that must return nothing or only `[REDACTED]`, and say checks 5 and 6 are RECOMMENDED and ⛔ part of `-608`'s evidence line (that wording is ratified); prerequisites miss the VM's access scopes (`cloud-platform`, or `logging.write` + `monitoring.write`) and that the agent's default metrics pipeline logs `PERMISSION_DENIED` without `roles/monitoring.metricWriter` (grant it or disable the pipeline — the operator's call); `parse_json.field` is read from the agent SOURCE, ⛔ the public docs — name a minimum agent version and run the agent's config validation before restart; rollback: a deleted bucket sits in `DELETE_REQUESTED` for 7 days and its id cannot be reused, so a destroy-then-apply inside the week fails. [`docs/runbooks/observability-log-sink.md`] — sources blind + edge + auditor
- [x] [Review][Patch] **P35 (low) — region unchecked, residency overstated, and `⛔` in operator-facing strings.** `var.region` could be `global` or any region and every log bucket silently takes it (a bucket's region cannot change; `-610` is conditional on asia-south1) — a `precondition` on the logging resources; the comments say *"no line lands outside asia-south1"* but the docs guarantee STORAGE (at rest) only — the Log Router processes in the region the entry is received; reword to "stored at rest in asia-south1"; the register's `⛔` (= "not") reads as the opposite in the Terraform `description` / `error_message`, the runbook's steps and its banner ("Do ⛔ run it until…") — plain words there (the glyph stays in the records, where its register is documented). [`infra/gcp/logging.tf`, `variables.tf`, README, the runbook] — sources blind + edge
- [x] [Review][Patch] **P36 (low) — stale "waits on the ruling" pointers after `-610`.** `architecture.md` §5.6 and `epics.md` Story 14.7 still read *"the apply waits on … the Panel's ruling"* / *"(g) stays OPEN until … the 14.7-CR1-W4 ruling"*; `-610` consequence 1 lists the runbook and infra files but not these two; the infra headers keep the old "waits" text with a "⇒ RULED" line under it. Fix: a dated pointer to `-610` on each of architecture and epics (text kept); the infra headers say RULED first. [`_bmad-output/planning-artifacts/architecture.md`, `epics.md`, `infra/gcp/logging.tf`, `infra/dokploy/ops-agent.yaml`] — sources blind + auditor
- [x] [Review][Patch] **P37 (low) — closure honesty and comments.** Task 7.2 is `[x]` while AC12's *"`ci.yml` green on the PR tip"* is not met (no PR yet; the Dev Agent Record says so, the tick overstates — "partly"); the sprint-status ledger line `2026-12-18k` reads *"gates green"* beside "1 red that fails identically at the baseline" (a dated correction, ⛔ an edit of that line, plus ONE ledger line for this review — safe prepend); the three Dockerfile comments say the COPY is *"so `--frozen-lockfile` resolves"* — verified wrong (pnpm ignores an importer whose manifest is absent and the install passes without it; the COPY is still right because it makes `@twt/logger` a workspace project at install time); `infra/gcp/.terraform` exists in the worktree though the Debug Log says it was removed (git-ignored, ⛔ in the diff). [the story Task 7.2 / Debug Log, `sprint-status.yaml`, the three `Dockerfile`s] — sources auditor + edge + blind
- [x] [Review][Patch] **P38 (high) — D2 option A: build the catch-all to what `-610` ruled on.** (1) **`-611` AUTHOR-COMMIT, committed ALONE FIRST** (`.decision-log.md` only; newest entry on every ref is `-610`, `origin/main` still `29d4fa50`): the catch-all bucket keeps ONLY lines `@twt/logger` wrote under another `logClass`; a line with NO `logClass` is stored nowhere in Cloud Logging (it stays in the host's local `json-file`); it NARROWS `-609` item 8's *"a catch-all bucket"* build and supersedes no ratified text — `-610` is read verbatim, ⛔ widened; widening the catch-all to raw host output is a new Panel note. (2) `logging.tf`: the catch-all sink filter `jsonPayload.logClass:* AND NOT jsonPayload.logClass=("api" OR "jobs" OR "public")`, built from `local.app_log_classes`; the header / bucket descriptions / README say what it holds (`unbound`, a future service) and what is NOT stored (Traefik, Dokploy, `admin`, syslog, raw stderr); `infra/dokploy/ops-agent.yaml`'s comments (a non-JSON line is NOT routed to the catch-all — it matches no sink); `.terraform-plan-expectations.md`. (3) the runbook: what is and is not in Cloud Logging, how to read a pre-logger crash (`docker logs` on the VM), a check that `twt-<env>-logs-other` holds only `logClass` lines and a non-JSON line appears in NO bucket. (4) a source pin (`apps/api/tests/unit`) that reads `logging.tf` and asserts: the catch-all filter names `logClass:*` and EXCLUDES every class of `local.app_log_classes`; every service name a `createLogger` call can carry (`api`, `jobs`, `public`, the `unbound` fallback) is either a class sink or matched by the catch-all — so a fourth class fails a test instead of being dropped. (5) roster Row 72 (g) dated line: the host's raw output is ⛔ in the sink (`-611`); an operator who wants it asks the Panel. Cost accepted with the answer: operators lose Cloud Logging copies of raw crash traces, Traefik access lines and syslog; the lines still REACH Google's ingestion before the exclusion discards them (an agent-side `exclude_logs` filter would keep them off the wire — ⛔ built: its syntax is unverified). [`.decision-log.md`, `infra/gcp/logging.tf`, `infra/dokploy/ops-agent.yaml`, the runbook, `apps/api/tests/unit/`, `docs/launch-gate-inventory/inventory-roster.md`] — from D2 (option A)
> **P29–P38 APPLIED 2026-12-18 (uncommitted on the branch; chunk 4; D2 = option A, `-611` committed ALONE first as `4e1e4286`).** P38 `logging.tf`: the catch-all sink filter is `<host> AND jsonPayload.logClass:* AND NOT jsonPayload.logClass=(<the SAME list the class sinks iterate>)` — a line under `unbound` / a future class lands in the catch-all, a line with no `logClass` matches no sink; headers, bucket descriptions, README, plan-expectations, `ops-agent.yaml`, compose comments, the runbook, architecture / epics pointers, roster Row 72 (g) and Row 62 (c) dated lines say so; NEW `apps/api/tests/unit/log-sink-routing.test.ts` (12 legs: every class, every other class, no class, the shared list, every `createLogger` service name, `depends_on`, the region precondition). P29 `dokploy_host_instance_id` validated (digits only) + runbook step 5 (re-run check 5 after a VM change). P30 the retention variables / error messages / runbook say 31–90 goes back to the Panel (the validator stays at Row 62 (c)'s 90; `-609` DL8 A untouched). P31 the exclusion `depends_on` the buckets and sinks + a runbook "every sink live before the agent" step. P32 `docker_json` takes Docker's `time` as the entry timestamp (`time_key: time`, `time_format: "%Y-%m-%dT%H:%M:%S.%L%Z"` — the page's own documented example, read this session) and `jsonPayload.message` ← `msg` (`copy_from`, documented); runbook check 3 compares the entry timestamp with the line's own `time`. P33 `admin` gets the `json-file` rotation block; the runbook and Row 62 (c) name the host-local copy (size-rotated only, 14.7a-CR1-W10). P34 the runbook: the real health route (`/api/v1/_meta/health`), checks 5–7 recommended and ⛔ part of the `-608` evidence line, access scopes, the metrics-pipeline role, Ops Agent ≥ 2.14.0 and the `parse_json.field` caveat (in the agent source, ⛔ on the public page), the 7-day bucket-delete trap. P35 a `region == "asia-south1"` precondition on the buckets; "stored at rest in asia-south1" (the router processes in the receiving region); plain words in place of the register's glyphs in the Terraform strings and the runbook. P36 dated `-610` / `-611` pointers on architecture §5.6 and epics Story 14.7, the infra headers lead with RULED. P37 Task 7.2 annotated, one ledger line (`2026-12-18n`, carrying the correction to `2026-12-18k`), the three Dockerfile comments corrected. **Verified / proven:** `terraform init -backend=false` + `fmt -check -recursive` + `validate` pass on a COPY (Terraform 1.15.6); `terraform console` renders the catch-all filter and the host filter; a non-numeric instance id and a retention of 91 are rejected by their validations; the routing pin was broken by mutation and shown RED — the catch-all back to `NOT logClass:*` (4 RED), the exclusion of the three removed (4 RED), `depends_on` on the host sink removed (1 RED), a fourth `createLogger` service planted in `apps/jobs/src` (1 RED). ⛔ Mutated / run: the `region` precondition (read, `validate` green, no failing-input run), the `time_format` and `copy_from` of the agent config (authored from the page, ⛔ run — no agent here; the runbook's checks 2–3 prove them on the host), the compose YAML (parses; ⛔ `docker compose config`), the records and comments. Gates at this tip: `apps/api` `tests/unit` 124 files / 1579 pass / 1 skipped + `eslint .` clean; `terraform init -backend=false` / `fmt -check -recursive` / `validate` green on a final copy of `infra/gcp`. ⛔ Run: the DB-backed live specs, `ci:local`, a real `terraform plan` / `apply` (N6), the Ops Agent on a VM.
- [x] [Review][Defer] **14.7a-CR1-W9 — a pino line over 16 KB is split by Docker's `json-file` driver, so the app's JSON breaks across fragments.** `app_json` fails on every fragment, none has a `logClass`, so the error line (an `err.stack` or a large logged object) is not in the class bucket and not findable by `requestId`. No current line is near 16 KB; bounded strings (the `err` stack) are the likely first. [`infra/dokploy/ops-agent.yaml` `app_json`] — deferred; re-trigger: the first line over 16 KB in production, or a reassembly / size-cap decision for the logger.
- [x] [Review][Defer] **14.7a-CR1-W10 — the host-local `json-file` copy has no AGE limit.** Rotation is by size only (`max-size`); a quiet container keeps old lines on the VM disk past the 30 days the buckets hold and, for a long time, past Row 62 (c)'s 90 days. P33 names it; enforcement needs a host cron or a time-based driver. [`infra/dokploy/compose.yaml`] — deferred; re-trigger: the first production host, or the retention matrix (architecture §2.12) naming a host-local row.

**Dismissed (14):** the 16 KB / `stderr` severity points beyond W9 (folded); `LOG_LEVEL=trace` / `debug` in production against the PII premise (DL5 A; `-610` is conditional on what the lines carry, ⛔ the level); `logWriter` project-wide letting any process on the VM write a forged `logClass` (the VM is the trust boundary); the Google data-processing terms being prose in the runbook (recorded: 14.7a-D5, BigDev's); ratification evidence self-attested and the note's "Written, NOT sent" first line above the SENT line (`-610` states the unrecorded channel / time / text itself; a Panel note's original text is kept UNEDITED and the SENT / RULED lines are dated additions — [[feedback_shown_to_panel_means_sent]]); the note body carrying engineer symbols (it is sent and ruled — unedited); `[[feedback_…]]` handles in the records (the routing-note TEMPLATE and the decision log already carry them by convention); "no … addresses" beside "the web address and the IP address" in the premise (quoted VERBATIM from the note, ⛔ rewritten — a reading is the Panel's); `apps/admin/Dockerfile` lacking the logger COPY (admin depends on none of `@twt/domain` / `@twt/logger`); `.terraform` plan-expectation count (verified right); the `-other` sink also catching non-`jsonPayload` entries (resolved by D2's filter); the `14.7a-CR1-W4` / `14.7-CR1-W4` look-alike ids (distinct prefixes — always write the prefix); DL7 (ii)'s "label" vs the built payload-field routing (the Debug Log records the change; the sinks work); `-610`'s Mumbai availability "to be checked at apply" (now checked live: asia-south1 is listed); the `status google-cloud-ops-agent"*"` quoting (cosmetic, covered by P34's rewrite).

> **ROUND 2 — review of the round-1 PATCHES (2026-12-18; `git diff 060e0b0c..HEAD` minus the records, 72 files, +1603/-299, 3,337 diff lines — slightly over the 3,000-line threshold, kept whole because the patches reference each other; commits `76cd5f0c`, `3e69fbf4`, `4e1e4286` (`-611`, alone), `4c7992e1`; tip `4f7d3fd8`).** Blind 28 / Edge 14 / Auditor 11 raw, three layers in parallel, read-only. **Verified clean (re-run by the layers, on scratch copies):** every DB-free suite — `packages/logger` 157, `queue` 10 (+3 skipped), `edge` 13, `eslint-config-twt` 29, `domain` 4,820 passed, `apps/public` 819+, `apps/jobs` 72 files / 1,687 passed / 878 skipped, `apps/api` `tests/unit` 124 files / 1,579 passed; `eslint .` and `tsc --noEmit` clean on logger, queue, edge, domain, jobs, public, api; `terraform init -backend=false` / `fmt -check` / `validate` green on a copy and `terraform console` renders the catch-all list; all 16 server-preset packages import `serverConfig`, `apps/jobs` imports `jobsServerConfig`, both exported; the 16 jobs spread-order edits change no winning key (no swept result type has `jobs` or `component`), `ALARM.replace` strips cleanly, `observations` is not a censor key; the Auditor re-mutated, on a scratch copy, P1, P2, P4, P5, P8, all six P28 positions, P3, P9, P11, P13, P14, P12, P22, P23 and the `-611` routing pin — each confirmed RED; `4e1e4286` touches `.decision-log.md` ONLY (22 additions) and precedes `4c7992e1`; `git diff 060e0b0c..HEAD -- .decision-log.md docs/adr` is additions only; the `-608` evidence line is unchanged (checks 1–4; 5–7 "not part of the evidence line"); `-611` matches what `logging.tf` builds. **0 decision-needed, 11 patch (P39–P49, ALL APPLIED), 3 defer (14.7a-CR1-W11..W13), 20 dismissed.** Per-patch verdict (Auditor): P1–P38 VERIFIED except **P2 PARTIAL** (`logMethod` unguarded), **P6 OVERSTATED** (wording), **P10 PARTIAL** (the `buildServer` call site unpinned), **P20 PARTIAL** (a wiring control, not a captured-line control — honestly worded), **P34 PARTIAL**, **P37 PARTIAL** (the `.terraform` Debug Log line). Checklist: family 6 — covered-by-test for the logger; residual gaps all disclosed (one library's marker, raw host lines still reach ingestion, W4); family 9 — covered, one exception (P49: D1's answer was recorded only in the story); family 10 — minor REAL GAPs carried by P49. **Process note (disclosed, ⛔ hidden):** the Edge hunter ran `packages/queue`'s vitest with `DATABASE_URL` set, so that package's live-DB smoke test ran against the local dev database (`127.0.0.1:5432/twt_dev`); and the session itself ran the full `apps/jobs` suite once with `DATABASE_URL` set (chunk 3), so the live jobs specs that passed in that run wrote their own-committing rows there (24 live files failed on the unmigrated schema). Both are local dev DB state designed for those specs; every later run used `env -u DATABASE_URL`.

- [x] [Review][Patch] **P39 (medium, latent) — `%s` / `%j` / `%o` format arguments bypass BOTH the scrub and the censor.** `logMethod` scrubs string args only; pino expands the format AFTER the hook. `log.info('job failed: %s', err)` with `err.message = "Failed query: …\nparams: SECRET"` writes the params into `msg` (D1 reopened through a path P28 claims to cover); `log.info('x %j', { mobile: 'SECRET' })` writes the mobile inside `msg`. No `%` call exists in `src` today (grep). Fix: in `logMethod`, run every format argument (index ≥ 1 when the first arg is the message string, ≥ 2 after a merge object) through `censorValue` (errors → `serializeError`, objects censored, strings scrubbed) before pino formats; legs for `%s` + error, `%j` + object, `%s` + string. [`packages/logger/src/create-logger.ts`] — source edge (verified by probe)
- [x] [Review][Patch] **P40 (medium) — a `req` / `res` value that is an array or a string is left raw.** `isPlainRequestLike` is true only for a plain object, so `{ req: [{ mobile: 'S' }] }` and `{ req: 'Failed query: S' }` fall into the "owned by a serializer" branch — and `createLogger` registers no `req` / `res` serializer. Verified by probe. Fix: leave `req` / `res` raw ONLY for a non-plain, non-array OBJECT (a class instance: Fastify's `Request` / `Reply`); everything else goes through `censorValue`; legs for an array and a string. [`packages/logger/src/censor.ts`] — source edge
- [x] [Review][Patch] **P41 (low-medium) — a non-string `message` / `stack` on an Error is written raw.** `serializeError` scrubs `message` / `stack` only when they are strings; `Object.assign(new Error('x'), { message: { a: 'Failed query: S', mobile: 'S' } })` writes the object verbatim (verified). Fix: a non-string value goes through `censorValue`; legs. [`packages/logger/src/censor.ts`] — source edge
- [x] [Review][Patch] **P42 (low-medium) — the Ops Agent's `copy_from: jsonPayload.msg` overwrites a real top-level `message` field, and CR1-P12 added one.** `packages/edge/src/turnstile.ts` logs `{ component, code, message: err.message }`; in Cloud Logging `jsonPayload.message` becomes the constant `'turnstile siteverify failure'` and the transport text P12 exists to keep is lost (two reviewers; the unit test reads the in-memory logger and cannot see the agent). Fix: log the transport text under `detail`, update P12's leg, and add a source pin that no log call in `apps/*/src` / `packages/*/src` carries a top-level `message:` key (the agent owns that name). [`packages/edge/src/turnstile.ts`, `infra/dokploy/ops-agent.yaml`, a pin test] — sources blind + edge
- [x] [Review][Patch] **P43 (low) — the `data_<key>` rename overwrites a caller's own `data_<key>`.** `{ severity: 'b', data_severity: 'a' }` writes `data_severity: 'b'` and drops `'a'` (verified, both key orders). Fix: while the target key exists in the object, prefix again (`data_data_severity`); a leg. [`packages/logger/src/censor.ts`] — sources edge + blind
- [x] [Review][Patch] **P44 (low) — "a log call must never throw" is half done: `logMethod` is unguarded (round-1 P2 PARTIAL).** `logger.error(revokedProxy, 'x')` and `logger.error({ get err() { throw … } })` still throw out of the call (probed by the Auditor): `isErrorLike`, `errorTypeName` and the `obj['err']` reads sit outside any try. Fix: guard the hook body; on a throw write `{ censorFailed: true }` with no message; a leg for each probe. [`packages/logger/src/create-logger.ts`] — sources auditor + blind
- [x] [Review][Patch] **P45 (low) — the `console` value ban has bypasses and its tests cannot tell the new rules from `no-console`.** Not flagged (verified through the ESLint API): `global.console.log(…)`, `const g = globalThis; g.console.log(…)`; `console['log']` is already `no-console`'s, so the new tests pass even if `no-restricted-globals` is deleted for that case. Fix: add `{ object: 'global', property: 'console' }` to `no-restricted-properties`; the value-form legs assert the SPECIFIC rule id (`no-restricted-globals` for `{ log: console }` / `const c = console` / destructuring, `no-restricted-properties` for `globalThis.console` / `global.console`); `node:console` imports stay open (the base `no-restricted-imports` would be replaced — recorded in the preset's doc block). [`packages/eslint-config-twt/index.js`, `index.test.js`] — sources edge + blind
- [x] [Review][Patch] **P46 (low) — fence and routing-pin hygiene.** `fastifyOwnLoggers` misses a QUOTED `'logger'` key (AST `getText` includes the quotes); `log-sink-routing.test.ts` counts the region precondition as `== 2` (a third bucket resource without one would pass — count the `google_logging_project_bucket_config` resources instead), and its `sources()` walk lacks the dangling-symlink guard `listSources` gained. The remaining heuristic limits are 14.7a-CR1-W13. [`apps/api/tests/unit/log-contract-fences.test.ts`, `log-sink-routing.test.ts`] — sources blind + edge
- [x] [Review][Patch] **P47 (low-medium) — the runbook's order lets the agent re-ingest history, and two Terraform inputs undersell their risk.** Step 3 (agent) runs BEFORE step 4 (redeploy), so the agent first reads every existing container file — and a wrong `time_format` (check 3 is detective, after the fact) would re-stamp that history as "now" for 30 days. Fix: redeploy FIRST (new containers = new files), THEN install the agent; check 3 stays. `dokploy_host_instance_id = null` (every VM in the project) now also means other VMs' unclassed lines are stored NOWHERE (`-611`) — the variable description says so and says to set it. [`docs/runbooks/observability-log-sink.md`, `infra/gcp/variables.tf`] — sources blind
- [x] [Review][Patch] **P48 (low) — test-infra state leaks.** `captureLogs().restore()` restores each capture's own `previous`, so restoring capture A then B leaves the process logger on A's closed capture (P10's bug, in the jobs helper) — the same live-list-plus-base approach as `installTestProcessLogger`; and the `buildServer` CALL SITE of `installTestProcessLogger` is unpinned (replacing it with a bare `setProcessLogger(logger)` survives both suites — round-1 P10 PARTIAL): a source pin on `server.ts` that the swap goes through the helper and no bare `setProcessLogger(` exists there. [`apps/jobs/tests/_captured-logs.ts`, `apps/api/tests/unit/api-logger.test.ts`] — sources blind + auditor
- [x] [Review][Patch] **P49 (low-medium, governance + closure honesty) — D1's answer is recorded only in the story, and several APPLIED notes overstate.** (1) `-609` DL4 A names the accepted cost *"free TEXT is never seen (TR3)"*; P28 (D1 option A) narrows that, and BigDev's answer *"A"* exists only in the story file — an author-commit **`-612`** (committed ALONE, FIRST) records D1 = A, read against `-609` DL4 A (narrows an accepted cost; supersedes nothing). (2) dated correcting lines (text kept): P6 — the Proxy-returning mutant goes RED on the identity assertion `expect(bound).toBe(boss)`; on the `#private` TypeError only a mutant that binds the original `work` through a proxy (the real-instance leg catches it); P20 — PARTIAL by design: six specs carry a WIRING control (`getLogger()` is the capture), ⛔ a captured-line control (the sweeps need not log); P34 — the agent's config validation command is ⛔ named (unverified), check 2 / 3 carry it; P37 — `infra/gcp/.terraform` still exists in the worktree (git-ignored), the Debug Log's "removed" line is corrected; P25 — 17 spread sites, ⛔ 16; AC1 / AC8's literal text (*"`boot.ts` creates its logger and calls `parseLogLevel`"*) is now met through `bootJobsLogger` (a dated pointer on the AC); F10 — `-611` narrows `-609` item 8 but, against the as-built filter, ALSO newly stores other-class lines (previously nowhere). (3) the register's `⛔` in `infra/dokploy/ops-agent.yaml`'s operator-facing comments → plain words. [`.decision-log.md`, the story, `infra/dokploy/ops-agent.yaml`] — sources auditor
> **P39–P49 APPLIED 2026-12-18 (uncommitted on the branch; round 2; `-612` committed ALONE first as `756f2e7a`, ⚠ AFTER the code it governs — it says so).** P39 `logMethod` runs every FORMAT argument (after the message string) through `censorValue` before pino formats it; P44 the whole hook is inside a try — a throw writes `{ censorFailed: true }` and a log call never throws (a revoked Proxy, a throwing getter under `err`); P40 `req` / `res` are left raw ONLY for a class instance (an array, a string or a plain object is censored); P41 a non-string `message` / `stack` goes through the censor; P43 the `data_<key>` rename prefixes again until the name is free; P42 the turnstile transport text is logged as `detail` (the Ops Agent's `copy_from: msg` owns `jsonPayload.message`), and fence 4 fails on any log call with a top-level `message:` key; P45 `global.console` added to `no-restricted-properties`, the value-form legs assert the SPECIFIC rule id; P46 the fence reads a quoted `'logger'` key, the routing pin counts the precondition per bucket resource and has the dangling-symlink guard; P47 the runbook REDEPLOYS first (step 3) and installs the agent after (step 4), and `dokploy_host_instance_id`'s description says a null id also drops other VMs' unclassed lines; P48 `captureLogs()` restores the newest live capture, else the base (NEW `apps/jobs/tests/captured-logs.test.ts`), and a source pin that `buildServer` swaps only through `installTestProcessLogger`; P49 `-612`, the AC1 / AC8 pointers, the Debug Log `.terraform` correction, the ops-agent glyphs in plain words, and the corrections below. **Proven RED by mutation (fix broken, the leg fails; restored, green):** P39 (format args not censored), P40 (any object left raw ⇒ 2 RED), P41, P43, P44 (the guard rethrowing), P42 (turnstile back to `message` ⇒ fence 4 AND the edge leg RED), P45 (`global.console` removed ⇒ 1 RED; `no-restricted-globals` removed ⇒ 4 RED), P46 (a second bucket without its precondition ⇒ RED), P48 (the previous-based restore ⇒ RED; a bare `setProcessLogger` in `server.ts` ⇒ the call-site pin RED). ⛔ Mutated: P47 (a runbook order and a variable description), P49 (records), the quoted-key fence leg (planted control only). **Corrections to earlier APPLIED notes (the round-2 Auditor):** P6 — the Proxy-returning mutant goes RED on the identity assertion `expect(bound).toBe(boss)`; it fails ON the private-member TypeError only for a mutant that binds the original `work` through a proxy (the real-instance leg catches that one) — "RED on `#private`" above was imprecise; P20 — PARTIAL BY DESIGN: the six live specs carry a WIRING control (`getLogger()` is the capture), ⛔ a captured-line control (their sweeps need not log; the ladder spec and P26 carry real `raw.length > 0` controls) — DB-gated, edited, ⛔ run; P34 — the agent's config-validation command is ⛔ named (unverified); runbook check 2 / 3 carry it; P25 — 17 spread sites, ⛔ 16; round 1's `-611` narrows `-609` item 8 but, against the AS-BUILT filter, ALSO newly stores other-class lines (previously stored nowhere). Gates at this tip (all `env -u DATABASE_URL`): `@twt/logger` 163 / 163, `eslint-config-twt` 30 / 30, `edge` 13, `queue` 10 (+3 skipped), `domain` 4,840 (+5,251 skipped), `apps/public` 819 (+11 skipped), `apps/api` `tests/unit` 124 files / 1,586 pass / 1 skipped, `apps/jobs` 73 files / 1,688 pass / 878 skipped; `eslint .` clean on all 17 preset packages (the new `global.console` rule flags nothing); `tsc --noEmit` clean on logger, edge, queue, jobs, public, api; `terraform fmt -check` / `validate` green on a copy. ⛔ Run: the DB-backed live and integration specs, `ci:local`, a real `terraform plan` / `apply`, the Ops Agent on a VM.
- [x] [Review][Defer] **14.7a-CR1-W11 — a censor failure writes `{ censorFailed: true }` and nothing else: the line is unattributable and nothing says why.** The fail-closed fallback replaces the whole call object (the mixin's `requestId` / `queue` / `jobId` are merged into it first) and the child-bindings fallback replaces the whole binding set; no counter, no stderr note, no error class. Deliberate (a leak is worse). [`packages/logger/src/censor.ts`] — deferred; re-trigger: the first `censorFailed` line seen in a real log (then keep the scalar primitives and add the error class).
- [x] [Review][Defer] **14.7a-CR1-W12 — a caller key equal to a bound or line key writes a DUPLICATE JSON key.** `log.info({ msg: 'caller' }, 'real')` writes two `msg`; `child({ requestId: 'bound' }).info({ requestId: 'caller' })` writes two `requestId`, and last-wins parsing takes the caller's. `msg` is ⛔ in `RESERVED_LOG_KEYS` (a `{ msg }` merge object is legitimate when no message string is given — `logMethod` reads it). No in-repo call does either. [`packages/logger/src/censor.ts`, `create-logger.ts`] — deferred; re-trigger: the first call site that logs `msg:` or `requestId:` as a field.
- [x] [Review][Defer] **14.7a-CR1-W13 — the fences are static heuristics with known blind spots.** `new (PgBoss)(u)`, `const { PgBoss: B } = await import('pg-boss')`, `require('pg-boss').PgBoss`, `class X extends PgBoss`, a re-export from a local file; `Fastify(opts)` with an identifier argument, `{ ...o }` spreading a `logger`, `import * as F` + `F.default(…)`, the text path (`.mjs` / `.astro`) when an object literal precedes `logger`; and `Fastify({ logger: false })` is flagged though harmless. [`apps/api/tests/unit/log-contract-fences.test.ts`] — deferred; re-trigger: a second server process, or the first fence bypass found in review.

**Dismissed (20):** `bootApiLogger` "does not write the refusal line" (the entry point's `.catch` writes `fatal boot error` through the process logger `bootApiLogger` installed — `index.ts`; the jobs boot has no such catch, hence `bootJobsLogger` writes its own); the base ESLint config configuring `no-restricted-globals` / `-properties` (it sets `no-restricted-imports` only — verified, ⛔ replaced); the `audit/mirror.ts` carve-out hiding a deployed `console` (its only importers are the CLI and a TYPE import in `gcs-mirror-target.ts`); a null `dokploy_host_instance_id` dropping other VMs' lines (documented — P47 sharpens the description); `-611`'s filter turning an agent parse mishap into silent loss (check 2 is part of the `-608` evidence and fails loudly at verification); the runbook's unverifiable-from-the-diff claims (the health route, `2.14.0`, scopes, read-from-head — each read against the page or the source this session); `toJSON` / `Buffer` pass-through (DL4 A, answered); the queue `onError` logging a non-pg error's message (DL4: any other error keeps `type, message, stack`); a credential in a log in any non-production `NODE_ENV` (14.7a-CR1-W4); the scrub covering one library's marker (D1 option A's accepted cost); `runWithLogContext` no longer erasing an outer value (P8, intended); the node budget bounding objects, not width (and the diamond test's 8,800 < 10,000 margin — accepted); the "smuggled" behaviour changes (each recorded: `ALARM.replace`, `observations`, `logger: true`, `request_id`, spread order — no winning key changes); the boot-pin / middleware-pin tests pinning SOURCE shape (their stated purpose); the Dockerfile comment (round-1 Edge installed each stage without the line and it passed); the field-worker-visits integration leg kept though it cannot see mutant MC (its comment says so); the Docker `time` colliding with the app's (the Edge hunter verified `time_key` REMOVES Docker's `time` from the payload); `bootApiLogger` silent under `NODE_ENV=test` (documented and tested — a harness running the real entry with `NODE_ENV=test` is a test); `installTestProcessLogger` clobbering a logger installed in between (no test does this); the queue default `onError` dereferencing an `undefined` error (pre-existing); the count of tests in `domain` (4,820 + 2 skipped vs the record's 4,821 + 1 — the total is the same).

## Dev Notes

### Traps

- **TR1 — The test logger.** Today `logger: false` in tests and `{ level: 'trace', stream }` with a `logStream`. With `loggerInstance`,
  keep BOTH behaviours: no stream ⇒ a silent logger (level `silent`), a stream ⇒ `createLogger({ destination: logStream, level: 'trace' })`
  so the censor, serializer and mixin are the SAME code the server runs (AC6's integration leg depends on it). The `nodeEnv !== 'test'`
  refusal stays, and the new test-only `logLevel` option gets the SAME refusal — it is the only way a test server runs at a level other
  than `trace` (AC8), because a `logStream` is refused in production and `LOG_LEVEL` is ignored in test mode.
- **TR2 — Fastify's order.** `request.log` is created (with `genReqId`'s value) BEFORE any `onRequest` hook; that is why DL2 A moves the
  derivation into `genReqId`. `genReqId` receives the RAW request (`req.headers['x-request-id']` may be `string | string[]`); keep today's
  rule: only a non-empty STRING is used. `requestIdHeader` must be `false` — with a header name set Fastify uses the header RAW (⛔
  sanitising) and skips `genReqId`.
- **TR3 — A censor cannot read text.** `'[jobs] sending to ' + mobile` passes any key list. Every migrated call site logs ids as FIELDS
  (`{ memberId }`), ⛔ interpolated into `msg`; ⛔ `err.message` is logged for driver errors (DL4). Review each of the 284 migrated lines
  (G6) for interpolation of input or decrypted values. A key-censor also cannot see ids inside `req.url` paths — the route `logLevel`
  pins (G14) are that control, and DL4 names `req.url` / `remoteAddress` as kept.
- **TR4 — pino `err` serializer and `cause`.** pino's default `err` serializer copies own enumerable properties — that is how D5's
  ciphertext / blind index reach a line. The custom serializer must run for `err`, `error` AND nested `cause`; specs that read `error` /
  `sqlstate` keys (G15) tell you the current shape — keep `sqlstate` where specs read it. ⛔ reuse `messageWithCauses` / `stackWithCauses`
  (they JOIN a nested driver error's message into the outer one), and `hooks.logMethod` closes `logger.error(err)`'s `msg = err.message`
  path (G21).
- **TR5 — Duplicate keys.** pino writes child bindings as a pre-serialised prefix AND `mixin` output; both can carry `requestId` ⇒ a
  duplicate JSON key (JSON.parse keeps the last; Cloud Logging may not). The mixin reads `logger.bindings()` (its 3rd argument, G21) and
  adds `requestId` only when the bindings lack it. Same for `component`, `queue`, `jobId`. AC4 asserts "exactly once" on the RAW line text.
- **TR6 — ALS `enterWith` vs `run`.** The API already uses `enterWith` in `onRequest` (it works for that request's continuation); jobs must
  use `run` (a handler's scope must END when it returns — AC5's control leg).
- **TR7 — Route-level `logLevel` (G14).** `loggerInstance` must not reset route-level levels; AC10's leg proves one pin.
- **TR8 — Dockerfiles.** The images `pnpm install --frozen-lockfile` in a deps stage that COPYs per-package `package.json` files; the lists
  are already incomplete (G19). Add `packages/logger` to api, jobs (and public); do ⛔ fix the others silently — record them (DL9). The
  RUNTIME stages carry ⛔ `node_modules` (D-14, CR-D2-1.12): ⛔ claim a built image runs, and ⛔ fix that here.
- **TR9 — The Dokploy → Cloud Logging path is decided by WHERE the host runs.** The architecture describes Cloud Run integrations that do
  not exist on Dokploy. G20 records what Docker's and Google's docs say (gcplogs: a string in `jsonPayload.message`, `DEFAULT` severity,
  a daemon key off GCE; Ops Agent: GCE only, keyless, needs parsers + `modify_fields`). Re-read those sources at Task 6.1 and cite them;
  ⛔ write the agent config or the compose block from memory.
- **TR10 — Counts carry their command.** 213 / 60 (call lines) and 234 / 85 (mentions) are both true; any number written into a record
  names its command and the commit it ran at.
- **TR11 — 14.7-CR1-W4's CLASSIFICATION is ⛔ the author's.** `-609` item 13 records HOW W4 is handled (DL11 A — a note); it never states
  that Cloud Logging does or does not "receive personal data" as settled — W4's owners are counsel + the Panel. ⛔ quote `-607`'s ⇒ line
  without the re-send note's read-with line.
- **TR12 — Shared code runs in more than one process.** `packages/*` run in api, jobs (and public); 16 `@twt/jobs` files load in the API,
  5 of them from both entry points (G6 — the shepherd hook RUNS in the API). In all of them: `getLogger()` at call time or an injected
  logger; ⛔ a module-level `createLogger(...)` or a module-level `const log = getLogger()` (it would freeze the `'unbound'` fallback or
  label API lines `jobs`).
- **TR13 — `vitest -t` is a regex** ([[project_vitest_t_filter_regex_false_green]]); a filter with `(` can skip everything with rc 0.
- **TR14 — pino's ORDER: `formatters.log` before serializers (G21).** A censor there sees the raw Fastify `Request` / `Reply` — never mutate,
  leave `req` / `res` / `err` / `error` to their serializers, route nested errors to the `err` serializer; and child bindings are censored
  only by WRAPPING `child` (pino resets `formatters.bindings` on every child — G21). AC6's "caller's object unchanged", "`req.url` still
  present" and "child of a child" legs are what catch a wrong censor.
- **TR15 — The logger generic.** A pino `loggerInstance` can change Fastify's instance type parameter; run `pnpm typecheck` right after
  Task 2.1, before migrating call sites. If types break, type the instance as `FastifyBaseLogger` where it is passed (⛔ `as any`).
- **TR16 — ⛔ `Proxy` over pg-boss (G22).** `#private` fields make every proxied method throw. Patch `work` on the instance, bound to the
  original; the handler is the LAST argument in all three overloads.
- **TR17 — Flat-config rule options do not merge (G23 (d)).** Adding a `pino` path to the restricted-imports rule would force re-declaring
  the `pg` ban wherever it is exempted — that is why the `pino` ban is a fence test. `serverConfig` adds `no-console` only.
- **TR18 — Skipped-is-green.** `packages/queue` live tests skip without `DATABASE_URL` and still exit 0 (G23 (e)); the AC5 wrapper spec uses a
  stub so it always runs. Same for any new spec: a positive control proves it ran.

### What this story does ⛔ do

- ⛔ apply Terraform, ⛔ install the host agent, ⛔ deploy, ⛔ write the `-608` production evidence line (BigDev's).
- ⛔ decide whether the platform log store "receives personal data" (14.7-CR1-W4 — counsel + the Panel; DL11 only decides how it is handled);
  ⛔ send a Panel note (BigDev sends).
- ⛔ make the runtime images run (D-14, CR-D2-1.12 — G19).
- ⛔ metrics, ⛔ tracing, ⛔ crash reporting (ADR-0050 contracts 2–4); ⛔ AR-64; ⛔ propagate `traceId` onto child envelopes.
- ⛔ real alert transport for `onAlarm` (an alert is ⛔ a log line; it now LOGS through the logger at `warn` / `error`).
- ⛔ the "TODO Story 1.10 — ban raw `logger.error`; require the audit-log wrapper" rule; ⛔ the parked 3.3a import ban.
- ⛔ `INTEGRITY_OBSERVABILITY_MODE=live` (D2-1.11a stays; `live` keeps failing closed).
- ⛔ edit ADR-0050, ADR-0048 or any ratified text (N1); ⛔ change an error envelope, a status code or member copy (N2).

### Previous story intelligence (14.7)

- Records-only story that minted this row; its conventions apply: governance entry committed ALONE and FIRST; dated `⚠ ANNOTATED (-NNN)
  — ⛔ not rewritten` lines; numbers as placeholders until the commit that takes them; cite by decision id / row key / phrase.
- Its counts were wrong twice (135/75, then 214/~58 vs 234/85) because the COMMAND differed — TR10; the header now carries the commands.
- Its review rounds found the roster legs naming fewer sub-items than the ratified ADR (`-605`) and no evidence (`-608`): this story's
  AC11 writes (g) as BUILT + AUTHORED, ⛔ MET.
- Its re-send note told the Panel *"the system logs (built by us)"* need no lawyer *"at any point"*; the read-with line narrowing that to
  OUR OWN logger and leaving the platform log store open (W4) was added AFTER the note was sent and ruled — the Panel never saw it. The W4
  note (DL11) is the first time the Panel is told (`-609` dated correction).
- `ci.yml` re-includes `.decision-log.md` (pii-scrape) and `docs/launch-gate-inventory/**` (dlt-typed-variables): keep `{…}` out of roster
  table cells.

### Latest technical information (checked 2026-12-18 against the INSTALLED sources and current vendor docs)

- **Fastify 5.8.5**: `loggerInstance` takes a pino instance (the `logger` option no longer accepts one — v5 migration guide); with
  `requestIdHeader` set, the header is used RAW (`lib/req-id-gen-factory.js`) and `genReqId` runs only when it is absent or empty;
  `requestIdLogLabel` default `'reqId'`; `request.log` and the *"incoming request"* line are created before `onRequest` hooks
  (`lib/route.js`); route-level `logLevel` still applies with `loggerInstance` (the child gets `{ level: context.logLevel }`);
  `LogController` is ⛔ in 5.8.5.
- **pino 10.3.1**: `formatters.log` runs BEFORE serializers; child bindings bypass it and `child()` resets `formatters.bindings`
  (wrap `child`); `hooks.logMethod` exists
  (`lib/levels.js`); `formatters.level` may return `{ level, severity }`; the mixin gets the logger as its 3rd argument; `redact` paths are
  exact with `*` for ONE level and do ⛔ inspect strings, wildcards cost ~50% (pino docs). Details: G21.
- **pg-boss 12.19.1**: `#private` fields; THREE `work` overloads; the handler receives an ARRAY. Details: G22.
- **drizzle-orm 0.45.2**: `DrizzleQueryError` sets ⛔ `name`; its `message` embeds the SQL and params; the driver fields are on `cause`
  (G21).
- **Cloud Logging / Docker / Ops Agent**: G20, with the URLs — re-read at Task 6.1.

### Project Structure Notes

- NEW: `packages/logger/**`; `infra/gcp/logging.tf` (+ variables / outputs entries); `infra/dokploy/ops-agent.yaml` (DL7 A); the `pino`
  and `new PgBoss(` fences under `apps/api/tests/unit/` (the API unit suite is where fences run —
  [[project_source_fence_lives_in_api_unit_suite]]); a runbook section; the W4 Panel note (DL11 A).
- UPDATE: `apps/api/src/server.ts`, `src/index.ts`, `middleware/request-context/index.ts`, `middleware/error-mapping/index.ts`,
  `modules/life-events/handlers.ts`, the 33 API console files; `apps/jobs/src/boot.ts` + the 48 boot-reachable files + the 4 barrel-only
  files; `packages/queue/src/index.ts`; `packages/domain` (18 files incl. `db.ts`); `packages/channels/src/audit.ts`;
  `packages/edge/src/turnstile.ts`; `packages/eslint-config-twt/index.js` + `index.test.js` + every server package's `eslint.config.js`;
  the api, jobs (and public) Dockerfiles; `infra/dokploy/compose.yaml`; `apps/api/.env.example`; `apps/public` start-up module (DL12 A);
  `pnpm-lock.yaml`.
- Records: `.decision-log.md` (`-609`), `docs/launch-gate-inventory/inventory-roster.md` (Rows 72, 62 notes),
  `_bmad-output/implementation-artifacts/deferred-work.md`, `_bmad-output/planning-artifacts/architecture.md` (§5.6 pointer),
  `_bmad-output/planning-artifacts/epics.md` (Story 14.7 pointer), `docs/adr/` index note, `sprint-status.yaml`.

### References

- [Source: docs/adr/ADR-0050-observability-capability-bar.md — Capability bar, contracts 1, 3 and 5; Pivot path; Corrections]
- [Source: docs/adr/ADR-0048-ar-69-capability-bar-register.md — shared rule (iii); register row (d)]
- [Source: .decision-log.md — `2026-12-17-603` item 4, `2026-12-17-605` item 1, `2026-12-18-607` item 1, `2026-12-18-608` item 2,
  `2026-06-14-047` DD-5, `2026-12-01-538`]
- [Source: _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md — the read-with line]
- [Source: _bmad-output/planning-artifacts/architecture.md — Data residency; §2.7; §2.12; §5.3; §5.6; §5.10; Implementation Patterns →
  Communication patterns → "Logging format + levels"]
- [Source: docs/launch-gate-inventory/inventory-roster.md — Row 72 `ar-69-capability-bar-adrs` (g); Row 62 `module-shelf-live` (c)]
- [Source: _bmad-output/implementation-artifacts/deferred-work.md — D5 (13.1 round 3), W12 (3.5 Chunk B), "Logging strategy is
  inconsistent" (Group 3), KC-2, 14.7-CR1-W4 / W6, 14.7-CR2-W3, D-14, CR-D2-1.12, "Live feeds for the unwired detection signals",
  "actorId/traceId propagation onto child envelopes unasserted", the suspicion-notice `console.error` item, W11 (6.31 round 2),
  6.27f-D1, D2-1.11a]
- [Source: docs/adr/ADR-0011 (Dokploy deploy model); infra/dokploy/compose.yaml; infra/gcp/ (incl. wif.tf, audit-mirror.tf);
  apps/api/Dockerfile; apps/jobs/Dockerfile; apps/public/Dockerfile]
- [Source: installed node_modules — fastify 5.8.5, pino 10.3.1, pino-std-serializers 7.1.0, pg-boss 12.19.1]
- [Source: _bmad-output/implementation-artifacts/14-7-ar-69-adr-backlog-ratification-five-capability-bars.md]

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 14.7a`, 2026-12-18, worktree `.claude/worktrees/14-7a-log-contract`.

### Debug Log References

- **Test database.** Both shared DBs were stale / polluted at the baseline: the SAME spec files failed at `29d4fa50` (37 tests on
  :5433 — e.g. `relation "pariwar_disaster_window_end_proposals" does not exist`; 79 on :5432). Every live run below is on a FRESH
  `postgres:16.16-alpine` (`twt-14-7a-pg`, :5502), migrated with `pnpm db:migrate`; at the baseline those 8 files then passed 131/131.
  ⚠ `packages/domain` `tests/integration/rls/announcement-activity-read.spec.ts` (1 test, *"the pool count is counted in SQL … one
  cycle crowds out another"*) fails on that DB at the BASELINE too (`TypeError … reading 'pools'`) — shared committed rows from earlier
  runs; ⛔ this story's (it touches no file it reads).
- **Mutants (each run, then restored — [[feedback_say_proven_red_only_for_legs_actually_mutated]]).** Logger unit suite (136 then):
  M1 `child` not wrapped ⇒ 100 RED; M2 `formatters.log` identity ⇒ 108 RED; M3 no `hooks.logMethod` ⇒ 1 RED; M4 pino's standard
  `err` serializer ⇒ 5 RED; M5 mixin ignores bindings (duplicate keys) ⇒ 1 RED; the stale-context guard removed ⇒ 1 RED. AC7: deleting
  the censor entry `ifsc` ⇒ RED naming `ifsc_ciphertext (schema/claim_nominee_bank_accounts.ts)`; deleting the exception
  `integrity_hash` ⇒ RED naming `integrity_hash (schema/pool_snapshots.ts)`. AC4 (API, live): MA `requestIdLogLabel: 'reqId'` ⇒ 3 RED;
  MB the request context unread ⇒ 2 RED; ⚠ MC (the stale-context guard removed) SURVIVES the API leg (the leg does not reach a stale
  store carrying a `pariwarId`) and is caught only by the logger unit leg. D5 (live): pino's standard `err` serializer ⇒ both D5 legs RED.
  AC5: a `Proxy` implementation of `bindWorkLogContext` ⇒ 4 RED (`#private`).
  ⚠ Corrected 2026-12-18 (code review CR1-P6): those four went RED because the legs ignored `bindWorkLogContext`'s return value and a Proxy-returning mutant left the instance UNPATCHED — ⛔ because of `#private`. After the legs were changed to use the returned instance, the same mutant fails the REAL-instance leg on the private-member TypeError.
- **AC3 at `9fa19c9c`** (the header's `-P` commands over `apps/api/src apps/jobs/src apps/public/src` and the src of every server-preset
  package: bank-parsers, channels, contracts, domain, edge, events, i18n, logger, niyamavali-engine, platform-adapters, queue, tokens,
  ui, validity-service): (a) CALL lines ONLY in the seven CLI carve-outs — `audit/cli.ts` 3, `audit/integrity-cli.ts` 2, `audit/mirror.ts`
  1, `contribution-projection-backfill.ts` 6, `field-worker-login-index-backfill-cli.ts` 2, `field-worker-number-overlap-report-cli.ts` 3,
  `sms-otp-preflight-cli.ts` 2 (19); (b) VALUE lines ONLY the two `log: console` lines of those CLI files; (c) a planted `console.log` in
  `apps/jobs/src/scheduler/planted-console.ts` and a `console.warn` in `packages/domain/src/planted-console.ts` ⇒ `no-console` error,
  rc 1 each (removed). At `29d4fa50` the same CALL command gave api 58 (G6's 60 counted `index.ts`'s two, moved in Task 2.1), jobs 213.
  ⚠ Corrected 2026-12-18 (code review CR1-P17): the CALL command at the `29d4fa50` pin gives api **60 lines in 33 files** — `index.ts`'s two lines are INSIDE the 60 and G6 was right; "58" above is wrong. The AC3 output recorded here is a SUMMARY taken at `9fa19c9c`, ⛔ pasted output at the tip; at `060e0b0c` the review re-ran both header commands over `apps/api/src`, `packages/{domain,channels,edge,queue,logger}/src` and eight other server-preset packages and both returned ZERO.
- **Task 3.1 — server-preset set re-derived at this tip** (runtime `dependencies` closure of api + jobs + public): bank-parsers,
  channels, contracts, domain, edge, events, i18n, logger, niyamavali-engine, platform-adapters, queue, tokens, ui, validity-service
  (= DL6's list + `logger`); `measured-validation` is dev-only (⛔ in; its 2 console lines stay).
- **Task 6.1 sources re-read 2026-12-18 (TR9):** Ops Agent configuration and authorization pages (docs.cloud.google.com), the
  ops-agent source `confgenerator/logging_processors.go` + `logging_modify_fields.go` (`parse_json` HAS `field`, default
  `jsonPayload.message`), Docker's json-file page, the Terraform google provider docs (Context7, v5.45.2 — the version `init` resolved
  within `>= 5.10, < 6.0`). Unverified and written as an operator check in the runbook: Docker's on-disk path
  `/var/lib/docker/containers/*/*-json.log`; whether `modify_fields` can write a `labels.` key — so routing uses
  `jsonPayload.logClass` in the sink filters, ⛔ a label.
- **Terraform:** `terraform init -backend=false` (google v5.45.2, random v3.9.1), `terraform fmt -check -recursive` ⇒ clean,
  `terraform validate` ⇒ *"Success! The configuration is valid."* The generated `.terraform/` and `.terraform.lock.hcl` were removed
  (no lock file is committed today). ⛔ plan / apply.
  ⚠ Corrected 2026-12-18 (code review CR1-P37 / CR2-P49): `infra/gcp/.terraform` EXISTS in the worktree (git-ignored, ⛔ in any diff) — a later `terraform init` recreated it; "removed" was true only at that moment. The review's own `init` / `fmt` / `validate` runs were on COPIES under the scratchpad.
- **Task 5.5 — which module runs first in the Astro server:** verified on the BUILT entry (`astro build`, then
  `node dist/server/entry.mjs`): `src/middleware.ts` loads at the first request, before the page (stack `AppPipeline.getMiddleware` →
  `render`); with `APP_LINKS_IOS_APP_IDS='not json {'` the request wrote
  `{"level":40,"severity":"WARNING",…,"service":"public","logClass":"public","component":"app-links","variable":"APP_LINKS_IOS_APP_IDS",…}`;
  with `LOG_LEVEL=verbose` every request answers 500 with *"LOG_LEVEL must be one of …; got "verbose""* (14.7a-D4 (b)).
- **AC10 — assertions edited, each with its reason:** `field-worker-people.spec.ts` / `field-worker-visits.spec.ts` exact key set —
  `pid` / `hostname` / `reqId` out, `severity` / `service` / `logClass` / `requestId` / `pariwarId` in, plus `requestId === x-request-id`
  (DL1 / DL2 / DL7 / DL10); `cycle-freeze.spec.ts` non-vacuity leg — the trigger proven by SQLSTATE `P0001` and the RAISE text's ABSENCE
  (it read the driver message — D5); `db.test.ts` — `logger: true` ⇒ a text-only `logQuery` logger (G8); `claim-contact-ladder-live`
  daily line — the same seven counts as fields (was one interpolated string, TR3); `claim-contact-ladder-whatsapp.test.ts` —
  `contribution-notify.ts` pin re-taken with a dated line (its default alarm sink); `field-worker-code-sms.test.ts` — the import pin
  lists `@twt/logger`, and the sentinel sweep now ALSO reads the captured logger's written lines (it would otherwise go vacuous). Every
  console spy / stub that asserted a fact was replaced by a captured-logger assertion of that fact (api 9 files, jobs 15 + the live stub,
  ⚠ Corrected 2026-12-18 (code review CR1-P27 / P20): the jobs figure was wrong — of the 41 spy sites 30 were removed and 11 remained; SIX live specs (`claim-suspicion-staff-emails-live` ×2, `field-worker-notice-emails-live`, `memorial-takedown-approver-emails-live` ×2, `module-lead-handoff`) still asserted "no secret in logs" through spies that could no longer capture anything, and now use `captureLogs()` with a wiring control; four dead `console.error` silencers in `field-worker-code-sms.test.ts` were deleted; the sites that remain are console-silence guards (the seven CLI files' tests, `known-people`, `channel-webhooks-msg91`, `number-role`, the `field-worker-code-sms` AC8 console capture, each also sweeping the captured logger).
  ⚠ Corrected 2026-12-18 (code review CR1-P17): "api 9 files" overstates the replacements — the diff shows 6 replaced or removed and 3 kept as console-silence guards (`channel-webhooks-msg91`, `known-people`, `number-role`; each also sweeps `h.logs()` / the `logStream`).
  domain 1, public 1); pure "console is silent" guards (`channel-webhooks-msg91`, `known-people`, `number-role`) were kept.

### Completion Notes List

- Story created by `bmad-create-story 14.7a` (2026-12-18): three read-only research passes (logging code; sink + infrastructure;
  governance record), load-bearing claims re-checked by hand. Ultimate context engine analysis completed - comprehensive developer guide
  created.
- Validated by `bmad-create-story validate 14.7a` (2026-12-18, v1.0 → v1.1): two read-only verifiers (code against the installed
  fastify / pino / pg-boss sources; governance + infrastructure against the record and vendor docs) and an author pass; the top findings
  re-checked in the repo before applying; BigDev chose "all". The PATCH diff was then reviewed by one read-only reviewer (12
  findings: 2 HIGH — pino `child()` resets `formatters.bindings`, Drizzle's `DrizzleQueryError` never sets `name`; both re-checked in
  `node_modules` and fixed, with the other 10). Status stays ready-for-dev.
- Task 0.1–0.4 done 2026-12-18 at BigDev's request (*"do all three now"*): DL1–DL12 asked; every answer ⭐ A; the Dokploy host a GCE VM in
  `asia-south1` inside the VPC (BigDev first asked whether Oracle Cloud works); `-609` written, inserted additive-only (35 / 0) and
  committed ALONE as `25e23f8b`; this file amended to the answers (v1.2). Task 0.5 (the W4 note) follows in its own commit.
- Task 0.5 done 2026-12-18: the W4 note written, ⛔ sent (`4aa5743f`). Writing it exposed a false statement this file and `-609` made
  (the re-send note's read-with line was added AFTER the Panel saw and ruled on that note); `-609` dated correction `57c46857`; this file v1.3.

- **Dev-story 2026-12-18 (Tasks 1–7) — BUILT, on the branch, ⛔ landed.** 1.1–1.4 built and 1.5 authored:
  `@twt/logger` (one pino 10.3.1 configuration: JSON lines with numeric `level`, `severity`, `time`, `msg`, `service`, `logClass`;
  a key censor at the call object, child bindings and nested errors — exact match after normalising, copy-on-write, depth / cycle
  bound; an own `err` serializer that never writes a driver error's message / detail / query / params; the error-without-message hook;
  the request / job context mixin without duplicate keys and ⛔ another request's context; the process logger read at call time;
  `parseLogLevel`; `captureLogger`). API: one process logger set first, passed as `loggerInstance`; the request id derived ONCE by
  `genReqId` (the existing rule) and bound as `requestId`; `pariwarId` after the guard; five hand-passed trace ids removed. Jobs: one
  logger set first; every deployed console line and default string sink on the logger; `bindWorkLogContext` binds `queue` / `jobId(s)`
  / an envelope's `traceId` per run (patched on the instance, three overloads). Public: Astro middleware installs `service: 'public'`.
  Packages: domain / channels / edge / queue on `getLogger()`; `DRIZZLE_LOG_QUERIES` refused in production, text-only elsewhere.
  Lint: the server preset (`no-console`) on the three apps and their runtime closure; fences for `pino` imports and `new PgBoss(`.
  Sink: `infra/gcp/logging.tf` (regional buckets per class, 30 days, sinks on `jsonPayload.logClass`, `_Default` exclusion, keyless
  writer), `infra/dokploy/ops-agent.yaml`, compose rotation + `LOG_LEVEL`, runbook `observability-log-sink.md` — ⛔ applied.
- **Gates at the final tip (fresh `postgres:16.16-alpine`):** `pnpm lint` 21/21, `pnpm typecheck` 21/21, `pnpm microcopy:check`,
  `pnpm pii:check`, `pnpm dlt-typed-variables:check` — all green. Tests: api 315 files / 4,320 passed (1 skipped); domain 640 / 641 files,
  10,087 passed — the 1 red (`announcement-activity-read.spec.ts`) fails identically at the BASELINE on that DB and passes on a
  brand-new DB with this branch (1/1); jobs 2,560; public 826; mobile 3,610; admin 2,869; logger 144; contracts 2,024; queue 11;
  eslint-config 24; every other package green. ⛔ `ci.yml` on a PR tip yet — the branch is ⛔ pushed (AC12's last leg is BigDev's
  go-ahead to push).
- **Records:** roster Row 72 (g) BUILT + AUTHORED, ⛔ MET (N5); Row 62 (c) pointer; deferred-work — D5 and the notification
  logging item closed on the branch, W12 log half, pointers, new 14.7a-D1–D4; architecture §5.6, epics Story 14.7 and the adr-index
  slot dated pointers; ⛔ ratified text edited.
- **⚠ Honest gaps:** the stale-context guard is proven RED only in the logger unit leg (the API leg survives that mutant); the
  Added 2026-12-18 by the code review (CR1-P27, D1 option A): about 84 jobs alarm strings embed `String(err)` / `err.message` as FREE TEXT (the default `onAlarm` is `getLogger().warn(m)`, `onAlarm` unwired). The `err` serializer never sees them, so "D5 closed in one place" is true for `{ err }` calls; for the alarm strings the CLOSURE is the logger's central scrub of Drizzle's `Failed query:` text (`scrubFreeText`, pinned against a REAL `DrizzleQueryError`) — ⛔ a general free-text redaction: any other error text that quotes a value still passes. The seven carved-out CLI files run on the `unbound` process logger (14.7a-CR1-W7). A `LOG_LEVEL` above `warn` silences the default alarm sinks (14.7a-CR1-W8).
  Dokploy-host json-file path and a `labels.` write in `modify_fields` are unverified (runbook checks; routing avoids labels);
  `apps/public` refuses an invalid `LOG_LEVEL` per request, ⛔ at start (14.7a-D4); W11 stays open (its registration lines are not
  asserted); 14.7a-D3 (the request ALS outliving its request) is recorded, ⛔ fixed — the logger is guarded, audit's trace id is not.

- **2026-12-18 — the W4 note SENT** by BigDev (*"note sent"*; channel, time and sent text ⛔ recorded): SENT line in its header, body
  unedited. ⏳ NOT ruled — the sink's apply (and so Row 72 (g)) still waits on the Panel's answer (`-609` item 13).

- **2026-12-18 — the W4 note RULED** ([`-610`](../../.decision-log.md#decision-2026-12-18-610), Trustee-ratified, DR + KB: *"option A"*):
  no lawyer needed for the platform log store, on the facts as put; `-609` item 13's wait discharged. Records: the note's ruling block,
  deferred-work (W4 ruled for the log store only; new 14.7a-D5 — Google's data-processing terms), Row 72 (g) dated line (still OPEN),
  the runbook banner + prerequisite, the infra "waits on" lines pointed at `-610`.

### File List

- `_bmad-output/implementation-artifacts/14-7a-observability-log-contract.md` (this file — Tasks, Dev Agent Record, File List, Change Log, Status)

209 paths changed since the governance commits (`f09be6ff`), 25 new. ⛔ `.decision-log.md` (`-609` was committed earlier, Task 0).

- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/architecture.md`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/api/.env.example`
- `apps/api/Dockerfile`
- `apps/api/eslint.config.js`
- `apps/api/package.json`
- `apps/api/src/audit/audit-log-sink.ts`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/deps.ts`
- `apps/api/src/index.ts`
- `apps/api/src/logger.ts` — NEW
- `apps/api/src/middleware/error-mapping/index.ts`
- `apps/api/src/middleware/request-context/index.ts`
- `apps/api/src/middleware/scope-resolution/index.ts`
- `apps/api/src/modules/auth/admin/admin-auth.handlers.ts`
- `apps/api/src/modules/auth/member/member-auth.service.ts`
- `apps/api/src/modules/auth/member/member-otp.service.ts`
- `apps/api/src/modules/auth/shared/step-up-delivery.ts`
- `apps/api/src/modules/banners/handlers.ts`
- `apps/api/src/modules/claims/appeal-crypto.ts`
- `apps/api/src/modules/claims/claims.certificate-reminder.handlers.ts`
- `apps/api/src/modules/claims/later-approval-warnings.ts`
- `apps/api/src/modules/claims/r9-vote-crypto.ts`
- `apps/api/src/modules/claims/state-trustee-decision-crypto.ts`
- `apps/api/src/modules/data-export/handlers.ts`
- `apps/api/src/modules/field-worker-self/people.ts`
- `apps/api/src/modules/field-worker/brought-in-handlers.ts`
- `apps/api/src/modules/field-worker/errors.ts`
- `apps/api/src/modules/field-worker/handlers.ts`
- `apps/api/src/modules/life-events/handlers.ts`
- `apps/api/src/modules/marketplace/errors.ts`
- `apps/api/src/modules/member-moderation-appeals/handlers.ts`
- `apps/api/src/modules/member-moderation/handlers.ts`
- `apps/api/src/modules/news-blog/handlers.ts`
- `apps/api/src/modules/pariwar-provisioning/deploy-trigger.ts`
- `apps/api/src/modules/pool-fixed-amount/notification-hook.ts`
- `apps/api/src/modules/public-pages/abuse-rules.ts`
- `apps/api/src/modules/public-pages/handlers.ts`
- `apps/api/src/modules/reports/handlers.ts`
- `apps/api/src/modules/rules/notification-hook.ts`
- `apps/api/src/modules/surveys/handlers.ts`
- `apps/api/src/modules/tone-review/index.ts`
- `apps/api/src/modules/wa-opt-in/code-delivery.ts`
- `apps/api/src/server.ts`
- `apps/api/tests/integration/claims/cycle-freeze.spec.ts`
- `apps/api/tests/integration/field-worker-people.spec.ts`
- `apps/api/tests/integration/field-worker-visits.spec.ts`
- `apps/api/tests/integration/field-worker/number-role.spec.ts`
- `apps/api/tests/integration/field-worker/registration-exhaustion.spec.ts`
- `apps/api/tests/integration/field-worker/registration.spec.ts`
- `apps/api/tests/integration/medical/medical-disclose.spec.ts`
- `apps/api/tests/unit/field-worker-errors.test.ts`
- `apps/jobs/tests/captured-logs.test.ts` — NEW (code review round 2, CR2-P48)
- `apps/jobs/src/logger.ts`, `apps/jobs/tests/boot-logger.test.ts`, `apps/public/tests/logger-server.test.ts` — NEW (code review CR1-P21)
- `apps/api/tests/unit/log-sink-routing.test.ts` — NEW (code review CR1-P38 / P31 / P35)
- `apps/api/tests/unit/api-logger.test.ts` — NEW (code review CR1-P9 / P10 / P11 / P13 / P14 / P18)
- `apps/api/tests/unit/log-contract-fences.test.ts` — NEW
- `apps/api/tests/unit/marketplace-errors.test.ts`
- `apps/api/tests/unit/tone-review.test.ts`
- `apps/jobs/Dockerfile`
- `apps/jobs/eslint.config.js`
- `apps/jobs/package.json`
- `apps/jobs/src/audit/integrity-observability.ts`
- `apps/jobs/src/boot.ts`
- `apps/jobs/src/claim-ocr-parity.ts`
- `apps/jobs/src/claim-peer-mesh.ts`
- `apps/jobs/src/claim-shepherd-assign.ts`
- `apps/jobs/src/cycle-spawn.ts`
- `apps/jobs/src/data-export.ts`
- `apps/jobs/src/device-token-cleanup.ts`
- `apps/jobs/src/digilocker-cert-refresh.ts`
- `apps/jobs/src/identity-document-sweep.ts`
- `apps/jobs/src/matcher/matcher-worker.ts`
- `apps/jobs/src/member-lock-in-expiry.ts`
- `apps/jobs/src/member-renewal-lifecycle.ts`
- `apps/jobs/src/pool-spawn-trigger.ts`
- `apps/jobs/src/reports-export.ts`
- `apps/jobs/src/restoration-discipline.ts`
- `apps/jobs/src/scheduler/alert-sms-send.ts`
- `apps/jobs/src/scheduler/announcement-channel-post.ts`
- `apps/jobs/src/scheduler/claim-certificate-reminders.ts`
- `apps/jobs/src/scheduler/claim-contact-ladder-whatsapp.ts`
- `apps/jobs/src/scheduler/claim-contact-ladder.ts`
- `apps/jobs/src/scheduler/claim-correction-closure.ts`
- `apps/jobs/src/scheduler/claim-correction-reminders.ts`
- `apps/jobs/src/scheduler/claim-dlt-sms-send.ts`
- `apps/jobs/src/scheduler/claim-peer-mesh-requests.ts`
- `apps/jobs/src/scheduler/claim-peer-mesh-wa-reminders.ts`
- `apps/jobs/src/scheduler/claim-suspicion-notices.ts`
- `apps/jobs/src/scheduler/claim-suspicion-staff-emails.ts`
- `apps/jobs/src/scheduler/close-cycle-alert.ts`
- `apps/jobs/src/scheduler/contribution-notify-triggers.ts`
- `apps/jobs/src/scheduler/contribution-notify.ts`
- `apps/jobs/src/scheduler/contribution-providers.ts`
- `apps/jobs/src/scheduler/cycle-open-alert.ts`
- `apps/jobs/src/scheduler/disaster-framing.ts`
- `apps/jobs/src/scheduler/field-worker-code-sms.ts`
- `apps/jobs/src/scheduler/field-worker-move-request-escalation.ts`
- `apps/jobs/src/scheduler/field-worker-notice-emails.ts`
- `apps/jobs/src/scheduler/helpdesk-reply-notify.ts`
- `apps/jobs/src/scheduler/memorial-takedown-approver-emails.ts`
- `apps/jobs/src/scheduler/memorial-takedown-overdue.ts`
- `apps/jobs/src/scheduler/moderation-notify.ts`
- `apps/jobs/src/scheduler/module-activation.ts`
- `apps/jobs/src/scheduler/module-archive.ts`
- `apps/jobs/src/scheduler/module-lead-handoff.ts`
- `apps/jobs/src/scheduler/news-publish.ts`
- `apps/jobs/src/scheduler/survey-publish.ts`
- `apps/jobs/src/shepherd-notification-hook.ts`
- `apps/jobs/src/sms-delivery-correlator.ts`
- `apps/jobs/src/sms-delivery-prune.ts`
- `apps/jobs/src/sms-delivery-silence.ts`
- `apps/jobs/src/tg-webhook-processor.ts`
- `apps/jobs/src/wa-webhook-processor.ts`
- `apps/jobs/tests/_captured-logs.ts` — NEW
- `apps/jobs/tests/alert-sms-send.test.ts`
- `apps/jobs/tests/claim-contact-ladder-live.test.ts`
- `apps/jobs/tests/claim-contact-ladder-whatsapp.test.ts`
- `apps/jobs/tests/claim-correction-send.test.ts`
- `apps/jobs/tests/contribution-notify-triggers.test.ts`
- `apps/jobs/tests/contribution-providers.test.ts`
- `apps/jobs/tests/disaster-framing.test.ts`
- `apps/jobs/tests/field-worker-code-sms-live.test.ts`
- `apps/jobs/tests/field-worker-code-sms.test.ts`
- `apps/jobs/tests/member-renewal-fee-optional.test.ts`
- `apps/jobs/tests/member-renewal-fee-reader.test.ts`
- `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts`
- `apps/jobs/tests/moderation-notify.test.ts`
- `apps/jobs/tests/module-activation.test.ts`
- `apps/jobs/tests/module-archive.test.ts`
- `apps/public/Dockerfile`
- `apps/public/astro.config.mjs`
- `apps/public/eslint.config.js`
- `apps/public/package.json`
- `apps/public/src/lib/logger.server.ts` — NEW
- `apps/public/src/lib/well-known.server.ts`
- `apps/public/src/middleware.ts` — NEW
- `apps/public/tests/well-known-endpoints.test.ts`
- `docs/knowledge-transfer/adr-index.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/runbooks/README.md`
- `docs/runbooks/observability-log-sink.md` — NEW
- `infra/dokploy/compose.yaml`
- `infra/dokploy/ops-agent.yaml` — NEW
- `infra/gcp/.terraform-plan-expectations.md`
- `infra/gcp/README.md`
- `infra/gcp/logging.tf` — NEW
- `infra/gcp/outputs.tf`
- `infra/gcp/variables.tf`
- `packages/bank-parsers/eslint.config.js`
- `packages/channels/eslint.config.js`
- `packages/channels/package.json`
- `packages/channels/src/audit.ts`
- `packages/contracts/eslint.config.js`
- `packages/domain/eslint.config.js`
- `packages/domain/package.json`
- `packages/domain/src/audit/kms-audit-hook.ts`
- `packages/domain/src/banners/audience.ts`
- `packages/domain/src/claim/correction-queue-read.ts`
- `packages/domain/src/claim/death-certificate-review-read.ts`
- `packages/domain/src/claim/suspicion-refusal-persist.ts`
- `packages/domain/src/db.ts`
- `packages/domain/src/marketplace/shelf.ts`
- `packages/domain/src/member/renewal-scheduler.ts`
- `packages/domain/src/news-blog/audience.ts`
- `packages/domain/src/notifications/delivery.ts`
- `packages/domain/src/notifications/pool-identity.ts`
- `packages/domain/src/notifications/push-invalidation.ts`
- `packages/domain/src/pool/member-drive-detail.ts`
- `packages/domain/src/pool/member-drive-list.ts`
- `packages/domain/src/pool/sahyog-vivran-read.ts`
- `packages/domain/src/questionnaire-versions/read.ts`
- `packages/domain/src/secrets.ts`
- `packages/domain/src/surveys/audience.ts`
- `packages/domain/tests/db.test.ts`
- `packages/domain/tests/integration/claim/ground-inspection-questionnaire.spec.ts`
- `packages/domain/tests/integration/questionnaire-versions/read.spec.ts`
- `packages/domain/tests/integration/questionnaire-versions/write.spec.ts`
- `packages/edge/eslint.config.js`
- `packages/edge/package.json`
- `packages/edge/src/turnstile.ts`
- `packages/eslint-config-twt/index.js`
- `packages/eslint-config-twt/index.test.js`
- `packages/events/eslint.config.js`
- `packages/i18n/eslint.config.js`
- `packages/logger/eslint.config.js` — NEW
- `packages/logger/package.json` — NEW
- `packages/logger/src/capture.ts` — NEW
- `packages/logger/src/censor-keys.ts` — NEW
- `packages/logger/src/censor.ts` — NEW
- `packages/logger/src/create-logger.ts` — NEW
- `packages/logger/src/index.ts` — NEW
- `packages/logger/src/levels.ts` — NEW
- `packages/logger/src/log-context.ts` — NEW
- `packages/logger/src/process-logger.ts` — NEW
- `packages/logger/tests/censor-derivation.test.ts` — NEW
- `packages/logger/tests/censor.test.ts` — NEW
- `packages/logger/tests/levels.test.ts` — NEW
- `packages/logger/tests/logger.test.ts` — NEW
- `packages/logger/tsconfig.json` — NEW
- `packages/logger/vitest.config.ts` — NEW
- `packages/niyamavali-engine/eslint.config.js`
- `packages/platform-adapters/eslint.config.js`
- `packages/queue/eslint.config.js`
- `packages/queue/package.json`
- `packages/queue/src/index.ts`
- `packages/queue/tests/bind-work-log-context.test.ts` — NEW
- `packages/tokens/eslint.config.js`
- `packages/ui/eslint.config.js`
- `packages/validity-service/eslint.config.js`
- `pnpm-lock.yaml`

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-18 | Created by `bmad-create-story 14.7a` at `29d4fa50`; DL1–DL10 PROPOSED; ⛔ Panel question (§0). |
| 1.1 | 2026-12-18 | Validated (all findings applied). §0 corrected: whether the platform log store receives personal data is 14.7-CR1-W4's (counsel + Panel), ⛔ the author's — new **DL11** (mixed; ⭐ write the W4 note, apply waits) and the `-607` row read with the re-send note's read-with line. New **DL12** (`apps/public` is a third server process). DL7 rebuilt on the documented sink facts (G20: `gcplogs` = string payload + DEFAULT severity + a daemon key off GCE; Ops Agent = GCE only, keyless) with the host-location FACT asked first; bucket `location = asia-south1`. DL4: censor in `formatters.log` runs BEFORE serializers ⇒ plain objects only, copy-on-write, serializer-owned keys skipped, bindings censored, `hooks.logMethod`, own `err` serializer; exact (⛔ substring) matching. DL3: patch `work` on the instance (⛔ `Proxy` — `#private`), three overloads, `new PgBoss(` fence. DL1: process logger `setProcessLogger` / `getLogger()` for shared code; `captureLogger()`. DL5: `resolveApiLoggerOptions` + test-only `logLevel`. DL6: real closure (+ `niyamavali-engine`), `**/scripts/**` / `drizzle.config.ts` / seven CLI files by path; `pino` ban as a fence (flat-config options do not merge). AC3 commands written out with `-P` (Apple `git grep -E` ignores `\s` / `\b`); AC7 AST parse + `CENSOR_DERIVATION_EXCEPTIONS`. New G18–G23; counts corrected (API 60 = 32 reachable + 1 type-only file, jobs 213 — the comment filter is `(//|/?\*)`, total 284, domain 18 files); six more deferred items named; G16 adds ADR-0048; `-047` status, N1's footgun cite, G12's retention wording, TR8 / G19 (runtime images run nowhere today — D-14, CR-D2-1.12). Patch review: `child` wrapped for bindings (pino resets `formatters.bindings` per child); Drizzle detected by `constructor.name` / own `query` + `params`, its driver fields read from `cause`, AC6 plants a REAL `DrizzleQueryError`; `hooks.logMethod` also covers `({ err })`; error-like values at any depth to the `err` serializer, class instances as own enumerable properties; SQLSTATE needs `severity` / `routine`; non-Error `error` values unchanged; AC1 / Task 2.1 process-logger order + test logger; AC5 `bindWorkLogContext` seam + a real-instance `#private` leg with a Proxy mutant; DL11 B reworded to a reading (⛔ a classification) and ADR-0048 row (d) cited; DL7 A catch-all regional bucket; `CENSOR_DERIVATION_EXCEPTIONS` with `non-pii` / `stored-form-only`. |
| 1.2 | 2026-12-18 | Task 0.3: amended to `-609` (`25e23f8b`) — every DL ⭐ A, the host a GCE VM in `asia-south1`; the decision placeholder now reads `-609`; Build decisions marked ANSWERED (options kept as the record); Panel question = the W4 note; AC9's DL7-D branch and AC11's "if DL11 A" conditions resolved; G12 points at `-609` item 1; Task 0.1–0.4 checked; Task 0.5 corrected (English note to the trustees, ⛔ a Hindi member-copy draft). |
| 1.3 | 2026-12-18 | Task 0.5: the W4 Panel note WRITTEN, ⛔ sent (`4aa5743f`). CORRECTED: v1.1 / v1.2 said the 14.7 re-send note TOLD the Panel the platform log store was open — that read-with line was added at `a0f1349b`, after the note was sent (`0290acb2`) and ruled (`-607`); the Panel saw only *"the system logs (built by us)"* need no lawyer. Dated lines added (§0 header, the `-607` source row, DL11 B's cost, previous-story intelligence); `-609` carries its own dated correction (`57c46857`). The DL11 question BigDev answered carried the same wrong phrase in B's cost; BigDev chose A. |
| 1.4 | 2026-12-18 | `bmad-dev-story 14.7a`: Tasks 1–7 built (1.1–1.4) and 1.5 authored, ⛔ applied; AC1–AC12 evidence in the Debug Log (mutants, AC3 commands at `9fa19c9c`, terraform validate, the built public server); records written (Row 72 (g) BUILT + AUTHORED, ⛔ MET); Status → review. |
| 1.5 | 2026-12-18 | The W4 Panel note SENT by BigDev (*"note sent"*) — SENT line in its header (body unedited); deferred-work 14.7-CR1-W4 dated line. ⛔ ruled. Row stays review. |
| 1.6 | 2026-12-18 | The W4 note RULED — `-610` (Trustee-ratified, DR + KB, option A): no lawyer needed for the platform log store; records applied (note ruling block, deferred-work, Row 72 (g) line, runbook, infra comments). Row stays review. |
| 1.7 | 2026-12-18 | `bmad-code-review 14.7a`, round 1, CHUNK 1 of 4 (`packages/logger` + `packages/queue`): 0 decision, 8 patch (P1–P8, APPLIED, uncommitted), 3 defer (14.7a-CR1-W1..W3), 19 dismissed; `### Review Findings` + deferred-work section; Debug Log AC5 line corrected. Chunks 2–4 NOT yet reviewed; row stays review. |
| 1.8 | 2026-12-18 | `bmad-code-review 14.7a`, round 1, CHUNK 2 of 4 (`apps/api` + `domain` / `edge` / `channels`): 0 decision, 11 patch (P9–P19, APPLIED, uncommitted), 3 defer (14.7a-CR1-W4..W6), 17 dismissed; two dated Debug Log corrections (CR1-P17); NEW `apps/api/tests/unit/api-logger.test.ts`; `bootApiLogger` / `fastifyLoggerOptions` / `installTestProcessLogger` added to `apps/api/src/logger.ts`. Chunks 3–4 NOT yet reviewed; row stays review. |
| 1.9 | 2026-12-18 | `bmad-code-review 14.7a`, round 1, CHUNK 3 of 4 (`apps/jobs`, `apps/public`, the ESLint preset, the fences): D1 ANSWERED (option A, BigDev: *"A"*), 8 patch + P28 (P20–P28, APPLIED, uncommitted), 2 defer (14.7a-CR1-W7, W8), 16 dismissed; NEW `apps/jobs/src/logger.ts`, `apps/jobs/tests/boot-logger.test.ts`, `apps/public/tests/logger-server.test.ts`; `@twt/logger` `scrubFreeText`; `jobsServerConfig`; dated Debug Log corrections (CR1-P27). Chunk 4 NOT yet reviewed; row stays review. |
| 1.10 | 2026-12-18 | `bmad-code-review 14.7a`, round 1, CHUNK 4 of 4 (`infra`, compose, the runbook, the records): D2 ANSWERED (option A, BigDev: *"1 A"*) and recorded as `-611` (AUTHOR-COMMIT, committed ALONE `4e1e4286` before the files it governs), 10 patch (P29–P38, APPLIED, uncommitted), 2 defer (14.7a-CR1-W9, W10), 14 dismissed; NEW `apps/api/tests/unit/log-sink-routing.test.ts`; `logging.tf` catch-all filter, `depends_on`, validations, preconditions; Ops Agent timestamp + message mapping; admin `logging:`; runbook rewritten; ledger `2026-12-18n`. ALL FOUR chunks reviewed; row stays review. |
| 1.11 | 2026-12-18 | `bmad-code-review 14.7a`, ROUND 2 (the round-1 patches): 0 decision, 11 patch (P39–P49, APPLIED, uncommitted), 3 defer (14.7a-CR1-W11..W13), 20 dismissed; `-612` (AUTHOR-COMMIT, committed ALONE `756f2e7a`, after the code it records — D1 = A); NEW `apps/jobs/tests/captured-logs.test.ts`; corrections to the P6 / P20 / P34 / P25 notes and the Debug Log `.terraform` line; AC1 / AC8 pointers. Row stays review. |
