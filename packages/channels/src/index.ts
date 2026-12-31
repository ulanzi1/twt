// @twt/channels — the Epic 5 channel primitive (Story 5.1): the channel-provider abstraction + provider
// stubs, the per-channel pure renderers, the deep-freeze immutability guard, and the policy-agnostic
// central dispatcher. Epic 6 (claim) and Epic 8 (contribution) PUBLISH `Alert`s; this package OWNS
// delivery (the FR-23 nudge seam, architectural-freeze row 15).
//
// Justified as a `packages/` primitive (not apps/api/modules) by architecture's second-consumer promotion
// rule: apps/api and apps/jobs both need channel-send access. Consumes `@twt/contracts` (Alert) +
// `@twt/domain` (canonical-json, audit, HMAC).

export type { Channel, ProviderId, RenderedMessage, SendTarget, SendResult, SendStatus, ChannelProvider } from './provider.js';
export {
  createFcmProvider,
  createApnsProvider,
  createFixturePushProvider,
  createFixtureSmsProvider,
  createFixtureTelegramProvider,
  createFixtureWhatsappProvider,
  createPushProviders,
  createSmsProvider,
  createSmsDltProvider,
  createTelegramProvider,
  createTelegramBotProvider,
  createWhatsappProvider,
  createWhatsappBusinessProvider,
  fixturePushProviders,
  DEFAULT_PROVIDER_REGISTRY,
  type PushProviderDeps,
  type FixturePushOptions,
  type FixtureSmsOptions,
  type FixtureTelegramOptions,
  type FixtureWhatsappOptions,
  type SmsProviderDeps,
  type TelegramProviderDeps,
  type WhatsappProviderDeps,
} from './providers/index.js';
// Story 5.2 — real push transports: the per-Pariwar Firebase App cache, the messaging seam, and the
// send-error classification the invalidation seam (Task 5) reads back off SendResult.detail.
export { createFirebaseAppCache, type FirebaseAppCache, type PushMessagingHandle } from './providers/firebase-app.js';
export {
  classifyPushError,
  firebaseErrorCode,
  isUnrecoverableTokenRejection,
  rejectionDetail,
  type PushErrorClass,
} from './providers/push-errors.js';
// Story 5.3 — real WhatsApp Business transport: the per-Pariwar Meta Cloud API client cache + the narrow
// messaging seam, the Meta send-error classifier (the honest AC6 failure classes read off
// SendResult.detail), and the pure Meta-status mapping seam Story 5.4's webhook receiver consumes.
export {
  createWhatsappAppCache,
  // Story 6.37d — a direct sender validates its body values BEFORE its in-flight marker.
  assertBodyParams as assertWhatsappBodyParams,
  WhatsappSendError,
  WhatsappTemplateParamError,
  WHATSAPP_MAX_BODY_PARAMS,
  WHATSAPP_PRE_CONNECT_CODES,
  // Story 5.13 (WC1) — the WhatsApp code's authentication-template shape.
  assertAuthenticationCode as assertWhatsappAuthenticationCode,
  WHATSAPP_MAX_AUTHENTICATION_CODE_LENGTH,
  type WhatsappAppCache,
  type WhatsappAppCacheOptions,
  type WhatsappMessagingHandle,
  type WhatsappSendOptions,
  type WhatsappTemplateMessage,
  type WhatsappClientConfig,
  type FetchLike,
  type FetchInit,
  type FetchResponse,
} from './providers/whatsapp-app.js';
export {
  classifyWhatsappError,
  rejectionDetail as whatsappRejectionDetail,
  type WhatsappErrorClass,
} from './providers/whatsapp-errors.js';
// Story 5.13 (WC4) — the direct-WhatsApp template-name config key family (moved from apps/jobs; its second consumer is apps/api).
export { TEMPLATE_NAME_FORM, waTemplateConfigKey, type WaTemplatePurpose } from './wa-template-config-key.js';
// Story 6.31 (WR10) — the DIRECT WhatsApp path's failure classifier (6.31's reminder; row 6-37d reuses it).
export {
  classifyDirectWaSendFailure,
  DIRECT_WA_RATE_LIMIT_CODES,
  DIRECT_WA_RECIPIENT_CODES,
  DIRECT_WA_SCOPE_CODES,
  type DirectWaSendFailure,
} from './providers/whatsapp-direct-send-outcome.js';
// Story 5.5 — real Telegram Bot transport: the per-Pariwar Telegram Bot API client cache + the narrow
// messaging seam, and the Telegram send-error classifier (the honest AC2 failure classes read off
// SendResult.detail). Telegram is a fire-and-forget mirror side-channel — no cascade, no fallback.
export {
  createTelegramAppCache,
  TelegramSendError,
  TELEGRAM_SEND_TIMEOUT_MS,
  type TelegramAppCache,
  type TelegramAppCacheOptions,
  type TelegramMessagingHandle,
  type TelegramTextMessage,
  type TelegramClientConfig,
} from './providers/telegram-app.js';
export {
  classifyTelegramError,
  rejectionDetail as telegramRejectionDetail,
  type TelegramErrorClass,
} from './providers/telegram-errors.js';
// Story 5.6 — real SMS-DLT transport: the GLOBAL DLT-transactional telephony-gateway client + the narrow
// messaging seam, the gateway send-error classifier (the honest failure classes read off SendResult.detail),
// and the static per-category DLT template registry (SMS-eligibility = category present in the registry).
// Story 6.37 — the client is MSG91's (Flow v5 + the template read the pre-flight uses; ADR-0041).
export {
  createSmsAppClient,
  isMsg91TemplateId,
  MSG91_DEFAULT_API_ORIGIN,
  parseSmsGatewayOrigin,
  SMS_GATEWAY_TIMEOUT_MS,
  SmsSendError,
  type Msg91Client,
  type Msg91ReadCause,
  type Msg91TemplateRead,
  type Msg91TemplateReader,
  type Msg91TemplateVersion,
  type SmsAppClient,
  type SmsClientOptions,
  type SmsMessagingHandle,
  type SmsGatewayMessage,
  type SmsGatewayValue,
  type SmsClientConfig,
  type SmsFetchLike,
  type SmsFetchInit,
  type SmsFetchResponse,
  type SmsLocalRefusal,
} from './providers/sms-app.js';
// Story 6.37 (MG5) — the MSG91 template pre-flight and the ONE process memo it is read through.
export {
  checkMsg91Template,
  createMsg91PreflightMemo,
  MSG91_PREFLIGHT_FAULT_TTL_MS,
  MSG91_PREFLIGHT_TRANSIENT_TTL_MS,
  MSG91_PREFLIGHT_PASS_TTL_MS,
  type Msg91PreflightEntry,
  type Msg91PreflightFault,
  type Msg91PreflightMemo,
  type Msg91PreflightMemoOptions,
  type Msg91PreflightNote,
  type Msg91PreflightObservation,
  type Msg91PreflightOptions,
  type Msg91PreflightResult,
} from './providers/sms-preflight.js';
export {
  classifySmsError,
  rejectionDetail as smsRejectionDetail,
  type SmsErrorClass,
} from './providers/sms-errors.js';
export {
  resolveDltTemplate,
  SMS_DLT_TEMPLATE_REGISTRY,
  type DltTemplate,
  type DltUnregistrableReason,
  type RegistrableDltTemplate,
  type UnregistrableDltTemplate,
} from './sms-dlt-registry.js';
// Story 5.9 — the dedicated OTP DLT template registry (AR-56): TWO separately-TRAI-registered templates
// keyed by intent (login / step_up), DISTINCT from 5.6's per-category transactional registry (which
// deliberately excludes `step_up_otp`). OTP delivery is a direct time-critical send on its OWN rate budget.
export {
  resolveOtpTemplate,
  renderOtpBody,
  OTP_DLT_TEMPLATE_REGISTRY,
  type OtpIntent,
  type OtpDltTemplate,
} from './otp-sms-template.js';
// Story 6.34 — the ONE typed-variable vocabulary for every DLT-registered SMS template (TRAI Annexure-I's six
// types, the slot shape and its check, the two value predicates). A star export on purpose: the CI gate
// `scripts/dlt-typed-variables` keeps the marker's identifier out of every file but the shape-tested registries.
export * from './dlt-variables.js';
// Story 5.6 — the retry / backoff / cascade primitive the dispatch.ts seam reserves for 5.6: a reusable,
// deterministically-testable in-process primitive (injectable clock) the future live fan-out drives. NO live
// dispatch call site; does NOT change the frozen dispatch / ChannelProvider / CANONICAL_CHANNEL_LADDER shapes.
export {
  runChannelCascade,
  DEFAULT_SMS_BACKOFF_MS,
  RETRYABLE_CASCADE_OUTCOMES,
  type CascadeConfig,
  type CascadeSender,
  type ChannelSendOutcome,
  type CascadeOutcome,
  type CascadeTrailEntry,
} from './cascade.js';
// Story 5.7 — the in-app-engagement cost-optimization POLICY primitive the dispatch.ts seam reserves for 5.7:
// a pure, deterministically-testable decision function + per-category staleness-window config + PII-free
// suppression-reason record + best-effort audit-emit helper. The POLICY sibling of 5.6's cascade RETRY
// primitive — both WRAP dispatch, neither lives inside it. NO live dispatch call site; does NOT change the
// frozen dispatch / ChannelProvider / CANONICAL_CHANNEL_LADDER / LifecycleSuppressionHook shapes.
export {
  evaluateCostOptimization,
  auditCostSuppression,
  stalenessWindowFor,
  COST_OPTIMIZED_CHANNELS,
  DEFAULT_STALENESS_WINDOW_MS,
  STALENESS_WINDOW_BY_CATEGORY,
  type CostOptimizationInput,
  type CostOptimizationDecision,
  type CostNonSuppressionReason,
  type CostSuppressionReason,
  type CostSuppressionAuditInput,
} from './cost-optimization.js';
// Story 5.8 — the pariwar-degraded-mode cycle-open SMS-bridge decision primitive the dispatch.ts seam
// reserves for 5.8: a pure, deterministically-testable decision function that returns a BRIDGE decision (a
// direct-to-SMS carve-out for cycle-open `alert_published` under an active trustee degraded-mode
// declaration). The SIBLING of 5.7's cost-optimization POLICY primitive — 5.8 WINS over 5.7's suppression
// for cycle-open under degraded mode. Both WRAP dispatch, neither lives inside it. NO live dispatch call
// site; does NOT change the frozen dispatch / ChannelProvider / CANONICAL_CHANNEL_LADDER /
// LifecycleSuppressionHook shapes; MUST NOT import or call evaluateCostOptimization.
export {
  evaluateDegradedModeBridge,
  CYCLE_OPEN_CATEGORY,
  DEGRADED_MODE_BRIDGE_CHANNELS,
  type DegradedModeBridgeInput,
  type DegradedModeBridgeDecision,
  type DegradedModeNonBridgeReason,
  type DegradedModeBridgeReason,
} from './degraded-mode.js';
export { mapMetaStatus, type MetaDeliveryStatus } from './providers/whatsapp-status.js';
export { deepFreeze, isFrozenMutationError, type DeepReadonly } from './freeze.js';
export { render, escapeText, type RenderableAlert } from './render.js';
export {
  createAuditPort,
  createRenderedMessageHash,
  alertPayloadDigest,
  sha256Hex,
  type AuditPort,
  type RenderedMessageHash,
  type RenderedMessageHmacDeps,
} from './audit.js';
export {
  dispatch,
  isCategoryEligible,
  noLifecycleSuppression,
  CANONICAL_CHANNEL_LADDER,
  TELEGRAM_SIDE_CHANNEL,
  type DispatchDeps,
  type DispatchOutcome,
  type ChannelAttempt,
  type DeliveryResolver,
  type RenderFn,
  type LifecycleSuppressionHook,
  type LifecycleSuppressionDecision,
} from './dispatch.js';
// AI-8-3 — the per-channel provider composition (relocated from apps/api; apps/api now re-exports these) +
// the push composition seam + the contribution-loop registry assembly the live fan-out injects. These call
// the @twt/channels provider factories + read @twt/domain's channelConfig, so @twt/channels (which already
// depends on @twt/domain) is the lowest shared layer that can host them — no new package, no new edge (§2).
export {
  resolveWhatsappProvider,
  resolveWhatsappProviderDeps,
  resolveTelegramProvider,
  resolveTelegramProviderDeps,
  resolveSmsProvider,
  resolveSmsProviderDeps,
  resolvePushProviders,
  createRefusingPushProviders,
  PUSH_NOT_PROVISIONED_CODE,
  createContributionProviderResolver,
  // Story 5.11 (FS3 (a)) — a switched-on Pariwar that cannot send a category refuses, ⛔ the fixture's `accepted`.
  WHATSAPP_REFUSAL_DETAIL,
  resolveFanOutWhatsappProvider,
  createRefusingWhatsappProvider,
  type WhatsappRefusalDetail,
  type WhatsappCompositionDeps,
  type TelegramCompositionDeps,
  type SmsCompositionDeps,
  type PushCompositionDeps,
  type ContributionProviderResolverDeps,
  type ProviderRegistry,
} from './composition/provider-composition.js';
