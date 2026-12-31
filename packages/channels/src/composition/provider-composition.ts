// Per-channel provider composition + the contribution-loop registry assembly — AI-8-3.
//
// ── Why this lives in @twt/channels (the §2 cycle reconciliation, [[feedback_closure_language_precision]]) ──
// The Epic-8 retro named the constraint "the apps/api ↔ @twt/channels package-cycle", but the real blocker is
// subtler. The provider composition MUST call createWhatsappProvider / createTelegramProvider / createSmsProvider
// / createPushProviders and return a `ChannelProvider` — all @twt/channels symbols — so @twt/domain CANNOT host
// it (domain importing channels would cycle channels→domain→channels; that is exactly why Story 8.8 could only
// relocate the delivery *target* resolvers to domain, because those are `SendTarget`-structural and never touch
// channels). And apps/jobs cannot import apps/api (apps/api → @twt/jobs already exists). The composition's only
// real deps are @twt/domain (the channelConfig reads) + @twt/channels's OWN provider factories — and
// @twt/channels ALREADY depends on @twt/domain (audit.ts / cost-optimization.ts). So the lowest shared layer that
// satisfies its deps is @twt/channels itself: both apps/api and apps/jobs already depend on it, so both consume
// this with ZERO new package and ZERO new dependency edge. This is the 8.8 target-resolver relocation one layer up.
//
// The three per-channel functions below were RELOCATED VERBATIM from
// apps/api/src/modules/channel-config/composition.ts (Stories 5.3 / 5.5 / 5.6); apps/api now re-exports them so
// no apps/api call site or test changed. The delivery-*target* adapters (resolveWaTarget / resolveTelegramTarget
// / resolveSmsTarget) + the cost-opt read seams STAY in apps/api — they carry the apps/api {db,encryption} deps
// shape and are unrelated to provider selection.
//
// ── The honesty discipline (preserved VERBATIM from composition.ts:23-29) ──────────────────────────────────
// getWaConfig / getTelegramConfig / resolveApprovedTemplate / resolveSecret / resolveConfig are NOT wrapped in
// try/catch. Only the explicit "not provisioned" states (no config row, toggle off, blank credential/template
// NAME, no approved template, gateway not configured) resolve to `null` ⇒ the log-only fixture (the opt-in-real
// convention: the stack boots with ZERO Meta/Telegram/DLT/FCM config in dev/CI). ⭐ PUSH is the exception since Story 5.15:
// without its key it REFUSES (`resolvePushProviders` below). A DB or Secret-Manager OUTAGE
// MUST propagate as a rejection, never silently degrade to the fixture — swallowing it would mask a real outage
// behind a log-only no-op send (dishonest; the opposite of this program's "no fabricated success" integrity).
// The registry assembler below holds this SAME 5-state distinction across all four channels (AI-8-3 §9a-i).

import { channelConfig, ids, type Db } from '@twt/domain';

import {
  createPushProviders,
  createSmsProvider,
  createTelegramProvider,
  createWhatsappProvider,
  type SmsProviderDeps,
} from '../providers/index.js';
import type { FirebaseAppCache } from '../providers/firebase-app.js';
import { rejectionDetail } from '../providers/push-errors.js';
import type { SmsAppClient } from '../providers/sms-app.js';
import type { TelegramAppCache } from '../providers/telegram-app.js';
import type { WhatsappAppCache } from '../providers/whatsapp-app.js';
import { resolveDltTemplate } from '../sms-dlt-registry.js';
import type { Channel, ChannelProvider, SendResult, SendStatus } from '../provider.js';

type PariwarId = ids.PariwarId;

// ── WhatsApp composition (relocated from apps/api Story 5.3, Task 6) ───────────────────────────────────────

/** What the WA provider composition seam needs: a scoped Db, the process WA client cache, and a secret resolver. */
export interface WhatsappCompositionDeps {
  /** RLS-scoped Db (the caller's tenant tx) for the config/template reads. */
  readonly db: Db;
  /** The per-process WA client cache (whatsapp-app.ts) — one client per pariwar_id, built lazily. */
  readonly appCache: WhatsappAppCache;
  /**
   * Resolve a Secret-Manager NAME → the token VALUE (production: `resolveSecretValue(name, { envFallback })`
   * from @twt/domain; local dev: an env fallback). Injected so the seam is testable without Secret Manager.
   */
  readonly resolveSecret: (secretName: string) => Promise<string>;
}

/**
 * Story 5.11 (FS3 (a), `2026-10-23-389`; deferred-work's 5.10-validate ladder item (d-ii)) — why a Pariwar whose WhatsApp
 * is SWITCHED ON cannot send this category: no `approved` template, or a blank credential name / `phone_number_id`.
 */
export const WHATSAPP_REFUSAL_DETAIL = {
  templateNotApproved: 'wa_template_not_approved',
  credentialsMissing: 'wa_credentials_missing',
} as const;
export type WhatsappRefusalDetail = (typeof WHATSAPP_REFUSAL_DETAIL)[keyof typeof WHATSAPP_REFUSAL_DETAIL];

/**
 * Resolve the REAL WA provider deps for a (Pariwar, category), or `null` when the channel is not fully
 * provisioned for a live Meta send (⇒ the caller falls back to the fixture). Returns null when: no config
 * row, the admin toggle is off, the credential NAME / phone_number_id is blank, or the category has no
 * `approved` UTILITY template (not WA-eligible). The token is resolved LAST (only once every gate passes)
 * and never logged.
 */
export async function resolveWhatsappProviderDeps(
  deps: WhatsappCompositionDeps,
  pariwarId: PariwarId,
  alertCategory: string,
): Promise<WhatsappProviderDeps | null> {
  const provisioning = await readWhatsappProvisioning(deps.db, pariwarId, alertCategory);
  return provisioning.state === 'ready' ? buildWhatsappProviderDeps(deps, pariwarId, provisioning) : null;
}

type WhatsappProviderDeps = {
  messaging: ReturnType<WhatsappAppCache['messagingFor']>;
  template: { name: string; languageCode: string };
};

/**
 * The ONE read of a (Pariwar, category)'s WhatsApp provisioning — the config row + the approved template. `off` = no row
 * or the toggle off; `refused` = ENABLED but unsendable (Story 5.11 FS3: blank credential name / phone_number_id, or no
 * `approved` template — Meta requires a registered one); `ready` = everything a real send needs but the token.
 */
async function readWhatsappProvisioning(
  db: Db,
  pariwarId: PariwarId,
  alertCategory: string,
): Promise<
  | { readonly state: 'off' }
  | { readonly state: 'refused'; readonly detail: WhatsappRefusalDetail }
  | {
      readonly state: 'ready';
      readonly accessTokenSecretName: string;
      readonly phoneNumberId: string;
      readonly graphApiVersion: string;
      readonly template: { readonly templateName: string; readonly languageCode: string };
    }
> {
  const config = await channelConfig.getWaConfig(db, pariwarId);
  if (!config || !config.enabled) return { state: 'off' };
  if (
    !config.accessTokenSecretName ||
    config.accessTokenSecretName.trim() === '' ||
    !config.phoneNumberId ||
    config.phoneNumberId.trim() === ''
  ) {
    return { state: 'refused', detail: WHATSAPP_REFUSAL_DETAIL.credentialsMissing };
  }
  const template = await channelConfig.resolveApprovedTemplate(db, pariwarId, alertCategory);
  if (!template) return { state: 'refused', detail: WHATSAPP_REFUSAL_DETAIL.templateNotApproved };
  return {
    state: 'ready',
    accessTokenSecretName: config.accessTokenSecretName,
    phoneNumberId: config.phoneNumberId,
    graphApiVersion: config.graphApiVersion,
    template,
  };
}

/** Resolve the token LAST (only once every gate passed) and build the client — never logged. */
async function buildWhatsappProviderDeps(
  deps: WhatsappCompositionDeps,
  pariwarId: PariwarId,
  ready: Extract<Awaited<ReturnType<typeof readWhatsappProvisioning>>, { state: 'ready' }>,
): Promise<WhatsappProviderDeps> {
  const accessToken = await deps.resolveSecret(ready.accessTokenSecretName);
  const messaging = deps.appCache.messagingFor(pariwarId, {
    phoneNumberId: ready.phoneNumberId,
    accessToken,
    graphApiVersion: ready.graphApiVersion,
  });
  return { messaging, template: { name: ready.template.templateName, languageCode: ready.template.languageCode } };
}

/**
 * Resolve the `whatsapp` `ChannelProvider` for a (Pariwar, category): the REAL Meta provider when fully
 * provisioned, else the log-only fixture. Always returns a provider (fixture on the null path) — the
 * real-vs-fixture selection is `createWhatsappProvider`'s (kept OUT of `dispatch`).
 */
export async function resolveWhatsappProvider(
  deps: WhatsappCompositionDeps,
  pariwarId: PariwarId,
  alertCategory: string,
): Promise<ChannelProvider> {
  const providerDeps = await resolveWhatsappProviderDeps(deps, pariwarId, alertCategory);
  return createWhatsappProvider(providerDeps);
}

/**
 * The `whatsapp` provider the ALERT FAN-OUT uses (Story 5.11, FS3 (a)): the REAL provider when fully provisioned; a
 * REFUSING provider (`rejected` + the detail) when the Pariwar's WhatsApp is ENABLED but this category cannot be sent; the
 * log-only fixture when it is off or absent (its members have no WhatsApp target, so the fixture is never reached). ONE
 * read of the config + template; an outage propagates (the honesty discipline above). `resolveWhatsappProvider` — the
 * shared selection other callers use — is unchanged.
 */
export async function resolveFanOutWhatsappProvider(
  deps: WhatsappCompositionDeps,
  pariwarId: PariwarId,
  alertCategory: string,
): Promise<ChannelProvider> {
  return (await resolveFanOutWhatsapp(deps, pariwarId, alertCategory)).provider;
}

/** The fan-out's WhatsApp provider AND the provisioning state it came from (Story 5.11b FS20 — the memo's `off` TTL reads it). */
async function resolveFanOutWhatsapp(
  deps: WhatsappCompositionDeps,
  pariwarId: PariwarId,
  alertCategory: string,
): Promise<{ readonly provider: ChannelProvider; readonly state: 'off' | 'refused' | 'ready' }> {
  const provisioning = await readWhatsappProvisioning(deps.db, pariwarId, alertCategory);
  if (provisioning.state === 'refused') return { provider: createRefusingWhatsappProvider(provisioning.detail), state: 'refused' };
  if (provisioning.state === 'off') return { provider: createWhatsappProvider(null), state: 'off' };
  return { provider: createWhatsappProvider(await buildWhatsappProviderDeps(deps, pariwarId, provisioning)), state: 'ready' };
}

/**
 * A NON-ACCEPTING WhatsApp provider (FS3 (a)): every `send` answers `rejected` with the refusal detail, so the ladder
 * advances to SMS instead of stopping on the log fixture's `accepted` (F5 — before 5.11 a switched-on Pariwar with no
 * approved template reported `whatsapp:sent` and ⛔ text could follow). ⛔ No network; ⛔ an address is read.
 */
export function createRefusingWhatsappProvider(detail: WhatsappRefusalDetail): ChannelProvider {
  return {
    id: 'whatsapp-business',
    channel: 'whatsapp',
    scope: 'global',
    send(): Promise<SendResult> {
      return Promise.resolve({
        channel: 'whatsapp',
        provider: 'whatsapp-business',
        status: 'rejected',
        providerMessageId: null,
        detail,
      });
    },
    getStatus(messageId): Promise<SendStatus> {
      return Promise.resolve({ providerMessageId: messageId, state: 'unknown' });
    },
  };
}

// ── Telegram composition (relocated from apps/api Story 5.5, Task 8) ───────────────────────────────────────

/** What the Telegram composition seam needs: a scoped Db, the process Telegram client cache, + a secret resolver. */
export interface TelegramCompositionDeps {
  /** RLS-scoped Db (the caller's tenant tx) for the config read. */
  readonly db: Db;
  /** The per-process Telegram client cache (telegram-app.ts) — one client per pariwar_id, built lazily. */
  readonly appCache: TelegramAppCache;
  /** Resolve a Secret-Manager NAME → the bot-token VALUE. Injected so the seam is testable without Secret Manager. */
  readonly resolveSecret: (secretName: string) => Promise<string>;
}

/**
 * Resolve the REAL Telegram provider deps for a Pariwar, or `null` when the channel is not fully provisioned
 * for a live send (⇒ the caller falls back to the fixture). Returns null when: no config row, the admin toggle
 * is off, or the bot-token NAME is blank. The token is resolved LAST (only once every gate passes) and never
 * logged. Note: unlike WhatsApp there is NO per-category template gate (Telegram sends free text) — the
 * announcements-only eligibility already lives in dispatch.ts, not here.
 */
export async function resolveTelegramProviderDeps(
  deps: TelegramCompositionDeps,
  pariwarId: PariwarId,
): Promise<{ messaging: ReturnType<TelegramAppCache['messagingFor']> } | null> {
  const config = await channelConfig.getTelegramConfig(deps.db, pariwarId);
  if (
    !config ||
    !config.enabled ||
    !config.botTokenSecretName ||
    config.botTokenSecretName.trim() === ''
  ) {
    return null;
  }

  const botToken = await deps.resolveSecret(config.botTokenSecretName);
  const messaging = deps.appCache.messagingFor(pariwarId, { botToken });
  return { messaging };
}

/**
 * Resolve the `telegram` `ChannelProvider` for a Pariwar: the REAL Telegram provider when fully provisioned,
 * else the log-only fixture. Always returns a provider (fixture on the null path) — the real-vs-fixture
 * selection is `createTelegramProvider`'s (kept OUT of `dispatch`).
 */
export async function resolveTelegramProvider(
  deps: TelegramCompositionDeps,
  pariwarId: PariwarId,
): Promise<ChannelProvider> {
  const providerDeps = await resolveTelegramProviderDeps(deps, pariwarId);
  return createTelegramProvider(providerDeps);
}

// ── SMS composition (relocated from apps/api Story 5.6, Task 6) ────────────────────────────────────────────

/** What the SMS provider composition seam needs: the global gateway client + a global config/NAME resolver. */
export interface SmsCompositionDeps {
  /**
   * The single GLOBAL SMS gateway client (sms-app.ts), built ONCE at boot with the resolved platform gateway
   * credential + PE/OE sender header (restart-required-on-rotation). There is no per-Pariwar dimension.
   */
  readonly appClient: SmsAppClient;
  /**
   * Resolve a global config / Secret-Manager NAME → its value (e.g. the TRAI-assigned DLT template id for a
   * category's `dltTemplateIdConfigKey`). Returns `null` for an explicit "not provisioned" state (⇒ the
   * caller falls back to the fixture). A DB / Secret-Manager OUTAGE must THROW (propagate) — never silently
   * degrade to the fixture (mirror the honesty discipline in this file's head-comment).
   */
  readonly resolveConfig: (configKey: string) => Promise<string | null>;
}

/**
 * Resolve the REAL SMS provider deps for an alert category, or `null` when SMS is not provisioned for it
 * (⇒ the caller falls back to the fixture). Returns null when: the global gateway credential is NOT
 * configured (`appClient.isConfigured()` — mirrors WA's own-config blank check), the category has NO
 * registered DLT template (not SMS-eligible — mirrors WA's "no approved template ⇒ not WA-eligible"), or the
 * resolved DLT template id NAME is absent/blank (not provisioned). The template id is resolved from a global
 * NAME pointer and never logged (AI-4-3(c)). Infra failures in `resolveConfig` PROPAGATE (not caught) — only
 * the explicit not-provisioned states resolve to `null`.
 */
export async function resolveSmsProviderDeps(
  deps: SmsCompositionDeps,
  alertCategory: string,
): Promise<SmsProviderDeps | null> {
  // The global SMS gateway credential is NOT configured — same "not provisioned" treatment as WA's blank
  // accessTokenSecretName/phoneNumberId check. Fall back to the fixture (never a thrown error for this).
  if (!deps.appClient.isConfigured()) return null;

  // A category absent from the DLT registry is NOT SMS-eligible — no real send can be built (the gateway
  // requires a registered template). Fall back to the fixture (the caller passes null → createSmsProvider).
  const template = resolveDltTemplate(alertCategory);
  if (!template) return null;

  // Resolve the TRAI-assigned DLT template id from its global NAME pointer at send time (never hardcoded).
  const dltTemplateId = await deps.resolveConfig(template.dltTemplateIdConfigKey);
  if (!dltTemplateId || dltTemplateId.trim() === '') return null;

  const messaging = deps.appClient.messaging();
  return { messaging, dltTemplateId };
}

/**
 * Resolve the `sms` `ChannelProvider` for an alert category: the REAL DLT provider when provisioned, else
 * the log-only fixture. Always returns a provider (fixture on the null path) — the real-vs-fixture selection
 * is `createSmsProvider`'s (kept OUT of `dispatch`).
 */
export async function resolveSmsProvider(
  deps: SmsCompositionDeps,
  alertCategory: string,
): Promise<ChannelProvider> {
  const providerDeps = await resolveSmsProviderDeps(deps, alertCategory);
  return createSmsProvider(providerDeps);
}

// ── Push composition — AI-8-3 Task 2 (D1: GLOBAL Firebase service-account v1) ──────────────────────────────
//
// The missing seam: composition.ts (5.3/5.5/5.6) covered WA / Telegram / SMS, but push had only
// `resolvePushTargets` (device-token targets) and no `resolvePushProvider` that builds the FCM/APNS providers
// from a Firebase messaging handle. @twt/channels exports the primitive `createPushProviders(push | null)` but
// nobody called it. This is the crux of the story (§4, the push trap): the cascade is push → WA → SMS and the
// FIXTURE push ALWAYS accepts, so if push resolves to the fixture the ladder never advances and no real bytes
// are ever sent — wiring real WA/SMS while leaving push on the fixture delivers NOTHING real.
//
// ── D1 — global credential, no per-Pariwar push config table ───────────────────────────────────────────────
// There is no `pariwar_push_config` table (grep-confirmed: only WA/Telegram config tables exist). Rather than
// add a producer-less config column (the 5.6/5.7 anti-pattern), push v1 uses ONE global Firebase
// service-account secret NAME, resolved to the JSON VALUE and passed as `serviceAccountJson` for EVERY
// Pariwar's `messagingFor(pariwarId, sa)` call. The cache still isolates one Firebase `App` per pariwar_id by
// name, but they share one project's credential. This mirrors SMS's own "global gateway, no per-Pariwar
// dimension" posture exactly — SMS is already global, so a global-credentialed push v1 is consistent, needs NO
// migration, and unblocks Epic 9's real-bytes goal. A genuinely per-Pariwar Firebase project is a separate
// future story (recorded in deferred-work.md with a re-trigger).
//
// ── ⭐ No key ⇒ a REFUSAL, ⛔ the fixture (Story 5.15, AC 13; `2026-12-31-749`) ─────────────────────────────────
// The fixture answers `accepted`, and an accepted push ends the ladder. That was harmless while no phone was registered. Now that the
// app registers them, a missing key would have stopped WhatsApp and SMS for every member with the app, with nothing sent and no alarm.

/** What the push provider composition seam needs: the process Firebase App cache + the global-SA secret resolver. */
export interface PushCompositionDeps {
  /** The per-process Firebase App cache (firebase-app.ts) — one App per pariwar_id, built lazily. */
  readonly appCache: FirebaseAppCache;
  /**
   * Resolve the GLOBAL Firebase service-account secret NAME → its JSON VALUE, or `null`/'' for an explicit
   * "not provisioned" state (⇒ the refusing providers). A Secret-Manager OUTAGE must THROW (propagate) — never
   * read as "not provisioned" (the 5-state honesty discipline). Injected so the seam is testable without Secret Manager.
   */
  readonly resolveGlobalServiceAccount: () => Promise<string | null>;
  /** The secret is there but no App can be made from it (`-772` item 2): said to whoever can raise the alarm. ⛔ The value is never passed on. */
  readonly onUnusableKey?: (() => void) | undefined;
}

/** Why a push is refused when there is no Firebase key: the code inside the `detail`, `transient:push_not_provisioned`. */
export const PUSH_NOT_PROVISIONED_CODE = 'push_not_provisioned';

/**
 * The two `push` transports when there is no Firebase key (Story 5.15, AC 13): every `send` answers `rejected`, so the ladder goes on to WhatsApp
 * and SMS. ⛔ No network, and no address is read. ⛔ `transient`, never `unrecoverable_token`: that would strike the addresses of good phones.
 */
export function createRefusingPushProviders(): readonly ChannelProvider[] {
  return (['fcm', 'apns'] as const).map((id): ChannelProvider => ({
    id,
    channel: 'push',
    scope: 'global',
    send: (): Promise<SendResult> =>
      Promise.resolve({ channel: 'push', provider: id, status: 'rejected', providerMessageId: null, detail: rejectionDetail('transient', PUSH_NOT_PROVISIONED_CODE) }),
    getStatus: (messageId): Promise<SendStatus> => Promise.resolve({ providerMessageId: messageId, state: 'unknown' }),
  }));
}

/**
 * Resolve the two `push` transports (fcm + apns) for a Pariwar: the REAL firebase-admin providers when the
 * global Firebase service-account secret resolves to a value an App can be made from, else the REFUSING ones (Story 5.15, `-772` item 2). The service-account
 * NAME is resolved LAST (once, per resolver-memoization) and never logged. A `resolveGlobalServiceAccount` OUTAGE propagates (not caught) — infra down ≠ unconfigured.
 */
export async function resolvePushProviders(
  deps: PushCompositionDeps,
  pariwarId: PariwarId,
): Promise<readonly ChannelProvider[]> {
  const serviceAccountJson = await deps.resolveGlobalServiceAccount();
  if (!serviceAccountJson || serviceAccountJson.trim() === '') {
    // ⛔ Not `createPushProviders(null)`: the fixture accepts, and nobody would hear of anything.
    return createRefusingPushProviders();
  }
  let messaging;
  try {
    // ⚠ No network here: a throw means the key itself is unusable. Left to propagate it would stop WhatsApp and SMS too.
    messaging = deps.appCache.messagingFor(pariwarId, serviceAccountJson);
  } catch {
    deps.onUnusableKey?.();
    return createRefusingPushProviders();
  }
  return createPushProviders({ messaging });
}

// ── The registry assembly — AI-8-3 Task 3 (the ProviderRegistryResolver the live fan-out injects) ────────────

/**
 * Everything the boot-time factory holds for the process lifetime: the app caches (built ONCE), the global SMS
 * gateway client, the two secret/config resolvers, and the global Firebase SA secret NAME. The scoped-read
 * seam (`withScope`) lets the resolver open its OWN per-Pariwar tenant tx — `resolveProviders` is called with
 * only `{pariwarId, category}`, NOT a pre-scoped `db`, so it must scope the RLS config reads itself (§6).
 */
export interface ContributionProviderResolverDeps {
  /** Open a per-Pariwar RLS-scoped tx for the config reads. In production this is a bound `withPariwarScope`
   *  over the BYPASSRLS service pool; injected so the resolver is unit-testable with a fake scoped Db. */
  readonly withScope: <T>(pariwarId: string, fn: (db: Db) => Promise<T>) => Promise<T>;
  readonly firebaseAppCache: FirebaseAppCache;
  readonly whatsappAppCache: WhatsappAppCache;
  readonly telegramAppCache: TelegramAppCache;
  readonly smsAppClient: SmsAppClient;
  /** Resolve a per-Pariwar Secret-Manager NAME → the token VALUE (WA access token / Telegram bot token). */
  readonly resolveSecret: (secretName: string) => Promise<string>;
  /** Resolve a global config / Secret-Manager NAME → value|null (the SMS DLT template id NAME). */
  readonly resolveConfig: (configKey: string) => Promise<string | null>;
  /** The GLOBAL Firebase service-account secret NAME (D1). Blank/undefined ⇒ push REFUSES everywhere (Story 5.15). */
  readonly firebaseServiceAccountSecretName?: string | undefined;
  /** As `PushCompositionDeps.onUnusableKey`. */
  readonly onPushKeyUnusable?: (() => void) | undefined;
  /** Story 5.11b (FS20) — the clock of the WhatsApp `off` TTL (tests). Defaults to `Date.now`. */
  readonly nowMs?: () => number;
}

/**
 * Story 5.11b (FS20 (a), `-404`) — how long a (Pariwar, category) whose WhatsApp read `off` keeps that answer: a switch-ON is seen
 * within a minute (⛔ a fake `whatsapp:sent` on the accepting fixture until a restart — deferred-work W1). `ready` / `refused`
 * stay memoized for the process (a refusal → ready still needs a restart — recorded, unchanged).
 */
export const WHATSAPP_OFF_MEMO_TTL_MS = 60_000;

/** The resolver's memoized result — the four-channel provider registry for one (pariwarId, category). */
export type ProviderRegistry = Readonly<Record<Channel, readonly ChannelProvider[]>>;

/**
 * Build the boot-time `ProviderRegistryResolver` the contribution-loop live fan-out injects (matching
 * `contribution-notify.ts`'s `ProviderRegistryResolver`). It composes ALL FOUR channels for a
 * (pariwarId, category):
 *   · push     → real createPushProviders(messaging) when the global SA secret resolves, else a REFUSAL (Story 5.15), ⛔ the fixture
 *   · whatsapp → resolveWhatsappProvider (real when the Pariwar's WA config is fully provisioned, else fixture) —
 *                ⭐ Story 5.11 (FS3 (a)): a Pariwar whose WA is ENABLED but cannot send this category (no approved template,
 *                blank credential name / phone_number_id) gets a REFUSING provider (`rejected` + the detail), ⛔ the fixture
 *   · sms      → resolveSmsProvider (real when the global gateway + a registered DLT template are provisioned)
 *   · telegram → resolveTelegramProvider (real when the Pariwar's Telegram config is fully provisioned)
 *
 * ── The scoping subtlety (§6) ──────────────────────────────────────────────────────────────────────────────
 * The config reads (getWaConfig / getTelegramConfig / resolveApprovedTemplate) are RLS-scoped. `resolveProviders`
 * is invoked with only {pariwarId, category}, so the resolver opens its OWN `withScope(pariwarId, …)` for those
 * reads. Missing this ⇒ the read runs unscoped ⇒ RLS returns nothing ⇒ every channel silently resolves to the
 * fixture (a green-but-vacuous wiring — the exact failure this story exists to prevent). SMS + push read no
 * tenant table, so they are composed OUTSIDE the scope.
 *
 * ── Memoization (D3) + its cache-invalidation posture ────────────────────────────────────────────────────────
 * `fanOutAlert` calls `resolveProviders` ONCE PER MEMBER (~400k times for a 4-lakh cycle), for values identical
 * across every member of the same (pariwarId, category). The resolver memoizes its result per (pariwarId,
 * category) in a `Map`, so config + secret are read once per (pariwarId, category), not once per member. The
 * `Map` lives for the life of the WORKER PROCESS — `resolveProviders` carries no batch/cycle id, so the resolver
 * cannot scope the cache any tighter. A config/secret/template change is therefore NOT observed for an
 * already-memoized (pariwarId, category) until the process RESTARTS — identical to the app caches'
 * "restart-required-on-rotation" posture, NOT a "picked up next cycle" guarantee.
 *
 * ── In-flight dedup (review finding, AI-8-3) ─────────────────────────────────────────────────────────────────
 * The memo caches the PENDING PROMISE, not just the settled value. `fanOutAlertToMembers` can fan multiple
 * members of the SAME (pariwarId, category) out concurrently (e.g. several pool-batch workers at cycle-open),
 * so without this, every concurrent caller that misses the cache before the first resolution lands would
 * independently re-open the RLS-scoped read + re-hit Secret Manager — a thundering herd at exactly the
 * highest-load moment. Caching the in-flight promise means concurrent callers for the same key share ONE
 * resolution. A REJECTED promise is removed from the map (not left cached) so a transient outage still retries
 * cleanly on the next call — this preserves the existing "a rejected outage is not memoized" guarantee below.
 *
 * ⚠ Story 5.11 (FS3): the memo above also holds a refusal — a template approved or a credential set AFTER the first
 * resolution is seen only after a restart (recorded, ⛔ a TTL added — `-389` FS3 (a)). ⭐ The OTHER direction (review round 2,
 * deferred-work W1 — a Pariwar memoized `off` kept the accepting WhatsApp fixture after it was switched ON, so an opted-in member
 * was recorded `delivered` with nothing sent, and — once SMS is real — ⛔ text either) is CLOSED by Story 5.11b (FS20 (a)): the
 * WhatsApp leg's `off` answer is kept only {@link WHATSAPP_OFF_MEMO_TTL_MS}; after it, the NEXT call re-reads ONLY the WhatsApp
 * provisioning (its own scoped tx — the push / SMS / Telegram legs and their Secret Manager reads stay memoized) and every
 * concurrent caller shares that ONE re-read. ⛔ "Never memoize `off`": providers resolve per MEMBER, so it would re-run a DB tx
 * per member of every (all-`off`) Pariwar.
 *
 * ── The 5-state honesty invariant (§9a-i) ────────────────────────────────────────────────────────────────────
 * "Not configured" (absent row / disabled / blank NAME / no template / gateway unconfigured) ⇒ fixture per
 * channel — EXCEPT push, which refuses without its key (Story 5.15), and, for this alert fan-out resolver, a switched-on Pariwar's WhatsApp with a blank NAME or no approved
 * template: that is the FS3 REFUSING provider (`rejected`, a named detail), ⛔ the fixture (Story 5.11; the other
 * callers' `resolveWhatsappProvider` still returns the fixture — deferred-work W2). A DB outage (the scoped read throws) or a Secret-Manager outage (resolveSecret/resolveConfig/the SA
 * resolver throws) PROPAGATES out of this resolver — it is not caught — so the pg-boss job fails and retries. A
 * masked outage would fake delivery (the opposite of this program's integrity). NB: because a throw propagates
 * BEFORE the memo is populated, a transient outage is retried cleanly (a rejected value is never cached).
 */
export function createContributionProviderResolver(
  deps: ContributionProviderResolverDeps,
): (input: { readonly pariwarId: string; readonly category: string }) => Promise<ProviderRegistry> {
  const nowMs = deps.nowMs ?? Date.now;
  /** Per key: the registry, and — once it resolved WhatsApp `off` — WHEN (FS20; `null` = ready / refused / still resolving). */
  interface Entry {
    readonly registry: Promise<ProviderRegistry>;
    readonly wa: { offAt: number | null };
  }
  const memo = new Map<string, Entry>();

  return ({ pariwarId, category }) => {
    const key = `${pariwarId} ${category}`;
    const cached = memo.get(key);
    const pid = ids.pariwarId(pariwarId);
    if (cached) {
      const offAt = cached.wa.offAt;
      if (offAt === null || nowMs() - offAt < WHATSAPP_OFF_MEMO_TTL_MS) return cached.registry;
      // FS20 — the `off` answer is stale: re-read ONLY WhatsApp; concurrent callers share this ONE re-read (`offAt` null).
      const wa: Entry['wa'] = { offAt: null };
      const refreshed: Entry = {
        registry: (async (): Promise<ProviderRegistry> => {
          const base = await cached.registry;
          const next = await deps.withScope(pariwarId, (db) =>
            resolveFanOutWhatsapp({ db, appCache: deps.whatsappAppCache, resolveSecret: deps.resolveSecret }, pid, category),
          );
          wa.offAt = next.state === 'off' ? nowMs() : null;
          return { ...base, whatsapp: [next.provider] };
        })(),
        wa,
      };
      memo.set(key, refreshed);
      // A failed re-read restores the stale entry, so the NEXT call re-reads again (a rejection is ⛔ memoized).
      refreshed.registry.catch(() => {
        if (memo.get(key) === refreshed) memo.set(key, cached);
      });
      return refreshed.registry;
    }

    const wa: Entry['wa'] = { offAt: null };
    const pending = (async (): Promise<ProviderRegistry> => {
      // push + sms read no tenant table — compose them outside the RLS scope.
      const push = await resolvePushProviders(
        {
          appCache: deps.firebaseAppCache,
          resolveGlobalServiceAccount: () =>
            deps.firebaseServiceAccountSecretName && deps.firebaseServiceAccountSecretName.trim() !== ''
              ? deps.resolveSecret(deps.firebaseServiceAccountSecretName)
              : Promise.resolve(null),
          onUnusableKey: deps.onPushKeyUnusable,
        },
        pid,
      );
      const sms = await resolveSmsProvider(
        { appClient: deps.smsAppClient, resolveConfig: deps.resolveConfig },
        category,
      );

      // WA + Telegram config reads are RLS-scoped — open the resolver's OWN per-Pariwar tenant tx (§6).
      const { whatsapp, telegram } = await deps.withScope(pariwarId, async (db) => {
        const wa = await resolveFanOutWhatsapp(
          { db, appCache: deps.whatsappAppCache, resolveSecret: deps.resolveSecret },
          pid,
          category,
        );
        const tg = await resolveTelegramProvider(
          { db, appCache: deps.telegramAppCache, resolveSecret: deps.resolveSecret },
          pid,
        );
        return { whatsapp: wa, telegram: tg };
      });
      wa.offAt = whatsapp.state === 'off' ? nowMs() : null;

      return { push, whatsapp: [whatsapp.provider], sms: [sms], telegram: [telegram] };
    })();

    // Cache the IN-FLIGHT promise immediately — concurrent callers for the same key share this ONE
    // resolution. A rejection removes the entry so the next call re-attempts rather than replaying a
    // cached failure.
    const live: Entry = { registry: pending, wa };
    memo.set(key, live);
    pending.catch(() => {
      if (memo.get(key) === live) memo.delete(key);
    });
    return pending;
  };
}
