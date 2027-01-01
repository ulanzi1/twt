// apps/api environment configuration loader.
//
// Reads + validates the required env vars at boot so a missing var is a loud
// startup failure, not a silent runtime fault (Task 1.5 — "without these the app
// crashes on startup"). Argon2id parameters default to the OWASP-2026 baseline
// (§2.3, ADR-0009) and are overridable via env for ops tuning. The pepper VALUE
// is never read here — only the Secret Manager secret NAME — so the secret stays
// resolved through `resolveSecretValue` (packages/domain/src/secrets.ts), never an
// env literal in prod (AC-1).

import { MSG91_DEFAULT_API_ORIGIN, parseSmsGatewayOrigin } from '@twt/channels';
import { resolveAppLinksOrigin } from '@twt/contracts';
import { claim as claimDomain, nomineeConsole } from '@twt/domain';
import { requireEdgeAuthSecret } from '@twt/edge';

const MIN_SESSION_SECRET_LEN = 32;

export interface Argon2Params {
  /** KiB of memory. OWASP-2026 baseline ≈ 64 MiB. */
  readonly memoryCost: number;
  /** Iterations. */
  readonly timeCost: number;
  /** Lanes. */
  readonly parallelism: number;
}

export interface ApiConfig {
  readonly nodeEnv: string;
  /** Listen port (boot guard only; tests use fastify.inject without a port). */
  readonly port: number;
  /** @fastify/session signing secret (≥32 chars). */
  readonly sessionSecret: string;
  /**
   * Story 14.10 — the secret our Cloudflare zone writes on every request (ADR-0010 §4). Only with it is the visitor's address believed.
   * `undefined` outside a deployment: then nobody is believed.
   */
  readonly edgeAuthSecret: string | undefined;
  /** HttpOnly+Secure+SameSite=Lax cookie — `secure` is off only in local dev. */
  readonly cookieSecure: boolean;
  readonly webauthn: {
    readonly rpId: string;
    readonly rpName: string;
    readonly expectedOrigin: string;
  };
  readonly argon2: {
    /** Secret Manager secret NAME for the pepper (never the value). */
    readonly pepperSecretName: string;
    /** Local-dev env fallback var name holding the pepper value. */
    readonly pepperEnvFallback: string;
    readonly params: Argon2Params;
  };
  /**
   * Cloudflare Turnstile (Story 1.13, AC-4). OPTIONAL — unlike argon2 (which uses
   * requireEnv and throws when absent), an absent `secretName` resolves the seam to
   * the no-op verifier in `deps.ts` so the stack boots with ZERO Cloudflare config
   * (local dev / CI / not-yet-provisioned). Setting `secretName` opts into real
   * siteverify.
   */
  readonly turnstile: {
    /** Secret Manager secret NAME for the Turnstile secret key (never the value). Absent ⇒ no-op. */
    readonly secretName?: string;
    /** Local-dev env fallback var NAME holding the Turnstile secret VALUE (mirrors argon2). */
    readonly secretEnvFallback: string;
    /** Fail OPEN on a siteverify transport failure. Default false — fail closed in prod (AC-4). */
    readonly failOpen: boolean;
  };
  /**
   * DigiLocker KYC provider (Story 3.3a, AC2/AC7). OPTIONAL — like Turnstile, an absent
   * `clientIdSecretName`/`clientSecretSecretName` resolves the active provider to the
   * `fixtureKycProvider` in `deps.ts` so the stack boots with ZERO live-govt config (local
   * dev / CI / not-yet-provisioned). The `client_id`/`client_secret` are Secret-Manager
   * NAMEs (never the values — §2.3/AC-1), resolved via `resolveSecretValue`. Endpoints +
   * the redirect_uri allowlist (§2.8) + the NFR-27 8s timeout + the 15-min PKCE TTL are
   * plain config.
   */
  readonly digilocker: {
    /** Secret-Manager NAME for the DigiLocker client_id (never the value). Absent ⇒ fixture. */
    readonly clientIdSecretName?: string;
    /** Secret-Manager NAME for the DigiLocker client_secret (never the value). Absent ⇒ fixture. */
    readonly clientSecretSecretName?: string;
    /** Local-dev env fallback var NAMEs holding the values (mirror argon2/turnstile). */
    readonly clientIdEnvFallback: string;
    readonly clientSecretEnvFallback: string;
    /** Meri Pehchaan OAuth endpoints (§2.8 / Latest Tech). */
    readonly authorizeUrl: string;
    readonly tokenUrl: string;
    readonly eaadhaarUrl: string;
    /** The canonical callback redirect_uri + the server-side allowlist (§2.8). */
    readonly redirectUri: string;
    readonly redirectUriAllowlist: readonly string[];
    /** HTTP timeout (NFR-27 — 8s p95 budget). */
    readonly httpTimeoutMs: number;
    /** Transaction (PKCE) TTL — 15 min. */
    readonly transactionTtlMs: number;
    /**
     * FR-58C documented seam (Story 3.3b, AC3) — whether the manual KYC fallback is
     * available. TODAY defaults TRUE (manual is ALWAYS available — the safe default).
     * The FR-58C hard-mandatory feature-flag infrastructure is NOT built; this single
     * config read is where a future flag flip would set it `false` to hide the manual
     * CTA + show the hard-mandatory copy block (mirrors the 3.3a provider-registry seam).
     */
    readonly manualFallbackEnabled: boolean;
  };
  /** Admin session idle timeout (§2.4 — 12h). */
  readonly sessionIdleMs: number;
  /** Admin session absolute timeout (§2.4 — 7d). */
  readonly sessionAbsoluteMs: number;
  /** Failed-password attempts before lockout (AC-1). */
  readonly lockoutThreshold: number;
  /** Lockout duration after threshold breached. */
  readonly lockoutMs: number;
  /** Step-up OTP TTL (§2.2 — 3 min). Reused by member step-up (Story 3.2, R4). */
  readonly stepUpOtpTtlMs: number;
  /** Elevated-context window after a successful step-up (§2.2 — ~5 min). Reused by member step-up. */
  readonly stepUpElevatedMs: number;
  /**
   * ⭐ Story 11b.4 (MA17) — the family memorial's server switch, OFF by default (`MEMORIAL_AUTHORSHIP_ENABLED=1` turns it
   * on; the `TURNSTILE_FAIL_OPEN` shape). Off ⇒ the entry probe answers `{ memorialEntry: false }`, the member GET
   * `{ memorial: null }`, and every member write the neutral `404 memorial.not_found` — checked BEFORE the step-up gate.
   * Its closure is launch-gate Row 41's (MA12): ⛔ turn it on in production before that row closes.
   */
  readonly memorialAuthorshipEnabled: boolean;
  /**
   * ⭐ Story 11b.6 (IM9, `2026-12-24-627` item 9) — the public In Memoriam roll's go-live hold, OFF by default
   * (`IN_MEMORIAM_ENABLED=1` turns it on; the `MEMORIAL_AUTHORSHIP_ENABLED` shape). Off ⇒ `GET …/public-pages/in-memoriam`
   * answers the SAME `{ items: [], hasMore: false }` a genuinely empty roll returns (⛔ no oracle). ⚠ ⛔ NOT a consent
   * mechanism and ⛔ NOT a second kill switch: the per-Pariwar publication switch stays THE operational control
   * (`-160` cl.4(e)). WHY it exists: pinning counsel's clause for `/sahyog` lights the roll in the same instant (one
   * predicate) — without this hold the roll would go live un-audited. Its closure: roster Rows 73 (f) / 74 (j) re-run over
   * this surface. ⛔ Turn it on in production only after they close.
   */
  readonly inMemoriamEnabled: boolean;
  /**
   * ⭐ Story 13.9 (`2026-12-26-661` QE12 A) — may a field worker START a registration for a person? OFF by default (`REGISTRATION_DRAFTS_ENABLED=1`
   * turns it on, for the whole system). Off ⇒ every worker route of a draft answers 404 and the entry is hidden. ⚠ It stops NEW drafts only (TR9): a
   * person can still read, continue or refuse one already started, and day 30 still deletes it. Its closure is roster Row 78's.
   */
  readonly registrationDraftsEnabled: boolean;
  /**
   * ⭐ Story 13.9a (`2026-12-30-732` QD4 A) — may a field worker add PHOTOS to a registration? OFF by default (`REGISTRATION_DRAFT_PHOTOS_ENABLED=1` turns it
   * on), and it does nothing while `registrationDraftsEnabled` is off. ⚠ It stops NEW photos only: a person can still see and use those already there, and
   * the hourly job still deletes. It stays off until roster Row 78 (h) and the Panel's answer about who is said to see the photos.
   */
  readonly registrationDraftPhotosEnabled: boolean;
  /**
   * Story 13.9 (AC5) — the text that tells the person is ready to go out (`REGISTRATION_DRAFT_SMS_READY=1`, turned on WITH the jobs' two template ids).
   * Off ⇒ a start is refused, 503: nobody's details may be typed in when they cannot be told. The jobs alarm when the two disagree.
   */
  readonly registrationDraftSmsReady: boolean;
  /** Member LOGIN-OTP TTL (Story 3.2, §2.2 line 1370 — 5 min, distinct from the 3-min step-up TTL). */
  readonly loginOtpTtlMs: number;
  /**
   * Data-export-delivery OTP TTL (Story 10.21, code-review decision — 60 min, distinct from the 3-min
   * step-up TTL). ⚠ Deliberately LONGER than `stepUpOtpTtlMs`: this OTP's expiry-unconsumed doubles as
   * AC-R1's fallback-gate element 2 (`primary_delivery_not_completed`), and a 3-min window let that
   * observable go true on any member who was simply not looking at their phone within 3 minutes — not
   * only one for whom the primary route had genuinely failed. See `member_auth_otps.ts`'s header for
   * the full rationale and the tradeoff this does NOT eliminate.
   */
  readonly dataExportDeliveryOtpTtlMs: number;
  /** Member access-token (JWT) TTL (Story 3.2, §2.4 — ≤15 min). */
  readonly memberAccessTtlMs: number;
  /** Member refresh-token TTL (Story 3.2, §2.2/AR-23/R1 — 90 days, NOT the §2.4 generic 30d). */
  readonly memberRefreshTtlMs: number;
  /** Signup-continuation token TTL (Story 3.2, R5 — 30 min, spans the full signup wizard). */
  readonly signupContinuationTtlMs: number;
  /** Member OTP send ceiling per-phone (Story 3.2, §2.11 line 3484 — 5 per 15-min window). */
  readonly otpPerPhoneMax: number;
  /** Member OTP per-phone window (Story 3.2 — 15 min, NOT the 1-min named limits). */
  readonly otpPerPhoneWindowMs: number;
  /** Max trusted devices per member (Story 3.2, §2.2 line 1337 — 2; a 3rd drops the oldest). */
  readonly memberMaxTrustedDevices: number;
  /**
   * Story 9.1 — the staff-takeover-by-day-N threshold: whole days of nominee disengagement before the
   * Nominee Console case is flagged for District-Admin takeover (AC3). CONFIGURABLE, not a magic literal;
   * the default is the single-source domain constant `DEFAULT_STAFF_TAKEOVER_THRESHOLD_DAYS` (7), overridable
   * via `NOMINEE_TAKEOVER_THRESHOLD_DAYS` for ops tuning (respects the FM-14 magic-number governance).
   */
  readonly nomineeTakeoverThresholdDays: number;
  /**
   * Story 6.37c (LD11, `2026-10-18-354` decision 5) — a call to a NOMINEE waits for counsel's written basis (G1; roster
   * Row 34 `claim-contact-nominee-call-basis`). ONE env var, `CLAIM_NOMINEE_CALLS_CLEARED` (`1` ⇒ cleared, anything else
   * ⇒ ⛔), read by BOTH apps at boot (jobs' `boot.ts` reads the same name) and passed into the domain as a boolean —
   * ⛔ read under `packages/domain/src/claim`. Uncleared ⇒ the call routes and the number reveal refuse a nominee.
   */
  readonly claimNomineeCallsCleared: boolean;
  /**
   * Story 13.7 (QE10 A, `2026-12-25-640`) — a member's invite link. `origin` = `APP_LINKS_BASE_URL` as a bare https origin the app's
   * verified domain can match (`resolveAppLinksOrigin`; unset / invalid ⇒ `null`); `enabled` = `INVITE_LINKS_ENABLED` is EXACTLY `1` (⛔
   * trimmed; the `parseNomineeCallsClearedFlag` rule). Either missing ⇒ `POST /member/invite-link` answers `{ invite: null }`, ⛔ row is
   * written, and the app sends today's message without a link. The operator sets it to 1 only when roster row
   * `member-invite-links-live` closes (Story 13.8 live AND Row 29).
   */
  readonly inviteLinks: { readonly enabled: boolean; readonly origin: string | null };
  /**
   * Member-JWT signing key (Story 3.2, §2.4). The private key NAME (never the value)
   * for Secret Manager + a local-dev env fallback var name (mirror the argon2 pepper).
   * Asymmetric algorithm pinned (ES256/RS256). When neither the secret nor the env
   * fallback resolves AND NODE_ENV != production, deps.ts generates an ephemeral
   * ES256 keypair (dev/test/CI run with ZERO key config).
   */
  readonly memberJwt: {
    readonly algorithm: 'ES256' | 'RS256';
    readonly privateKeySecretName: string;
    readonly privateKeyEnvFallback: string;
  };
  /**
   * HMAC-SHA256 key for the otp_hash field in audit events (P28 / D1). Plain SHA-256
   * of a 6-digit OTP is brute-forceable in <1 ms; keying with this server-side secret
   * makes audit-log otp_hash non-invertible by log readers who lack the key. Required
   * in production; in dev/test falls back to a placeholder so zero config is needed.
   */
  readonly auditOtpCorrelationKey: string;
  /** Pariwar-select token TTL (Story 3.2, R2 — default 5 min). */
  readonly pariwarSelectTtlMs: number;
  /** Absolute member refresh-token ceiling: revoke if token was issued more than N ms ago (P32 / D5 — default 180 days). */
  readonly memberRefreshAbsoluteMs: number;
  /**
   * Grace window for a concurrent refresh of the SAME valid token (PR-Patch-11 / D3).
   * On flaky rural connectivity a double-tap / retry sends the same refresh token
   * twice; the loser of the atomic-rotation race is treated as a BENIGN concurrent
   * rotation (no chain revoke) iff the token was rotated within this window. Older
   * rotated tokens are still genuine reuse → revoke. Default 10s.
   */
  readonly memberRefreshRaceGraceMs: number;
  /** Global per-IP rate-limit ceiling (requests/minute). */
  readonly globalRateMax: number;
  /** Tight per-route rate-limit ceiling for login + reset-request (requests/minute). */
  readonly loginRateMax: number;
  /** Step-up per-actor/per-IP rate-limit ceiling (requests/minute, §2.2). */
  readonly stepUpRateMax: number;
  /**
   * Named per-endpoint ceilings (Story 1.14, §2.11 Layer-2 — "write stricter than
   * read"). These are GENEROUS-BUT-FINITE bootstrap ceilings (§2.11 "default-deny
   * ceiling at bootstrap", not "unlimited until Category 5"); the values are policy
   * tuned in Category 5 Observability, so they are env-overridable. Keyed per-session
   * (session actor when present, else IP) via `perSessionKey`.
   */
  /** Read/list endpoints (requests/minute). */
  readonly readRateMax: number;
  /** Search endpoints (requests/minute, ~§A L3483). */
  readonly searchRateMax: number;
  /** Write/mutation endpoints (requests/minute, stricter than read). */
  readonly writeRateMax: number;
  /**
   * Deploy seam mode (Story 1.15, AC-3/AC-5). `fake` (default) = the in-memory
   * structured-log fake (dev/test/CI); `live` = the Dokploy-API client (staging/prod,
   * reads DOKPLOY_API_URL + DOKPLOY_API_TOKEN). Validated here so a bad value fails
   * at boot; the seam itself is built by `resolveDeployTriggerFromEnv` in deps.ts.
   */
  readonly deployTrigger: {
    readonly mode: 'fake' | 'live';
  };
  /**
   * The v1 default/launch Pariwar a first-time signup creates the member in (Story 3.6a, D1).
   * The `signup_continuation` token carries only the mobile blind index (no `pariwarId`), and v1
   * launches a SINGLE Pariwar — so the signup-create endpoint resolves the new member's tenant from
   * this one documented source. `null` when unset: the endpoint then returns a clean
   * `auth.signup_pariwar_unconfigured` 503 instead of minting a member with no tenant. Multi-Pariwar
   * signup selection is deferred (the architecture already supports one mobile → members in several
   * Pariwars via Pariwar-Passport; v1 signup creates exactly one).
   */
  readonly defaultSignupPariwarId: string | null;
  /**
   * The trust's UPI VPA the signup ₹110 Vyawastha Shulk is paid to (Story 3.6b, AC1). SERVER-
   * authoritative — baked into the UPI Intent URL server-side so the client never names the payee.
   * `null` when unset: the intent endpoint returns a clean `vyawastha_shulk.unconfigured` 503 instead
   * of building a URL with no payee. Set to the launch trust's VPA in prod.
   */
  readonly vyawasthaShulkVpa: string | null;
  /**
   * The mandatory signup-fee amount in whole INR (Story 3.6b, FR-1; v1 = 110). SERVER-authoritative —
   * baked into the UPI Intent `am=` and recorded on the receipt; the client never names the amount.
   */
  readonly vyawasthaShulkAmountInr: number;
  /**
   * Global SMS gateway (Story 5.9) — the FIRST live caller of the SMS gateway; MSG91 since Story 6.37 (`2026-10-17-345`
   * MG10 / MG17; ADR-0041). Used to build the real `createSmsDltStepUpDelivery` OTP adapter for the MEMBER call sites in
   * prod. The authkey is a Secret-Manager NAME pointer (never the value — AI-4-3(c)), resolved via `resolveSecretValue`;
   * the per-intent OTP template ids (MSG91's) are separate NAME pointers (in the OTP template registry). The sender id
   * lives ON each MSG91 template (F12) — ⛔ a setting here. In dev/CI the member adapter is the reveal stub, so ALL of
   * these are OPTIONAL there; in prod a blank authkey or template id FAILS STARTUP (BigDev 2026-07-07).
   */
  readonly sms: {
    /** MSG91's API ORIGIN (plain config, not a secret) — default `https://control.msg91.com`; ⛔ a path (MG10). */
    readonly apiOrigin: string;
    /** Secret-Manager NAME for the MSG91 authkey (never the value). Absent in prod ⇒ FAIL STARTUP. */
    readonly apiKeySecretName?: string;
    /** Local-dev env fallback var NAME holding the authkey VALUE (mirrors argon2). */
    readonly apiKeyEnvFallback: string;
    /**
     * MG17 (b) — the Secret-Manager NAME of an OPTIONAL template-read-only authkey for the pre-flight. Absent ⇒ the
     * send key reads the templates (MG17 (a)).
     */
    readonly preflightKeySecretName?: string;
    readonly preflightKeyEnvFallback: string;
  };
  /**
   * Story 6.37b (DR1, DR9; `2026-10-17-347`; ADR-0042) — MSG91's SMS delivery-report webhook. The static header token is
   * a Secret-Manager NAME (never the value), resolved ONCE at boot (`buildSmsReportWebhookAuth`); an OPTIONAL `next`
   * token is accepted beside it for a rotation (§5.9's dual-secret window — each step is an api restart). Unset ⇒ the
   * webhook answers 403 to everything (the api still starts). `rateMax` is the route's own per-IP limit (PROVISIONAL —
   * roster Row 33 (c2)).
   */
  readonly smsReportWebhook: {
    readonly tokenSecretName?: string;
    readonly tokenEnvFallback: string;
    readonly nextTokenSecretName?: string;
    readonly nextTokenEnvFallback: string;
    readonly rateMax: number;
  };
}

const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;
const DAY = 24 * HOUR;

function requireEnv(env: NodeJS.ProcessEnv, key: string): string {
  const v = env[key];
  if (v === undefined || v.trim() === '') {
    throw new Error(
      `[config] required env var ${key} is missing — set it (see apps/api/.env.example)`,
    );
  }
  return v;
}

/**
 * Story 6.37b (code review round 2) — a limit that must be a POSITIVE INTEGER: `intEnv` admits 0 and fractions, and
 * @fastify/rate-limit truncates its `max` (a 0 — or 0.5 — would 429 EVERY report, a silent webhook outage that counts
 * toward MSG91's auto-pause). Boot fails loudly instead.
 */
function positiveIntEnv(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const n = intEnv(env, key, fallback);
  if (!Number.isInteger(n) || n < 1) throw new Error(`[config] env var ${key} must be a positive integer, got ${JSON.stringify(env[key])}`);
  return n;
}

function intEnv(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const v = env[key];
  if (v === undefined || v.trim() === '') return fallback;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) {
    throw new Error(`[config] env var ${key} must be a non-negative number, got ${JSON.stringify(v)}`);
  }
  return n;
}

/**
 * Build the validated config from the environment. Throws on any missing required
 * var so the process fails fast at boot rather than mid-request.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): ApiConfig {
  const nodeEnv = (env['NODE_ENV'] ?? 'development').toLowerCase();
  const isProd = nodeEnv === 'production';

  const sessionSecret = requireEnv(env, 'SESSION_SECRET');
  if (sessionSecret.length < MIN_SESSION_SECRET_LEN) {
    throw new Error(
      `[config] SESSION_SECRET must be ≥${MIN_SESSION_SECRET_LEN} chars (got ${sessionSecret.length})`,
    );
  }

  const edgeAuthSecret = requireEdgeAuthSecret(env['EDGE_AUTH_SECRET'], isProd);

  const expectedOrigin = requireEnv(env, 'WEBAUTHN_EXPECTED_ORIGIN');
  // Story 14.8 (AC3) — it must be spelled as a browser sends it: the passkey library compares the text exactly, so a capital letter, a
  // path or a closing slash would open the admin site and refuse every passkey. ⛔ Refused here, never repaired silently.
  let sentByBrowsers: string | undefined;
  try { sentByBrowsers = new URL(expectedOrigin).origin; } catch { /* not a URL at all — refused below */ }
  if (sentByBrowsers !== expectedOrigin) {
    throw new Error(
      `[config] WEBAUTHN_EXPECTED_ORIGIN must be the admin site's origin exactly as a browser sends it: small letters, no path, no closing slash ` +
        `(got ${JSON.stringify(expectedOrigin)}). In a deployment it is https:// + ADMIN_HOST, and ADMIN_HOST is the bare host name, e.g. admin.example.org`,
    );
  }

  // Story 14.8 (code review) — a deployment needs more than the spelling. A dot at the end, a port or `*.` is a valid URL that
  // equals its own origin, yet refuses every sign-in or is not routed; the MAIN domain or `www.` gives the public site's addresses
  // to the admin site; a wrong `WEBAUTHN_RP_ID` refuses every passkey. Development (http://localhost and a port) is not asked. In a
  // deployment a one-word `WEBAUTHN_RP_ID` (`org`) is refused too: browsers never accept it there. ⚠ Not checked: that it is not a public suffix of two words such as
  // `org.in` (that needs a list; browsers refuse the passkeys).
  const rpId = requireEnv(env, 'WEBAUTHN_RP_ID');
  if (isProd) {
    const { hostname } = new URL(expectedOrigin);
    const bare = expectedOrigin === `https://${hostname}` && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(hostname);
    if (!bare || !rpId.includes('.') || !hostname.endsWith(`.${rpId}`) || hostname === `www.${rpId}`) {
      throw new Error(
        `[config] WEBAUTHN_EXPECTED_ORIGIN must be https:// + ADMIN_HOST, a host name under WEBAUTHN_RP_ID (a domain with a dot in it): no port, no dot at the end, ` +
          `not the main domain and not www. (got ${JSON.stringify(expectedOrigin)} with WEBAUTHN_RP_ID ${JSON.stringify(rpId)}). ` +
          `E.g. ADMIN_HOST=admin.example.org and WEBAUTHN_RP_ID=example.org`,
      );
    }
  }

  // Turnstile secret NAME is OPTIONAL (env[...] not requireEnv) — absent ⇒ no-op seam.
  const rawTurnstileSecretName = env['TURNSTILE_SECRET_NAME'];
  const turnstileSecretName =
    rawTurnstileSecretName && rawTurnstileSecretName.trim() !== '' ? rawTurnstileSecretName : undefined;

  // DigiLocker secret NAMEs are OPTIONAL — absent (either one) ⇒ fixture provider seam.
  const rawDigilockerClientId = env['DIGILOCKER_CLIENT_ID_SECRET_NAME'];
  const digilockerClientIdSecretName =
    rawDigilockerClientId && rawDigilockerClientId.trim() !== '' ? rawDigilockerClientId : undefined;
  const rawDigilockerClientSecret = env['DIGILOCKER_CLIENT_SECRET_SECRET_NAME'];
  const digilockerClientSecretSecretName =
    rawDigilockerClientSecret && rawDigilockerClientSecret.trim() !== ''
      ? rawDigilockerClientSecret
      : undefined;

  // Deploy seam mode (Story 1.15) — default `fake` so dev/test/CI run with ZERO
  // Dokploy config; `live` opts into the Dokploy-API client (staging/prod).
  const deployTriggerMode = (env['DEPLOY_TRIGGER_MODE'] ?? 'fake').toLowerCase();
  if (deployTriggerMode !== 'fake' && deployTriggerMode !== 'live') {
    throw new Error(
      `[config] DEPLOY_TRIGGER_MODE must be 'fake' or 'live', got ${JSON.stringify(deployTriggerMode)}`,
    );
  }

  return {
    nodeEnv,
    port: intEnv(env, 'PORT', 3000),
    sessionSecret,
    edgeAuthSecret,
    // Secure cookies are mandatory in production; relaxed for local http dev.
    cookieSecure: env['COOKIE_SECURE'] === '1' || isProd,
    webauthn: {
      rpId,
      rpName: env['WEBAUTHN_RP_NAME'] ?? 'TWT Admin',
      expectedOrigin,
    },
    argon2: {
      pepperSecretName: requireEnv(env, 'ARGON2_PEPPER_SECRET_NAME'),
      pepperEnvFallback: env['ARGON2_PEPPER_ENV_FALLBACK'] ?? 'ARGON2_PEPPER',
      params: {
        memoryCost: intEnv(env, 'ARGON2_MEMORY_COST', 65536), // 64 MiB
        timeCost: intEnv(env, 'ARGON2_TIME_COST', 3),
        parallelism: intEnv(env, 'ARGON2_PARALLELISM', 1),
      },
    },
    turnstile: {
      ...(turnstileSecretName ? { secretName: turnstileSecretName } : {}),
      secretEnvFallback: env['TURNSTILE_SECRET_ENV_FALLBACK'] ?? 'TURNSTILE_SECRET',
      failOpen: env['TURNSTILE_FAIL_OPEN'] === '1',
    },
    digilocker: {
      // OPTIONAL secret NAMEs — absent ⇒ fixture provider (deps.ts), like Turnstile.
      ...(digilockerClientIdSecretName ? { clientIdSecretName: digilockerClientIdSecretName } : {}),
      ...(digilockerClientSecretSecretName
        ? { clientSecretSecretName: digilockerClientSecretSecretName }
        : {}),
      clientIdEnvFallback: env['DIGILOCKER_CLIENT_ID_ENV_FALLBACK'] ?? 'DIGILOCKER_CLIENT_ID',
      clientSecretEnvFallback:
        env['DIGILOCKER_CLIENT_SECRET_ENV_FALLBACK'] ?? 'DIGILOCKER_CLIENT_SECRET',
      authorizeUrl:
        env['DIGILOCKER_AUTHORIZE_URL'] ?? 'https://api.digitallocker.gov.in/public/oauth2/1/authorize',
      tokenUrl: env['DIGILOCKER_TOKEN_URL'] ?? 'https://api.digitallocker.gov.in/public/oauth2/1/token',
      eaadhaarUrl:
        env['DIGILOCKER_EAADHAAR_URL'] ?? 'https://api.digitallocker.gov.in/public/oauth2/3/xml/eaadhaar',
      redirectUri: env['DIGILOCKER_REDIRECT_URI'] ?? 'http://localhost:3000/api/v1/kyc/callback',
      // Comma-separated server-side allowlist (§2.8); defaults to the single redirect_uri.
      redirectUriAllowlist: (env['DIGILOCKER_REDIRECT_URI_ALLOWLIST'] ??
        env['DIGILOCKER_REDIRECT_URI'] ??
        'http://localhost:3000/api/v1/kyc/callback')
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s !== ''),
      httpTimeoutMs: intEnv(env, 'DIGILOCKER_HTTP_TIMEOUT_MS', 8 * 1000),
      transactionTtlMs: intEnv(env, 'DIGILOCKER_TRANSACTION_TTL_MS', 15 * MINUTE),
      // FR-58C seam (AC3): manual fallback is available unless explicitly disabled
      // (env=='false'). Default TRUE — manual ALWAYS available today.
      manualFallbackEnabled: (env['KYC_MANUAL_FALLBACK_ENABLED'] ?? 'true').toLowerCase() !== 'false',
    },
    sessionIdleMs: intEnv(env, 'SESSION_IDLE_MS', 12 * HOUR),
    sessionAbsoluteMs: intEnv(env, 'SESSION_ABSOLUTE_MS', 7 * DAY),
    lockoutThreshold: intEnv(env, 'LOCKOUT_THRESHOLD', 5),
    lockoutMs: intEnv(env, 'LOCKOUT_MS', 15 * MINUTE),
    stepUpOtpTtlMs: intEnv(env, 'STEP_UP_OTP_TTL_MS', 3 * MINUTE),
    stepUpElevatedMs: intEnv(env, 'STEP_UP_ELEVATED_MS', 5 * MINUTE),
    memorialAuthorshipEnabled: env['MEMORIAL_AUTHORSHIP_ENABLED'] === '1',
    inMemoriamEnabled: env['IN_MEMORIAM_ENABLED'] === '1',
    registrationDraftsEnabled: env['REGISTRATION_DRAFTS_ENABLED'] === '1',
    registrationDraftPhotosEnabled: env['REGISTRATION_DRAFT_PHOTOS_ENABLED'] === '1',
    registrationDraftSmsReady: env['REGISTRATION_DRAFT_SMS_READY'] === '1',
    loginOtpTtlMs: intEnv(env, 'LOGIN_OTP_TTL_MS', 5 * MINUTE),
    dataExportDeliveryOtpTtlMs: intEnv(env, 'DATA_EXPORT_DELIVERY_OTP_TTL_MS', 60 * MINUTE),
    memberAccessTtlMs: intEnv(env, 'MEMBER_ACCESS_TTL_MS', 15 * MINUTE),
    memberRefreshTtlMs: intEnv(env, 'MEMBER_REFRESH_TTL_MS', 90 * DAY),
    signupContinuationTtlMs: intEnv(env, 'SIGNUP_CONTINUATION_TTL_MS', 30 * MINUTE),
    otpPerPhoneMax: intEnv(env, 'OTP_PER_PHONE_MAX', 5),
    otpPerPhoneWindowMs: intEnv(env, 'OTP_PER_PHONE_WINDOW_MS', 15 * MINUTE),
    memberMaxTrustedDevices: intEnv(env, 'MEMBER_MAX_TRUSTED_DEVICES', 2),
    // Story 9.1 — staff-takeover-by-day-N threshold (default = the single-source domain constant, 7).
    nomineeTakeoverThresholdDays: intEnv(
      env,
      'NOMINEE_TAKEOVER_THRESHOLD_DAYS',
      nomineeConsole.DEFAULT_STAFF_TAKEOVER_THRESHOLD_DAYS,
    ),
    // Story 6.37c (LD11) — the nominee-call switch (default ⛔ cleared). Name + parse rule shared with apps/jobs's
    // boot.ts through the domain's `CLAIM_NOMINEE_CALLS_CLEARED_ENV_VAR`/`parseNomineeCallsClearedFlag` (review D5).
    claimNomineeCallsCleared: claimDomain.parseNomineeCallsClearedFlag(env[claimDomain.CLAIM_NOMINEE_CALLS_CLEARED_ENV_VAR]),
    // Story 13.7 (QE10 A) — ⛔ a boot failure on a bad base: the invite is not worth the API's start (the answer is just "no link").
    inviteLinks: { enabled: env['INVITE_LINKS_ENABLED'] === '1', origin: resolveAppLinksOrigin(env['APP_LINKS_BASE_URL']) },
    memberJwt: {
      algorithm: 'ES256',
      // Story 14.9 (F7) — production names its own secret; ⛔ the development one is never assumed there.
      privateKeySecretName: isProd
        ? requireEnv(env, 'MEMBER_JWT_PRIVATE_KEY_SECRET_NAME')
        : (env['MEMBER_JWT_PRIVATE_KEY_SECRET_NAME'] ?? 'twt-dev-member-jwt-private-key'),
      privateKeyEnvFallback: env['MEMBER_JWT_PRIVATE_KEY_ENV_FALLBACK'] ?? 'MEMBER_JWT_PRIVATE_KEY',
    },
    auditOtpCorrelationKey: isProd
      ? requireEnv(env, 'OTP_AUDIT_CORRELATION_KEY')
      : (env['OTP_AUDIT_CORRELATION_KEY'] ?? 'twt-dev-otp-audit-correlation-key-placeholder'),
    pariwarSelectTtlMs: intEnv(env, 'PARIWAR_SELECT_TTL_MS', 5 * MINUTE),
    memberRefreshAbsoluteMs: intEnv(env, 'MEMBER_REFRESH_ABSOLUTE_MS', 180 * DAY),
    memberRefreshRaceGraceMs: intEnv(env, 'MEMBER_REFRESH_RACE_GRACE_MS', 10 * 1000),
    globalRateMax: intEnv(env, 'RATE_LIMIT_MAX', 300),
    loginRateMax: intEnv(env, 'LOGIN_RATE_MAX', 10),
    stepUpRateMax: intEnv(env, 'STEP_UP_RATE_MAX', 5),
    // Bootstrap ceilings: read generous, search per §A L3483, write stricter than read.
    readRateMax: intEnv(env, 'READ_RATE_MAX', 120),
    searchRateMax: intEnv(env, 'SEARCH_RATE_MAX', 60),
    writeRateMax: intEnv(env, 'WRITE_RATE_MAX', 30),
    deployTrigger: { mode: deployTriggerMode as 'fake' | 'live' },
    // Story 3.6a (D1) — the v1 single-Pariwar launch tenant signup creates members in. Optional
    // (absent ⇒ null ⇒ signup-create 503s cleanly); set to the launch Pariwar's id in prod.
    defaultSignupPariwarId: env['DEFAULT_SIGNUP_PARIWAR_ID'] ?? null,
    // Story 3.6b (AC1) — the trust VPA the signup fee is paid to (server-authoritative; absent ⇒ null
    // ⇒ the intent endpoint 503s cleanly) + the mandatory ₹110 amount (FR-1; env-overridable default).
    vyawasthaShulkVpa: env['VYAWASTHA_SHULK_VPA'] ?? null,
    vyawasthaShulkAmountInr: intEnv(env, 'VYAWASTHA_SHULK_AMOUNT_INR', 110),
    // Story 5.9 — global SMS gateway for OTP delivery (MSG91 — Story 6.37). Secret NAMEs are OPTIONAL at config-load
    // time (absent ⇒ reveal stub in dev/CI); deps.ts enforces the prod FAIL-STARTUP check when they resolve blank. ⭐ The
    // origin is VALIDATED here (MG10): an old-style send URL (`…/send`) is a loud startup failure, ⛔ `…/send/api/v5/flow`.
    sms: {
      apiOrigin: parseSmsGatewayOrigin(env['SMS_GATEWAY_API_URL'] ?? MSG91_DEFAULT_API_ORIGIN),
      ...(env['SMS_GATEWAY_API_KEY_SECRET_NAME'] && env['SMS_GATEWAY_API_KEY_SECRET_NAME'].trim() !== ''
        ? { apiKeySecretName: env['SMS_GATEWAY_API_KEY_SECRET_NAME'] }
        : {}),
      apiKeyEnvFallback: env['SMS_GATEWAY_API_KEY_ENV_FALLBACK'] ?? 'SMS_GATEWAY_API_KEY',
      ...(env['SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME'] && env['SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME'].trim() !== ''
        ? { preflightKeySecretName: env['SMS_GATEWAY_PREFLIGHT_KEY_SECRET_NAME'] }
        : {}),
      preflightKeyEnvFallback: env['SMS_GATEWAY_PREFLIGHT_KEY_ENV_FALLBACK'] ?? 'SMS_GATEWAY_PREFLIGHT_KEY',
    },
    // Story 6.37b (DR1, DR9) — MSG91's delivery-report webhook token NAMEs (optional) and its per-route limit.
    smsReportWebhook: {
      // The NAME is stored trimmed — a stray space would make every lookup fail as `unavailable` (code review round 2).
      ...(env['SMS_REPORT_WEBHOOK_TOKEN_SECRET_NAME'] && env['SMS_REPORT_WEBHOOK_TOKEN_SECRET_NAME'].trim() !== ''
        ? { tokenSecretName: env['SMS_REPORT_WEBHOOK_TOKEN_SECRET_NAME'].trim() }
        : {}),
      tokenEnvFallback: env['SMS_REPORT_WEBHOOK_TOKEN_ENV_FALLBACK'] ?? 'SMS_REPORT_WEBHOOK_TOKEN',
      ...(env['SMS_REPORT_WEBHOOK_TOKEN_NEXT_SECRET_NAME'] && env['SMS_REPORT_WEBHOOK_TOKEN_NEXT_SECRET_NAME'].trim() !== ''
        ? { nextTokenSecretName: env['SMS_REPORT_WEBHOOK_TOKEN_NEXT_SECRET_NAME'].trim() }
        : {}),
      nextTokenEnvFallback: env['SMS_REPORT_WEBHOOK_TOKEN_NEXT_ENV_FALLBACK'] ?? 'SMS_REPORT_WEBHOOK_TOKEN_NEXT',
      rateMax: positiveIntEnv(env, 'SMS_REPORT_WEBHOOK_RATE_MAX', 1200),
    },
  };
}
