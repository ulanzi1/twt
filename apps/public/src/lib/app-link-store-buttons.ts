// The store buttons of the app-link fallback pages (`/peer-request` — Story 6.30 AL11; `/invite` — Story 13.7 AC8). MOVED here from
// `peer-request-render.ts`, unchanged, when the second page needed them. A button ONLY for a configured store URL (⛔ a dead link), and
// only to that store's own host. ⛔ I/O, ⛔ a URL or request read: the only input is two public env values.

import { t } from '@twt/i18n';

export interface AppLinkStoreEnv {
  readonly APP_STORE_URL_ANDROID?: string;
  readonly APP_STORE_URL_IOS?: string;
}

export interface AppLinkStoreButton {
  readonly platform: 'android' | 'ios';
  readonly href: string;
  /** Hindi first, then English — one bilingual button; each half rendered under its OWN `lang` (a screen reader voices each in its language). */
  readonly labels: { readonly hi: string; readonly en: string };
}

/** The two stores, each held to its own host — a mistyped or foreign URL shows ⛔ no button. */
const STORE_HOSTS = { android: 'play.google.com', ios: 'apps.apple.com' } as const;

function storeUrl(raw: string | undefined, platform: keyof typeof STORE_HOSTS): string | null {
  const value = raw?.trim();
  if (value === undefined || value === '') return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.hostname !== STORE_HOSTS[platform] || url.username !== '' || url.password !== '') return null;
  return url.toString();
}

export function appLinkStoreButtons(env: AppLinkStoreEnv): readonly AppLinkStoreButton[] {
  const label = (lang: 'hi' | 'en', platform: 'android' | 'ios'): string => t(`store.${platform}`, undefined, { locale: lang, namespace: 'app-links' });
  const buttons: AppLinkStoreButton[] = [];
  for (const [platform, raw] of [
    ['android', env.APP_STORE_URL_ANDROID],
    ['ios', env.APP_STORE_URL_IOS],
  ] as const) {
    const href = storeUrl(raw, platform);
    if (href !== null) buttons.push({ platform, href, labels: { hi: label('hi', platform), en: label('en', platform) } });
  }
  return buttons;
}
