// packages/contracts/src/app-links/origin.ts
//
// The https-ORIGIN validators — ONE copy for every configured link base (Story 6.25 RE7; Story 6.30 AL5; Story 6.27c R12). MOVED here
// from `apps/jobs/src/scheduler/staff-email-config.ts` by Story 13.7, unchanged, when the API became the second app to build an app link
// (`POST /api/v1/member/invite-link`); jobs re-exports them. Pure — ⛔ `process.env` here: each app reads its own and passes the value in.

/**
 * ⭐ RE7 — a configured link base: an `https://` ORIGIN (⛔ path, ⛔ query, ⛔ fragment, ⛔ credentials) — else `null` (treated as
 * unset, alarmed / held by the caller) — ⛔ never a link to an attacker-shaped URL. Returned WITHOUT a trailing slash; case and
 * an explicit `:443` normalised; a non-default port kept.
 *
 * ⭐ ONE validator, SHARED (Story 6.30, `2026-10-10-312` AL5): generalised from 6.25's `resolveAdminAppOrigin` so
 * `ADMIN_APP_ORIGIN` (the staff email's list link) and `APP_LINKS_BASE_URL` (the app-link base — read and held by Story 6.27c's
 * sweep, `config:app_links_base_url_invalid`; read by the API for a member's invite link, Story 13.7) are validated by the SAME
 * code — ⛔ never a copy. Its result is the bare origin `buildAppLinkUrl` requires.
 */
export function resolveHttpsOrigin(raw: string | undefined | null): string | null {
  if (raw === undefined || raw === null || raw.trim() === '') return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '') return null;
  if ((url.pathname !== '/' && url.pathname !== '') || url.search !== '' || url.hash !== '') return null;
  // `new URL` normalises a bare origin to `…/`; the RAW (modulo case and an explicit default port, both of which `url.origin`
  // normalises away) must be that origin (⛔ a `/` path segment smuggled through).
  const normalizedRaw = raw.trim().replace(/\/$/, '').toLowerCase();
  if (normalizedRaw !== url.origin && normalizedRaw !== `${url.origin}:443`) return null;
  return url.origin;
}

/**
 * ⭐ Story 6.27c (R12 — closes deferred-work *"`APP_LINKS_BASE_URL` can disagree with `APP_LINKS_HOST`"*) — the APP-LINK base:
 * `resolveHttpsOrigin` AND ⛔ any port written in the RAW value (an explicit `:443` included — `resolveHttpsOrigin` normalises it
 * away, so the raw string is tested) AND ⛔ a trailing-dot host. A link the operating system cannot match against the app's
 * verified domain (`APP_LINKS_HOST` carries neither) would open a browser, ⛔ the app. Else `null` ⇒ the 6.27c sweep and child
 * HOLD (`config:app_links_base_url_invalid`).
 */
export function resolveAppLinksOrigin(raw: string | undefined | null): string | null {
  const origin = resolveHttpsOrigin(raw);
  if (origin === null) return null;
  const authority = (raw as string).trim().replace(/^https:\/\//i, '').replace(/\/$/, '');
  if (authority.includes(':')) return null;
  if (new URL(origin).hostname.endsWith('.')) return null;
  return origin;
}
