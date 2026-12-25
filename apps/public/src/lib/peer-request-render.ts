// The plain fallback page's render model — Story 6.30 (`2026-10-10-312` AL11, corrected by `-315` C7; N12–N14).
//
// ALL `/peer-request` display logic lives HERE (house convention — `.astro` files have no unit tests; the page
// is a thin wrapper, pinned by source scans). A phone WITHOUT the app opens `https://<domain>/peer-request?c=<code>`
// in the browser and lands on this page.
//
// ⛔ THE PAGE NEVER READS, ECHOES OR RESOLVES THE CODE (Invariant 3). This model's ONLY inputs are fixed copy
// and three env values — ⛔ no URL, ⛔ no request, ⛔ no API call, ⛔ no database. So the body is the same for
// every visitor and every code (⇒ cacheable, ⛔ no `Vary`), and a page that could answer "is this code
// real?" — an oracle, and a fourth public API route — cannot be built from here.
//
// The words: BOTH languages on ONE page, Hindi first (⛔ no language toggle — `PublicShell`'s toggle would
// copy `?c=` into its links). The app is ⛔ never named by a hard-coded brand (PRD OQ-1 may change it): the
// name comes from `APP_DISPLAY_NAME` when set, else the words say "the app". ⛔ No helpline number (the
// message carries it — ⛔ never a second source). Store buttons ONLY for a configured store URL (⛔ no dead
// link), and only to that store's own host.

import { t } from '@twt/i18n';

import { appLinkStoreButtons, type AppLinkStoreButton, type AppLinkStoreEnv } from './app-link-store-buttons.js';

/** The env this model reads — all optional, all public values (the `public` service's env). */
export interface PeerRequestPageEnv extends AppLinkStoreEnv {
  readonly APP_DISPLAY_NAME?: string;
}

export interface PeerRequestLanguageBlock {
  readonly lang: 'hi' | 'en';
  readonly paragraphs: readonly string[];
}

/** Moved to `app-link-store-buttons.ts` when `/invite` became the second page to show them (Story 13.7); the name is kept. */
export type PeerRequestStoreButton = AppLinkStoreButton;

export interface PeerRequestPageModel {
  /** The page title AND `PublicShell`'s `trustName` (the same value, so the shell dedupes — ⛔ never a Trust name). */
  readonly title: string;
  /** The title's two halves — `PublicShell` renders each under its OWN `lang` in the header and footer (code review 2026-10-11). */
  readonly titleParts: { readonly hi: string; readonly en: string };
  readonly blocks: readonly PeerRequestLanguageBlock[];
  readonly storeButtons: readonly PeerRequestStoreButton[];
}

const tr = (lang: 'hi' | 'en', key: string, params?: Record<string, string>): string =>
  t(key, params, { locale: lang, namespace: 'app-links' });

/** Builds the page from fixed copy + env. Pure — the same env gives the same page. */
export function buildPeerRequestPageModel(env: PeerRequestPageEnv): PeerRequestPageModel {
  const appName = env.APP_DISPLAY_NAME?.trim() || null;
  const block = (lang: 'hi' | 'en'): PeerRequestLanguageBlock => ({
    lang,
    paragraphs: [
      appName === null ? tr(lang, 'body.open_app') : tr(lang, 'body.open_named_app', { app_name: appName }),
      tr(lang, 'body.home_screen'),
      tr(lang, 'body.no_app'),
    ],
  });

  const titleParts = { hi: tr('hi', 'page_title'), en: tr('en', 'page_title') };
  return {
    title: `${titleParts.hi} / ${titleParts.en}`,
    titleParts,
    blocks: [block('hi'), block('en')],
    storeButtons: appLinkStoreButtons(env),
  };
}
