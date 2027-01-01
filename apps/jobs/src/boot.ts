// apps/jobs/src/boot.ts — pg-boss worker runtime entrypoint (Story 1.12, Task 5;
// AC-1 / AC-3 / AC-5; DD-3 / DD-4).
//
// The long-lived worker process for the @twt/jobs workspace. Unlike the one-shot
// CLIs (audit:mirror, audit:verify-integrity), this stays UP: it constructs the
// canonical pg-boss client, starts it (creating the `pgboss` schema on first run),
// registers the queues it serves + their workers, schedules crons, exposes a health
// endpoint, and drains gracefully on SIGTERM. It is the copy-me reference every
// downstream queue consumer follows (the runbook documents the pattern).
//
// ── Connection (DD-3, copied from integrity-cli.ts) ───────────────────────────
// SERVICE_DATABASE_URL (the BYPASSRLS service login) in prod; resolveConnectionString()
// locally. pg-boss manages its OWN pool from the connection string (via @twt/queue's
// createQueueClient); a SEPARATE small createDb pool handles domain-table work (the
// TTL vacuum's DELETE), since pg-boss does not expose our tables.
//
// ── This story's only consumer: the idempotency TTL vacuum (AC-5) ─────────────
// A real, self-contained pg-boss cron with no external dependencies — it proves the
// cron + worker-registration substrate end-to-end (architecture §1.4's named "TTL
// cleanup via pg-boss-scheduled vacuum job"). The mirror (D2-1.10) + integrity
// (D3-1.11a) cron graduations stay DEFERRED (DD-4) — they need a durable watermark
// table + prod creds this story does not build.
//
// ── NOT merged into src/index.ts ──────────────────────────────────────────────
// index.ts is the apps/api-facing barrel (verifyAuditChain + observability). boot.ts
// is a separate runtime entrypoint so importing the barrel never pulls pg-boss into
// apps/api. The Dockerfile CMD runs this file through tsx (Story 14.9).

import http from 'node:http';

import {
  claim as claimDomain,
  createDb,
  degradedMode as degradedModeDomain,
  idempotency,
  pool as poolDomain,
  questionnaireVersions,
  resolveConnectionString,
  resolveSecretValue,
  validityCache,
} from '@twt/domain';
import {
  QUEUE_NAMES,
  createQueueClient,
  stopQueueClient,
  type Job,
  type JobEnvelope,
} from '@twt/queue';

import {
  CERT_REFRESH_TZ,
  DEFAULT_CERT_REFRESH_CRON,
  createEnvCertFetcher,
  registerDigiLockerCertRefreshCron,
} from './digilocker-cert-refresh.js';
import {
  DATA_EXPORT_VACUUM_TZ,
  DEFAULT_DATA_EXPORT_VACUUM_CRON,
  registerDataExportWorkers,
} from './data-export.js';
import { bootJobsLogger } from './logger.js';
import { registerReportExportWorkers } from './reports-export.js';
import { buildJobsEncryptionDeps } from './deps.js';
import {
  DEFAULT_RENEWAL_LIFECYCLE_CRON,
  RENEWAL_LIFECYCLE_QUERY_TIMEOUT_MS,
  RENEWAL_LIFECYCLE_TZ,
  registerMemberRenewalLifecycleCron,
} from './member-renewal-lifecycle.js';
import {
  DEFAULT_LOCK_IN_EXPIRY_CRON,
  LOCK_IN_EXPIRY_QUERY_TIMEOUT_MS,
  LOCK_IN_EXPIRY_TZ,
  registerMemberLockInExpiryCron,
} from './member-lock-in-expiry.js';
import {
  DEFAULT_DEVICE_TOKEN_CLEANUP_CRON,
  DEVICE_TOKEN_CLEANUP_TZ,
  registerDeviceTokenCleanupCron,
} from './device-token-cleanup.js';
import {
  DEFAULT_WA_WEBHOOK_PROCESSOR_CRON,
  WA_WEBHOOK_PROCESSOR_TZ,
  registerWaWebhookProcessorCron,
} from './wa-webhook-processor.js';
import {
  DEFAULT_TELEGRAM_WEBHOOK_PROCESSOR_CRON,
  TELEGRAM_WEBHOOK_PROCESSOR_TZ,
  registerTelegramWebhookProcessorCron,
} from './tg-webhook-processor.js';
import {
  DEFAULT_SMS_DELIVERY_CORRELATOR_CRON,
  SMS_DELIVERY_CORRELATOR_TZ,
  registerSmsDeliveryCorrelatorCron,
} from './sms-delivery-correlator.js';
import { DEFAULT_REGISTRATION_DRAFT_PURGE_CRON, registerRegistrationDraftPurgeCron, REGISTRATION_DRAFT_TZ } from './scheduler/registration-draft-purge.js';
import { DEFAULT_REGISTRATION_DRAFT_SMS_CRON, registerRegistrationDraftSmsCron } from './scheduler/registration-draft-sms.js';
import { DEFAULT_STATEMENT_PASSWORD_SWEEP_CRON, STATEMENT_PASSWORD_SWEEP_TZ, registerStatementPasswordSweepCron } from './statement-password-sweep.js';
import { DEFAULT_SMS_DELIVERY_PRUNE_CRON, SMS_DELIVERY_PRUNE_TZ, registerSmsDeliveryPruneCron } from './sms-delivery-prune.js';
import {
  DEFAULT_IDENTITY_DOCUMENT_SWEEP_CRON,
  IDENTITY_DOCUMENT_SWEEP_TZ,
  registerIdentityDocumentSweepCron,
} from './identity-document-sweep.js';
import {
  DEFAULT_SMS_DELIVERY_SILENCE_CRON,
  SMS_DELIVERY_SILENCE_TZ,
  registerSmsDeliverySilenceCron,
} from './sms-delivery-silence.js';
import { registerClaimOcrParityWorker } from './claim-ocr-parity.js';
import {
  APPEAL_PAPER_ORIGINAL_SWEEP_TZ,
  DEFAULT_APPEAL_PAPER_ORIGINAL_SWEEP_CRON,
  registerAppealPaperOriginalSweepCron,
} from './appeal-paper-original-sweep.js';
import {
  DEFAULT_PEER_MESH_WINDOW_SECONDS,
  enqueueClaimPeerMeshSelect,
  registerClaimPeerMeshWorkers,
} from './claim-peer-mesh.js';
import {
  registerClaimShepherdAssignWorker,
  type ClaimShepherdAssignPayload,
} from './claim-shepherd-assign.js';
import { createAssignableRosterResolver } from './assignable-roster.js';
import { DEFAULT_CHILD_LOCAL_CONCURRENCY, registerCycleSpawnWorkers } from './cycle-spawn.js';
import { enqueueCycleOpenAlert, registerCycleOpenAlertWorkers } from './scheduler/cycle-open-alert.js';
import {
  DEFAULT_CLOSE_CYCLE_ALERT_SWEEP_CRON,
  registerCloseCycleAlertWorkers,
} from './scheduler/close-cycle-alert.js';
import { DEFAULT_SETTLE_CYCLE_SWEEP_CRON, registerSettleCycleWorkers } from './scheduler/settle-cycle.js';
import {
  enqueueContributionConfirmedNotification,
  enqueueContributionMismatchNotification,
  enqueueContributionNotifyCycleOpen,
  registerContributionNotifyWorkers,
} from './scheduler/contribution-notify-triggers.js';
import { registerNewsPublishWorker } from './scheduler/news-publish.js';
import { DEFAULT_NEWS_SWEEP_CRON, NEWS_SWEEP_TZ, registerNewsSweepCron } from './scheduler/news-sweep.js';
import { registerSurveyPublishWorker } from './scheduler/survey-publish.js';
import { DEFAULT_SURVEY_NOTICE_SWEEP_CRON, registerSurveyNoticeSweepCron, SURVEY_NOTICE_SWEEP_TZ } from './scheduler/survey-notice-sweep.js';
import { registerModerationNotifyWorker } from './scheduler/moderation-notify.js';
import {
  DEFAULT_MATCHER_CRON,
  registerReconciliationMatchWorkers,
} from './matcher/matcher-worker.js';
import { buildContributionProviderResolver, resolveChannelSecret, resolveSmsDltConfig } from './scheduler/contribution-providers.js';
import { createAlertSmsSender } from './scheduler/alert-sms-send.js';
import {
  DEFAULT_FIELD_WORKER_CODE_SMS_CRON,
  FIELD_WORKER_CODE_SMS_TZ,
  registerFieldWorkerCodeSmsCron,
} from './scheduler/field-worker-code-sms.js';
import {
  DEFAULT_FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON,
  FIELD_WORKER_MOVE_REQUEST_ESCALATION_TZ,
  registerFieldWorkerMoveRequestEscalationCron,
} from './scheduler/field-worker-move-request-escalation.js';
import { parseFieldWorkerSignalConfig, registerFieldWorkerSignalSweepCron } from './scheduler/field-worker-signal-sweep.js';
import {
  createAnnouncementPoster,
  createAnnouncementPostTrigger,
  enqueueAnnouncementCycle,
  registerAnnouncementChannelPostWorker,
} from './scheduler/announcement-channel-post.js';
import { registerClaimCorrectionReminderWorkers } from './scheduler/claim-correction-reminders.js';
import { registerClaimCorrectionClosureWorkers } from './scheduler/claim-correction-closure.js';
import { registerClaimCertificateReminderWorkers } from './scheduler/claim-certificate-reminders.js';
import { registerContactLadderWorkers } from './scheduler/claim-contact-ladder.js';
import {
  DEFAULT_MODULE_ACTIVATION_CRON,
  MODULE_ACTIVATION_TZ,
  registerModuleActivationCron,
} from './scheduler/module-activation.js';
import { DEFAULT_MODULE_ARCHIVE_CRON, MODULE_ARCHIVE_TZ, registerModuleArchiveCron } from './scheduler/module-archive.js';
import {
  DEFAULT_MODULE_LEAD_HANDOFF_CRON,
  MODULE_LEAD_HANDOFF_TZ,
  registerModuleLeadHandoffCron,
} from './scheduler/module-lead-handoff.js';
import { registerContactLadderWhatsappWorkers } from './scheduler/claim-contact-ladder-whatsapp.js';
import { enqueuePeerMeshRequestChild, registerClaimPeerMeshRequestWorkers } from './scheduler/claim-peer-mesh-requests.js';
import { registerClaimPeerMeshWaReminderWorkers } from './scheduler/claim-peer-mesh-wa-reminders.js';
import { registerClaimAnswerNoticeWorkers } from './scheduler/claim-answer-notices.js';
import { registerClaimSuspicionNoticeWorkers } from './scheduler/claim-suspicion-notices.js';
import { registerClaimSuspicionStaffEmailWorkers } from './scheduler/claim-suspicion-staff-emails.js';
import { registerMemorialTakedownApproverEmailWorkers } from './scheduler/memorial-takedown-approver-emails.js';
import { registerFieldWorkerNoticeEmailWorkers } from './scheduler/field-worker-notice-emails.js';
import { registerFraudBanPariwarAdminEmailWorkers } from './scheduler/fraud-ban-pariwar-admin-emails.js';
import { registerMemorialTakedownOverdueWorker } from './scheduler/memorial-takedown-overdue.js';
import { buildStaffEmailClient } from './scheduler/staff-email-config.js';
import { createConfigShepherdFallbackResolver } from './shepherd-fallback-resolver.js';
import { consoleShepherdAssignedNotificationHook } from './shepherd-notification-hook.js';
import { createDeterministicOcrProvider } from './ocr/index.js';
import {
  identityDocumentStorageIsUnconfigured,
  resolveBankStatementStorage,
  resolveClaimDocumentStorage,
  resolveIdentityDocumentStorage,
} from '@twt/platform-adapters';
// Story 8.8 — the audit sink + the PII-safe rendered-message HMAC the live fan-out dispatches through.
import {
  checkMsg91Template,
  createAuditPort,
  createMsg91PreflightMemo,
  createRenderedMessageHash,
  createTelegramAppCache,
  MSG91_PREFLIGHT_FAULT_TTL_MS,
  MSG91_PREFLIGHT_TRANSIENT_TTL_MS,
  MSG91_PREFLIGHT_PASS_TTL_MS,
} from '@twt/channels';

// The FIRST statement of the module body after its imports (Story 14.7a, AC1 / DL5 A; ESM evaluates the imports first — a log
// written AT import time would be `unbound`, and none is): the ONE process logger — structured JSON, `service: 'jobs'`, the
// censor; every package and scheduler logs through it (`getLogger()` at call time). An invalid LOG_LEVEL refuses to start
// (`bootJobsLogger` writes the refusal as a `jobs` line, code review CR1-P21). Each job run's lines carry `queue` / `jobId`
// (`bindWorkLogContext`, @twt/queue).
const logger = bootJobsLogger(process.env);

// Health endpoint + drain knobs. Ports/timeouts are operations policy; these are
// sane placeholders overridable via env.
const HEALTH_PORT = Number(process.env['HEALTH_PORT'] ?? process.env['PORT'] ?? 8080);
const SHUTDOWN_TIMEOUT_MS = Number(process.env['JOBS_SHUTDOWN_TIMEOUT_MS'] ?? 30_000);
// Hourly TTL vacuum by default (IST). Cadence is operations policy — overridable.
const VACUUM_CRON = process.env['IDEMPOTENCY_VACUUM_CRON'] ?? '0 * * * *';
// IST timezone for the cron — do NOT repeat the UTC-cron foot-gun the
// nightly-integrity workflow documents (architecture §scheduling).
const VACUUM_TZ = 'Asia/Kolkata';
// Daily DigiLocker cert refresh (Story 3.3b, AC5.2). Cadence is operations policy (IST).
const CERT_REFRESH_CRON = process.env['DIGILOCKER_CERT_REFRESH_CRON'] ?? DEFAULT_CERT_REFRESH_CRON;
// Story 12.2 (QE7 (A)) — the 5-minute partner-module activation sweep.
const MODULE_ACTIVATION_CRON = process.env['MODULE_ACTIVATION_CRON'] ?? DEFAULT_MODULE_ACTIVATION_CRON;
// Story 12.6 (`2026-12-04-552` QE1 (A)) — the 5-minute partner-module archive sweep.
const MODULE_ARCHIVE_CRON = process.env['MODULE_ARCHIVE_CRON'] ?? DEFAULT_MODULE_ARCHIVE_CRON;
// Story 12.5 (QE13) — the per-minute partner lead-handoff sweep.
const MODULE_LEAD_HANDOFF_CRON = process.env['MODULE_LEAD_HANDOFF_CRON'] ?? DEFAULT_MODULE_LEAD_HANDOFF_CRON;
const FIELD_WORKER_CODE_SMS_CRON = process.env['FIELD_WORKER_CODE_SMS_CRON'] ?? DEFAULT_FIELD_WORKER_CODE_SMS_CRON;
// Story 13.9 — the text of a started registration (every minute), and the deletion of drafts past day 30 (hourly).
const REGISTRATION_DRAFT_SMS_CRON = process.env['REGISTRATION_DRAFT_SMS_CRON'] ?? DEFAULT_REGISTRATION_DRAFT_SMS_CRON;
const REGISTRATION_DRAFT_PURGE_CRON = process.env['REGISTRATION_DRAFT_PURGE_CRON'] ?? DEFAULT_REGISTRATION_DRAFT_PURGE_CRON;
const FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON =
  process.env['FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON'] ?? DEFAULT_FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON;
// Story 13.6 (QE2 A, QE14 A) — the pattern sweep's cron and five thresholds, parsed ONCE here (there is ⛔ separate jobs config module).
// ⚠ A NAMED DEPARTURE from the throw-on-bad-cron checks below: a bad value here does NOT stop the process — it skips and unschedules
// THIS cron with one `logger.error` alarm (`registerFieldWorkerSignalSweepCron`); every other job starts.
const FIELD_WORKER_SIGNAL_CONFIG = parseFieldWorkerSignalConfig(process.env);
// Daily renewal-lifecycle tick (Story 3.8, AC1/AC3). Cadence is operations policy (IST).
const RENEWAL_LIFECYCLE_CRON =
  process.env['MEMBER_RENEWAL_LIFECYCLE_CRON'] ?? DEFAULT_RENEWAL_LIFECYCLE_CRON;
// Hourly lock-in expiry tick (Story 3.14, AC8; `-582` DL2). Cadence is operations policy (IST).
const LOCK_IN_EXPIRY_CRON = process.env['MEMBER_LOCK_IN_EXPIRY_CRON'] ?? DEFAULT_LOCK_IN_EXPIRY_CRON;
// Data-export hygiene vacuum (Story 3.11, AC5). Cadence is operations policy (IST).
const DATA_EXPORT_VACUUM_CRON =
  process.env['DATA_EXPORT_VACUUM_CRON'] ?? DEFAULT_DATA_EXPORT_VACUUM_CRON;
// Push device-token stale/invalid cleanup (Story 5.2, AC5). Cadence is operations policy (IST).
const DEVICE_TOKEN_CLEANUP_CRON =
  process.env['DEVICE_TOKEN_CLEANUP_CRON'] ?? DEFAULT_DEVICE_TOKEN_CLEANUP_CRON;
// WhatsApp inbound-webhook processing + opt-in expiry sweep (Story 5.4, AC3/AC4). Near-real-time (every
// minute by default) so opt-in confirmation is prompt. Cadence is operations policy (IST).
const WA_WEBHOOK_PROCESSOR_CRON =
  process.env['WA_WEBHOOK_PROCESSOR_CRON'] ?? DEFAULT_WA_WEBHOOK_PROCESSOR_CRON;
const TELEGRAM_WEBHOOK_PROCESSOR_CRON =
  process.env['TELEGRAM_WEBHOOK_PROCESSOR_CRON'] ?? DEFAULT_TELEGRAM_WEBHOOK_PROCESSOR_CRON;
// MSG91's SMS delivery reports (Story 6.37b): the correlator every minute, the inbox prune and the silence check daily (IST).
const SMS_DELIVERY_CORRELATOR_CRON = process.env['SMS_DELIVERY_CORRELATOR_CRON'] ?? DEFAULT_SMS_DELIVERY_CORRELATOR_CRON;
const SMS_DELIVERY_PRUNE_CRON = process.env['SMS_DELIVERY_PRUNE_CRON'] ?? DEFAULT_SMS_DELIVERY_PRUNE_CRON;
const STATEMENT_PASSWORD_SWEEP_CRON = process.env['STATEMENT_PASSWORD_SWEEP_CRON'] ?? DEFAULT_STATEMENT_PASSWORD_SWEEP_CRON;
const IDENTITY_DOCUMENT_SWEEP_CRON = process.env['IDENTITY_DOCUMENT_SWEEP_CRON'] ?? DEFAULT_IDENTITY_DOCUMENT_SWEEP_CRON;
const APPEAL_PAPER_ORIGINAL_SWEEP_CRON = process.env['APPEAL_PAPER_ORIGINAL_SWEEP_CRON'] ?? DEFAULT_APPEAL_PAPER_ORIGINAL_SWEEP_CRON;
const SMS_DELIVERY_SILENCE_CRON = process.env['SMS_DELIVERY_SILENCE_CRON'] ?? DEFAULT_SMS_DELIVERY_SILENCE_CRON;
// Validity-cache GC sweep (Story 4.8, Task 4). Every 15 min by default (IST). Storage hygiene ONLY.
const VALIDITY_CACHE_GC_CRON = process.env['VALIDITY_CACHE_GC_CRON'] ?? '*/15 * * * *';
// Reconciliation UTR matcher recovery sweep (Story 9.4, AC1/D7) — the contracted "cron 6×/day" (every 4h,
// IST). Cadence is operations policy; overridable.
const MATCHER_CRON = process.env['MATCHER_CRON'] ?? DEFAULT_MATCHER_CRON;
// Close-of-cycle emitter (Story 8.14) — the `alert.closed` PRODUCER, hourly IST. ⚠ Not a recovery
// sweep: a Day-15 close is a TIME boundary with nothing to hook post-commit, so this cadence bounds
// how long a cycle can sit `live` past its own deadline. Overridable, but do not slow it down casually.
const CLOSE_CYCLE_ALERT_SWEEP_CRON =
  process.env['CLOSE_CYCLE_ALERT_SWEEP_CRON'] ?? DEFAULT_CLOSE_CYCLE_ALERT_SWEEP_CRON;
// The settle sweep (Story 7.12) — the `pool.settled` / `alert.settled` PRODUCER, hourly at :30 IST. Overridable.
const SETTLE_CYCLE_SWEEP_CRON = process.env['SETTLE_CYCLE_SWEEP_CRON'] ?? DEFAULT_SETTLE_CYCLE_SWEEP_CRON;
// Story 7.29 — the check for a poll's notice that is not finished, every 15 minutes (IST). ⚠ It bounds how late a lost notice is found.
const SURVEY_NOTICE_SWEEP_CRON = process.env['SURVEY_NOTICE_SWEEP_CRON'] ?? DEFAULT_SURVEY_NOTICE_SWEEP_CRON;
// Story 10.31 — the check for a news post that is late or whose members are not all told, every 15 minutes (IST). ⚠ It bounds how late a lost one is found.
const NEWS_SWEEP_CRON = process.env['NEWS_SWEEP_CRON'] ?? DEFAULT_NEWS_SWEEP_CRON;
// Rows older than this (default the 10× TTL constant) are reclaimed. Overridable like the cron cadences.
const VALIDITY_CACHE_GC_MAX_AGE_SECONDS = Number(
  process.env['VALIDITY_CACHE_GC_MAX_AGE_SECONDS'] ?? validityCache.VALIDITY_CACHE_GC_MAX_AGE_SECONDS,
);
// Peer-mesh response window (Story 6.6, FR-39 default 72h). Seconds; overridable. ONE named
// config value — never a hardcoded `72h` inline (the select job enqueues the window job with
// startAfter = this).
const PEER_MESH_WINDOW_SECONDS = Number(
  process.env['CLAIM_PEER_MESH_WINDOW_SECONDS'] ?? DEFAULT_PEER_MESH_WINDOW_SECONDS,
);
// Story 6.37c (LD11, `2026-10-18-354` decision 5) — a call to a NOMINEE waits for counsel's written basis (G1; roster
// Row 34 `claim-contact-nominee-call-basis`). ONE switch, set in ONE place in the deployment config and read by BOTH apps
// (the api's `loadConfig` reads the same name, through the same domain-shared parser — review D5): `1` ⇒ cleared;
// anything else ⇒ ⛔ (a nominee's ask reads "post a letter"). Logged at boot (a drift between the two apps shows there).
const CLAIM_NOMINEE_CALLS_CLEARED = claimDomain.parseNomineeCallsClearedFlag(
  process.env[claimDomain.CLAIM_NOMINEE_CALLS_CLEARED_ENV_VAR],
);
// Story 7.5 RETIRED the boot-time POOL_SPAWN_FIXED_AMOUNT_INR env constant from the live saga: the
// spawn planner now resolves the fixed amount from the per-Pariwar effective-dated schedule at the
// cycle-freeze `committed_at` (pool/fixed-amount.ts). A new Pariwar has no amount: the
// people who may set one do so in the console, and no drive is approved before that (Story 7.20). NOT threaded from this worker's env.
// CYCLE_SPAWN_CHILD worker count (Story 7.3, Task 5) — pg-boss `localConcurrency` for the child
// queue. The natural unit of work is one child job, so scaling is via worker count, not batch
// size. Named config value (never an inline magic number).
const POOL_SPAWN_CHILD_CONCURRENCY = Number(
  process.env['POOL_SPAWN_CHILD_CONCURRENCY'] ?? DEFAULT_CHILD_LOCAL_CONCURRENCY,
);

/** The single error helper — every fatal/uncaught path; the `err` serializer writes a driver error's SQLSTATE fields only (D5). */
function logError(scope: string, err: unknown): void {
  logger.error({ scope, err }, 'jobs error');
}

/** One line at the start for a kind of upload this process has no bucket for (Story 14.9, DL3). */
const reportUnconfigured = (line: string): void => logger.error(line);

async function main(): Promise<void> {
  // Validate numeric env overrides before any resource allocation (NaN from a
  // non-numeric string would reach listen() or stop() with undefined behaviour).
  if (!Number.isInteger(HEALTH_PORT) || HEALTH_PORT < 1 || HEALTH_PORT > 65535) {
    throw new RangeError(
      `[jobs] HEALTH_PORT / PORT must be an integer 1–65535 (got ${HEALTH_PORT})`,
    );
  }
  if (!Number.isFinite(SHUTDOWN_TIMEOUT_MS) || SHUTDOWN_TIMEOUT_MS < 0) {
    throw new RangeError(
      `[jobs] JOBS_SHUTDOWN_TIMEOUT_MS must be a non-negative number (got ${SHUTDOWN_TIMEOUT_MS})`,
    );
  }
  // Basic 5-field cron sanity check — reject obviously invalid values before
  // boss.start() so the failure surfaces before the worker is registered.
  if (!/^(\S+\s+){4}\S+$/.test(VACUUM_CRON.trim())) {
    throw new RangeError(
      `[jobs] IDEMPOTENCY_VACUUM_CRON must be a 5-field cron expression (got "${VACUUM_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(CERT_REFRESH_CRON.trim())) {
    throw new RangeError(
      `[jobs] DIGILOCKER_CERT_REFRESH_CRON must be a 5-field cron expression (got "${CERT_REFRESH_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(MODULE_ACTIVATION_CRON.trim())) {
    throw new RangeError(
      `[jobs] MODULE_ACTIVATION_CRON must be a 5-field cron expression (got "${MODULE_ACTIVATION_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(MODULE_ARCHIVE_CRON.trim())) {
    throw new RangeError(`[jobs] MODULE_ARCHIVE_CRON must be a 5-field cron expression (got "${MODULE_ARCHIVE_CRON}")`);
  }
  if (!/^(\S+\s+){4}\S+$/.test(MODULE_LEAD_HANDOFF_CRON.trim())) {
    throw new RangeError(
      `[jobs] MODULE_LEAD_HANDOFF_CRON must be a 5-field cron expression (got "${MODULE_LEAD_HANDOFF_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(FIELD_WORKER_CODE_SMS_CRON.trim())) {
    throw new RangeError(
      `[jobs] FIELD_WORKER_CODE_SMS_CRON must be a 5-field cron expression (got "${FIELD_WORKER_CODE_SMS_CRON}")`,
    );
  }
  for (const [name, cron] of [
    ['REGISTRATION_DRAFT_SMS_CRON', REGISTRATION_DRAFT_SMS_CRON],
    ['REGISTRATION_DRAFT_PURGE_CRON', REGISTRATION_DRAFT_PURGE_CRON],
  ] as const) {
    if (!/^(\S+\s+){4}\S+$/.test(cron.trim())) throw new RangeError(`[jobs] ${name} must be a 5-field cron expression (got "${cron}")`);
  }
  if (!/^(\S+\s+){4}\S+$/.test(FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON.trim())) {
    throw new RangeError(
      `[jobs] FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON must be a 5-field cron expression (got "${FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(RENEWAL_LIFECYCLE_CRON.trim())) {
    throw new RangeError(
      `[jobs] MEMBER_RENEWAL_LIFECYCLE_CRON must be a 5-field cron expression (got "${RENEWAL_LIFECYCLE_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(LOCK_IN_EXPIRY_CRON.trim())) {
    throw new RangeError(
      `[jobs] MEMBER_LOCK_IN_EXPIRY_CRON must be a 5-field cron expression (got "${LOCK_IN_EXPIRY_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(VALIDITY_CACHE_GC_CRON.trim())) {
    throw new RangeError(
      `[jobs] VALIDITY_CACHE_GC_CRON must be a 5-field cron expression (got "${VALIDITY_CACHE_GC_CRON}")`,
    );
  }
  if (!Number.isFinite(VALIDITY_CACHE_GC_MAX_AGE_SECONDS) || VALIDITY_CACHE_GC_MAX_AGE_SECONDS <= 0) {
    throw new RangeError(
      `[jobs] VALIDITY_CACHE_GC_MAX_AGE_SECONDS must be a positive number (got ${VALIDITY_CACHE_GC_MAX_AGE_SECONDS})`,
    );
  }
  if (!Number.isFinite(PEER_MESH_WINDOW_SECONDS) || PEER_MESH_WINDOW_SECONDS <= 0) {
    throw new RangeError(
      `[jobs] CLAIM_PEER_MESH_WINDOW_SECONDS must be a positive number (got ${PEER_MESH_WINDOW_SECONDS})`,
    );
  }
  if (!Number.isInteger(POOL_SPAWN_CHILD_CONCURRENCY) || POOL_SPAWN_CHILD_CONCURRENCY <= 0) {
    throw new RangeError(
      `[jobs] POOL_SPAWN_CHILD_CONCURRENCY must be a positive integer (got ${POOL_SPAWN_CHILD_CONCURRENCY})`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(DATA_EXPORT_VACUUM_CRON.trim())) {
    throw new RangeError(
      `[jobs] DATA_EXPORT_VACUUM_CRON must be a 5-field cron expression (got "${DATA_EXPORT_VACUUM_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(DEVICE_TOKEN_CLEANUP_CRON.trim())) {
    throw new RangeError(
      `[jobs] DEVICE_TOKEN_CLEANUP_CRON must be a 5-field cron expression (got "${DEVICE_TOKEN_CLEANUP_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(WA_WEBHOOK_PROCESSOR_CRON.trim())) {
    throw new RangeError(
      `[jobs] WA_WEBHOOK_PROCESSOR_CRON must be a 5-field cron expression (got "${WA_WEBHOOK_PROCESSOR_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(TELEGRAM_WEBHOOK_PROCESSOR_CRON.trim())) {
    throw new RangeError(
      `[jobs] TELEGRAM_WEBHOOK_PROCESSOR_CRON must be a 5-field cron expression (got "${TELEGRAM_WEBHOOK_PROCESSOR_CRON}")`,
    );
  }
  if (!/^(\S+\s+){4}\S+$/.test(SURVEY_NOTICE_SWEEP_CRON.trim())) {
    throw new RangeError(`[jobs] SURVEY_NOTICE_SWEEP_CRON must be a 5-field cron expression (got "${SURVEY_NOTICE_SWEEP_CRON}")`);
  }
  if (!/^(\S+\s+){4}\S+$/.test(NEWS_SWEEP_CRON.trim())) {
    throw new RangeError(`[jobs] NEWS_SWEEP_CRON must be a 5-field cron expression (got "${NEWS_SWEEP_CRON}")`);
  }
  if (!/^(\S+\s+){4}\S+$/.test(MATCHER_CRON.trim())) {
    throw new RangeError(
      `[jobs] MATCHER_CRON must be a 5-field cron expression (got "${MATCHER_CRON}")`,
    );
  }

  const connectionString = process.env['SERVICE_DATABASE_URL'] ?? (await resolveConnectionString());

  // pg-boss client (manages its own pool from the connection string).
  const boss = createQueueClient(connectionString, { applicationName: 'twt-jobs' });

  // Separate light pool for domain-table maintenance (the vacuum DELETE + the data-export scope-txs).
  // max:2 — the integrity-cli.ts service-pool precedent.
  const { db, pool } = createDb(connectionString, { max: 2, logger: false });
  // Story 5.12 (second review, P2) — the WhatsApp webhook processor's OWN pool: ending a member's yes holds a transaction
  // connection (the member lock) while its audit line commits on a second one. On the shared pool above another cron holding
  // the other connection would starve that audit and lose the STOP; the tick is sequential, so two connections are its peak.
  const { db: waWebhookDb, pool: waWebhookPool } = createDb(connectionString, { max: 2, logger: false });
  // Story 12.2 (QE7 (A)) — the module-activation sweep's OWN pool: a candidate's scope transaction holds one connection while
  // its audit intent / compensating line commits on another ([[project_jobs_pool_two_connection_starvation]]); max 3 leaves
  // the scan headroom. ⛔ The shared max-2 pool above.
  const { pool: moduleActivationPool } = createDb(connectionString, { max: 3, logger: false });
  // Story 12.6 (`2026-12-04-552` QE1 (A)) — the module-archive sweep's OWN pool, for the same reason: a candidate's scope
  // transaction holds one connection while its audit intent / compensating line commits on another
  // ([[project_jobs_pool_two_connection_starvation]]). ⛔ The shared max-2 pool, ⛔ the activation sweep's pool.
  const { pool: moduleArchivePool } = createDb(connectionString, { max: 3, logger: false });
  // Story 12.5 (QE13, TR8) — the lead-handoff sweep's OWN pool: the claim, each scope transaction and the audit lines run here,
  // sequentially, and ⛔ connection is held across a KMS, Secret Manager, DNS or HTTP call. ⛔ The shared max-2 pool above.
  const { pool: moduleLeadHandoffPool } = createDb(connectionString, { max: 3, logger: false });
  // Story 13.1b (AD2, AD5) — the field-worker code SMS sweep's OWN pool, the same reasoning: the claim, each scope transaction and
  // the audit lines all run here, sequentially, and ⛔ connection is held across the decrypt or the gateway call.
  const { pool: fieldWorkerCodeSmsPool } = createDb(connectionString, { max: 3, logger: false });
  // Story 13.9 — the two registration-draft jobs' OWN pool, the same reasoning; the hourly deletion needs one connection of it.
  const { pool: registrationDraftPool } = createDb(connectionString, { max: 3, logger: false });
  // Story 13.1d (AD8 (a)) — the move-request escalation sweep's OWN pool: each row's scope transaction holds one connection while its
  // system audit line (and a compensating twin) commits on another; max 2 is its sequential peak. ⛔ The shared max-2 pool above.
  const { pool: fieldWorkerMoveRequestEscalationPool } = createDb(connectionString, { max: 2, logger: false });
  // Story 13.6 (Task 3.1) — the pattern sweep's OWN pool, 13.1d's reasoning: each Pariwar's read and each opened row's scope transaction
  // hold one connection while its system audit line (and a compensating twin) commits on another; max 2 is its sequential peak.
  const { pool: fieldWorkerSignalSweepPool } = createDb(connectionString, { max: 2, logger: false });
  // Story 3.16 (DL7, Trap 5) — the identity photos' sweep's OWN pool: one mark transaction at a time (it holds the intake lock), then
  // the object-deleted record on a second connection; the unlocked selection reads between. ⛔ The shared max-2 pool above.
  const { pool: identityDocumentSweepPool } = createDb(connectionString, { max: 2, logger: false });
  // Story 3.14 (AC8) — the lock-in expiry tick's OWN pool: the cross-tenant scan, then one scope transaction per candidate
  // (the intake key, the reads and the projector share its one connection), sequentially. ⛔ The shared max-2 pool above.
  // R2-P6 — `query_timeout` a little above the per-candidate `statement_timeout` (30 s): a silent TCP stall, where the server-side
  // bound cannot fire, rejects the query instead of holding the single worker slot past the job's expiry.
  const { pool: lockInExpiryPool } = createDb(connectionString, {
    max: 2,
    logger: false,
    queryTimeoutMillis: LOCK_IN_EXPIRY_QUERY_TIMEOUT_MS,
  });
  // ⭐ Story 3.19 (AC6; `-587` DL6) — the renewal tick's OWN pool, 3.14's shape: the cross-tenant member scan, then one scope
  // transaction per candidate (the intake key, the reads and the projector on its one connection), sequentially, with a client-side
  // `query_timeout` just above the statement timeout. ⛔ The shared max-2 pool above ([[project_jobs_pool_two_connection_starvation]]).
  const { pool: renewalLifecyclePool } = createDb(connectionString, {
    max: 2,
    logger: false,
    queryTimeoutMillis: RENEWAL_LIFECYCLE_QUERY_TIMEOUT_MS,
  });

  // ── Data-export KMS deps (Story 3.11) — the FIRST apps/jobs crypto wiring ──────
  // Resolve the Argon2id pepper (fake-KMS mode derives the KEK from it; live mode ignores it) via the
  // same Secret-Manager-name-with-env-fallback path apps/api uses, so the fake KEK is byte-identical to
  // the api's (required for the api↔jobs encrypt/decrypt round-trip). In live mode the pepper is unused.
  const pepperSecretName = process.env['ARGON2_PEPPER_SECRET_NAME'];
  const pepper = pepperSecretName
    ? await resolveSecretValue(pepperSecretName, {
        envFallback: process.env['ARGON2_PEPPER_ENV_FALLBACK'] ?? 'ARGON2_PEPPER',
      })
    : (process.env['ARGON2_PEPPER'] ?? '');
  const jobsEncryption = buildJobsEncryptionDeps(pepper);

  let shuttingDown = false;
  let ready = false;
  // AI-8-3 — the contribution-loop provider registry teardown (the per-Pariwar Firebase App cache holds the
  // only channel-client resources; the fetch-based WA/Telegram/SMS clients hold nothing). Assigned once the
  // wiring is built inside the startup try-block; drained on SIGTERM alongside pool.end().
  let contributionProvidersTeardown: (() => Promise<void>) | null = null;

  // Health-check endpoint (architecture §5.9): 200 once started and not draining,
  // 503 otherwise. A container restart key + load-balancer readiness probe.
  const healthServer = http.createServer((req, res) => {
    if (req.url === '/health' || req.url === '/healthz') {
      const healthy = ready && !shuttingDown;
      res.writeHead(healthy ? 200 : 503, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ status: healthy ? 'ok' : 'unavailable' }));
      return;
    }
    res.writeHead(404, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'not_found' }));
  });

  // Graceful SIGTERM drain with a named timeout (architecture §5.9). Idempotent —
  // a second signal during drain is ignored.
  async function shutdown(signal: string): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal, shutdownTimeoutMs: SHUTDOWN_TIMEOUT_MS }, 'draining (graceful stop) …');
    try {
      await stopQueueClient(boss, { timeoutMs: SHUTDOWN_TIMEOUT_MS });
    } catch (err) {
      logError('shutdown', err);
      process.exitCode = 1;
    }
    await new Promise<void>((resolve) => healthServer.close(() => resolve()));
    if (contributionProvidersTeardown) {
      await contributionProvidersTeardown().catch((err: unknown) => logError('channel-providers-teardown', err));
    }
    await pool.end().catch((err: unknown) => logError('pool-end', err));
    await waWebhookPool.end().catch((err: unknown) => logError('wa-webhook-pool-end', err));
    await moduleActivationPool.end().catch((err: unknown) => logError('module-activation-pool-end', err));
    await moduleArchivePool.end().catch((err: unknown) => logError('module-archive-pool-end', err));
    await moduleLeadHandoffPool.end().catch((err: unknown) => logError('module-lead-handoff-pool-end', err));
    await fieldWorkerCodeSmsPool.end().catch((err: unknown) => logError('field-worker-code-sms-pool-end', err));
    await registrationDraftPool.end().catch((err: unknown) => logError('registration-draft-pool-end', err));
    await fieldWorkerMoveRequestEscalationPool.end().catch((err: unknown) => logError('field-worker-move-request-escalation-pool-end', err));
    await fieldWorkerSignalSweepPool.end().catch((err: unknown) => logError('field-worker-signal-sweep-pool-end', err));
    await identityDocumentSweepPool.end().catch((err: unknown) => logError('identity-document-sweep-pool-end', err));
    await lockInExpiryPool.end().catch((err: unknown) => logError('lock-in-expiry-pool-end', err));
    logger.info('shutdown complete');
    process.exit(process.exitCode ?? 0);
  }

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });

  // Wrap the startup sequence: if any step throws after pool + boss are created,
  // clean them up before re-throwing so the process exits without leaked handles.
  try {
    // Story 6.33 (QE3) — ⛔ a code questionnaire id stored as a database version (a migration cannot see the code registry).
    await questionnaireVersions.assertNoCodeVersionInDatabase(db);

    // Start the boss — creates the `pgboss` schema on first run (the connection role
    // needs CREATE on the DB; CI's superuser has it — see the runbook for prod).
    await boss.start();

    // ── TTL-vacuum queue + worker + cron (AC-5) ───────────────────────────────
    // createQueue() is required before work()/schedule() in v12.
    await boss.createQueue(QUEUE_NAMES.IDEMPOTENCY_VACUUM);

    // v12: the handler receives an ARRAY of jobs even at batchSize 1 — iterate. The
    // vacuum is a single idempotent DELETE regardless of how many trigger jobs
    // coalesced; returning a value stores it in the job `output`, an unhandled throw
    // auto-fails + retries.
    await boss.work(QUEUE_NAMES.IDEMPOTENCY_VACUUM, async (jobs: Job[]) => {
      const deleted = await idempotency.purgeExpiredKeys(pool);
      logger.info({ jobs: jobs.length, deleted }, 'idempotency-vacuum');
      return { deleted };
    });

    // Schedule the vacuum cron in IST.
    await boss.schedule(QUEUE_NAMES.IDEMPOTENCY_VACUUM, VACUUM_CRON, {}, { tz: VACUUM_TZ });

    // ── Validity-cache GC sweep queue + worker + cron (Story 4.8, Task 4) ──────
    // A single idempotent DELETE of member_validity_cache rows older than the GC threshold — storage
    // hygiene ONLY (expired rows are already unservable via the read-path TTL guard; this reclaims the
    // rows orphaned by amendment epoch bumps + member-state changes). Runs on the BYPASSRLS service `pool`
    // so it sweeps across all tenants (member_validity_cache is FORCE-RLS). Mirrors IDEMPOTENCY_VACUUM.
    await boss.createQueue(QUEUE_NAMES.VALIDITY_CACHE_GC);
    await boss.work(QUEUE_NAMES.VALIDITY_CACHE_GC, async (jobs: Job[]) => {
      const deleted = await validityCache.purgeExpiredValidityCache(pool, VALIDITY_CACHE_GC_MAX_AGE_SECONDS);
      logger.info({ jobs: jobs.length, deleted }, 'validity-cache-gc');
      return { deleted };
    });
    await boss.schedule(QUEUE_NAMES.VALIDITY_CACHE_GC, VALIDITY_CACHE_GC_CRON, {}, { tz: VACUUM_TZ });

    // ── DigiLocker daily cert-refresh cron (Story 3.3b, AC5.2 / ADR-0026 Category-5) ──
    // Reuses the @twt/domain `refreshDigiLockerCerts` primitive (R6) with a config-gated
    // fetcher; bumps `fetched_at`. Not fail-closed (§2.8) — a refresh failure alarms + leaves
    // the last-good cert in place within budget.
    await registerDigiLockerCertRefreshCron(
      boss,
      { db, fetcher: createEnvCertFetcher() },
      { cron: CERT_REFRESH_CRON, tz: CERT_REFRESH_TZ },
    );

    // ── Renewal-lifecycle daily cron (Story 3.8, AC1/AC3) ─────────────────────
    // The FIRST emitter of the member grace transitions (valid_through_reached / grace_entered /
    // grace_expired) + the renewal-reminder nudge producer. ⭐ Story 3.19 — scans MEMBERS keyed on the membership
    // year's paid-through date, on its OWN pool. IST. ⛔ A flag — go-live is roster Row 67 (`renewal-job-live`).
    await registerMemberRenewalLifecycleCron(
      boss,
      { pool: renewalLifecyclePool },
      { cron: RENEWAL_LIFECYCLE_CRON, tz: RENEWAL_LIFECYCLE_TZ },
    );

    // ── Lock-in expiry hourly cron (Story 3.14, AC8; `-582` DL1 / DL2) ────────
    // The FIRST emitter of `member.lock_in_expired` (`lock-in` → `active` / `pending-valid`). Its own pool; IST.
    // ⛔ A flag — go-live is roster Row 66 (`lock-in-expiry-live`): this cron is NOT deployed to production until it is met.
    await registerMemberLockInExpiryCron(
      boss,
      { pool: lockInExpiryPool },
      { cron: LOCK_IN_EXPIRY_CRON, tz: LOCK_IN_EXPIRY_TZ },
    );

    // ── Data-export build worker + hygiene vacuum (Story 3.11, AC1/AC5) ────────
    // The FIRST request-path-triggered worker (the API enqueues DATA_EXPORT_BUILD) + the FIRST apps/jobs
    // KMS consumer. The build worker opens per-request scope-txs on `pool`; the vacuum runs cross-tenant
    // on `pool` (BYPASSRLS service login). IST cron.
    await registerDataExportWorkers(
      boss,
      { pool, kms: jobsEncryption.kms, kekRef: jobsEncryption.kekRef },
      { vacuumCron: DATA_EXPORT_VACUUM_CRON, vacuumTz: DATA_EXPORT_VACUUM_TZ },
    );

    // ── Reports-&-exports library build worker + hygiene vacuum (Story 10.7, AC2/AC5) ──────────
    // The admin analog of the data-export workers: the API enqueues REPORT_EXPORT_BUILD on an admin's
    // report request; the build worker re-authorizes + assembles scope-respectingly + masks + envelope-
    // encrypts the artifact on `pool`; the vacuum runs cross-tenant on `pool`. Uses the v1 report-template
    // seed registry by default. IST cron.
    await registerReportExportWorkers(boss, {
      pool,
      kms: jobsEncryption.kms,
      kekRef: jobsEncryption.kekRef,
    });

    // ── Push device-token stale/invalid cleanup cron (Story 5.2, AC5) ──────────
    // Prunes member_device_tokens that are stale past 7d / invalid past 30d (provisional defaults) on
    // the BYPASSRLS service `pool` (cross-tenant). Mirrors DIGILOCKER_CERT_REFRESH's registration shape.
    await registerDeviceTokenCleanupCron(
      boss,
      { pool },
      { cron: DEVICE_TOKEN_CLEANUP_CRON, tz: DEVICE_TOKEN_CLEANUP_TZ },
    );

    // ── WhatsApp inbound-webhook processor + opt-in expiry sweep (Story 5.4, AC3/AC4) ──
    // Drains wa_inbound_webhook_events: inbound match → ACTIVE + consent, STOP → every yes on the number ended,
    // Meta 131050 → BLOCKED_BY_META, status callbacks → 5.3's mapMetaStatus/upsertWaSendStatus; plus the
    // stale-PENDING sweep → EXPIRED_24H_WINDOW (Story 5.12: an ACTIVE yes never expires). Uses the member-family hmac key (same
    // by-value parallel as the api) for the mobile blind-index match. Cross-tenant on its own service pool (Story 5.12 P2).
    await registerWaWebhookProcessorCron(
      boss,
      // Story 6.37d (WS10 / WS11) — the FULL jobs KMS deps: the claim branch hashes in the ladder's space with the same hmacKeyRef.
      { pool: waWebhookPool, db: waWebhookDb, enc: jobsEncryption },
      { cron: WA_WEBHOOK_PROCESSOR_CRON, tz: WA_WEBHOOK_PROCESSOR_TZ },
    );

    // ── Partner-module activation sweep (Story 12.2, `2026-11-01-433` QE7 (A)) ──
    // Every 5 minutes: a `scheduled` module whose start time has come goes `active` (actor system). Refuses — with ONE
    // `module_activation.rls_bound_role` alarm — when the pool's role cannot read across Pariwars (roster Row 26).
    await registerModuleActivationCron(
      boss,
      { pool: moduleActivationPool },
      { cron: MODULE_ACTIVATION_CRON, tz: MODULE_ACTIVATION_TZ },
    );

    // ── Partner-module archive sweep (Story 12.6, `2026-12-04-552` QE1 (A), QE3, QE11 (B)) ──
    // Every 5 minutes: a module past its end (`valid_until_reached`) or at 0 places (`slot_capacity_exhausted`) is archived
    // (actor system) once none of its sends is pending. Refuses — with ONE `module_archive.rls_bound_role` alarm — when the
    // pool's role cannot read across Pariwars (roster Row 26).
    await registerModuleArchiveCron(boss, { pool: moduleArchivePool }, { cron: MODULE_ARCHIVE_CRON, tz: MODULE_ARCHIVE_TZ });

    // ── Partner lead-handoff sweep (Story 12.5, `2026-11-21-483` QE13, QE17) ──
    // Every minute: each `due` lead is checked on the member's side (P0–P5) and sent, signed, to its module's partner endpoint, at
    // least once. ⛔ Production caller writes a row yet (12.3 is the seam's caller — I1), so with no rows it claims nothing. Refuses,
    // with ONE `rls_bound_role` alarm, under a login that cannot read across Pariwars (roster Row 26); where the jobs login lacks the
    // table grant the lapse (S2's first statement) fails 42501 every minute as ONE `sweep_failed` alarm — Row 54 (g) ends it. The
    // secret resolves per row by NAME (QE9; NOT_FOUND ⇒ null). The egress client is built inside with NO argument (fence rule (e)).
    await registerModuleLeadHandoffCron(
      boss,
      { pool: moduleLeadHandoffPool, encryption: jobsEncryption, resolveSecret: resolveSmsDltConfig },
      { cron: MODULE_LEAD_HANDOFF_CRON, tz: MODULE_LEAD_HANDOFF_TZ },
    );

    // ── Telegram inbound-update processor + opt-in stale-PENDING sweep (Story 5.5, AC4/AC8/AC10) ──
    // Drains telegram_inbound_webhook_events: `/start <code>` → ACTIVE + consent (capturing chat_id),
    // `/stop` → REVOKED, my_chat_member block → BLOCKED; plus the stale-PENDING sweep → EXPIRED (no
    // past-window sweep). No blind index (Telegram never shares the phone — the code alone is the match key).
    // Cross-tenant on the service `pool`.
    await registerTelegramWebhookProcessorCron(
      boss,
      { pool, db },
      { cron: TELEGRAM_WEBHOOK_PROCESSOR_CRON, tz: TELEGRAM_WEBHOOK_PROCESSOR_TZ },
    );

    // ── MSG91's SMS delivery reports (Story 6.37b — `2026-10-17-347` DR6, DR7, DR8, DR11, DR12; ADR-0042) ──
    // The correlator drains the api-written global report inbox under a LEASE and records `delivered` / `undelivered`
    // per send in `sms_send_deliveries` (⛔ a send table written); the prune keeps settled reports 30 days; the silence
    // check alarms accepted texts with ⛔ report and logs the daily login-code count. Cross-tenant on the service `pool`
    // (roster Row 26 decides jobs' production role). `onAlarm` is ⛔ wired — logs only until roster Row 32 (h).
    await registerSmsDeliveryCorrelatorCron(boss, { pool }, { cron: SMS_DELIVERY_CORRELATOR_CRON, tz: SMS_DELIVERY_CORRELATOR_TZ });
    await registerSmsDeliveryPruneCron(boss, { pool }, { cron: SMS_DELIVERY_PRUNE_CRON, tz: SMS_DELIVERY_PRUNE_TZ });

    // ── The identity photos' sweep (Story 3.16 — DL7 (i), (a2), (e); `-531` Q2 A) ──
    // Retries every destroyed photo whose object is not yet deleted and marks abandoned drafts / never-finished signups after 30
    // days, each mark under the intake lock. Its OWN pool (Trap 5); its own private bucket (`IDENTITY_DOCUMENT_BUCKET`, else the
    // shared local-disk fake the api writes in dev / CI — and in PRODUCTION a store that refuses every call, code review R7: the
    // SAME rule as the api (`resolveIdentityDocumentStorage`), so a jobs process without the bucket cannot "delete" a GCS photo by
    // finding nothing on its own disk and mark the row deleted).
    {
      if (identityDocumentStorageIsUnconfigured(process.env)) {
        logger.error(
          'boot: IDENTITY_DOCUMENT_BUCKET is NOT set in production — the identity-photo sweep cannot delete an object, so every destroyed photo stays pending (and alarms) until it is set (roster Row 61 (g))',
        );
      }
      const identityDocumentStorage = resolveIdentityDocumentStorage(process.env);
      await registerIdentityDocumentSweepCron(
        boss,
        { pool: identityDocumentSweepPool, storage: identityDocumentStorage, encryption: jobsEncryption },
        { cron: IDENTITY_DOCUMENT_SWEEP_CRON, tz: IDENTITY_DOCUMENT_SWEEP_TZ },
      );
    }
    await registerSmsDeliverySilenceCron(boss, { pool }, { cron: SMS_DELIVERY_SILENCE_CRON, tz: SMS_DELIVERY_SILENCE_TZ });

    // ── Death-cert OCR + parity worker (Story 6.5, Task 4) — Class B (request-triggered) ──
    // The API enqueues CLAIM_OCR_PARITY on upload; this worker fetches the bytes by key,
    // runs the v1 deterministic OcrProvider (Decision D3 — no live vendor), evaluates parity
    // against the deceased's KYC record, upserts the claim_documents row + advances the claim
    // to documents_pending (idempotently). Storage is env-gated: the live GCS adapter when
    // CLAIM_DOCUMENT_BUCKET is set, else a shared local-disk fake (dev/CI — no live bucket) —
    // MUST be shared-filesystem, not an in-process Map: apps/api and apps/jobs are separate
    // processes, so a per-process in-memory store would be invisible to this worker (a real
    // local upload would 404 here). In production without the bucket it refuses every call (Story 14.9,
    // the api's own rule). Reuses the same jobs KMS deps (data-export precedent) for
    // the Tier-1 decrypt/encrypt.
    const claimDocumentStorage = resolveClaimDocumentStorage(process.env, reportUnconfigured);

    // ── The retry of a darkened appeal paper's first file (Story 6.43, DL14) ──
    // A production process with no bucket refuses to delete, so a row is ⛔ recorded as gone from a disk the api never wrote (the store's own rule).
    await registerAppealPaperOriginalSweepCron(
      boss,
      { pool, storage: claimDocumentStorage, encryption: jobsEncryption },
      { cron: APPEAL_PAPER_ORIGINAL_SWEEP_CRON, tz: APPEAL_PAPER_ORIGINAL_SWEEP_TZ },
    );

    // ── Human shepherd assignment (Story 6.12, Task 4) — Class B (request-triggered) ──
    // Register BEFORE the peer-mesh workers so the SHEPHERD_ASSIGN queue exists when the SELECT worker's
    // injected callback enqueues onto it. Assigns the least-loaded contactable in-scope district_admin;
    // routes an empty/ineligible pool to the AR-61 fallback (config-backed resolver — the ledger is
    // documentation-only, so NO runtime .md resolution); fires the member-notification seam post-commit
    // (console placeholder; NEVER the first live dispatch() caller — R4).
    await registerClaimShepherdAssignWorker(boss, {
      pool,
      fallbackResolver: createConfigShepherdFallbackResolver(),
      notify: consoleShepherdAssignedNotificationHook,
    });

    // ── Peer-mesh deterministic selection + AR-61 window fallback (Story 6.6) ──────
    // Register BEFORE the OCR worker so the SELECT queue exists when OCR enqueues onto it.
    // The window's default (72h) is a named config value (CLAIM_PEER_MESH_WINDOW_SECONDS).
    // ⭐ Story 6.27c (R8) — the neighbour-text CHILD's queue is created HERE (its worker registers later, beside the suspicion
    // notices — it needs `claimCorrectionDeps`), so the SELECT worker's post-commit hook can ENQUEUE onto it from the first job.
    // `createQueue` is idempotent (the registration repeats it).
    await boss.createQueue(QUEUE_NAMES.CLAIM_PEER_MESH_REQUEST_SMS);
    await registerClaimPeerMeshWorkers(boss, {
      pool,
      // Story 6.36d (ND3) — the select job decrypts + hashes the deceased's nominee mobiles (outside any transaction).
      encryption: jobsEncryption,
      windowSeconds: PEER_MESH_WINDOW_SECONDS,
      // Story 6.12 (R2) — enqueue the shepherd-assign job after the SELECT worker commits
      // claim.peer_mesh_pinged or (Story 6.36) claim.peer_mesh_none_to_ask (→ verification_in_progress).
      // singletonKey = claim_case_id so a re-run
      // does not double-enqueue (the worker is idempotent regardless).
      enqueueShepherdAssign: async (envelope, claimCaseId, deceasedMemberId) => {
        await boss.send(
          QUEUE_NAMES.CLAIM_SHEPHERD_ASSIGN,
          {
            requestId: envelope.requestId,
            pariwarId: envelope.pariwarId,
            actorId: envelope.actorId,
            traceId: envelope.traceId,
            payload: { claimCaseId, deceasedMemberId },
          } satisfies JobEnvelope<ClaimShepherdAssignPayload>,
          { singletonKey: claimCaseId },
        );
      },
      // Story 6.27c (R8) — ENQUEUE only (the child runs later, on its own worker): ids, a LABEL singletonKey.
      enqueuePeerMeshRequestSend: (input) => enqueuePeerMeshRequestChild(boss, input),
    });

    await registerClaimOcrParityWorker(boss, {
      pool,
      storage: claimDocumentStorage,
      ocr: createDeterministicOcrProvider(),
      kms: jobsEncryption.kms,
      kekRef: jobsEncryption.kekRef,
      // Story 6.6 trigger seam — enqueue the peer-mesh SELECT job after documents_pending.
      // singletonKey = claim_case_id so an OCR re-run does not double-select.
      // Story 6.36d (ND6) — the send carries the claim children's retry policy (the default was three attempts within seconds,
      // then `failed`, ⛔ dead-letter queue); the helper is where a test can pin it.
      enqueuePeerMeshSelect: (input) => enqueueClaimPeerMeshSelect(boss, input),
    });

    // ── Pool spawn saga (Story 7.3, Task 5) — Class A (cycle-open burst) ──────────
    // The parent → N-child atomic spawn. Self-contained: registerCycleSpawnWorkers creates the
    // CHILD queue before the PARENT so the child queue exists when the parent fans out onto it. The
    // parent is enqueued by the apps/api post-commit PoolSpawnTrigger (Task 6). Story 7.4 injects the
    // REAL deterministic member-assignment seam (createPoolAssignmentSeam); AI-7-2 now also injects the
    // freeze-time assignable-roster resolver (createAssignableRosterResolver) — the roster SUPPLY the
    // 7.4 follow-up deferred. `pool` here is the BYPASSRLS service pool the resolver uses as its
    // withPariwarScope pool + keyed-store pool + validity servicePool. Story 7.5 retired the fixed-
    // amount dep: the planner resolves it from the per-Pariwar schedule at the cycle-freeze committed_at.
    await registerCycleSpawnWorkers(boss, {
      pool,
      childConcurrency: POOL_SPAWN_CHILD_CONCURRENCY,
      assignmentSeam: poolDomain.createPoolAssignmentSeam(),
      resolveAssignableRoster: createAssignableRosterResolver({ pool }),
      // Story 8.1 (Task 8; D4) — the PRIMARY cycle-open-alert enqueue seam: the child worker fires
      // this POST-COMMIT the instant it emits cycle.frozen. Best-effort (a failed enqueue never
      // fails the committed freeze); the recovery sweep below heals a dropped job.
      enqueueCycleOpenAlert: (input) => enqueueCycleOpenAlert(boss, input),
    });

    // ── Cycle-open alert trigger (Story 8.1, Task 8) — Class A (mint) + Class C (sweep) ──
    // The mint worker consumes CYCLE_OPEN_ALERT (enqueued by the spawn child above + the sweep)
    // and drives the cycle's alert draft → frozen → published → live (alert.openCycleAlert; AC3),
    // reading degraded-mode for the AR-18 time_critical signal (AC4). The recovery sweep cron
    // re-enqueues any cycle with a cycle.frozen but no minted alert (D4 — recovery only). `pool` is
    // the BYPASSRLS service pool (the withPariwarScope pool + the cross-tenant sweep scan).
    // ── Contribution-loop notification fan-out (Story 8.8) — THE FIRST LIVE dispatch() CALLER ─────
    // Register BEFORE the cycle-open alert workers so the CONTRIBUTION_NOTIFY_CYCLE_OPEN queue exists
    // when the alert worker's post-commit callback enqueues onto it (the OCR→SELECT ordering
    // precedent). `pool`/`db` are the BYPASSRLS service handles: `pool` is the withPariwarScope pool,
    // the keyed-store pool and the audit writer's own-committing pool; `db` backs ONLY the isolated
    // push-token invalidation write. The rendered-message hash is the PII-safe keyed HMAC
    // (AI-4-3(c)) — never a raw sha256 of member-facing content.
    //
    // PROVIDERS (AI-8-3 — H-1 CLOSED): `resolveProviders` is now WIRED. buildContributionProviderResolver
    // constructs the per-process app caches (Firebase / WhatsApp / Telegram) + the global SMS gateway client
    // (resolved once) + the per-(Pariwar,category) provider resolver — all env-gated (opt-in-real: an
    // unprovisioned channel degrades to its log-only fixture, push to a refusal (Story 5.15), so the worker still boots with ZERO channel
    // config in dev/CI). A deployed worker with the secrets/config provisioned now delivers REAL bytes: real
    // push (D1 global Firebase SA) as the cascade's first rung, real WA/SMS/Telegram per per-Pariwar config.
    // The composition now lives in @twt/channels (relocated from apps/api; §2) — apps/jobs never imports
    // apps/api, so the package graph gains no new edge. The 5-state honesty invariant (config-absent/disabled/
    // secret-missing ⇒ fixture, for push a refusal; DB/Secret-Manager OUTAGE ⇒ reject → pg-boss retry) lives inside the resolver.
    const contributionProviders = await buildContributionProviderResolver({ pool });
    contributionProvidersTeardown = contributionProviders.teardown;
    // ── The Trust's announcement channels (Story 5.14) — Class B (one post per pool / per last day) ──
    // The queue is created FIRST — before the contribution-notify and cycle-open workers whose seams send onto it (F19). The poster
    // holds its OWN Telegram cache (⛔ the composition's, which falls back to the fixture when the per-member mirror is off — T1): each
    // post resolves the Pariwar's bot token itself and calls the Bot API directly (I3). `pool` is the BYPASSRLS service pool — every
    // read and write carries `pariwar_id` (I6). Day one: nothing is posted — every Pariwar's switch starts OFF (I1; roster Row 44).
    await boss.createQueue(QUEUE_NAMES.ANNOUNCEMENT_CHANNEL_POST);
    await registerAnnouncementChannelPostWorker(
      boss,
      createAnnouncementPoster({
        pool,
        encryption: jobsEncryption,
        resolveSecret: resolveChannelSecret,
        telegram: createTelegramAppCache(),
      }),
    );
    // ⭐ Story 6.37 (MG5) — the ONE process MSG91 pre-flight memo every claim text reads (the send core, and the suspicion /
    // peer-mesh holds): every send runs in a pg-boss CHILD, so ⛔ a per-run memo could reach it. A pass is reused 1 h, a fault
    // 5 min (`2026-10-17-345`), a transient 60 s (`-346`). ⛔ Built while the gateway is unconfigured (the sweeps already hold on that).
    const smsPreflight = contributionProviders.smsAppClient.isConfigured()
      ? {
          memo: createMsg91PreflightMemo({
            check: (entry, templateId) =>
              checkMsg91Template(contributionProviders.smsTemplateReader, entry, templateId, {
                // ⛔ the authkey, ⛔ the text, ⛔ the id (I6) — the verdict and the informational fields only.
                // `notes` is a Tier-1 censor key (`claim_ground_inspections`) — the preflight's informational list is written as
                // `observations` or it is `[REDACTED]`; `component` last so the result cannot replace the label (code review CR1-P25).
                log: ({ notes, ...o }) =>
                  logger.info({ ...o, ...(notes !== undefined ? { observations: notes } : {}), component: 'msg91-preflight' }, 'msg91-preflight'),
              }),
            clock: () => Date.now(),
            passTtlMs: MSG91_PREFLIGHT_PASS_TTL_MS,
            faultTtlMs: MSG91_PREFLIGHT_FAULT_TTL_MS,
            transientTtlMs: MSG91_PREFLIGHT_TRANSIENT_TTL_MS,
          }),
          readsWithSendKey: contributionProviders.smsPreflightReadsWithSendKey,
        }
      : undefined;
    // ⭐ Story 13.1b (AD2) — HERE, not beside the module-activation cron: its SMS deps are composed as the alert seam's, and neither
    // `contributionProviders` nor `smsPreflight` exists before this point. Refuses, with ONE `rls_bound_role` alarm, under a login
    // that cannot read across Pariwars (roster Row 26; Row 49 (f) is the login's grants). Every minute: each `due` text at most once.
    await registerFieldWorkerCodeSmsCron(
      boss,
      {
        pool: fieldWorkerCodeSmsPool,
        encryption: jobsEncryption,
        smsAppClient: contributionProviders.smsAppClient,
        resolveConfig: resolveSmsDltConfig,
        ...(smsPreflight !== undefined ? { smsPreflight } : {}),
      },
      { cron: FIELD_WORKER_CODE_SMS_CRON, tz: FIELD_WORKER_CODE_SMS_TZ },
    );
    // ⭐ Story 13.9 (AC5, AC12) — the one text to a person a field worker started a registration for, and the deletion at day 30. Both refuse, with ONE
    // `rls_bound_role` alarm, under a login that cannot read across Pariwars (roster Row 26).
    await registerRegistrationDraftSmsCron(
      boss,
      {
        pool: registrationDraftPool,
        encryption: jobsEncryption,
        smsAppClient: contributionProviders.smsAppClient,
        resolveConfig: resolveSmsDltConfig,
        ...(smsPreflight !== undefined ? { smsPreflight } : {}),
      },
      { cron: REGISTRATION_DRAFT_SMS_CRON, tz: REGISTRATION_DRAFT_TZ },
    );
    // Story 13.9a — it deletes the photos too, from the identity photos' own bucket: the same rule, and the same alarm above when it is not set.
    await registerRegistrationDraftPurgeCron(
      boss,
      { pool: registrationDraftPool, storage: resolveIdentityDocumentStorage(process.env), encryption: jobsEncryption },
      { cron: REGISTRATION_DRAFT_PURGE_CRON, tz: REGISTRATION_DRAFT_TZ },
    );
    // ⭐ Story 13.1d (AD8 (a)) — every hour, a move request `pending` for 7 × 24 h goes to the Pariwar Admin (actor `system`); ⛔ ever
    // accepted. Refuses, with ONE `rls_bound_role` alarm, under a login that cannot read across Pariwars (roster Row 26).
    await registerFieldWorkerMoveRequestEscalationCron(
      boss,
      { pool: fieldWorkerMoveRequestEscalationPool },
      { cron: FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON, tz: FIELD_WORKER_MOVE_REQUEST_ESCALATION_TZ },
    );
    // ⭐ Story 13.6 (AC1; QE14 A) — every hour, the patterns to check (actor `system`); ⛔ it ever acts on a worker, a code or a credit (I1).
    // Refuses, with ONE `rls_bound_role` alarm, under a login that cannot read across Pariwars (roster Row 26). A bad config value skips
    // and unschedules THIS cron only, with one `logger.error` alarm — ⛔ a throw.
    await registerFieldWorkerSignalSweepCron(boss, FIELD_WORKER_SIGNAL_CONFIG, { pool: fieldWorkerSignalSweepPool });
    // ⭐ Story 5.11b (FS19) — built ABOVE the contribution deps (it needs only `contributionProviders`): the alert SMS seam reads
    // the SAME memo (fail open — G15).
    const contributionNotifyDeps = {
      pool,
      serviceDb: db,
      encryption: jobsEncryption,
      audit: createAuditPort(pool),
      hashRendered: createRenderedMessageHash({
        kms: jobsEncryption.kms,
        hmacKeyRef: jobsEncryption.hmacKeyRef,
      }),
      resolveProviders: contributionProviders.resolveProviders,
      // ⭐ Story 5.11b (FS19) — the REAL alert SMS send (the three contribution texts, `-390` Q1 B). Day one: ⛔ template id is set
      // (roster Row 40 (a)), so an eligible member's rung ends `config:dlt_template_id_missing:<locale>` — ⛔ row, ONE alarm per
      // key per 5 min. An unconfigured gateway ⇒ `config:sms_gateway_unconfigured`. News / survey / moderation share these deps
      // and never reach it (⛔ `sms` block — I6).
      // ⚠ NO `suppression` hook is injected here — for ANY rung, and it never was: production runs dispatch's `noLifecycleSuppression`
      // (a frozen / bereaved member is not held back from push, WhatsApp or this SMS). RE-TRIGGER: the member-state read model lands ⇒
      // add `suppression:` to these deps + a boot pin (code review 2026-10-25, C2-D4; roster Row 40).
      alertSms: createAlertSmsSender({
        pool,
        smsAppClient: contributionProviders.smsAppClient,
        resolveConfig: resolveSmsDltConfig,
        ...(smsPreflight !== undefined ? { smsPreflight } : {}),
      }),
      // ⭐ Story 5.8b (FS17 (a), AC12) — the Super Admin switch for the degraded-mode bridge's TEXT (created OFF by migration 0188; go-live
      // Row 43's last leg turns it ON). The cycle-open child reads it ONCE per job at its first bridge attempt (`onceForJob`), so
      // turning it OFF stops texts already queued. News / survey / moderation share these deps and never reach it (⛔ bridge).
      readBridgeSwitch: async (): Promise<boolean> => (await degradedModeDomain.readDegradedBridgeSmsSwitch(pool)).enabled,
      // ⭐ Story 5.14 (AC5 (ii), (iv)) — the Trust's announcement channel seam: the day-14 LAST-DAY job, and the hourly recovery heal of
      // a dropped pool-open enqueue. Its queue is created ABOVE, before these workers register (F19 — a send to a queue not yet created
      // throws in v12).
      enqueueAnnouncementPost: createAnnouncementPostTrigger(boss, pool),
    };
    await registerContributionNotifyWorkers(boss, contributionNotifyDeps);

    // ── Claim-correction reminders (Story 6.19b) — Class C (the daily 10:00 IST sweep) + Class B (the children) ──
    // Registered BESIDE the contribution-notify workers: it reuses the SAME BYPASSRLS pool, the SAME jobs KMS deps
    // (the nominee / claimant mobile decrypt + the number hash), THE one global SMS gateway client (exposed by
    // buildContributionProviderResolver — ⛔ never a second client) and the SAME `dispatch()` seams for the admin
    // push. ⚠ The family SMS is a DIRECT DLT send that FAILS CLOSED on a missing template id, an unset per-Pariwar
    // helpline number or an unconfigured gateway (T13) — ⛔ never the fixture that reports `accepted`. ⚠ The admin push
    // is INERT on day one (⛔ no admin client registers a device token).
    const claimCorrectionDeps = {
      pool,
      encryption: jobsEncryption,
      smsAppClient: contributionProviders.smsAppClient,
      resolveConfig: resolveSmsDltConfig,
      ...(smsPreflight !== undefined ? { smsPreflight } : {}),
      push: {
        audit: contributionNotifyDeps.audit,
        hashRendered: contributionNotifyDeps.hashRendered,
        resolveProviders: contributionProviders.resolveProviders,
      },
    };
    await registerClaimCorrectionReminderWorkers(boss, claimCorrectionDeps);
    // Story 6.19c (AC6, AC14, AC17) — the CLOSURE sweep (daily 10:00 IST: the day-90 reminders, the staff case's
    // escalation RECORD, the Super Admin's / directee's reminders, the closure-letter chase) and the closure-notice
    // child (the outbox's sender, `-273` §5). The SAME deps as the reminder sweep (the closure notice is 6.19b's send,
    // D32). ⛔ Neither ever requests, approves, declines, refuses or closes a claim (invariant 1).
    await registerClaimCorrectionClosureWorkers(boss, claimCorrectionDeps);
    // Story 6.19d (AC1–AC5) — the REPLACEMENT-CERTIFICATE reminder: its OWN daily 10:00 IST sweep and family-SMS child
    // (`2026-10-03-276` CR1 — ⛔ never a kind on 6.19b's runs). The SAME deps (6.19b's send, the third message
    // `certificate_reminder`); its staff push is ⛔ never used (CR10). ⛔ Neither ever refuses, closes, approves or
    // time-limits a claim (invariant 1).
    await registerClaimCertificateReminderWorkers(boss, claimCorrectionDeps);
    // Story 6.37c (AC1–AC6) — the DELIVERY LADDER: a reminder the network REPORTED undelivered is followed up (the chase's
    // own reminder twice more over four days, on the 10:00 rhythm), then CONCLUDED with a call-or-letter ask. Its OWN
    // daily 10:00 IST sweep and two SMS children; the SAME deps (the chases' send) + LD11's nominee-call switch. ⛔ WhatsApp
    // (LD1). ⚠ GO-LIVE: roster Row 32 (h) — its alarms reach the logs only until `onAlarm` names a person.
    logger.info(
      { nomineeCallsCleared: CLAIM_NOMINEE_CALLS_CLEARED },
      CLAIM_NOMINEE_CALLS_CLEARED ? 'contact-ladder: nominee calls CLEARED' : 'contact-ladder: nominee calls NOT cleared (G1 — roster Row 34)',
    );
    await registerContactLadderWorkers(boss, { ...claimCorrectionDeps, nomineeCallsCleared: CLAIM_NOMINEE_CALLS_CLEARED });
    // Story 6.37d (AC4, AC5) — the claimant's WHATSAPP STEP of that ladder: its OWN quarter-hourly IST sweep (around the clock — the
    // starts for new reports, then, 09:00–20:00 only, one child per due step) and the child that sends ONE Meta template DIRECTLY
    // through THE one WhatsApp client cache and the fail-loud secret resolver (I5 — ⛔ `dispatch()`, ⛔ an SMS fallback). Day one
    // sends ⛔ thing: every Pariwar's switch is OFF until provisioned (Row 35 (a)), the claim-contact template names are unset until
    // roster Row 36 closes. (An agreement given in Hindi under version 2 is ⛔ a basis: its Hindi was ⛔ reviewed, I2. Version 3's was, Story 6.44.)
    await registerContactLadderWhatsappWorkers(boss, {
      ...claimCorrectionDeps,
      nomineeCallsCleared: CLAIM_NOMINEE_CALLS_CLEARED,
      whatsappAppCache: contributionProviders.whatsappAppCache,
      resolveSecret: resolveChannelSecret,
    });
    // Story 6.24b (AC7b) — the SUSPICION NOTICES: its OWN daily 10:00 IST sweep and SMS child — the three once-ever texts
    // of a `-239` refusal (FQ7 B, `-291` Q2 B, `-293` item 1 B). The SAME deps (the shared DLT core `sendClaimDltSms`,
    // its sibling registry); ⛔ never `dispatch()`. Its DLT template ids stay UNSET until go-live (Row 22 AND Row 23 —
    // the separate Hindi human-review gate) — the sweep HOLDS every notice and alarms (RB12). ⛔ Neither ever refuses,
    // closes or approves a claim.
    await registerClaimSuspicionNoticeWorkers(boss, claimCorrectionDeps);
    // Story 6.42 (`2026-12-28-699`, `2026-12-29-712`) — the ANSWER TEXT: one fixed text to the claimant each time a request is approved, refused or
    // its review answered. The SAME deps. Its two DLT template ids stay UNSET until roster Row 82 says so: the sweep HOLDS and alarms. ⛔ It decides
    // nothing.
    await registerClaimAnswerNoticeWorkers(boss, claimCorrectionDeps);
    // Story 6.27c (AC2–AC5b) — the NEIGHBOURS' TEXT: each of the five chosen for a reported death is texted ONCE, through the SAME
    // shared DLT core (its sibling registry `peer-mesh-sms-templates.ts`), ⛔ never at night, while the claim can still take an answer.
    // The SAME deps + the app-link base, read here and validated every run (`resolveAppLinksOrigin` — R12). Its DLT template ids
    // stay UNSET until roster Row 27 closes (ALL EIGHT conditions) — and the LIVE questionnaire carries questions awaiting counsel —
    // so the sweep HOLDS every Pariwar and alarms (R11 / AC2b). ⛔ Neither ever refuses, closes or approves a claim.
    await registerClaimPeerMeshRequestWorkers(boss, { ...claimCorrectionDeps, appLinksBaseUrl: process.env['APP_LINKS_BASE_URL'] });
    // Story 6.31 (WR9, WR12) — the neighbours' WHATSAPP REMINDER: ONE Meta template, 48–72 hours after a text was accepted, to a
    // neighbour who has ⛔ submitted and said yes to WhatsApp, while the claim can still take an answer. Its OWN hourly 09:20–19:20 IST
    // sweep and per-claim child; THE one WhatsApp client cache (exposed — ⛔ a second), the fail-loud token resolver, the config
    // resolver, the app-link base. ⛔ The SMS client (I2 — ⛔ fallback, ⛔ a second text). Day one sends ⛔ thing: every Pariwar's
    // switch is OFF until an operator provisions it, its template names are unset until roster Row 35 closes, and the texts it follows
    // are themselves held (Row 27). ⛔ It ever refuses, closes or approves a claim.
    await registerClaimPeerMeshWaReminderWorkers(boss, {
      pool,
      encryption: jobsEncryption,
      whatsappAppCache: contributionProviders.whatsappAppCache,
      resolveSecret: resolveChannelSecret,
      resolveConfig: resolveSmsDltConfig,
      appLinksBaseUrl: process.env['APP_LINKS_BASE_URL'],
    });
    // Story 6.25 (`2026-10-09-299`) — the STAFF EMAIL: every Pariwar Admin appointed before a `-239` refusal, active and with a
    // login, is emailed ONCE per standing refusal (`-262` FQ3 A — "open the list", ⛔ no names, ⛔ no note). Its OWN 15-minute IST
    // sweep and email child; the jobs KMS deps decrypt the admin email AFTER the claiming commit (ADR-0040 Q2). The client is
    // built FAIL-CLOSED from STAFF_EMAIL_* (RE7 — an unresolvable secret HOLDS, ⛔ fails boot); `STAFF_EMAIL_PROVIDER` stays unset
    // until roster Row 24 closes ⇒ the sweep HOLDS every email and alarms. `onAlarm` is ⛔ wired (deferred-work's 8.14 item).
    const staffEmail = await buildStaffEmailClient();
    await registerClaimSuspicionStaffEmailWorkers(
      boss,
      { pool, encryption: jobsEncryption, staffEmail: staffEmail.client, adminAppOrigin: process.env['ADMIN_APP_ORIGIN'] },
      { bootAlarm: staffEmail.bootAlarm },
    );
    // Story 11b.4a (Task 8 — `2026-10-27-412` MP10 (b) / MP11; ADR-0043) — the memorial take-down's APPROVER EMAIL, on the SAME
    // staff email client (its boot alarm was raised once above), and the daily overdue WATCH (MP14 (b) — one `warn` per Pariwar).
    await registerMemorialTakedownApproverEmailWorkers(boss, { pool, encryption: jobsEncryption, staffEmail: staffEmail.client });
    // Story 13.1g (`2026-11-12-463`; ADR-0045) — the field-worker MOVE NOTICE EMAIL: each District Admin / Pariwar Admin a 13.1d notice
    // names is emailed once per notice (the Move requests link only), on the SAME staff email client and origin (their boot alarms were
    // raised once above). ⚠ Its step 0 refuses a login that cannot read across Pariwars, and production SENDS only once roster Rows 26
    // and 24 (b) give the jobs login its reads (AD13) — until then each tick is one alarm.
    await registerFieldWorkerNoticeEmailWorkers(boss, {
      pool,
      encryption: jobsEncryption,
      staffEmail: staffEmail.client,
      adminAppOrigin: process.env['ADMIN_APP_ORIGIN'],
    });
    // Story 6.22d (`2026-12-23-622` DL10 A; the Panel's `-623` Q6 A; ADR-0052) — the fraud register ban's PARIWAR ADMIN EMAIL: every
    // Pariwar Admin of another Pariwar whose membership a ban ended is emailed once (fixed English text, ⛔ name, ⛔ link), on the SAME
    // staff email client (its boot alarms were raised once above). ⚠ Its step 0 refuses a login that cannot read across Pariwars, and
    // production SENDS only once roster Rows 26 and 24 (b) give the jobs login its reads — until then each tick is one alarm.
    await registerFraudBanPariwarAdminEmailWorkers(boss, { pool, encryption: jobsEncryption, staffEmail: staffEmail.client });
    await registerMemorialTakedownOverdueWorker(boss, { pool });

    // Story 10.5 (Task 5) — the News/Blog publish worker. Reuses the SAME contribution-notify deps (BYPASSRLS pool + member Tier-1
    // crypto): the sending lives HERE, never in the admin-identity apps/api path (the 10.4 crypto-boundary lesson). Delayed jobs
    // (scheduled) fire via pg-boss `startAfter`.
    // ⭐ Story 10.31 — it sends an app notification ONLY (`-752` DL0), and the check below queues a post again until it is published and its
    // telling is finished. The check refuses, with ONE `rls_bound_role` alarm, under a login that cannot read across Pariwars (roster Row 26).
    await registerNewsPublishWorker(boss, { notify: contributionNotifyDeps });
    await registerNewsSweepCron(boss, { pool, db }, { cron: NEWS_SWEEP_CRON, tz: NEWS_SWEEP_TZ });

    // Story 10.15 (Task 10) — the Survey/Poll publish fan-out worker. Same reuse as the News/Blog
    // worker above: the contribution-notify deps carry the BYPASSRLS pool + MEMBER Tier-1 crypto the
    // per-member `fanOutAlert` needs, which is exactly why the fan-out lives here and never in the
    // admin-identity apps/api request path (the 10.4 crypto-boundary lesson). apps/api enqueues
    // POST-TRANSITION and best-effort — a delivery failure never rolls back the committed publish.
    // ⛔ This worker NEVER writes to `surveys`: unlike news there is no scheduled-publish transition
    // to perform at fire time, because a survey's window is a pure read-time derivation.
    // ⭐ Story 7.29 — it sends an app notification ONLY (`-744`), and the check below queues it again until a poll's notice is finished. The check
    // refuses, with ONE `rls_bound_role` alarm, under a login that cannot read across Pariwars (roster Row 26).
    await registerSurveyPublishWorker(boss, { notify: contributionNotifyDeps });
    await registerSurveyNoticeSweepCron(boss, { pool, db }, { cron: SURVEY_NOTICE_SWEEP_CRON, tz: SURVEY_NOTICE_SWEEP_TZ });

    // Story 10.10 (Task 6) — the member-moderation notice worker. Same reuse as the News/Blog worker
    // above: the contribution-notify deps carry the BYPASSRLS pool + MEMBER Tier-1 crypto the shipped
    // `fanOutAlertToMembers` dispatch needs, which is exactly why the fan-out lives here and never in
    // the admin-identity apps/api request path (the 10.4 crypto-boundary lesson). apps/api enqueues
    // POST-COMMIT and best-effort — a delivery failure never touches the committed moderation action.
    await registerModerationNotifyWorker(boss, { notify: contributionNotifyDeps });

    await registerCycleOpenAlertWorkers(boss, {
      pool,
      // Story 5.14 (AC5 (i)) — the Trust's channel post's CYCLE job, POST-COMMIT beside the fan-out (best-effort; the recovery sweep heals).
      enqueueAnnouncementPost: (input) => enqueueAnnouncementCycle(boss, input, { alertId: input.alertId, cycleId: input.cycleId }),
      // Story 8.8 (Task 5) — the PRIMARY contribution-notify enqueue: fired POST-COMMIT the instant
      // the alert reaches `live`, threading the alert.published `time_critical` signal VERBATIM.
      enqueueContributionNotify: (input) =>
        enqueueContributionNotifyCycleOpen(
          boss,
          {
            pariwarId: input.pariwarId,
            requestId: input.requestId,
            actorId: input.actorId,
            traceId: input.traceId,
          },
          {
            alertId: input.alertId,
            cycleId: input.cycleId,
            timeCritical: input.timeCritical,
          },
        ),
    });

    // ── Close-of-cycle emitter (Story 8.14) — the `alert.closed` PRODUCER ─────────────────────────────
    // ⭐ The counterpart to the cycle-open trigger registered immediately above: that one OPENS the
    // contribution window, this one CLOSES it at FR-22's hard Day-15 boundary. `alert.closed` was
    // specified by Story 8.1 and assigned forward, Story 8.9 assumed it already existed, and neither
    // built it — so until this registration existed the transition never fired in production and five
    // downstream consumers (R7 contribution facts, the Yogdaan `grey` tone, the matcher window, the
    // review-queue ordering, Sahyog Vivran publication) read a fact no code could produce.
    // ⚠ Unlike its sibling this sweep is PRIMARY, not recovery — a time boundary has nothing to hook.
    await registerCloseCycleAlertWorkers(boss, { pool }, { sweepCron: CLOSE_CYCLE_ALERT_SWEEP_CRON });

    // ── A statement file's password, 180 days after it last opened a file (Story 7.19, `-681` DL5) ──────────────
    // For the drive that is never Verified; one that is loses its passwords in the settle sweep's own transaction, just below.
    await registerStatementPasswordSweepCron(boss, { pool }, { cron: STATEMENT_PASSWORD_SWEEP_CRON, tz: STATEMENT_PASSWORD_SWEEP_TZ });

    // ── The settle sweep (Story 7.12) — the `pool.settled` + `alert.settled` PRODUCER ────────────────────
    // The third of the three: opened above, closed above, and here marked checked — once the checking period has passed, a statement
    // uploaded after the close has been read by the matcher below, and every entered UTR is confirmed or rejected.
    await registerSettleCycleWorkers(boss, { pool }, { sweepCron: SETTLE_CYCLE_SWEEP_CRON });

    // ── Reconciliation UTR matcher (Story 9.4) — Class B (operational SLA) + Class C (sweep) ──────────
    // The FIRST live producer of contribution.confirmed (green) — closes the Epic-8 + Story-9.3 forward
    // contracts. The RECONCILIATION_MATCH worker re-parses each live or closed cycle's uploaded statements (AR-45 blob
    // fetch), runs the pure matchPool per pool, and appends the green/red verdicts on the alert stream,
    // idempotently + monotonically. The recovery cron sweep (MATCHER_CRON, every 4h IST — D7's contracted
    // "6×/day") re-enqueues per live, then per closed, cycle; the apps/api post-commit upload enqueue is the latency optimizer.
    // Storage is env-gated exactly like claimDocumentStorage: the live GCS adapter when BANK_STATEMENT_BUCKET
    // is set, else the shared local-disk fake (dev/CI; in production it refuses). D6 — the confirmed-notify push is wired best-effort
    // POST-COMMIT to the Story 8.8 CONTRIBUTION_NOTIFY_CONFIRMED seam (a failed enqueue never fails a confirm).
    const bankStatementStorage = resolveBankStatementStorage(process.env, reportUnconfigured);
    await registerReconciliationMatchWorkers(
      boss,
      {
        pool,
        bankStatementStorage,
        encryption: jobsEncryption, // Story 7.19 — a locked file is opened with the family's password
        enqueueConfirmedNotify: (input) =>
          enqueueContributionConfirmedNotification(
            boss,
            {
              pariwarId: input.pariwarId,
              requestId: input.requestId,
              actorId: null,
              traceId: input.traceId,
            },
            {
              alertId: input.alertId,
              poolId: input.poolId,
              memberId: input.memberId,
              amountPaise: input.amountPaise,
              periodLabel: input.periodLabel,
            },
          ),
        // Story 9.7 (FR-30/FR-32) — the symmetric MISMATCH-push seam. Best-effort, post-commit; a failed
        // enqueue never fails the committed mismatch verdict (the matcher's 4h sweep heals it).
        enqueueMismatchNotify: (input) =>
          enqueueContributionMismatchNotification(
            boss,
            {
              pariwarId: input.pariwarId,
              requestId: input.requestId,
              actorId: null,
              traceId: input.traceId,
            },
            {
              alertId: input.alertId,
              poolId: input.poolId,
              memberId: input.memberId,
              reason: input.reason,
            },
          ),
      },
      { sweepCron: MATCHER_CRON },
    );

    await new Promise<void>((resolve, reject) => {
      healthServer.once('error', reject);
      healthServer.listen(HEALTH_PORT, () => {
        resolve();
      });
    });
  } catch (err) {
    await boss.stop({ graceful: false }).catch(() => undefined);
    await pool.end().catch(() => undefined);
    await waWebhookPool.end().catch(() => undefined);
    await moduleActivationPool.end().catch(() => undefined);
    await moduleArchivePool.end().catch(() => undefined);
    await moduleLeadHandoffPool.end().catch(() => undefined);
    await fieldWorkerCodeSmsPool.end().catch(() => undefined);
    await registrationDraftPool.end().catch(() => undefined);
    await fieldWorkerMoveRequestEscalationPool.end().catch(() => undefined);
    await fieldWorkerSignalSweepPool.end().catch(() => undefined);
    await identityDocumentSweepPool.end().catch(() => undefined);
    await lockInExpiryPool.end().catch(() => undefined);
    throw err;
  }

  ready = true;
  logger.info(
    {
      healthPort: HEALTH_PORT,
      vacuumCron: VACUUM_CRON,
      certRefreshCron: CERT_REFRESH_CRON,
      renewalLifecycleCron: RENEWAL_LIFECYCLE_CRON,
      lockInExpiryCron: LOCK_IN_EXPIRY_CRON,
      dataExportVacuumCron: DATA_EXPORT_VACUUM_CRON,
      validityCacheGcCron: VALIDITY_CACHE_GC_CRON,
      deviceTokenCleanupCron: DEVICE_TOKEN_CLEANUP_CRON,
      tz: VACUUM_TZ,
    },
    'worker runtime ready',
  );
}

// Crash discipline (architecture §5.9): uncaught errors flow through the single
// helper and force a non-zero exit so the container restarts.
process.on('uncaughtException', (err) => {
  logError('uncaughtException', err);
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  logError('unhandledRejection', reason);
  process.exit(1);
});

main().catch((err: unknown) => {
  logError('boot', err);
  process.exit(1);
});
