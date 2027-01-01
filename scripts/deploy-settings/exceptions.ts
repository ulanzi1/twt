// scripts/deploy-settings/exceptions.ts — Story 14.9 (AC3).
//
// The settings a server reads that `infra/dokploy/compose.yaml` does NOT pass to it, each with the reason. deploy-settings.test.ts fails when
// a server reads a setting that is neither passed nor here, when one stands here that nobody reads any more, or that is passed after all.
//
// A new setting belongs in compose.yaml, unless one of these reasons is true for it.

export type Server = 'api' | 'jobs' | 'public';

export interface Exception {
  readonly servers: readonly Server[];
  readonly reason: string;
  readonly names: readonly string[];
  /** Checked: every file that reads these names for the server lies under one of these paths. */
  readonly onlyIn?: readonly string[];
  /** Checked: the server's Dockerfile sets it (`ENV NAME=…`). */
  readonly setByImage?: true;
}

/** The worker's clock and limits; each has its default beside it in the code. */
const WORKER_DEFAULTS = [
  'APPEAL_PAPER_ORIGINAL_SWEEP_CRON',
  'CLAIM_PEER_MESH_WINDOW_SECONDS',
  'CLOSE_CYCLE_ALERT_SWEEP_CRON',
  'DATA_EXPORT_VACUUM_CRON',
  'DEVICE_TOKEN_CLEANUP_CRON',
  'DIGILOCKER_CERT_REFRESH_CRON',
  'FIELD_WORKER_CODE_SMS_CRON',
  'FIELD_WORKER_MOVE_REQUEST_ESCALATION_CRON',
  'FIELD_WORKER_SIGNAL_SWEEP_CRON',
  'FW_SIGNAL_FEW_CHECKED_AGE_DAYS',
  'FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS',
  'FW_SIGNAL_FEW_CHECKED_MIN',
  'FW_SIGNAL_FEW_CHECKED_PERCENT',
  'FW_SIGNAL_MANY_SIGNUPS_COUNT',
  'FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS',
  'HEALTH_PORT',
  'IDEMPOTENCY_VACUUM_CRON',
  'IDENTITY_DOCUMENT_SWEEP_CRON',
  'JOBS_SHUTDOWN_TIMEOUT_MS',
  'MATCHER_CRON',
  'MEMBER_LOCK_IN_EXPIRY_CRON',
  'MEMBER_RENEWAL_LIFECYCLE_CRON',
  'MODULE_ACTIVATION_CRON',
  'MODULE_ARCHIVE_CRON',
  'MODULE_LEAD_HANDOFF_CRON',
  'NEWS_SWEEP_CRON',
  'POOL_SPAWN_CHILD_CONCURRENCY',
  'REGISTRATION_DRAFT_PURGE_CRON',
  'REGISTRATION_DRAFT_SMS_CRON',
  'SETTLE_CYCLE_SWEEP_CRON',
  'SMS_DELIVERY_CORRELATOR_CRON',
  'SMS_DELIVERY_PRUNE_CRON',
  'SMS_DELIVERY_SILENCE_CRON',
  'STATEMENT_PASSWORD_SWEEP_CRON',
  'SURVEY_NOTICE_SWEEP_CRON',
  'TELEGRAM_WEBHOOK_PROCESSOR_CRON',
  'VALIDITY_CACHE_GC_CRON',
  'VALIDITY_CACHE_GC_MAX_AGE_SECONDS',
  'WA_WEBHOOK_PROCESSOR_CRON',
];

const STAFF_EMAIL = [
  'STAFF_EMAIL_FROM',
  'STAFF_EMAIL_PROVIDER',
  'STAFF_EMAIL_SES_ACCESS_KEY_ID_SECRET_NAME',
  'STAFF_EMAIL_SES_CONFIGURATION_SET',
  'STAFF_EMAIL_SES_REGION',
  'STAFF_EMAIL_SES_SECRET_ACCESS_KEY_SECRET_NAME',
  'STAFF_EMAIL_ZEPTOMAIL_HOST',
  'STAFF_EMAIL_ZEPTOMAIL_TOKEN_SECRET_NAME',
];

export const EXCEPTIONS: readonly Exception[] = [
  {
    servers: ['api', 'jobs'],
    reason: 'has a good default in the code',
    names: ['PORT', 'SMS_GATEWAY_API_URL'],
  },
  { servers: ['jobs'], reason: 'has a good default in the code', names: WORKER_DEFAULTS },
  {
    servers: ['api'],
    reason: 'has a good default in the code',
    names: [
      'ARGON2_MEMORY_COST',
      'ARGON2_PARALLELISM',
      'ARGON2_TIME_COST',
      'DATA_EXPORT_DELIVERY_OTP_TTL_MS',
      'DIGILOCKER_AUTHORIZE_URL',
      'DIGILOCKER_EAADHAAR_URL',
      'DIGILOCKER_HTTP_TIMEOUT_MS',
      'DIGILOCKER_TOKEN_URL',
      'DIGILOCKER_TRANSACTION_TTL_MS',
      'KYC_MANUAL_FALLBACK_ENABLED',
      'LOCKOUT_MS',
      'LOCKOUT_THRESHOLD',
      'LOGIN_OTP_TTL_MS',
      'LOGIN_RATE_MAX',
      'MEMBER_ACCESS_TTL_MS',
      'MEMBER_MAX_TRUSTED_DEVICES',
      'MEMBER_REFRESH_ABSOLUTE_MS',
      'MEMBER_REFRESH_RACE_GRACE_MS',
      'MEMBER_REFRESH_TTL_MS',
      'NOMINEE_TAKEOVER_THRESHOLD_DAYS',
      'OTP_PER_PHONE_MAX',
      'OTP_PER_PHONE_WINDOW_MS',
      'PARIWAR_SELECT_TTL_MS',
      'RATE_LIMIT_MAX',
      'READ_RATE_MAX',
      'SEARCH_RATE_MAX',
      'SESSION_ABSOLUTE_MS',
      'SESSION_IDLE_MS',
      'SIGNUP_CONTINUATION_TTL_MS',
      'STEP_UP_ELEVATED_MS',
      'STEP_UP_OTP_TTL_MS',
      'STEP_UP_RATE_MAX',
      'TURNSTILE_FAIL_OPEN',
      'VYAWASTHA_SHULK_AMOUNT_INR',
      'WEBAUTHN_RP_NAME',
      'WRITE_RATE_MAX',
    ],
  },
  { servers: ['api'], reason: 'always on in production', names: ['COOKIE_SECURE'] },
  {
    servers: ['api'],
    reason: "read by the worker only; the api imports @twt/jobs for a few functions that read none of these and never starts the worker",
    onlyIn: ['apps/jobs/src'],
    names: [
      ...WORKER_DEFAULTS,
      ...STAFF_EMAIL,
      'ADMIN_APP_ORIGIN',
      'ARGON2_PEPPER',
      'AUDIT_MIRROR_BUCKET',
      'AUDIT_MIRROR_SINCE_SEQ',
      'DIGILOCKER_ISSUER_CERT_KEY_ID',
      'DIGILOCKER_ISSUER_CERT_PEM',
      'DIGILOCKER_ISSUER_CERT_URL',
      'MIRROR_MODE',
      'PUSH_FIREBASE_SA_SECRET_NAME',
      'SHEPHERD_FALLBACK_ACTOR_ID',
      'SHEPHERD_FALLBACK_DISPLAY',
      'SHEPHERD_FALLBACK_PHONE',
      'SHEPHERD_FALLBACK_WHATSAPP',
    ],
  },
  {
    servers: ['jobs'],
    reason: 'read by the audit commands, which are run by hand or by a workflow and not by the server',
    onlyIn: ['apps/jobs/src/audit'],
    names: ['AUDIT_MIRROR_BUCKET', 'AUDIT_MIRROR_SINCE_SEQ', 'MIRROR_MODE'],
  },
  {
    servers: ['api', 'jobs'],
    reason: "only the default works: 'live' is not built and stops",
    onlyIn: ['apps/jobs/src/audit'],
    names: ['INTEGRITY_OBSERVABILITY_MODE'],
  },
  {
    servers: ['jobs'],
    reason: 'the bucket of an upload the worker never touches: only the api builds these stores',
    onlyIn: ['packages/platform-adapters/src/bucket-storage'],
    names: ['HELPDESK_ATTACHMENT_BUCKET', 'MEMORIAL_PHOTO_BUCKET', 'SELF_VERIFY_SCREENSHOT_BUCKET'],
  },
  {
    servers: ['jobs'],
    reason: 'the safety scan of uploads: the worker stores no uploaded file, and only the api asks the scanner',
    onlyIn: ['packages/platform-adapters/src/statement-scanner'],
    names: ['FILE_SCANNER_ADDRESS'],
  },
  {
    servers: ['api'],
    reason: 'a switch that stays off until its roster row closes (Row 41: family memorials; Rows 73 and 74: In Memoriam; Row 78: registrations a field worker starts)',
    names: ['IN_MEMORIAM_ENABLED', 'MEMORIAL_AUTHORSHIP_ENABLED', 'REGISTRATION_DRAFTS_ENABLED', 'REGISTRATION_DRAFT_PHOTOS_ENABLED', 'REGISTRATION_DRAFT_SMS_READY'],
  },
  { servers: ['jobs'], reason: 'staff emails stay off until roster Row 24 closes', names: STAFF_EMAIL },
  {
    servers: ['api', 'jobs'],
    reason: 'not read in production, where the address comes from the secret or from SERVICE_DATABASE_URL',
    names: ['DATABASE_URL'],
  },
  {
    servers: ['jobs'],
    reason: 'read only without SERVICE_DATABASE_URL, which is required here',
    onlyIn: ['packages/domain/src/secrets.ts'],
    names: ['DATABASE_URL_SECRET_NAME'],
  },
  {
    servers: ['api', 'jobs', 'public'],
    reason: "for a developer's machine: production uses the machine's own service account and Secret Manager, and never logs a query",
    onlyIn: ['packages/domain/src/secrets.ts', 'packages/domain/src/db.ts'],
    names: ['DRIZZLE_FORCE_SECRET_MANAGER', 'DRIZZLE_LOG_QUERIES', 'GOOGLE_APPLICATION_CREDENTIALS'],
  },
  {
    servers: ['api', 'jobs'],
    reason: 'names the local stand-in of a secret; production asks Google',
    names: ['ARGON2_PEPPER_ENV_FALLBACK', 'SMS_GATEWAY_API_KEY_ENV_FALLBACK', 'SMS_GATEWAY_PREFLIGHT_KEY_ENV_FALLBACK'],
  },
  { servers: ['jobs'], reason: 'the local stand-in of a secret; production asks Google', names: ['ARGON2_PEPPER'] },
  {
    servers: ['api'],
    reason: 'names the local stand-in of a secret; production asks Google',
    names: [
      'DIGILOCKER_CLIENT_ID_ENV_FALLBACK',
      'DIGILOCKER_CLIENT_SECRET_ENV_FALLBACK',
      'MEMBER_JWT_PRIVATE_KEY_ENV_FALLBACK',
      'SMS_REPORT_WEBHOOK_TOKEN_ENV_FALLBACK',
      'SMS_REPORT_WEBHOOK_TOKEN_NEXT_ENV_FALLBACK',
      'TURNSTILE_SECRET_ENV_FALLBACK',
    ],
  },
  {
    servers: ['public'],
    reason: 'read by the part of @twt/domain that handles keys and secrets; the public server has none (apps/public/tests/no-kms-in-public.test.ts)',
    onlyIn: ['packages/domain/src/encryption/from-settings.ts', 'packages/domain/src/secrets.ts'],
    names: [
      'ADMIN_HMAC_KEY_VERSION',
      'ADMIN_HMAC_RESOURCE_NAME',
      'ADMIN_KEK_RESOURCE_NAME',
      'ADMIN_KMS_LOCATION',
      'DATABASE_URL_SECRET_NAME',
      'GOOGLE_CLOUD_PROJECT',
      'KMS_TEST_MODE',
    ],
  },
  { servers: ['public'], reason: 'set in the image', setByImage: true, names: ['NODE_ENV'] },
  { servers: ['api'], reason: 'set in the image, beside the Chromium it installs', setByImage: true, names: ['CHROMIUM_EXECUTABLE_PATH'] },
];

/** Reads whose name the scanner cannot follow, each looked at by a person. */
export const UNREADABLE: readonly { readonly file: string; readonly text: string; readonly reason: string }[] = [
  {
    file: 'packages/domain/src/secrets.ts',
    text: 'process.env[opts.envFallback]',
    reason: 'the local stand-in of a secret: outside production only',
  },
  {
    file: 'apps/jobs/src/scheduler/staff-email-config.ts',
    text: "env[`${nameVar.replace(/_SECRET_NAME$/, '')}_ENV_FALLBACK`]",
    reason: 'names the local stand-in of a staff-email secret: outside production only',
  },
];
