// The `/invite` page's render model — Story 13.7 (Task 6; AC8; Decision `2026-12-25-640`). A colleague WITHOUT the app opens a member's
// invite link `https://<domain>/invite?c=<code>` in a browser and lands on this page. The `/peer-request` page's shape.
//
// ⛔ THE PAGE NEVER READS, ECHOES OR RESOLVES THE CODE, AND NAMES ⛔ ANYONE — not the inviter either (that disclosure is the Panel's, in
// Story 13.8 — 13.7-C1). This model's ONLY inputs are fixed copy and three public env values, so the body is the same for every visitor
// and every code (⇒ cacheable, ⛔ `Vary`).
//
// It speaks in the TRUST's voice, so it carries what PRD §4.12 asks of every recruitment surface — members contribute when a colleague
// dies, and the amount depends on how many contribute — which the member's own message does ⛔ (a named departure, `-640`). ⛔ An amount,
// ⛔ urgency, ⛔ a promise. Both languages on ONE page, Hindi first; the app is ⛔ named by a hard-coded brand.

import { t } from '@twt/i18n';

import { appLinkStoreButtons, type AppLinkStoreButton, type AppLinkStoreEnv } from './app-link-store-buttons.js';

/** The env this model reads — all optional, all public values (the `public` service's env). */
export interface InvitePageEnv extends AppLinkStoreEnv {
  readonly APP_DISPLAY_NAME?: string;
}

export interface InvitePageModel {
  /** The page title AND `PublicShell`'s `trustName` — neutral and bilingual (a chat app may show it as the link's preview card). */
  readonly title: string;
  readonly titleParts: { readonly hi: string; readonly en: string };
  readonly blocks: readonly { readonly lang: 'hi' | 'en'; readonly paragraphs: readonly string[] }[];
  readonly storeButtons: readonly AppLinkStoreButton[];
}

const tr = (lang: 'hi' | 'en', key: string, params?: Record<string, string>): string => t(key, params, { locale: lang, namespace: 'app-links' });

/** Builds the page from fixed copy + env. Pure — the same env gives the same page. */
export function buildInvitePageModel(env: InvitePageEnv): InvitePageModel {
  const appName = env.APP_DISPLAY_NAME?.trim() || null;
  const block = (lang: 'hi' | 'en') => ({
    lang,
    paragraphs: [
      tr(lang, 'invite.body.how_it_works'),
      appName === null ? tr(lang, 'invite.body.app') : tr(lang, 'invite.body.named_app', { app_name: appName }),
      tr(lang, 'invite.body.choice'),
    ],
  });
  const titleParts = { hi: tr('hi', 'invite.page_title'), en: tr('en', 'invite.page_title') };
  return { title: `${titleParts.hi} / ${titleParts.en}`, titleParts, blocks: [block('hi'), block('en')], storeButtons: appLinkStoreButtons(env) };
}
