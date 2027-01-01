// Whose request is this? — the api's half of `@twt/edge`'s rule (Story 14.10, AC2; `2026-12-31-766`).
//
// The FIRST `onRequest` hook. When the request proves that it came through our Cloudflare zone, the visitor's address is written where
// `request.ip` reads it, so every later reader, in our code and in the packages, has the right one. Without proof nothing is changed and
// `request.ip` is the entry that the direct caller wrote (`trustProxy: 1`): Traefik's caller, or the visitor the public site names.
// ⛔ It refuses nobody (DL2).

import { createVisitorAddressReader, EDGE_AUTH_HEADER, VISITOR_ADDRESS_HEADER } from '@twt/edge';
import type { onRequestHookHandler } from 'fastify';

import type { AppDeps } from '../../context.js';

export function visitorAddressHook(deps: AppDeps): onRequestHookHandler {
  const read = createVisitorAddressReader(deps.config.edgeAuthSecret);
  return function onRequest(request, _reply, done): void {
    // ⛔ `raw.headers`, the object `request.ip` reads; setting `request.headers` would not reach it.
    const { headers } = request.raw;
    const { address, warning } = read({ proof: headers[EDGE_AUTH_HEADER], address: headers[VISITOR_ADDRESS_HEADER] }, deps.clock().getTime());
    if (address !== null) headers['x-forwarded-for'] = address;
    if (warning !== null) request.log.warn({ edgeReason: warning.reason }, warning.message);
    done();
  };
}
