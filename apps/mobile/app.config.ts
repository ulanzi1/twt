// apps/mobile/app.config.ts — the app's Expo config (Story 6.30, `2026-10-10-312` AL1 / AL7, corrected by
// `-315` C1 and `-316` E1). It replaces the prototype's static `app.json`.
//
// ── The variant is `APP_VARIANT`, set in each `eas.json` build profile's `env` ─────────────────────────
// ⛔ Never `EAS_BUILD_PROFILE`: the EAS CLI evaluates this file LOCALLY before upload (to find the project
// and choose credentials) with ONLY the profile's `eas.json` `env` — `EAS_BUILD_PROFILE` exists only on
// the build worker, so a config keyed on it would resolve the PROTOTYPE locally.
//   • unset / `development` / `preview` ⇒ TODAY's prototype identity, byte-for-byte (local `expo start`,
//     `expo prebuild`, `build:web` and `eas update` without a profile env change nothing);
//   • `production` ⇒ the identity from `APP_IDENTITY_*` env — and the build FAILS when any is unset.
//     ⛔ Never a silent prototype production build; ⛔ never an invented identity (D-13 / PRD OQ-1 are
//     BigDev's / the Trust's — roster Row 29 (a)). An Android package can never change after the first
//     Play upload.
//   • any other value ⇒ the config THROWS (a typo such as `prod` must ⛔ not fall back to the prototype).
//
// ── App links (AL7) — production only ──────────────────────────────────────────────────────────────────
// From `APP_LINKS_HOST`: one `autoVerify` https intent filter with an EXACT `path` per app-link path (⛔
// never `pathPrefix` — `/peer-request` would also match `/peer-requests`) and `applinks:<host>`. Unset ⇒
// ⛔ no link settings (the app still builds; a link opens the browser → the public fallback page).
// `preview` gets ⛔ no link settings ⇒ the device proof (Row 29 (e)) needs a PRODUCTION-signed build.
//
// ── The ONE path list (Invariant 4) ────────────────────────────────────────────────────────────────────
// `require()` of the JSON BY PACKAGE NAME. Expo loads this file with `@expo/require-utils`: only this file
// is transpiled, its imports use plain Node resolution, and `@twt/contracts`' TypeScript barrel would fail
// `ERR_MODULE_NOT_FOUND` — so ⛔ never a `.ts` import from contracts here. A vitest run resolves through
// Vite and would hide that; the `expo-config` CI job (`scripts/check-app-config.mjs`) runs the real loader.
//
// ── `extra.eas.projectId` (`-316` E1) ──────────────────────────────────────────────────────────────────
// ONE public literal in the static base for EVERY variant, written when BigDev creates the EAS project
// (Row 29 (a)) — absent until then. ⛔ Never production-only (every `eas build` evaluates with its OWN
// profile's env; `eas submit` / `eas env:*` with the shell env alone). `slug` is ONE value for every
// variant (eas-cli refuses a slug that differs from the EAS project's).

// ── App notifications on Android (Story 5.15) ──────────────────────────────────────────────────────────
// `GOOGLE_SERVICES_JSON` is the PATH of the Firebase file (`google-services.json`), in every variant. Set ⇒ the file is built in and
// `extra.pushAndroid` says so; the app asks that (`lib/push-available.ts`). Unset ⇒ ⛔ neither key, and the app never speaks of
// notifications. ⛔ The file is never in the repository. ⚠ Android's own build reads this config AGAIN (`createExpoConfig`): set the
// variable for `expo prebuild` AND for the build after it. Without it in the second, the file is there and `pushAndroid` is not.

import type { ExpoConfig } from 'expo/config';

const APP_LINK_PATHS: Readonly<Record<string, string>> = require('@twt/contracts/src/app-links/app-link-paths.json');

interface AppIdentity {
  readonly name: string;
  readonly scheme: string;
  readonly iosBundleIdentifier: string;
  readonly androidPackage: string;
}

/** Today's prototype identity — kept for every non-production variant. */
const PROTOTYPE_IDENTITY: AppIdentity = {
  name: 'TWT P0-5 Prototype',
  scheme: 'twtp05',
  iosBundleIdentifier: 'org.teacherswelfaretrust.p0prototype',
  androidPackage: 'org.teacherswelfaretrust.p0prototype',
};

export const APP_VARIANTS = ['development', 'preview', 'production'] as const;
export type AppVariant = (typeof APP_VARIANTS)[number];

/** The production identity's env names (N1). */
export const APP_IDENTITY_ENV = [
  'APP_IDENTITY_NAME',
  'APP_IDENTITY_SCHEME',
  'APP_IDENTITY_IOS_BUNDLE_ID',
  'APP_IDENTITY_ANDROID_PACKAGE',
] as const;

type Env = Readonly<Record<string, string | undefined>>;

function nonBlank(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed === undefined || trimmed === '' ? undefined : trimmed;
}

function resolveVariant(env: Env): AppVariant | undefined {
  const raw = nonBlank(env.APP_VARIANT);
  if (raw === undefined) return undefined;
  if (!(APP_VARIANTS as readonly string[]).includes(raw)) {
    throw new Error(`[app.config] APP_VARIANT="${raw}" is not one of ${APP_VARIANTS.join(' / ')}`);
  }
  return raw as AppVariant;
}

function productionIdentity(env: Env): AppIdentity {
  const missing = APP_IDENTITY_ENV.filter((name) => nonBlank(env[name]) === undefined);
  if (missing.length > 0) {
    throw new Error(
      `[app.config] APP_VARIANT=production needs ${missing.join(', ')} — the production identity is never invented (roster Row 29 (a))`,
    );
  }
  return {
    name: nonBlank(env.APP_IDENTITY_NAME)!,
    scheme: nonBlank(env.APP_IDENTITY_SCHEME)!,
    iosBundleIdentifier: nonBlank(env.APP_IDENTITY_IOS_BUNDLE_ID)!,
    androidPackage: nonBlank(env.APP_IDENTITY_ANDROID_PACKAGE)!,
  };
}

/**
 * The Trust's display name — from config ONLY (`EXPO_PUBLIC_TRUST_NAME`; the legal name is under registration, so ⛔ never
 * hard-coded). The SAME variable the in-app copy reads (`lib/trust-name.ts`). Absent ⇒ the wording without a name.
 */
export const TRUST_NAME_ENV = 'EXPO_PUBLIC_TRUST_NAME';

/**
 * Story 3.16 (DL3) — the camera's usage text. iOS ONLY (`NSCameraUsageDescription`; Android shows the system dialog with ⛔ text,
 * F34). English, the Trust named only from config — the `contactsPermissionText` model.
 */
export function cameraPermissionText(trustName: string | undefined): string {
  const who = trustName === undefined ? 'This app' : trustName;
  return `${who} uses the camera to photograph your PAN card, your Aadhaar showing only its last four digits, and your face, so staff can confirm who you are. The photos are taken inside the app and are not saved to your phone.`;
}

/**
 * iOS `NSContactsUsageDescription` (Story 6.36b, AC11 — `expo-contacts`' `contactsPermission`): why the app reads the
 * contacts, in the words of the in-app note (`-309`) — matched, then ⛔ kept for a non-member. English (the system string).
 */
export function contactsPermissionText(trustName: string | undefined): string {
  const who = trustName === undefined ? 'This app' : trustName;
  return `${who} checks the numbers in your contacts against the member list, so you can find members you know. Numbers of people who aren't members are not kept.`;
}

/** The path of the Firebase file for Android (Story 5.15); the header says what it switches on. */
export const GOOGLE_SERVICES_ENV = 'GOOGLE_SERVICES_JSON';

/** A bare host name (`example.org`) — ⛔ no scheme, port, path or trailing dot. */
function resolveLinksHost(env: Env): string | undefined {
  const host = nonBlank(env.APP_LINKS_HOST);
  if (host === undefined) return undefined;
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) {
    throw new Error(`[app.config] APP_LINKS_HOST="${host}" is not a lower-case host name`);
  }
  return host;
}

/** The Android intent filters + iOS associated domains for `host` — one EXACT path per app-link path. */
export function appLinkSettings(host: string): {
  intentFilters: NonNullable<NonNullable<ExpoConfig['android']>['intentFilters']>;
  associatedDomains: string[];
} {
  return {
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: Object.values(APP_LINK_PATHS).map((path) => ({ scheme: 'https', host, path })),
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
    associatedDomains: [`applinks:${host}`],
  };
}

/** The whole config as a pure function of the env — `export default` below hands it `process.env`. */
export function resolveAppConfig(env: Env): ExpoConfig {
  const variant = resolveVariant(env);
  const identity = variant === 'production' ? productionIdentity(env) : PROTOTYPE_IDENTITY;
  const host = variant === 'production' ? resolveLinksHost(env) : undefined;
  const links = host === undefined ? undefined : appLinkSettings(host);
  const googleServicesFile = nonBlank(env[GOOGLE_SERVICES_ENV]);

  return {
    name: identity.name,
    slug: 'twt-p0-5-prototype',
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: identity.scheme,
    userInterfaceStyle: 'automatic',
    splash: {
      image: './assets/images/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTablet: false,
      bundleIdentifier: identity.iosBundleIdentifier,
      ...(links === undefined ? {} : { associatedDomains: links.associatedDomains }),
    },
    android: {
      package: identity.androidPackage,
      // Story 6.36b (6.36a SF3): the `expo-contacts` plugin adds READ_ AND WRITE_CONTACTS; the app only READS.
      // Story 3.16 (DL3): `expo-camera` would add RECORD_AUDIO — the app takes stills only.
      blockedPermissions: ['android.permission.WRITE_CONTACTS', 'android.permission.RECORD_AUDIO'],
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      ...(links === undefined ? {} : { intentFilters: links.intentFilters }),
      ...(googleServicesFile === undefined ? {} : { googleServicesFile }),
    },
    web: {
      bundler: 'metro',
      output: 'static',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      'expo-font',
      [
        'expo-build-properties',
        {
          ios: { newArchEnabled: true },
          android: { newArchEnabled: true },
        },
      ],
      'expo-web-browser',
      [
        'expo-notifications',
        {
          // White on transparent (Story 5.15): Android draws only the outline, so the app icon was a grey square.
          icon: './assets/images/notification-icon.png',
          color: '#202020',
          defaultChannel: 'default',
        },
      ],
      'expo-secure-store',
      'expo-sharing',
      // Story 6.36b — "Find members in my contacts" (AC11). The text names the Trust only from config.
      ['expo-contacts', { contactsPermission: contactsPermissionText(nonBlank(env[TRUST_NAME_ENV])) }],
      // Story 3.16 (DL3, O3) — the in-app camera for the identity photos. Stills only: ⛔ microphone; ⛔ its barcode scanner
      // (the Aadhaar gate's own native module finds the QR and returns boxes only — I3).
      [
        'expo-camera',
        {
          cameraPermission: cameraPermissionText(nonBlank(env[TRUST_NAME_ENV])),
          microphonePermission: false,
          recordAudioAndroid: false,
          barcodeScannerEnabled: false,
        },
      ],
      // Story 5.15 (`-772` item 3): no address at Google until the app asks for one.
      ...(googleServicesFile === undefined ? [] : ['./plugins/with-push-auto-init-off']),
    ],
    experiments: {
      typedRoutes: true,
    },
    ...(googleServicesFile === undefined ? {} : { extra: { pushAndroid: true } }),
  };
}

export default (): ExpoConfig => resolveAppConfig(process.env);
