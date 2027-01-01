// @twt/queue — the ONE pg-boss client construction + the cross-cutting job
// contract every queue consumer reuses (Story 1.12, DD-3).
//
// AR-5 wants a single Postgres-backed queue reused by every consumer (cycle spawn,
// reconciliation matcher, channel dispatcher, integrity-check, mirror push) instead
// of each surface re-inventing background-work plumbing. This package is that
// land-once shape:
//   - `createQueueClient` — the only sanctioned way to construct pg-boss, with the
//     `pgboss` schema isolation (§5.11), Cloud-SQL SSL posture, and error discipline
//     baked in once.
//   - `stopQueueClient` — the graceful drain helper (SIGTERM path).
//   - `JobEnvelope` — the metadata contract carried across the queue boundary
//     (§context-propagation: ALS does NOT cross pg-boss; payloads carry the envelope).
//     ⚠ Corrected by Story 14.7a: nothing REHYDRATES the request ALS at job entry (it
//     never did — `apps/jobs/src/data-export.ts` says so); handlers read envelope fields
//     by hand. What IS bound per run is the LOG context: `bindWorkLogContext` (below)
//     puts `queue`, `jobId` / `jobIds` and an envelope's `traceId` on every line.
//   - `QUEUE_NAMES` — the queue-name registry (constants), so names are declared
//     once and never stringly-typed at call sites.
//
// This package has NO dependency on @twt/domain — it is a pure pg-boss wrapper +
// shared types. Consumers (apps/jobs, apps/api) import @twt/queue and @twt/domain
// independently (apps cannot depend on apps; this is the shared seam between them).

import { PgBoss } from 'pg-boss';
import { getLogger, runWithLogContext, type LogContext } from '@twt/logger';

// Re-export the pg-boss types consumers need so worker/enqueue code imports the job
// contract from ONE place (@twt/queue) rather than reaching into pg-boss directly.
export type {
  Job,
  WorkHandler,
  WorkOptions,
  SendOptions,
  ScheduleOptions,
  StopOptions,
} from 'pg-boss';

/** The configured queue client type — a constructed pg-boss instance. */
export type QueueClient = PgBoss;

// ── Queue-name registry (DD-3) ────────────────────────────────────────────────
// One constant per queue. Downstream stories ADD entries here; they never inline a
// queue-name string literal at a `work()` / `send()` / `schedule()` call site.
export const QUEUE_NAMES = {
  /**
   * TTL cleanup vacuum for the idempotency_keys table (Story 1.12, AC-5). The
   * first pg-boss cron consumer — proves the cron + worker-registration substrate
   * end-to-end. Job class C (background) per architecture §1.4.
   */
  IDEMPOTENCY_VACUUM: 'idempotency.vacuum',
  /**
   * Daily DigiLocker issuer-certificate refresh (Story 3.3b, AC5.2 / ADR-0026 Category-5).
   * Invokes `kyc.refreshDigiLockerCerts()`, bumping `digilocker_public_certs.fetched_at` so
   * the two-window staleness budget means something. NOT fail-closed on a refresh failure
   * (§2.8): the last-good cert is trusted within budget. Job class C (background).
   */
  DIGILOCKER_CERT_REFRESH: 'digilocker.cert_refresh',
  /**
   * Daily renewal-lifecycle tick (Story 3.8, AC1/AC3). The FIRST emitter of the member grace
   * transitions (member.valid_through_reached / grace_entered / grace_expired) over an INDEXED candidate
   * scan, + the source of the renewal-reminder nudges. System actor (SIE; actorId=null). Job class C.
   */
  MEMBER_RENEWAL_LIFECYCLE: 'member.renewal_lifecycle',
  /**
   * Hourly lock-in expiry tick (Story 3.14, AC8; `2026-12-12-582` DL2). The FIRST emitter of `member.lock_in_expired`:
   * `lock-in` → `active` (identity verified) or `pending-valid` (not). System actor (actorId=null). Job class C.
   */
  MEMBER_LOCK_IN_EXPIRY: 'member.lock_in_expiry',
  /**
   * Reserved renewal-reminder nudge queue (Story 3.8, AC1 / Decision 5; FR-23). The renewal-lifecycle
   * tick publishes RenewalReminderNudge intents here at +30/60/75/89 past valid_through; a no-op/log
   * sink consumes them until Epic 5 (Story 5-1 central dispatcher) lands its channel-delivery worker.
   * Idempotent per cycle via the send-time singletonKey ({member}-{cycle}-{offset}). Job class C.
   */
  RENEWAL_REMINDER: 'member.renewal_reminder',
  /**
   * Member data-export ZIP build (Story 3.11, FR-95 / AC1). The FIRST request-path producer: the API
   * enqueues this when a member requests a data export; the apps/jobs worker assembles the seven-file
   * human-readable ZIP off the request path + stores it envelope-encrypted at rest. Job class B
   * (priority) per architecture §1.4 ("Data export (FR-95): pg-boss job (Class B priority)").
   */
  DATA_EXPORT_BUILD: 'member.data_export.build',
  /**
   * Member data-export TTL/consume hygiene vacuum (Story 3.11, AC5). Zeroes `artifact_ciphertext` for
   * consumed/expired exports (PII hygiene — the artifact holds the member's full decrypted PII set) and
   * flips past-window rows → `expired`. Mirrors IDEMPOTENCY_VACUUM. Job class C (background).
   */
  DATA_EXPORT_VACUUM: 'member.data_export.vacuum',
  /**
   * FR-12A validity-cache GC sweep (Story 4.8, Task 4). DELETEs `member_validity_cache` rows older than a
   * small multiple of the 60s TTL — storage hygiene ONLY (an expired row is already unservable via the
   * read-path TTL guard; amendment epoch bumps + member-state changes orphan rows no read will address).
   * Mirrors IDEMPOTENCY_VACUUM (a single idempotent DELETE on the BYPASSRLS service pool). Job class C.
   */
  VALIDITY_CACHE_GC: 'validity_cache.gc',
  /**
   * Push device-token stale/invalid cleanup (Story 5.2, AC5). DELETEs `member_device_tokens` rows that
   * are `stale` past 7d or `invalid` past 30d (provisional operational defaults — not policy-derived).
   * Storage hygiene: reclaims dead Tier-1 ciphertext for tokens the app-open rebuild superseded or a
   * Firebase not-registered error killed. Mirrors IDEMPOTENCY_VACUUM (a single idempotent DELETE on the
   * BYPASSRLS service pool). Job class C (background).
   */
  DEVICE_TOKEN_CLEANUP: 'member.device_token.cleanup',
  /**
   * WhatsApp inbound-webhook processing + opt-in expiry sweep (Story 5.4, Task 5). A scheduled drain of the
   * `wa_inbound_webhook_events` §3.11 queue table: per persisted event it matches an inbound message to a
   * PENDING opt-in (→ ACTIVE + consent), handles STOP (→ every yes on the number ended) / Meta 131050 (→
   * BLOCKED_BY_META), and consumes 5.3's mapMetaStatus + upsertWaSendStatus for status callbacks; plus a
   * stale-PENDING sweep (→ EXPIRED_24H_WINDOW; Story 5.12: an ACTIVE yes never expires). Best-effort, cross-tenant on the BYPASSRLS
   * service pool. Job class C (background).
   */
  WA_WEBHOOK_PROCESSOR: 'wa.webhook_processor',
  /**
   * Telegram inbound-update processing + opt-in stale-PENDING sweep (Story 5.5, Task 7). A scheduled drain of
   * the `telegram_inbound_webhook_events` §3.11 queue table: per persisted update it matches a bot `/start
   * <code>` to a PENDING opt-in (→ ACTIVE + consent, capturing chat_id), handles `/stop` (→ REVOKED) and a
   * `my_chat_member` block (→ BLOCKED); plus a stale-PENDING sweep (→ EXPIRED — NO past-window sweep, Telegram
   * has no window). Best-effort, cross-tenant on the BYPASSRLS service pool. Job class C (background).
   */
  TELEGRAM_WEBHOOK_PROCESSOR: 'telegram.webhook_processor',
  /**
   * Death-certificate OCR + parity evaluation (Story 6.5, Task 4). The API upload endpoint
   * enqueues this after storing the document bytes in object storage (send-only producer);
   * the apps/jobs worker fetches the bytes by key, runs the `OcrProvider`, evaluates parity
   * against the deceased member's KYC record, upserts the `claim_documents` metadata row, and
   * advances the claim `intake_converged → documents_pending` via `claim.documents_received`.
   * Idempotent (one doc row per (claim, document_type); the append is skipped once the claim
   * is already `documents_pending`). A provider/parse failure is non-blocking (→ `ambiguous` +
   * verifier review; AR-61). Job class B (request-triggered) per architecture §1.4.
   */
  CLAIM_OCR_PARITY: 'claim.ocr_parity',
  /**
   * Peer-mesh deterministic selection + ping (Story 6.6, Task 5; Story 6.36). Enqueued by the
   * OCR-parity worker AFTER it advances the claim to `documents_pending` (singletonKey =
   * claim_case_id — ⚠ INERT on this queue's standard policy (Story 6.36 AC8); a double select is
   * prevented by the claim lock the worker takes first, then its one-selection-per-claim probe).
   * The worker selects up to five members from the deceased's workplace, otherwise the people they
   * named, otherwise nobody (`workplace_named_v1`), persists the immutable selection snapshot, emits
   * `claim.peer_mesh_pinged` — or `claim.peer_mesh_none_to_ask` when nobody can be asked — (→
   * verification_in_progress), records ONE delivery-neutral ping intent per selected member
   * (Decision D1 — no live fan-out), and enqueues the window job only while someone is asked.
   * Idempotent (one selection per claim). Job class B (request-triggered).
   */
  CLAIM_PEER_MESH_SELECT: 'claim.peer_mesh_select',
  /**
   * Peer-mesh response-window expiry → AR-61 fallback disposition (Story 6.6, Task 6). Enqueued
   * DELAYED by the select worker (startAfter = the response window; singletonKey = claim_case_id).
   * On fire it counts DISTINCT `claim.peer_mesh_responded` events: ≥3 → outcome `sufficient`;
   * <3 → `insufficient_responses_fallback` (ground-inspection-primary; operator signal). NEVER
   * auto-denies, NEVER advances state past `verification_in_progress`. Idempotent (re-fire
   * recomputes the same outcome from the same event count). Job class C (scheduled/delayed).
   * ⭐ Story 6.27a (PM8; re-pin 2026-10-12): the outcome no longer closes answering — an answer is taken while an approval
   * is still to come (the answer window), and one arriving after the outcome resolved does ⛔ not recount it (monotonic).
   */
  CLAIM_PEER_MESH_WINDOW: 'claim.peer_mesh_window',
  /**
   * Human shepherd assignment (Story 6.12, Task 4). Enqueued by the peer-mesh SELECT worker AFTER it
   * commits `claim.peer_mesh_pinged` or (Story 6.36) `claim.peer_mesh_none_to_ask` (→
   * verification_in_progress) — via an injected enqueue callback wired
   * in boot.ts (the OCR→SELECT cross-file precedent), NEVER a direct `boss.send` inside the frozen 6.6
   * file, so assignment failure gets its OWN retry/DLQ envelope and never couples into the selection tx.
   * The worker resolves the deceased's posting district, picks the least-loaded CONTACTABLE in-scope
   * district_admin (deterministic tiebreak), emits `claim.shepherd_assigned` (identity annotation) +
   * inserts the live assignment row, and on an empty/ineligible pool routes to the AR-61 fallback
   * (injected resolver). Idempotent (advisory lock + pre-write live-assignment check + partial-unique).
   * singletonKey = claim_case_id. Job class B (request-triggered).
   */
  CLAIM_SHEPHERD_ASSIGN: 'claim.shepherd_assign',
  /**
   * Pool spawn saga — PARENT job (Story 7.3, Task 5). Enqueued once per cycle-freeze commit by
   * the apps/api post-commit PoolSpawnTrigger (send-only; singletonKey = cycle_id). The parent
   * worker validates the committed set, reserves N display names + allocates the N-wide canonical
   * identifier range (idempotently, via the keyed store), derives N deterministic pool ids, and
   * fans out N `cycle.spawn.child` jobs. Job class A (cycle-open burst) per architecture §1.4.
   */
  CYCLE_SPAWN_PARENT: 'cycle.spawn.parent',
  /**
   * Pool spawn saga — CHILD job (Story 7.3, Task 5). One per pool, dispatched CONCURRENTLY (no
   * inter-pool serialization — architecture capacity envelope). singletonKey = `${cycle_id}:${pool_index}`.
   * The child spawns its pool (the projector `pool.spawned` + snapshot) in its own short tx, then —
   * in a second tx under a cycle advisory lock — checks whether it was the LAST to commit and, if
   * so, appends the single `cycle.frozen` event (the atomic commit point). Idempotent + re-runnable
   * in isolation. Job class A (cycle-open burst).
   */
  CYCLE_SPAWN_CHILD: 'cycle.spawn.child',
  /**
   * Cycle-open alert trigger — one per cycle-freeze (Story 8.1, Task 8). Enqueued POST-COMMIT
   * by the cycle-spawn CHILD worker the instant `finalizeCycleIfComplete` emits `cycle.frozen`
   * (the primary path), and re-enqueued by the self-healing recovery sweep for any cycle that
   * has a cycle.frozen but no minted alert (D4 — enqueue primary, sweep recovery). singletonKey
   * = cycle_id (at-least-once; the mint is idempotent by deriveAlertId, so a redelivery no-ops).
   * The worker loads the cycle.frozen payload, resolves the AR-18 time_critical signal, and mints
   * the alert draft → frozen → published → live (alert.openCycleAlert). Job class A (cycle-open burst).
   */
  CYCLE_OPEN_ALERT: 'cycle.open.alert',
  /**
   * Cycle-open alert RECOVERY sweep — the self-healing cron (Story 8.1, Task 8; D4). Scans for
   * cycle streams that carry a `cycle.frozen` but have no minted alert (a dropped/failed primary
   * enqueue) and re-enqueues CYCLE_OPEN_ALERT for each. RECOVERY-ONLY — the post-commit enqueue is
   * the normal route; this exists to heal a lost job, NOT to be the hot path. Cross-tenant scan on
   * the BYPASSRLS service pool, bounded per run. Job class C (background cron).
   */
  CYCLE_OPEN_ALERT_SWEEP: 'cycle.open.alert.sweep',
  /**
   * Close-of-cycle emitter — the `alert.closed` producer (Story 8.14; FR-22's hard Day-15 close).
   *
   * ⚠ Unlike every OTHER `*.sweep` queue in this list, this one is the PRIMARY mechanism, not a
   * recovery net. The 8.1 D4 "enqueue primary, sweep recovery" split exists because a cycle FREEZE
   * is an event you can hook post-commit. A Day-15 close is a TIME boundary with nothing to hook —
   * so the periodic sweep IS the producer. Do not copy the recovery framing onto it.
   *
   * Scans `live` alerts cross-tenant on the BYPASSRLS service pool, prefiltered by
   * `cycle_freeze_commits.committed_at`, and closes each whose authoritative `cycle.frozen`
   * `attestation.committed_at` + `CYCLE_WINDOW_DAYS` has elapsed — through the domain's
   * `closeCycleAlert`, i.e. the same `projectAlertState` writer the cycle-open path uses. Bounded per
   * run with a non-silent cap alarm; the close is idempotent (a redelivery no-ops on the not-`live`
   * precondition, a concurrent double-tick loses the `(stream_id, event_version)` race benignly), so
   * at-least-once delivery is safe. Job class C (background cron).
   */
  CLOSE_CYCLE_ALERT_SWEEP: 'close.cycle.alert.sweep',
  /**
   * The settle sweep (Story 7.12) — the `pool.settled` + `alert.settled` PRODUCER, hourly IST. PRIMARY, like the close sweep: "the
   * checking period has passed" is a time boundary with nothing to hook.
   *
   * Pages through EVERY `closed` alert cross-tenant on the BYPASSRLS service pool (⛔ a capped batch — a drive that is never fully
   * checked must not hide the next one) and calls the domain's `settleCycleIfReconciled` in one transaction per cycle. A pool settles
   * when its checking period has passed, a statement uploaded after the close has been read, and every entered UTR is confirmed or
   * rejected. Idempotent (the alert row is locked first), so at-least-once delivery is safe. Job class C (background cron).
   */
  SETTLE_CYCLE_SWEEP: 'settle.cycle.sweep',
  /**
   * Contribution-loop cycle-open notification — the PARENT fan-out job (Story 8.8, Task 5). Enqueued
   * POST-COMMIT by the CYCLE_OPEN_ALERT worker the instant the alert reaches `live` (the primary
   * path), and re-enqueued by the contribution-notify recovery sweep for any live alert whose
   * fan-out never ran (the 8.1 D4 enqueue-primary/sweep-recovery pattern, reused). singletonKey =
   * alert_id. The parent pages the cycle's pools from the latest persisted assignment snapshot and
   * fans out ONE child job per pool — a cycle-open at TWT-Bihar scale (N≈50 pools × M≈4L members) is
   * never one job and never one unbounded query. Job class A (cycle-open burst).
   */
  CONTRIBUTION_NOTIFY_CYCLE_OPEN: 'contribution.notify.cycle_open',
  /**
   * Contribution-loop notification — the per-pool CHILD fan-out job (Story 8.8, Tasks 5/6). One per
   * pool, dispatched concurrently; the child chunks its pool's roster and runs the live
   * `dispatch()` cascade per member. singletonKey = `${alert_id}:${pool_id}` (cycle-open) or
   * `${alert_id}:${pool_id}:${cycle_day}` (deadline reminder). Serves BOTH triggers so there is ONE
   * fan-out definition, not two: the payload's `kind` selects the copy + the idempotency scope. Every
   * member send is idempotent on `(alert_id, member_id, scope)` via the Story 1.12 keyed store, so a
   * redelivered job / retried batch / recovery sweep never produces a second send. Job class A.
   */
  CONTRIBUTION_NOTIFY_POOL_BATCH: 'contribution.notify.pool_batch',
  /**
   * Contribution-loop cycle-open notification RECOVERY sweep — the self-healing cron (Story 8.8, Task
   * 5; the 8.1 D4 enqueue-primary/sweep-recovery pattern reused). Scans `live` alerts whose fan-out
   * left NO idempotency-key trace (a dropped/failed primary enqueue) and re-enqueues the parent.
   * RECOVERY-ONLY — the post-commit enqueue in `cycle-open-alert.ts` is the hot path; this exists to
   * heal a lost job, NOT to be the normal route. Cross-tenant scan on the BYPASSRLS service pool,
   * bounded per run with a non-silent cap alarm. Job class C (background cron).
   */
  CONTRIBUTION_NOTIFY_CYCLE_OPEN_SWEEP: 'contribution.notify.cycle_open.sweep',
  /**
   * Contribution-loop deadline-reminder cadence — the daily scheduled sweep (Story 8.8, Task 6). Runs
   * once per IST day, scans `live` alerts cross-tenant on the BYPASSRLS service pool, computes each
   * cycle's day from the cycle-freeze `committed_at` + `CYCLE_WINDOW_DAYS` (the SAME D5 seam the My
   * Pool card uses), and enqueues per-pool CHILD jobs only on cycle-days 5 / 10 / 13 / 14. Bounded per
   * run with a non-silent cap alarm. Job class C (background cron).
   */
  CONTRIBUTION_DEADLINE_REMINDER_SWEEP: 'contribution.deadline_reminder.sweep',
  /**
   * Contribution-confirmed notification (Story 8.8, Task 7) — the EPIC-9 SEAM. Enqueued by Epic 9
   * post-commit when it emits `contribution.confirmed`; the worker builds the
   * `contribution_confirmed` alert and runs the same live fan-out. There is DELIBERATELY no cron and
   * no recovery sweep on this queue: `contribution.confirmed` is Epic 9's exclusive producer and is
   * unbuilt, and a producer-less scheduled worker is the anti-pattern Story 5.6 named. When Epic 9
   * lands its producer the notification fires with ZERO changes to Story 8.8's code. Job class B
   * (request/event-triggered).
   */
  CONTRIBUTION_NOTIFY_CONFIRMED: 'contribution.notify.confirmed',
  /**
   * Contribution-MISMATCH notification (Story 9.7, Task 5; FR-30/FR-32 "member notified") — the reconciles-
   * an-8.8-gap seam. 8.8 shipped only the CONFIRMED seam; 9.7 owns the mismatch seam. Enqueued POST-COMMIT,
   * best-effort, from the Story 9.4 matcher worker's mismatch branch when it emits
   * `contribution.reconciliation-mismatch`; the worker builds the RESERVED `contribution_mismatch` alert
   * (deep-linking to `contributions/:pool_id`) and runs the same live fan-out. Like CONTRIBUTION_NOTIFY_
   * CONFIRMED there is DELIBERATELY no cron and no recovery sweep: the matcher's own 4h recovery sweep
   * re-runs the mismatch path, so a dropped notify heals on the next verdict tick. A failed enqueue NEVER
   * fails the committed mismatch verdict (the 8.8 confirmed-seam D6 posture). Job class B (event-triggered).
   */
  CONTRIBUTION_NOTIFY_MISMATCH: 'contribution.notify.mismatch',
  /**
   * Reconciliation UTR matcher — one job per cycle (Story 9.4, Task 3). Enqueued POST-COMMIT by the apps/api
   * bank-statement upload (the D7 enqueue-primary latency optimizer — a new statement is the only thing that
   * changes match outcomes) AND re-enqueued by the recovery cron sweep (the contracted "cron 6×/day"). The
   * worker resolves the cycle's `live` or `closed` alert (Story 7.12 — a statement may arrive after the close), re-parses + persists each pool's uploaded statements (AR-45 blob
   * fetch), runs the pure `matchPool` per pool, and appends `contribution.confirmed` (green) /
   * `contribution.reconciliation-mismatch` (red) on the alert stream. Every verdict is idempotent on the
   * (member, alert, entry) keyed-store claim + the monotonic pre-read, so at-least-once delivery from either
   * path is safe. singletonKey = cycle_id. Job class B (operational SLA — architecture §matcher cron).
   */
  RECONCILIATION_MATCH: 'reconciliation.match',
  /**
   * Reconciliation matcher RECOVERY sweep — the contracted "cron 6×/day" (every 4h IST) (Story 9.4, Task 3;
   * Decision D7). Scans LIVE alerts, then every `closed` one page by page (Story 7.12), cross-tenant on the BYPASSRLS service pool and re-enqueues
   * RECONCILIATION_MATCH per cycle — the primary "cron 6×/day" mechanism that heals a dropped post-commit
   * enqueue + catches any live or closed pool with unmatched attestations (the 8.1 D4 enqueue-primary/sweep-recovery
   * pattern). Bounded per run with a non-silent cap alarm. Job class C (background cron).
   */
  RECONCILIATION_MATCH_SWEEP: 'reconciliation.match.sweep',
  /**
   * Pending-match RETRY reminder cadence — the hourly scheduled sweep (Story 9.10, Task 3). The FIFTH
   * contribution-notify trigger, riding the SAME `CONTRIBUTION_NOTIFY_POOL_BATCH` child queue as
   * cycle-open/deadline-reminder (the `ContributionNotifyKind` union gains `pending_match` /
   * `pending_match_escalated`). Scans `live` alerts (⛔ `closed` ones since Story 7.12, DL9) cross-tenant on the BYPASSRLS
   * service pool, resolves each pool's pending-match members, buckets by tier (>4h soft / >24h escalated),
   * and enqueues per-(pool,tier) batches. Each member is nudged AT MOST ONCE EVER per tier — enforced by a
   * long-lived (weeks-scale) idempotency claim, not by this sweep's own cadence. Job class C (background
   * cron).
   */
  CONTRIBUTION_PENDING_MATCH_RETRY_SWEEP: 'contribution.pending_match_retry.sweep',
  /**
   * News/Blog publication and the telling of its members (Story 10.5, Task 5; Story 10.31). AFTER its COMMIT the apps/api `schedule` route
   * enqueues this DELAYED (`startAfter = scheduled_publish_at`, `mode:'scheduled'`, `priority: 1`), and the `publish` route at once
   * (`mode:'immediate'`); NEWS_SWEEP queues it again while a post is late or its members are not all told. A `scheduled` job publishes and
   * hands the telling to an `immediate` one, so that a publication never waits behind the telling of another post: the jobs of this queue
   * run one at a time. The queue is `standard`, which de-duplicates nothing: the post's own state makes the publication happen once, and a
   * mark per member (`news.publish:<alertId>:<memberId>`) that nobody is told twice.
   * ⛔ An app notification only, never a member's WhatsApp, Telegram or SMS (`2026-12-31-752` DL0). The sending lives in apps/jobs (member
   * Tier-1 crypto), never in the admin-identity apps/api path (the 10.4 crypto-boundary lesson). Job class B (request/event).
   */
  NEWS_PUBLISH: 'news.publish',
  /**
   * The check for a news post that is late or whose members are not all told (Story 10.31; `2026-12-31-752` DL2, DL3): every 15 minutes (IST),
   * cross-tenant on the BYPASSRLS service pool, it queues NEWS_PUBLISH again for each. ⛔ It publishes and sends nothing itself. Job class C
   * (background cron).
   */
  NEWS_SWEEP: 'news.sweep',
  /**
   * Survey/Poll publish fan-out (Story 10.15, Task 6/10; AC8). When a trustee approves a poll (Story 7.22), apps/api enqueues this AFTER the COMMIT, with
   * `startAfter` = the instant the poll opens; the apps/jobs worker resolves the audience through the SAME `isMemberInSurveyAudience` predicate, builds one
   * `alert_published` Alert (⛔ NO new alert variant and no new event vocabulary — Decision LBD-8) and fans it out per member.
   *
   * ⭐ There is deliberately NO `mode` discriminator, unlike NEWS_PUBLISH: a survey has no publication for the job to make, only a read-time window.
   *
   * singletonKey = survey_id labels the job; the queue is `standard`, which de-duplicates nothing (a second approval is refused by the poll's state). The fan-out lives
   * in apps/jobs, NEVER in the admin-identity apps/api path: `resolvePushTargets` /
   * `fanOutAlert` need MEMBER Tier-1 field crypto (the 10.4 crypto-boundary lesson). Each send is
   * claimed under `survey.publish:<alertId>:<memberId>`, so a second job for the same poll goes on where
   * the first one stopped without duplicating a member's notification — a per-member claim, NOT a status
   * re-check, is what makes that safe. ⚠ A fan-out failure NEVER rolls back the publish: the survey is
   * published, and SURVEY_NOTICE_SWEEP queues the notice again until it is finished (Story 7.29).
   * ⛔ An app notification only, never a member's WhatsApp, Telegram or SMS (`2026-12-30-744`). Job class B (request/event).
   */
  SURVEY_PUBLISH: 'survey.publish',
  /**
   * The check for a poll's notice that is not finished (Story 7.29; `2026-12-30-741` DL1): every 15 minutes (IST), cross-tenant on the BYPASSRLS
   * service pool, it queues SURVEY_PUBLISH again for each open poll whose notice was never queued, died part-way or left members to try again.
   * ⛔ It sends nothing itself. Job class C (background cron).
   */
  SURVEY_NOTICE_SWEEP: 'survey.notice.sweep',
  /**
   * Reports-&-exports library — the report BUILD job (Story 10.7, Task 5). The admin analog of
   * DATA_EXPORT_BUILD: the apps/api `POST …/admin/reports` route enqueues this on an admin's report
   * request; the apps/jobs worker assembles the report OFF the request path — SCOPE-RESPECTING (the
   * template pushes the actor's resolved scope into the SQL) and PII-MASKED (Tier-1 is NEVER decrypted
   * into a v1 report) — serializes it (CSV via the reused `toCsv` / canonical JSON) + stores it envelope-
   * encrypted at rest. Idempotency-keyed by the report_exports pending-status guard (a pg-boss retry on a
   * terminal-state row no-ops). Job class B (request-triggered) per architecture §1.4.
   */
  REPORT_EXPORT_BUILD: 'report.export.build',
  /**
   * Reports-&-exports library — the report TTL/consume hygiene vacuum (Story 10.7, Task 5). The admin
   * analog of DATA_EXPORT_VACUUM: zeroes `artifact_ciphertext` for consumed/expired report exports (the
   * artifact holds scope-restricted admin data — and the DEFERRED Tier-1 path will put real PII here) and
   * flips past-window rows → `expired`. Mirrors DATA_EXPORT_VACUUM. Job class C (background).
   */
  REPORT_EXPORT_VACUUM: 'report.export.vacuum',
  /**
   * Member-moderation notice fan-out (Story 10.10, Task 6 / AC8). The apps/api moderation route
   * enqueues this AFTER a suspend/terminate/restore has COMMITTED; the apps/jobs worker builds one
   * `alert_published` Alert (no 10th AlertCategory is minted — Decision 7) and runs the shipped
   * `fanOutAlertToMembers` dispatch for the ONE moderated member. The fan-out lives HERE, never in
   * apps/api: it needs MEMBER Tier-1 field crypto and the admin request path carries ADMIN-identity
   * keys (the 10.4 crypto-boundary lesson). singletonKey = moderation_action_id — one notice per
   * DECISION, so a pg-boss redelivery cannot double-notify and two legitimate actions on the same
   * member (suspend then terminate) each get their own notice. Best-effort at the producer: a failed
   * enqueue never fails the committed action. Job class B (request/event).
   */
  MEMBER_MODERATION_NOTIFY: 'member.moderation.notify',
  /**
   * The claim-correction REMINDER SWEEP (Story 6.19b, AC2) — daily 10:00 IST. Enumerates the OPEN correction runs
   * (a bounded cross-tenant read on the BYPASSRLS pool, alarmed at its cap), ends a run whose return is no longer
   * live or that reached day 90, finalises `attempting` rows from a previous IST day to `error`, writes the District
   * Admin's staff rows ITSELF (a staff row sends nothing — the queue is the channel), and enqueues one
   * CLAIM_CORRECTION_FAMILY_SMS child per due family slot and one CLAIM_CORRECTION_STAFF_PUSH per staff member.
   * ⛔ It never approves, refuses or closes a claim (invariant 1). Retry policy stated at the schedule site
   * (idempotent — the reminder table's UNIQUE is the dedup). Job class C (background).
   */
  CLAIM_CORRECTION_REMINDER_SWEEP: 'claim.correction.reminder.sweep',
  /**
   * ONE family SMS for one (run, slot, person) (Story 6.19b, AC2/AC3). The child re-checks under the trustee lock,
   * claims its row `attempting`, commits, THEN decrypts and sends; it throws ONLY on a transient failure. Its
   * `singletonKey` is a LABEL — the `standard` policy enforces ⛔ no singleton uniqueness; the table is the dedup.
   * The payload carries ids only, ⛔ never a number. Job class B.
   */
  CLAIM_CORRECTION_FAMILY_SMS: 'claim.correction.family_sms',
  /**
   * ONE daily admin push per (claim, staff member, IST date) (Story 6.19b, AC4, D34) — best-effort, English,
   * `time_critical: false`, ⛔ no Telegram mirror; deduped by its own `staff_push` row. ⚠ Inert on day one: ⛔ no admin
   * client registers a device token yet. Job class B.
   */
  CLAIM_CORRECTION_STAFF_PUSH: 'claim.correction.staff_push',
  /**
   * The claim-correction CLOSURE SWEEP (Story 6.19c, AC6 / AC14 / AC17; `2026-10-01-273` §5/§6) — daily 10:00 IST. Two
   * bounded cross-tenant scans on the BYPASSRLS pool: the LIVE returns whose run reached day 90 (the District Admin's
   * closure reminders on the family run's days 90–96 and the Pariwar Admin's day-97 escalation, the staff case's
   * day-90 escalation RECORD, the Super Admin's 30-day and the directee's reminders) and the CLOSED closures (the
   * closure notice's outbox, the closure-letter chase). It enqueues one CLAIM_CORRECTION_CLOSURE_NOTICE child per
   * recipient and one CLAIM_CORRECTION_STAFF_PUSH per staff member. ⛔ It never requests, approves, declines, refuses or
   * closes a claim (invariant 1) — its ONE record beyond reminder rows is the staff case's escalation. Job class C.
   */
  CLAIM_CORRECTION_CLOSURE_SWEEP: 'claim.correction.closure.sweep',
  /**
   * ONE closure-notice SMS for one (closure, person) (Story 6.19c, `-273` §5) — the outbox's sender: it claims the
   * person's ONE `closure_notice` row (an errored send is retried on the SAME row), commits, THEN decrypts and sends,
   * and marks the closure's notice done once every recipient has a final row. It throws ONLY on a transient failure.
   * The payload carries ids only, ⛔ never a number. Job class B.
   */
  CLAIM_CORRECTION_CLOSURE_NOTICE: 'claim.correction.closure_notice',
  /**
   * The REPLACEMENT-CERTIFICATE REMINDER SWEEP (Story 6.19d, AC1–AC5; `2026-10-03-276` CR4) — daily 10:00 IST, its OWN
   * queue (⛔ never a kind on 6.19b's runs, CR1). Two keyset-paged cross-tenant scans on the BYPASSRLS pool: every OPEN
   * certificate run (to end it — including when it completes past day 180 — or pause it) and every claim in the review
   * window with ⛔ no open run (to open one — `rejected` or `missing`). It finalises `attempting` rows from a previous
   * IST day to `error`, writes the District Admin's letter-chase / escalation RECORDS itself, and enqueues one
   * CLAIM_CERTIFICATE_FAMILY_SMS child per due (run, slot, person). ⛔ It never refuses, closes, approves or
   * time-limits a claim (invariant 1); ⛔ no staff push (CR10). Job class C.
   */
  CLAIM_CERTIFICATE_REMINDER_SWEEP: 'claim.certificate.reminder.sweep',
  /**
   * ONE certificate-reminder SMS for one (run, slot, person) (Story 6.19d, AC3; CR6–CR8). It hashes EVERY person's
   * number BEFORE the claim-row lock, re-checks under it (the plan, the recipients, the per-number delivered-letter
   * stop, one text per number per slot), claims its row `attempting` WITH the hash, commits, THEN sends through 6.19b's
   * `sendClaimCorrectionSms`. It throws ONLY on a transient failure. The payload carries ids only, ⛔ never a number.
   * Job class B.
   */
  CLAIM_CERTIFICATE_FAMILY_SMS: 'claim.certificate.family_sms',
  /**
   * The DELIVERY LADDER SWEEP (Story 6.37c, AC1–AC6, AC11; `2026-10-17-350` ruling 2, `-351` 4 A / 5 A / 6 A) — daily
   * 10:00 IST (`-250` #5's hour), its OWN queue. It refuses to run under an RLS-bound role (`canReadAcrossPariwars` —
   * its cross-tenant candidate scan would see ⛔ row, T24). Per chase (correction, certificate) it pages the claims with
   * a reminder REPORTED undelivered in the last 14 days, a RUNNING ladder, or a recent ask; per claim, under the chase's
   * OWN lock, it ends ladders (a delivered message, a reached call, a number change, a stop), resolves due steps (a
   * scheduled day IS the step; ⛔ past the reminders' end or in a pause), CONCLUDES the rest — writing ONE
   * `ladder_escalation` ask — and STARTS new ladders; it enqueues one CLAIM_*_LADDER_SMS child per step to send (and a
   * staff push for an ask on an ENDED correction run). ⛔ It never refuses, closes or approves a claim. Job class C.
   */
  CLAIM_CONTACT_LADDER_SWEEP: 'claim.contact_ladder.sweep',
  /**
   * ONE correction ladder SMS (Story 6.37c, AC2) — the chase's OWN approved reminder sent again: the re-check under the
   * trustee lock (the EXTRACTED stops, the ends, the step gate), the `ladder_sms` row claimed `attempting`, COMMIT, THEN
   * the send through `sendClaimCorrectionSms` (CRQID `cr` + the row's id). Transient-only throws. Ids only. Job class B.
   */
  CLAIM_CORRECTION_LADDER_SMS: 'claim.correction.ladder_sms',
  /**
   * ONE certificate ladder SMS (Story 6.37c, AC2) — hashes EVERY person's number BEFORE the claim-row lock (CR7), the
   * re-check under it (the COMPOSED stops over the origin run, the ends, the step gate), the row claimed WITH its hash,
   * COMMIT, THEN the send (CRQID `ce`). Transient-only throws. Ids only. Job class B.
   */
  CLAIM_CERTIFICATE_LADDER_SMS: 'claim.certificate.ladder_sms',
  /**
   * The claimant's WHATSAPP STEP sweep (Story 6.37d, AC4; `2026-10-17-350` ruling 2 (1), `-357`, `2026-10-20-368` Q1 A) — every
   * 15 minutes IST, AROUND THE CLOCK, its OWN queue. After the cross-tenant role guard it FIRST finishes in-flight send rows
   * whose lease lapsed (`may_have_sent:lease_lapsed`), THEN STARTS ladders for reports received in the last eight hours — `-370` (the SAME
   * start as the 10:00 sweep, ⛔ `advance`) and runs LD13's start tail, THEN — only inside 09:00–20:00 IST — enqueues one
   * CLAIM_CONTACT_LADDER_WA_SEND child per due step (SQL only — ⛔ HMAC, ⛔ decrypt). ⛔ Never `dispatch()`, ⛔ never an SMS. Job
   * class C.
   */
  CLAIM_CONTACT_LADDER_WA_SWEEP: 'claim.contact_ladder.wa_sweep',
  /**
   * ONE ladder's WhatsApp step (Story 6.37d, AC5): the config OUTSIDE any lock, the two-half re-check under the chase lock (the
   * stops, the ends, the basis, the gate), the send row claimed `attempting` and the step `sent`, COMMIT, THEN decrypt → the
   * in-flight marker → the send through the ONE WhatsApp client → the bounded finalise. Transient-only throws; ids only. Job
   * class B.
   */
  CLAIM_CONTACT_LADDER_WA_SEND: 'claim.contact_ladder.wa_send',
  /**
   * The SUSPICION NOTICE SWEEP (Story 6.24b, AC7b; `2026-10-07-292` RF11 / RF12, `2026-10-07-293` item 1 B,
   * `2026-10-08-295` RB10, RB12) — daily 10:00 IST, its OWN queue. Three keyset-paged cross-tenant scans on the BYPASSRLS
   * pool — a standing `-239` refusal (FQ7 B's text to the nominee in place at the death), a claim CLOSED by an allowed
   * appeal (`-291` Q2 B), and a standing refusal still open to appeal (`-293` item 1 B's text to the refused person) —
   * each with ⛔ FINISHED notice row. It gives up `attempting` rows three IST days old (RB3), checks the DLT / helpline /
   * gateway config FIRST (a gap enqueues and writes ⛔ nothing — one end-of-run alarm, RB12) and enqueues one
   * CLAIM_SUSPICION_NOTICE_SMS child per (claim, purpose). ⛔ Never `dispatch()`; ⛔ it never refuses, closes or approves
   * a claim. Job class C.
   */
  CLAIM_SUSPICION_NOTICE_SWEEP: 'claim.suspicion.notice.sweep',
  /**
   * ONE suspicion notice for one (claim, purpose) (Story 6.24b, AC7b). It re-checks the config (a race guard), reads the
   * Pariwar's name mode, then under the CLAIM-ROW lock re-checks the purpose's predicate, resolves the recipient and
   * claims its ONCE-EVER row `attempting`, commits, THEN decrypts and sends through the shared DLT core
   * (`sendClaimDltSms`). It throws ONLY on a transient failure. Its `singletonKey` is a LABEL — the table's UNIQUE is
   * the dedup. The payload carries ids only, ⛔ never a number or a name. Job class B.
   */
  CLAIM_SUSPICION_NOTICE_SMS: 'claim.suspicion.notice.sms',
  /**
   * The ANSWER TEXT sweep (Story 6.42; `2026-12-28-699`) — daily 10:00 IST. It finds every answer on a request for support (approved, refused, its
   * review answered) with ⛔ FINISHED notice row, records a refusal on suspicion as skipped (it has its own texts), checks the DLT / helpline /
   * gateway config (a gap HOLDS: ⛔ enqueued, an in-flight row parked) and enqueues one CLAIM_ANSWER_NOTICE_SMS child per answer. ⛔ It decides
   * nothing. Job class C.
   */
  CLAIM_ANSWER_NOTICE_SWEEP: 'claim.answer.notice.sweep',
  /**
   * ONE answer text (Story 6.42). It re-checks the config, then under the CLAIM-ROW lock re-checks the answer, resolves the claimant and claims the
   * notice row; after the COMMIT it decrypts and sends the DLT SMS. It throws ONLY on a transient failure. The table's UNIQUE is the dedup. The
   * payload carries a claim id and an event's position, ⛔ never a number or a name. Job class B.
   */
  CLAIM_ANSWER_NOTICE_SMS: 'claim.answer.notice.sms',
  /**
   * The NEIGHBOURS' TEXT sweep (Story 6.27c, AC2–AC5b; `2026-10-10-311` PM1–PM5, PM16) — daily 10:30 IST, its OWN queue. It checks
   * the config per Pariwar FIRST (the gateway, the app-link base, the LIVE questionnaire with ⛔ question awaiting counsel, the
   * template id of the Pariwar's language, the helpline — a gap enqueues and begins ⛔ nothing: one end-of-run alarm), parks a
   * held Pariwar's in-flight pings, gives up pings still `attempting` after three IST days of un-parked time, and enqueues one
   * CLAIM_PEER_MESH_REQUEST_SMS child per claim with a ping ⛔ yet begun whose claim can still take an answer (or a stalled one).
   * ⛔ Never `dispatch()`; ⛔ it never refuses, closes or approves a claim. Job class C.
   */
  CLAIM_PEER_MESH_REQUEST_SWEEP: 'claim.peer_mesh_request.sweep',
  /**
   * ONE claim's neighbour texts (Story 6.27c, AC2). Enqueued by the peer-mesh SELECT worker after it commits (a selection with
   * pings exists), by the sweep, and by itself at the next 09:00 IST when it fires at night. It re-checks the config (a race
   * guard), reads the deceased's name ONCE, then for each due ping — under the CLAIM-ROW lock, then the ping's — re-checks the
   * answer window and the neighbour's eligibility (a skipped neighbour is replaced from the same group's stored ranking), begins
   * the ping ONCE EVER, commits, THEN decrypts the neighbour's number and sends through the shared DLT core. It throws ONLY on a
   * transient failure. Its `singletonKey` is a LABEL (the `standard` policy enforces ⛔ uniqueness) — the claim lock and the
   * per-ping compare-and-set are the dedup. The payload carries ids only, ⛔ never a number, a name or a link code. Job class B.
   */
  CLAIM_PEER_MESH_REQUEST_SMS: 'claim.peer_mesh_request.sms',
  /**
   * The neighbours' WHATSAPP REMINDER sweep (Story 6.31, WR12; `2026-10-10-303` Q1 A; `2026-10-19-365`) — hourly 09:20–19:20 IST,
   * its OWN queue. After the cross-tenant role guard it FIRST finishes in-flight rows whose lease lapsed (`may_have_sent:lease_lapsed`),
   * THEN marks parked / transient rows past `+ 72 h` late, checks each Pariwar's config once (a gap enqueues and writes ⛔ nothing — one
   * alarm) and enqueues one CLAIM_PEER_MESH_WA_REMINDER_SEND child per claim with a ping whose text was ACCEPTED 48–72 hours ago,
   * whose claim can still take an answer, in a Pariwar with WhatsApp ON. ⛔ Never `dispatch()`, ⛔ never an SMS. Job class C.
   */
  CLAIM_PEER_MESH_WA_REMINDER_SWEEP: 'claim.peer_mesh_wa_reminder.sweep',
  /**
   * ONE claim's WhatsApp reminders (Story 6.31). Re-checks the config (a race guard), reads the deceased's name ONCE, then for each
   * due ping — under the CLAIM-ROW lock, then the ping's, then the reminder's — re-checks "not submitted", the answer window, the
   * opt-in and the neighbour's eligibility, begins the reminder ONCE EVER, commits, THEN decrypts the number, sets the in-flight
   * marker and sends ONE Meta template DIRECTLY (⛔ fallback). A refusal of unknown or scope-wide reach is PARKED, ⛔ finished. The
   * payload carries ids only. Job class B.
   */
  CLAIM_PEER_MESH_WA_REMINDER_SEND: 'claim.peer_mesh_wa_reminder.send',
  /**
   * The STAFF EMAIL sweep (Story 6.25, `2026-10-09-299` RE10 / RE11) — every 15 minutes IST: every Pariwar Admin appointed before a
   * `-239` refusal that STANDS (RF1), active and with a login, with ⛔ FINISHED row for (claim, recipient) — or the claim-level
   * NULL pair when ⛔ admin is eligible (RE4). It gives up `attempting` rows three IST days old AND past the 30-minute lease,
   * checks the provider config + pre-flight FIRST (a gap enqueues and writes ⛔ nothing — one end-of-run alarm, RE7) and
   * enqueues one CLAIM_SUSPICION_STAFF_EMAIL_SEND child per pair. ⛔ It never refuses, closes or approves a claim. Job class C.
   */
  CLAIM_SUSPICION_STAFF_EMAIL_SWEEP: 'claim.suspicion.staff_email.sweep',
  /**
   * ONE staff email for one (claim, recipient) (Story 6.25). It re-checks the config (a race guard), then under the CLAIM-ROW
   * lock re-checks the refusal and the recipient and claims the row; AFTER that commit it reads the address ciphertext (ADR-0040
   * Q2), decrypts, renders the ONE template (the list link only) and sends. It throws ONLY on a transient failure (incl. a HELD
   * account / config fault). Its `singletonKey` is a LABEL — the table's UNIQUE + the lease are the dedup. The payload carries
   * ids only, ⛔ never an address. Job class B.
   */
  CLAIM_SUSPICION_STAFF_EMAIL_SEND: 'claim.suspicion.staff_email.send',
  /**
   * The MEMORIAL TAKE-DOWN APPROVER EMAIL SWEEP (Story 11b.4a, `2026-10-27-412` MP10 / MP11; ADR-0043) — 6.25's shape: derives
   * the due (request, approver) pairs of every `taken_down` request — each eligible approver whose OWN pair holds ⛔ no outbox row and
   * whose request holds ⛔ no request-level `no_target` row (review R2: the gate is per (request, recipient); MP11: ⛔ no late email beside
   * a `no_target`, so an approver who becomes eligible after one is ⛔ never due), or `(request, NULL)` when ⛔ no approver is eligible
   * and the request holds ⛔ no row at all — plus every `attempting` row; one MEMORIAL_TAKEDOWN_APPROVER_EMAIL_SEND child per pair.
   * Job class C.
   */
  MEMORIAL_TAKEDOWN_APPROVER_EMAIL_SWEEP: 'memorial.takedown.approver_email.sweep',
  /** ONE approver email for one (request, approver) pair — the claiming tx, then Q2 + decrypt + the provider call. Job class B. */
  MEMORIAL_TAKEDOWN_APPROVER_EMAIL_SEND: 'memorial.takedown.approver_email.send',
  /** The daily OVERDUE watch (Story 11b.4a, MP14): one `warn` line per Pariwar with open requests past `due_at`. Job class C. */
  MEMORIAL_TAKEDOWN_OVERDUE_WATCH: 'memorial.takedown.overdue_watch',
  /**
   * MSG91's SMS delivery-report CORRELATOR (Story 6.37b, DR6 / DR8). Every minute (IST) it claims due `pending` rows of the
   * global `sms_delivery_report_inbox` under a LEASE (⛔ a `processed_at` in the claim — at-least-once), matches each to
   * its send by the CRQID (kind + the send row's id) and records `delivered` / `undelivered` in `sms_send_deliveries` —
   * ⛔ a send table written. Cross-tenant on the service pool. Job class C (background).
   */
  SMS_DELIVERY_CORRELATOR: 'sms.delivery_report.correlator',
  /** The daily prune of report-inbox rows settled more than 30 days ago (Story 6.37b, DR7). Job class C. */
  SMS_DELIVERY_PRUNE: 'sms.delivery_report.prune',
  /**
   * The identity photos' sweep every 15 minutes (Story 3.16, DL7 (i), (a2), (e)): retries every destroyed photo whose object is
   * not yet deleted, and marks abandoned drafts and never-finished signups after 30 days. Cross-tenant on its OWN pool. Job class C.
   */
  IDENTITY_DOCUMENT_SWEEP: 'kyc.identity_document.sweep',
  /**
   * The retry of a darkened appeal paper's FIRST file every 15 minutes (Story 6.43, DL14): the one that still shows the full Aadhaar number, where the delete after
   * the darkening failed. Cross-tenant read on the service pool, each record in its Pariwar's scope. Job class C.
   */
  APPEAL_PAPER_ORIGINAL_SWEEP: 'claim.appeal_paper.original_sweep',
  /** The daily delete of a statement file's password 180 days after it last opened a file (Story 7.19, `-681` DL5). Job class C. */
  STATEMENT_PASSWORD_SWEEP: 'reconciliation.statement_password.sweep',
  /**
   * The daily SILENCE alarm (accepted SMS sends 48 h–7 days old with ⛔ report — a paused webhook) and the login-code
   * delivery count line (Story 6.37b, DR11 / DR12). Job class C.
   */
  SMS_DELIVERY_SILENCE: 'sms.delivery_report.silence',
  /**
   * The Trust's announcement channel posts (Story 5.14, `2026-10-29-417` §5): ONE queue, three payloads (ids only) — the CYCLE job
   * (enqueued post-commit by the cycle-open alert worker; re-sent by the contribution-notify recovery sweep) fans out ONE POOL child per
   * pool (`startAfter` i × 3 s); the LAST-DAY job (the day-14 sweep). Each child posts at most once to the Pariwar's Telegram channel
   * (the `announcement_channel_posts` record — ⛔ `singletonKey`, which dedupes nothing). Job class B.
   */
  ANNOUNCEMENT_CHANNEL_POST: 'announcement.channel.post',
  /**
   * The 5-minute partner-module ACTIVATION sweep (Story 12.2, `2026-11-01-433` QE7 (A); 12.1 C2 (b)): turns each `scheduled`
   * module whose start time has come `active` (actor `system`). A cron tick with an empty payload — ⛔ a per-module delayed
   * job (a job lost between COMMIT and enqueue would leave a module scheduled forever). Job class C.
   */
  MODULE_ACTIVATION: 'module.activation',
  /**
   * The 5-minute partner-module ARCHIVE sweep (Story 12.6, `2026-12-04-552` QE1 (A), QE3, QE11 (B); 12.1 C2 (a), (c)): archives
   * each module whose end date has passed (`valid_until_reached`) or whose last place went (`slot_capacity_exhausted`), actor
   * `system`, once none of its sends is pending. A cron tick with an empty payload — the activation sweep's twin. Job class C.
   */
  MODULE_ARCHIVE: 'module.archive',
  /**
   * The per-minute partner LEAD HANDOFF sweep (Story 12.5, `2026-11-21-483` QE13, QE17): delivers each `due` row of
   * `marketplace_lead_handoffs` to its module's partner endpoint — at least once, after the member-side checks P0–P5. A cron tick
   * with an empty payload — ⛔ a per-lead job (the row is the outbox: a job lost between COMMIT and enqueue would lose the lead).
   * Job class C.
   */
  MODULE_LEAD_HANDOFF: 'module.lead_handoff',
  /**
   * The per-minute field-worker CODE SMS sweep (Story 13.1b, `2026-11-06-450` AD2): sends each `due` row of
   * `field_worker_code_sms_sends` at most once. A cron tick with an empty payload — ⛔ a per-worker job (the row is the outbox:
   * a job lost between COMMIT and enqueue would lose the text). Job class C.
   */
  FIELD_WORKER_CODE_SMS: 'field_worker.code_sms',
  /**
   * The per-minute text to a person a field worker started a registration for (Story 13.9): sends each `due` row of `registration_draft_sms_sends`
   * at most once, after re-reading the draft under its lock. Job class C.
   */
  REGISTRATION_DRAFT_SMS: 'registration_draft.sms',
  /** The hourly delete of registration drafts past day 30, and of what a refusal kept (Story 13.9, AC12). Job class C. */
  REGISTRATION_DRAFT_PURGE: 'registration_draft.purge',
  /**
   * The hourly field-worker MOVE REQUEST escalation sweep (Story 13.1d, `2026-11-08-458` AD8 (a)): a request `pending` for 7 × 24 h goes to
   * the Pariwar Admin (`escalated`, actor `system`) — ⛔ ever accepted. A cron tick with an empty payload. Job class C.
   */
  FIELD_WORKER_MOVE_REQUEST_ESCALATION: 'field_worker.move_request_escalation',
  /**
   * The hourly field-worker PATTERN sweep (Story 13.6, `2026-12-24-628` QE1 A, QE2 A): per Pariwar, the (worker, kind) pairs whose code use
   * crossed a threshold (`many_signups`, `few_identity_checked`) are OPENED as patterns to check (actor `system`). ⛔ It ever suspends,
   * ends, slows or credits anything (I1 — the assistive-not-auto-punitive invariant). A bad config value skips THIS cron only and
   * unschedules it (QE14 A). A cron tick with an empty payload. Job class C.
   */
  FIELD_WORKER_SIGNAL_SWEEP: 'field_worker.signal_sweep',
  /**
   * The field-worker MOVE NOTICE EMAIL sweep (Story 13.1g, `2026-11-12-463` AD3; ADR-0045) — 6.25's / 11b.4a's shape: every 15 minutes
   * IST, the role guard first (a login that cannot read across Pariwars ⇒ one `rls_bound_role` alarm), then the config check + pre-flight
   * (a gap enqueues nothing and writes no new row — it only parks in-flight rows, with one end-of-run alarm), the give-up of `attempting` rows three IST days
   * old, and one FIELD_WORKER_NOTICE_EMAIL_SEND child per due notice: a notice with ⛔ send row created since the cutoff (seen or not —
   * the Q-2 rule), or an `attempting` row. ⛔ It never writes a notice or a move request. Job class C.
   */
  FIELD_WORKER_NOTICE_EMAIL_SWEEP: 'field_worker.notice_email_sweep',
  /**
   * ONE move-notice email for one notice (Story 13.1g) — under the notice lock it re-checks the recipient (Q4) and claims the row; AFTER
   * that commit it reads the address ciphertext (ADR-0040 Q2), decrypts, renders the kind's template (the Move requests link only) and
   * sends. It throws a transient error (pg-boss retries the SAME job) for a recoverable failure; any other error, e.g. a failed `finalise`,
   * escapes to the worker wrapper, which alarms and lets pg-boss retry. Its `singletonKey` (the notice id) is a LABEL — the table's PRIMARY KEY + the lease are
   * the dedup. The payload carries ids only, ⛔ never an address. Job class B.
   */
  FIELD_WORKER_NOTICE_EMAIL_SEND: 'field_worker.notice_email_send',
  /**
   * The fraud register ban's PARIWAR ADMIN EMAIL sweep (Story 6.22d, AC10; `2026-12-23-622` DL10 A; the Panel's `-623` Q6 A; ADR-0052) —
   * 13.1g's shape: every 15 minutes IST, the role guard first (a login that cannot read across Pariwars ⇒ one `rls_bound_role` alarm),
   * then the config check + pre-flight (a gap enqueues nothing — it only parks in-flight rows, with one end-of-run alarm), the give-up of
   * `attempting` rows three IST days old, and one FRAUD_BAN_PARIWAR_ADMIN_EMAIL_SEND child per due row: a `due` row the imposing
   * transaction wrote since the cutoff, or an `attempting` row. ⛔ It never writes a ban, a membership or a moderation row. Job class C.
   */
  FRAUD_BAN_PARIWAR_ADMIN_EMAIL_SWEEP: 'fraud_register.pariwar_admin_email_sweep',
  /**
   * ONE ban email for one outbox row (Story 6.22d) — under the row lock it re-checks the recipient (Q5) and claims the row; AFTER that
   * commit it reads the address ciphertext (ADR-0040 Q2), decrypts and sends the fixed English text (⛔ name, ⛔ reason, ⛔ link). Its
   * `singletonKey` (the row id) is a LABEL — the table's UNIQUE + the lease are the dedup. The payload carries ids only, ⛔ never an
   * address. Job class B.
   */
  FRAUD_BAN_PARIWAR_ADMIN_EMAIL_SEND: 'fraud_register.pariwar_admin_email_send',
} as const;

/** Union of the registered queue names. */
export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

// ── Job envelope (architecture §context-propagation L3895-3898) ────────────────
// ALS (the request-scoped `{ requestId, pariwarId, actorId, traceId }`) does NOT
// cross the pg-boss boundary. Every job payload is wrapped in this envelope at
// enqueue time. ⚠ Corrected by Story 14.7a (G10): the worker does ⛔ rehydrate the
// request ALS from these fields — handlers read them by hand. The LOGGER binds the
// envelope's `traceId` (with the queue and job id) to every line of the run
// (`bindWorkLogContext`, ADR-0050 contract 1.2 / contract 3's api → jobs link).
export interface JobEnvelope<TPayload = unknown> {
  /** Correlation id of the originating request (or the cron run that enqueued). */
  requestId: string;
  /** Tenant scope, or null for GLOBAL/system jobs (e.g. the TTL vacuum). */
  pariwarId: string | null;
  /** Acting principal, or null for system-triggered jobs. */
  actorId: string | null;
  /** Distributed-trace id, propagated end-to-end. */
  traceId: string;
  /** The job-specific payload. */
  payload: TPayload;
}

/** Options for {@link createQueueClient}. */
export interface CreateQueueClientOptions {
  /** Postgres schema for the queue objects. Default `'pgboss'` (§5.11 isolation). */
  schema?: string;
  /** pg-boss internal pool max. Default 10 (per-workspace sizing is ops policy). */
  max?: number;
  /**
   * SSL config. Default `{ rejectUnauthorized: false }` — same reasoning as
   * `createDb` in @twt/domain: the Cloud SQL Auth Proxy runs on loopback and
   * handles mutual-TLS itself, so there is no server cert to verify on the socket.
   * Pass `true` for a direct private-IP connection that should verify certs.
   */
  ssl?: boolean | Record<string, unknown>;
  /** `application_name` for the pg connection. Default `'twt-jobs'`. */
  applicationName?: string;
  /**
   * Handler for pg-boss internal `error` events (pool / worker failures). Default
   * logs `code` and the error through the logger's `err` serializer (a pg DRIVER error writes its SQLSTATE fields
   * only — ⛔ message / query text, which pg error objects can carry; any other error writes type + message +
   * stack — review 14.7a CR1-P3: the error itself was dropped, so a code-less pool error was one `NO_CODE` line). Attaching
   * a handler is REQUIRED — an unhandled EventEmitter 'error' crashes the process.
   */
  onError?: (err: Error) => void;
}

/**
 * Construct the canonical pg-boss client. Wraps `new PgBoss(...)` with the
 * `pgboss`-schema isolation, the Cloud-SQL SSL posture, and the mandatory error
 * handler — the construction discipline lives here once (DD-3). pg-boss manages its
 * OWN connection pool from the connection string; do NOT hand it a `createDb` pool.
 *
 * The returned client is NOT started — the caller invokes `boss.start()` (which
 * creates the `pgboss` schema on first run) after registering its queues/workers.
 */
export function createQueueClient(
  connectionString: string,
  options: CreateQueueClientOptions = {},
): QueueClient {
  if (!connectionString) {
    throw new Error('[queue] connectionString must not be empty');
  }

  const boss = new PgBoss({
    connectionString,
    schema: options.schema ?? 'pgboss',
    max: options.max ?? 10,
    ssl: options.ssl ?? { rejectUnauthorized: false },
    application_name: options.applicationName ?? 'twt-jobs',
  });

  const onError =
    options.onError ??
    ((err: Error) => {
      const code = (err as Error & { code?: string }).code;
      getLogger().error({ component: 'queue', code: code ?? 'NO_CODE', err }, 'pg-boss error');
    });
  boss.on('error', onError);

  return bindWorkLogContext(boss);
}

/**
 * Binds a LOG context to every job run (ADR-0050 contract 1.2: *"a job run carries its own run / job id the same way"*
 * — by the logger, ⛔ passed by hand; Story 14.7a, DL3 A). `work` is replaced ON THE INSTANCE by an own-property
 * function bound to the original — ⛔ a `Proxy`: pg-boss 12 keeps its state in true `#private` fields, so a proxied
 * call (`this` = the proxy) throws on `#manager` for every method. All THREE `work` overloads carry the handler as
 * the LAST argument; each run is `runWithLogContext({ queue, jobId | jobIds, traceId? }, …)` (ALS `run` — the context
 * ends when the handler returns). `traceId` comes from a `JobEnvelope`-shaped `data.traceId` when present.
 * Exported so a test can apply it to a real, unstarted instance; `createQueueClient` applies it to every client.
 */
export function bindWorkLogContext<T extends PgBoss>(boss: T): T {
  const original = boss.work.bind(boss) as (...args: unknown[]) => Promise<string>;
  const work = (...args: unknown[]): Promise<string> => {
    const last = args.length - 1;
    const handler = args[last];
    if (last < 1 || typeof handler !== 'function') return original(...args);
    const queue = String(args[0]);
    const bound = (jobs: unknown): unknown =>
      runWithLogContext(jobLogContext(queue, jobs), () => (handler as (j: unknown) => unknown)(jobs));
    return original(...args.slice(0, last), bound);
  };
  Object.defineProperty(boss, 'work', { value: work, writable: true, configurable: true, enumerable: false });
  return boss;
}

/** The log context of one run: the queue, the job id (one job) or ids (a batch), and an envelope's `traceId`. */
export function jobLogContext(queue: string, jobs: unknown): LogContext {
  const list = Array.isArray(jobs) ? (jobs as unknown[]) : [jobs];
  const idOf = (j: unknown): string | undefined => {
    const id = (j as { id?: unknown } | null)?.id;
    return typeof id === 'string' ? id : undefined;
  };
  if (list.length === 1) {
    const traceId = (list[0] as { data?: { traceId?: unknown } } | null)?.data?.traceId;
    return { queue, jobId: idOf(list[0]), traceId: typeof traceId === 'string' ? traceId : undefined };
  }
  return { queue, jobIds: list.map(idOf).filter((id): id is string => id !== undefined) };
}

/** Options for {@link stopQueueClient}. */
export interface StopQueueClientOptions {
  /** Grace period (ms) to wait for in-flight jobs before forcing shutdown. Default 30s. */
  timeoutMs?: number;
}

/**
 * Graceful drain helper for the SIGTERM path: `boss.stop({ graceful: true, … })`
 * waits for in-flight jobs to finish (up to `timeoutMs`) before resolving. Use this
 * instead of calling `boss.stop()` ad-hoc so the drain posture is consistent across
 * consumers.
 */
export async function stopQueueClient(
  boss: QueueClient,
  options: StopQueueClientOptions = {},
): Promise<void> {
  await boss.stop({ graceful: true, timeout: options.timeoutMs ?? 30_000 });
}
