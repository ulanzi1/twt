// Story 14.10 (AC1, AC4.2; `2026-12-31-766`) — whose address is believed, whose requests count together, and when a server says that
// something is wrong. Both directions: what must be believed is, and what must not be is not.

import { describe, expect, it } from 'vitest';

import {
  createVisitorAddressReader,
  EDGE_AUTH_HEADER,
  EDGE_WARNING_INTERVAL_MS,
  provenVisitorAddress,
  requireEdgeAuthSecret,
  VISITOR_ADDRESS_HEADER,
  visitorKey,
} from '../src/index.js';

const SECRET = 'a-made-up-edge-secret-0123456789abcdef';

describe('the two headers', () => {
  it('are the ones Cloudflare sends (infra/cloudflare/origin-ingress.tf sets the first)', () => {
    expect(EDGE_AUTH_HEADER).toBe('x-twt-edge-auth');
    expect(VISITOR_ADDRESS_HEADER).toBe('cf-connecting-ip');
  });
});

describe('provenVisitorAddress', () => {
  it.each(['203.0.113.10', '2001:db8::1', '::ffff:1.2.3.4'])('⭐ with the secret, %s is believed as it is written', (address) => {
    expect(provenVisitorAddress({ proof: SECRET, address }, SECRET)).toEqual({ proven: true, address });
  });

  it.each<[string, string | string[] | null | undefined]>([
    ['no secret header', undefined],
    ['none, as `Headers` says it', null],
    ['an empty one', ''],
  ])('⛔ %s: no_proof', (_what, proof) => {
    expect(provenVisitorAddress({ proof, address: '203.0.113.10' }, SECRET)).toEqual({ proven: false, reason: 'no_proof' });
  });

  it.each<[string, string | string[]]>([
    ['another text', 'another-made-up-secret-0123456789abcdef'],
    ['the secret in capital letters', SECRET.toUpperCase()],
    ['its beginning', SECRET.slice(0, -1)],
    ['more than it', `${SECRET}x`],
    ['the header twice, as Node joins it', `${SECRET}, ${SECRET}`],
    ['the header twice, as a list', [SECRET, SECRET]],
  ])('⛔ %s: wrong_proof', (_what, proof) => {
    expect(provenVisitorAddress({ proof, address: '203.0.113.10' }, SECRET)).toEqual({ proven: false, reason: 'wrong_proof' });
  });

  it.each<[string, string | string[] | null | undefined]>([
    ['missing', undefined],
    ['missing, as `Headers` says it', null],
    ['an empty text', ''],
    ['a word', 'unknown'],
    ['two addresses', '203.0.113.10, 198.51.100.20'],
    ['the header twice, as a list', ['203.0.113.10', '203.0.113.10']],
    ['an address with a port', '203.0.113.10:443'],
    ['a network', '2001:db8::/64'],
  ])('⛔ right secret, address %s: no_address', (_what, address) => {
    expect(provenVisitorAddress({ proof: SECRET, address }, SECRET)).toEqual({ proven: false, reason: 'no_address' });
  });

  it.each([undefined, ''])('⛔ a server whose own secret is %j believes nobody, whatever is sent', (secret) => {
    expect(provenVisitorAddress({ proof: SECRET, address: '203.0.113.10' }, secret)).toEqual({ proven: false, reason: 'wrong_proof' });
    expect(provenVisitorAddress({ proof: '', address: '203.0.113.10' }, secret)).toEqual({ proven: false, reason: 'no_proof' });
    expect(provenVisitorAddress({ proof: 'undefined', address: '203.0.113.10' }, secret).proven).toBe(false);
  });
});

describe('visitorKey', () => {
  it.each([
    ['IPv4 as it is', '203.0.113.10', '203.0.113.10'],
    ['IPv4 written as IPv6', '::ffff:1.2.3.4', '1.2.3.4'],
    ['its other spelling', '::ffff:102:304', '1.2.3.4'],
    ['the same, written out', '0:0:0:0:0:FFFF:0102:0304', '1.2.3.4'],
    ['the largest', '::ffff:ffff:ffff', '255.255.255.255'],
    ['IPv6', '2001:db8:0:1:2:3:4:5', '2001:db8:0:1::/64'],
    ['shortened', '2001:db8::1', '2001:db8:0:0::/64'],
    ['capital letters, leading zeros', '2001:0DB8:0:0:ffff::2', '2001:db8:0:0::/64'],
    ['shortened at the end', '2001:db8:1:2::', '2001:db8:1:2::/64'],
    ['shortened in front', '::1', '0:0:0:0::/64'],
    ['nothing but zeros', '::', '0:0:0:0::/64'],
    ['IPv6 that ends like IPv4', '2001:db8:0:7::1.2.3.4', '2001:db8:0:7::/64'],
    ['a zone is dropped', 'fe80::1%eth0', 'fe80:0:0:0::/64'],
    ['a text that is no address', 'unknown', 'unknown'],
    ['two addresses', '1.2.3.4, 5.6.7.8', '1.2.3.4, 5.6.7.8'],
    ['an empty text', '', ''],
  ])('%s: %s is %s', (_what, address, key) => {
    expect(visitorKey(address)).toBe(key);
  });

  it('⭐ one connection is one visitor, its neighbour another', () => {
    expect(visitorKey('2001:db8:0:1::1')).toBe(visitorKey('2001:db8:0:1:ffff:ffff:ffff:ffff'));
    expect(visitorKey('2001:db8:0:1::1')).not.toBe(visitorKey('2001:db8:0:2::1'));
  });

  it('a closed connection has no address: that is no error', () => {
    expect(visitorKey(undefined as unknown as string)).toBeUndefined();
  });
});

describe('requireEdgeAuthSecret', () => {
  it.each([undefined, '', '   ', 'x'.repeat(31), ` ${'x'.repeat(31)} `])('⛔ a deployment with %j stops, and names the setting, ⛔ not its value', (value) => {
    expect(() => requireEdgeAuthSecret(value, true)).toThrow('EDGE_AUTH_SECRET');
    if (value?.includes('x')) expect(() => requireEdgeAuthSecret(value, true)).not.toThrow(/xxx/);
  });

  it('control: 32 characters are enough; outside a deployment it may be missing', () => {
    expect(requireEdgeAuthSecret('x'.repeat(32), true)).toBe('x'.repeat(32));
    expect(requireEdgeAuthSecret(undefined, false)).toBeUndefined();
    expect(requireEdgeAuthSecret(' ', false)).toBeUndefined();
    expect(requireEdgeAuthSecret(SECRET, false)).toBe(SECRET);
  });

  it('⭐ white space round the setting is dropped: a header arrives without it, and the two would never match', () => {
    const secret = requireEdgeAuthSecret(` ${SECRET}\n`, true);
    expect(secret).toBe(SECRET);
    expect(provenVisitorAddress({ proof: SECRET, address: '203.0.113.10' }, secret).proven).toBe(true);
  });
});

describe('createVisitorAddressReader — what the log is told', () => {
  const T0 = Date.parse('2027-01-01T10:00:00.000Z');
  const A = '203.0.113.10';
  const reasonOf = (reading: { warning: { reason: string } | null }): string | null => reading.warning?.reason ?? null;

  it('⭐ a proven address, and nothing to say', () => {
    expect(createVisitorAddressReader(SECRET)({ proof: SECRET, address: A }, T0)).toEqual({ address: A, warning: null });
  });

  it('a request with neither header (the health check, the public site\'s own call) writes nothing', () => {
    const read = createVisitorAddressReader(SECRET);
    expect(read({ proof: undefined, address: undefined }, T0)).toEqual({ address: null, warning: null });
    expect(read({ proof: null, address: null }, T0)).toEqual({ address: null, warning: null });
  });

  it.each<[string, string | undefined, string | undefined]>([
    ['no_proof', undefined, A],
    ['wrong_proof', 'not-the-secret', A],
    ['wrong_proof', 'not-the-secret', undefined],
    ['no_address', SECRET, undefined],
    ['no_address', SECRET, 'unknown'],
  ])('⛔ %s (proof %j, address %j): no address, one warning every 10 minutes', (reason, proof, address) => {
    const read = createVisitorAddressReader(SECRET);
    const first = read({ proof, address }, T0);
    expect(first.address).toBeNull();
    expect(reasonOf(first)).toBe(reason);
    expect(reasonOf(read({ proof, address }, T0 + 1))).toBeNull();
    expect(reasonOf(read({ proof, address }, T0 + EDGE_WARNING_INTERVAL_MS - 1))).toBeNull();
    expect(reasonOf(read({ proof, address }, T0 + EDGE_WARNING_INTERVAL_MS))).toBe(reason);
    expect(EDGE_WARNING_INTERVAL_MS).toBe(600_000);
  });

  it('⭐ each reason has its own 10 minutes: stray `no_proof` requests cannot hide a `wrong_proof`', () => {
    const read = createVisitorAddressReader(SECRET);
    expect(reasonOf(read({ proof: undefined, address: A }, T0))).toBe('no_proof');
    expect(reasonOf(read({ proof: 'wrong', address: A }, T0 + 1))).toBe('wrong_proof');
    expect(reasonOf(read({ proof: SECRET, address: undefined }, T0 + 2))).toBe('no_address');
  });

  it('⛔ the line holds no address and no secret, and says what to compare', () => {
    const read = createVisitorAddressReader(SECRET);
    const lines = [
      read({ proof: undefined, address: A }, T0),
      read({ proof: 'sent-in-place-of-it', address: A }, T0),
      read({ proof: SECRET, address: '198.51.100.7, 198.51.100.8' }, T0),
    ].map((reading) => JSON.stringify(reading.warning));
    for (const line of lines) expect(line).not.toMatch(/203\.0\.113|198\.51\.100|made-up-edge|sent-in-place/);
    expect(lines[0]).toContain('EDGE_AUTH_SECRET');
    expect(lines[1]).toContain('EDGE_AUTH_SECRET');
    expect(lines[2]).toContain('Remove visitor IP headers');
    for (const line of lines) expect(line).not.toMatch(/attack/i);
  });
});
