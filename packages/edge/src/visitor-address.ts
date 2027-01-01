// Whose request is this? (Story 14.10, `2026-12-31-766`; ADR-0010 §4, AR-33, AR-52.)
//
// A request passes Cloudflare, then Traefik, then our server. Cloudflare writes the visitor's address into one header, and our own
// Cloudflare zone writes a secret into another, over whatever was sent (`infra/cloudflare/origin-ingress.tf`). Traefik passes both on
// unchanged, false ones too. So the address is believed ONLY together with the secret: Cloudflare's IP ranges would prove nothing, because
// every customer of Cloudflare shares them.
//
// ⛔ A missing or wrong secret refuses nobody: the request is answered and counted by the address the server itself sees (DL2). Refusing
// what passes by Cloudflare is a later step (roster Row 72 (h)(iii), `D2-1.13`).
// ⛔ This file never sees `X-Forwarded-For`, whose left end the visitor writes. ⛔ The secret is no reason to skip a sign-in or a limit.
//
// The names of the two headers stand here and nowhere else in the servers' code; each server reads its own headers by them.

import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

/** Our own Cloudflare zone writes the secret here (`var.edge_auth_header_name`). */
export const EDGE_AUTH_HEADER = 'x-twt-edge-auth';
/** Cloudflare writes the visitor's address here. Anybody else can too. */
export const VISITOR_ADDRESS_HEADER = 'cf-connecting-ip';

/** What `IncomingHttpHeaders` or `Headers.get` gives for one header. */
export type HeaderValue = string | readonly string[] | null | undefined;

export interface EdgeHeaderValues {
  /** The value of {@link EDGE_AUTH_HEADER}. */
  readonly proof: HeaderValue;
  /** The value of {@link VISITOR_ADDRESS_HEADER}. */
  readonly address: HeaderValue;
}

/** `no_proof`: no secret came. `wrong_proof`: another text came. `no_address`: the secret is right, and there is not ONE valid address. */
export type NotProvenReason = 'no_proof' | 'wrong_proof' | 'no_address';

export type VisitorAddress =
  | { readonly proven: true; readonly address: string }
  | { readonly proven: false; readonly reason: NotProvenReason };

const isMissing = (value: HeaderValue): boolean => value === undefined || value === null || value === '';

/** Compared as two hashes of equal length: neither the time nor an error tells how much of a guess was right. */
function sameText(a: string, b: string): boolean {
  const hash = (text: string): Buffer => createHash('sha256').update(text, 'utf8').digest();
  return timingSafeEqual(hash(a), hash(b));
}

/** The visitor's address when the request proves that it came through our Cloudflare zone, otherwise the reason there is none. */
export function provenVisitorAddress({ proof, address }: EdgeHeaderValues, secret: string | undefined): VisitorAddress {
  if (isMissing(proof)) return { proven: false, reason: 'no_proof' };
  // A header that comes twice is `a, b` or a list: neither is the secret, and neither is one address.
  if (!secret || typeof proof !== 'string' || !sameText(proof, secret)) return { proven: false, reason: 'wrong_proof' };
  if (typeof address !== 'string' || isIP(address) === 0) return { proven: false, reason: 'no_address' };
  return { proven: true, address };
}

/** The eight groups of a VALID IPv6 address without a zone. */
function groupsOf(address: string): number[] {
  // The last two groups may be written like IPv4.
  const text = address.replace(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/, (_all, a: string, b: string, c: string, d: string) =>
    [Number(a) * 256 + Number(b), Number(c) * 256 + Number(d)].map((n) => n.toString(16)).join(':'),
  );
  const [front = '', back] = text.split('::');
  const numbers = (part: string): number[] => (part === '' ? [] : part.split(':').map((group) => parseInt(group, 16)));
  const left = numbers(front);
  const right = numbers(back ?? '');
  return [...left, ...new Array<number>(8 - left.length - right.length).fill(0), ...right];
}

/**
 * What a limit counts by (DL3): IPv4 as it is; IPv6 by its first 64 bits, because one connection owns all addresses behind them and could
 * walk round a limit per address. Anything that is no address is returned unchanged. ⛔ For counting only: a record keeps the whole address.
 */
export function visitorKey(address: string): string {
  const bare = String(address).split('%', 1)[0] ?? '';
  const version = isIP(bare);
  if (version === 0) return address;
  if (version === 4) return bare;
  const groups = groupsOf(bare);
  if (groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff) {
    return groups.slice(6).flatMap((group) => [group >> 8, group & 0xff]).join('.');
  }
  return `${groups.slice(0, 4).map((group) => group.toString(16)).join(':')}::/64`;
}

const MIN_SECRET_LENGTH = 32;

/**
 * The value of the setting `EDGE_AUTH_SECRET`, checked. In a deployment a missing or short one throws and names it, ⛔ never showing it;
 * elsewhere it may be missing, and then no address is ever believed.
 */
export function requireEdgeAuthSecret(value: string | undefined, production: boolean): string | undefined {
  // Without the white space round it: a header's value arrives without it, so `secret ` in the settings would never match.
  const secret = value?.trim() ?? '';
  if (production && secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `EDGE_AUTH_SECRET must be at least ${String(MIN_SECRET_LENGTH)} characters (got ${String(secret.length)}): the same text as Terraform's edge_auth_secret, ` +
        'see infra/dokploy/README.md. Without it every visitor would count as one',
    );
  }
  return secret === '' ? undefined : secret;
}

/** At most one warning in this time for each reason: requests without the secret cannot hide that the secret is wrong. */
export const EDGE_WARNING_INTERVAL_MS = 10 * 60_000;

const WARNINGS: Readonly<Record<NotProvenReason, string>> = {
  no_proof:
    "a request named a visitor's address without the secret of our Cloudflare zone, so it was not believed. If visitors count as one, compare EDGE_AUTH_SECRET with Terraform's edge_auth_secret, and see that Cloudflare's rule is switched on",
  wrong_proof:
    "a request came with another secret than ours, so the visitor's address was not believed. If visitors count as one, compare EDGE_AUTH_SECRET with Terraform's edge_auth_secret",
  no_address:
    'a request came through our Cloudflare zone without one usable visitor address, so visitors count as one. Look in Cloudflare whether "Remove visitor IP headers" is on',
};

export interface VisitorAddressReading {
  /** The proven address, or `null`: then the address the server itself sees counts. */
  readonly address: string | null;
  /** To be written to the log as a warning. ⛔ It holds no address and no secret. */
  readonly warning: { readonly reason: NotProvenReason; readonly message: string } | null;
}

/** One for each server: {@link provenVisitorAddress}, and when to say in the log that something is not as it should be. */
export function createVisitorAddressReader(secret: string | undefined): (values: EdgeHeaderValues, nowMs: number) => VisitorAddressReading {
  const warnedAt = new Map<NotProvenReason, number>();
  return (values, nowMs) => {
    const seen = provenVisitorAddress(values, secret);
    if (seen.proven) return { address: seen.address, warning: null };
    const { reason } = seen;
    // Neither header: the health check, or the public site's own call from inside.
    if (reason === 'no_proof' && isMissing(values.address)) return { address: null, warning: null };
    const last = warnedAt.get(reason);
    if (last !== undefined && nowMs - last < EDGE_WARNING_INTERVAL_MS) return { address: null, warning: null };
    warnedAt.set(reason, nowMs);
    return { address: null, warning: { reason, message: WARNINGS[reason] } };
  };
}
