// The `apps/public` → `apps/api` directory client — Story 11a.3 (Task 5; AC1, AC6).
//
// ⭐ THE FIRST CROSS-APP HOP ON THIS SURFACE. Before this story `apps/public/src` contained ZERO
// `fetch(` calls. That is worth stating because it means every hazard below is new here, and none
// of it is covered by an existing pattern in this app.
//
// `*.server.ts` marks this server-only: it is never part of a client island's module graph.
//
// ── ⭐ WHY THE READ IS OVER HTTP AT ALL, RATHER THAN A LOCAL DB READ ────────────────────────────
// `2026-08-20-143` cl.1 (D1(a)). Capability, ⛔ not taste: rendering a member row needs a Tier-1 KYC
// decrypt (KMS deps), an anti-enumeration ceiling (a rate-limit store) and an abuse audit line (the
// BYPASSRLS service pool). `apps/public` has NONE of the three, and giving it the first would mean
// handing the internet-facing SSR process decrypt capability over a KEK shared by EVERY Tier-1 field
// class — mobile, device tokens, KYC. ⛔ Do not "simplify" this into a `withPublicScope` read.
//
// ── ⭐ AC1'S ABSENCE PROOF LIVES HERE ───────────────────────────────────────────────────────────
// ⛔ THIS MODULE, AND EVERY OTHER MODULE IN `apps/public`, IMPORTS NO ENCRYPTION SYMBOL AND HOLDS NO
// KEY REFERENCE OF ANY KIND. `tests/no-kms-in-public.test.ts` asserts that absence across the whole
// app, because an absence nobody checks is an absence that regresses.
// ⚠ That scan is deliberately NOT comment-stripped, so this comment names the forbidden tokens only
// by description — ⛔ writing them out here would trip the scan, which is the scan working.
//
// ── ⚠ TRAP 2 — THE FORWARDED ADDRESS IS NOT A NICETY ───────────────────────────────────────────
// This call is made SERVER-SIDE, so `apps/api` sees the SSR process's address on every request
// unless the visitor's own address is forwarded. `perSessionKey` falls through to `request.ip` for
// an unauthenticated caller, so without the header below **all directory traffic on earth shares
// one rate-limit bucket** and every abuse signal names the proxy. ⛔ Removing the forwarding does
// not break a single render — it silently deletes the anti-enumeration ceiling.

import type { PublicDirectoryResponse } from '@twt/contracts';
import { createVisitorAddressReader, EDGE_AUTH_HEADER, requireEdgeAuthSecret, VISITOR_ADDRESS_HEADER } from '@twt/edge';
import { getLogger } from '@twt/logger';

import { ACTIVE_PARIWAR_ID } from './pariwar.server.js';

/**
 * Where `apps/api` lives, from the environment.
 *
 * ⚠ VALIDATED AT MODULE LOAD, ⛔ NOT MID-REQUEST. A malformed origin must fail the boot, loudly,
 * rather than surface as a mysterious per-request failure state that looks like an outage.
 * Declared in `turbo.json` `globalEnv` beside `PUBLIC_PARIWAR_ID` / `PUBLIC_SITE_ORIGIN`.
 */
const DEFAULT_API_ORIGIN = 'http://127.0.0.1:3000';

export const API_ORIGIN: string = (() => {
  const configured = process.env.PUBLIC_API_ORIGIN;

  // ⭐ REQUIRED IN PRODUCTION — ⛔ the localhost default is a DEV convenience only.
  // ⚠ The guarded case used to be the MALFORMED value, which is the unlikely misconfiguration. The
  // LIKELY one — the variable simply not set in the deployed SSR container — took the `??` branch,
  // parsed cleanly, and every request then fetched `http://127.0.0.1:3000` inside that container,
  // got ECONNREFUSED, and rendered the outage state. ⇒ exactly the "mysterious per-request failure
  // state that looks like an outage" this block's own comment says must never happen, reached by
  // the door the check was not watching.
  if (configured === undefined && process.env.NODE_ENV === 'production') {
    throw new Error(
      `PUBLIC_API_ORIGIN is not set. ⛔ The public Member Directory cannot render without an API ` +
        `origin, and defaulting to ${DEFAULT_API_ORIGIN} in production would surface as a permanent ` +
        `"directory unavailable" page rather than as a failed boot.`,
    );
  }

  const raw = configured ?? DEFAULT_API_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch {
    throw new Error(
      `PUBLIC_API_ORIGIN is not a valid absolute URL: ${JSON.stringify(raw)}. ` +
        `⛔ The public Member Directory cannot render without an API origin, and a malformed one ` +
        `must fail at boot rather than mid-request.`,
    );
  }
})();

/**
 * How long to wait before giving up.
 *
 * ⛔ ONE ATTEMPT, NO RETRY. A retry storm on a public page turns a slow API into a self-inflicted
 * outage — every visitor multiplying load on the thing that is already struggling. The dignified
 * failure state below is the correct answer, ⛔ not a second request.
 */
const REQUEST_TIMEOUT_MS = 4000;

/** What the page gets back. ⚠ `ok: false` is an OUTAGE, ⛔ never "the directory is empty". */
export type DirectoryFetchResult =
  | { readonly ok: true; readonly data: PublicDirectoryResponse }
  | { readonly ok: false; readonly reason: 'unreachable' | 'timeout' | 'bad_response' };

export interface DirectoryFetchOptions {
  page: number;
  limit: number;
  /**
   * The visitor's address, from {@link buildForwardedFor}. ⛔ NOT the inbound `X-Forwarded-For` chain,
   * which is caller-supplied and therefore forgeable — see that function's header.
   *
   * ⚠ REQUIRED, and required EXPLICITLY: an optional parameter here would make the safe-looking
   * call site the one that silently collapses every visitor into one rate-limit bucket.
   * `null` means "no address observed" ⇒ the header is OMITTED, ⛔ never sent empty.
   */
  forwardedFor: string | null;
}

/**
 * Story 14.10 — the secret our Cloudflare zone writes on every request. Checked when this file loads, as the origin above: in production
 * a missing or short one fails every page that asks the api, and the log names the setting.
 */
const readVisitorAddress = createVisitorAddressReader(
  requireEdgeAuthSecret(process.env.EDGE_AUTH_SECRET, process.env.NODE_ENV === 'production'),
);

/**
 * Build the `X-Forwarded-For` value to send onward: WHO the api counts this request for (Story 14.10, `2026-12-31-766`).
 *
 * ⭐ The address Cloudflare names, when the request carries the secret of our own zone; otherwise `clientAddress`, the connection as this
 * process sees it. Behind Traefik that is Traefik, for everybody: coarse, and ⛔ not forgeable.
 *
 * ⛔ The visitor's own `X-Forwarded-For` is never read (`2026-08-21-145` cl.2). This function once appended to it, and the visitor chose
 * the key of every limit with one header. ⛔ Nor is the secret or Cloudflare's header sent on: only the address leaves this function.
 *
 * ⛔ RETURNS `null`, NEVER `''`, when there is no address to send. An empty header reads to
 * `proxy-addr` as "no chain", so it falls back to the socket address — the SSR process itself —
 * collapsing every such visitor into ONE bucket: precisely the failure this module exists to
 * prevent, arriving silently. The caller must OMIT the header rather than send an empty one.
 */
export function buildForwardedFor(headers: Headers, clientAddress: string | null | undefined, nowMs: number = Date.now()): string | null {
  const { address, warning } = readVisitorAddress({ proof: headers.get(EDGE_AUTH_HEADER), address: headers.get(VISITOR_ADDRESS_HEADER) }, nowMs);
  if (warning !== null) getLogger().warn({ component: 'visitor-address', edgeReason: warning.reason }, warning.message);
  const client = address ?? (clientAddress ?? '').trim();
  return client.length > 0 ? client : null;
}

/**
 * Fetch one page of the public Member Directory.
 *
 * ⛔ NEVER THROWS. A public page must not 500 because an upstream is slow — it renders the outage
 * state, which the caller is required to present as an OUTAGE and ⛔ never as an empty membership.
 */
export async function fetchMemberDirectory(
  opts: DirectoryFetchOptions,
): Promise<DirectoryFetchResult> {
  const url = new URL(
    `/api/v1/p/${ACTIVE_PARIWAR_ID}/public-pages/member-directory`,
    API_ORIGIN,
  );
  url.searchParams.set('page', String(opts.page));
  url.searchParams.set('limit', String(opts.limit));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        // ⭐ TRAP 2. ⛔ Do not remove: without this the rate limit and every abuse signal key on
        // the SSR proxy, and one global bucket protects nobody.
        // ⚠ OMITTED when null, ⛔ never sent as an empty string — an empty header reads to
        // `proxy-addr` as "no chain" and falls back to the socket address (the SSR process),
        // which is the exact collapse this header exists to prevent, arriving silently.
        ...(opts.forwardedFor !== null ? { 'x-forwarded-for': opts.forwardedFor } : {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, reason: 'bad_response' };

    const body = (await res.json()) as unknown;
    if (!isDirectoryResponse(body)) return { ok: false, reason: 'bad_response' };
    return { ok: true, data: body };
  } catch (err) {
    const aborted = err instanceof Error && err.name === 'AbortError';
    return { ok: false, reason: aborted ? 'timeout' : 'unreachable' };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * A typed parse of the response.
 *
 * ⚠ Deliberately a hand-written structural check rather than a Zod re-parse: `@twt/contracts`'
 * schema is the authority at the API boundary, and importing it for a SECOND validation here would
 * add a parse of the same shape on every render for no additional guarantee. What this defends
 * against is a MALFORMED or wrong-shaped body (a proxy error page, an HTML 502), ⛔ not a
 * contract violation the API-side schema already rejects.
 */
function isDirectoryResponse(body: unknown): body is PublicDirectoryResponse {
  if (typeof body !== 'object' || body === null) return false;
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b['items'])) return false;
  if (typeof b['page'] !== 'number' || typeof b['limit'] !== 'number') return false;
  if (typeof b['total'] !== 'number') return false;
  return b['items'].every((row: unknown) => {
    if (typeof row !== 'object' || row === null) return false;
    const r = row as Record<string, unknown>;
    return (
      typeof r['name'] === 'string' &&
      (r['district'] === null || typeof r['district'] === 'string') &&
      (r['status'] === 'active' || r['status'] === 'waiting-period')
    );
  });
}
