// Story 12.3 (Task 2; AC1, QE1, QE25; the shelf cursor of QE2) — the pure audience predicate and the strict cursor. No database.

import { describe, expect, it, vi } from 'vitest';

import { MEMBER_GEO_ABSENCE_REASONS, type MemberGeoLevel, type MemberGeoNode } from '../../src/member-geo/types.js';
import { ModuleCursorInvalidError } from '../../src/marketplace/errors.js';
import { EligibilityFilterV1Schema, ScopeFilterV1Schema } from '../../src/marketplace/filters.js';
import {
  decodeShelfCursor,
  encodeShelfCursor,
  isMemberInModuleAudience,
  isOfferForMember,
  type MemberAudienceContext,
  type ShelfCursor,
} from '../../src/marketplace/shelf.js';
import { MEMBER_LIFECYCLE_STATES, type MemberLifecycleState } from '../../src/schema/members.js';

const on = (value: string): MemberGeoLevel => ({ available: true, value });
const absent = (reason: (typeof MEMBER_GEO_ABSENCE_REASONS)[number]): MemberGeoLevel => ({ available: false, reason });

function geo(o: { state?: MemberGeoLevel; district?: MemberGeoLevel } = {}): MemberGeoNode {
  return {
    pariwar: on('p'),
    state: o.state ?? on('Bihar'),
    district: o.district ?? on('Patna'),
    block: absent('no-member-attribute'),
  };
}

function ctx(o: Partial<MemberAudienceContext> = {}): MemberAudienceContext {
  return { memberState: 'active', geo: geo(), hasNameOnRecord: true, ...o };
}

const ALL = { version: 1, scope: 'members-all' };
const NO_CLAUSES = { version: 1, clauses: [] };
const district = (...values: string[]) => ({ version: 1, scope: 'district', values });
const state = (...values: string[]) => ({ version: 1, scope: 'state', values });
const statesIn = (...states: string[]) => ({ version: 1, clauses: [{ kind: 'member_state_in', states }] });

const quiet = { warn: vi.fn() };

describe('isMemberInModuleAudience — scope (AC1)', () => {
  it('members-all admits every member of the Pariwar, whatever their geo', () => {
    expect(isMemberInModuleAudience(ctx(), ALL, NO_CLAUSES, quiet)).toBe(true);
    const noGeo = geo({ state: absent('no-posting-row'), district: absent('no-posting-row') });
    expect(isMemberInModuleAudience(ctx({ geo: noGeo }), ALL, NO_CLAUSES, quiet)).toBe(true);
  });

  it('district / state match and miss', () => {
    expect(isMemberInModuleAudience(ctx(), district('Gaya', 'Patna'), NO_CLAUSES, quiet)).toBe(true);
    expect(isMemberInModuleAudience(ctx(), district('Gaya'), NO_CLAUSES, quiet)).toBe(false);
    expect(isMemberInModuleAudience(ctx(), state('Bihar'), NO_CLAUSES, quiet)).toBe(true);
    expect(isMemberInModuleAudience(ctx(), state('Jharkhand'), NO_CLAUSES, quiet)).toBe(false);
    // A district value never matches the member's STATE level and the reverse.
    expect(isMemberInModuleAudience(ctx(), district('Bihar'), NO_CLAUSES, quiet)).toBe(false);
    expect(isMemberInModuleAudience(ctx(), state('Patna'), NO_CLAUSES, quiet)).toBe(false);
  });

  it.each([
    ['case', 'patna'],
    ['trailing space', 'Patna '],
    ['leading space', ' Patna'],
  ])('byte identity: a %s difference misses (TR4)', (_label, value) => {
    expect(isMemberInModuleAudience(ctx(), district(value), NO_CLAUSES, quiet)).toBe(false);
  });

  // The Devanagari letter is built from code points (⛔ a literal — an editor may re-normalise it): NNNA (U+0929) is the precomposed NFC
  // form of NA + NUKTA (U+0928 U+093C), so the same letter has two byte strings.
  it.each([
    ['accented Latin', 'Caf\u00e9'],
    ['Devanagari NNNA', String.fromCharCode(0x0929)],
  ])('byte identity: NFC vs NFD of the same %s name miss in both directions', (_label, name) => {
    const nfc = name.normalize('NFC');
    const nfd = name.normalize('NFD');
    expect(nfc).not.toBe(nfd);
    const member = ctx({ geo: geo({ district: on(nfc) }) });
    expect(isMemberInModuleAudience(member, district(nfd), NO_CLAUSES, quiet)).toBe(false);
    expect(isMemberInModuleAudience(member, district(nfc), NO_CLAUSES, quiet)).toBe(true);
    const memberD = ctx({ geo: geo({ district: on(nfd) }) });
    expect(isMemberInModuleAudience(memberD, district(nfc), NO_CLAUSES, quiet)).toBe(false);
  });

  it.each(MEMBER_GEO_ABSENCE_REASONS.map((r) => [r]))('every typed absence denies its level: %s', (reason) => {
    const s = ctx({ geo: geo({ state: absent(reason) }) });
    expect(isMemberInModuleAudience(s, state('Bihar'), NO_CLAUSES, quiet)).toBe(false);
    const d = ctx({ geo: geo({ district: absent(reason) }) });
    expect(isMemberInModuleAudience(d, district('Patna'), NO_CLAUSES, quiet)).toBe(false);
  });
});

describe('isMemberInModuleAudience — eligibility (AC1)', () => {
  it('zero clauses restrict nothing beyond scope', () => {
    expect(isMemberInModuleAudience(ctx({ memberState: 'pending-kyc' }), ALL, NO_CLAUSES, quiet)).toBe(true);
  });

  it('member_state_in: hit and miss', () => {
    expect(isMemberInModuleAudience(ctx({ memberState: 'lock-in' }), ALL, statesIn('lock-in', 'active'), quiet)).toBe(true);
    expect(isMemberInModuleAudience(ctx({ memberState: 'pending-fee' }), ALL, statesIn('lock-in', 'active'), quiet)).toBe(false);
  });

  it('scope AND eligibility are both required (scope hit + clause miss, and the reverse)', () => {
    expect(isMemberInModuleAudience(ctx({ memberState: 'pending-fee' }), district('Patna'), statesIn('active'), quiet)).toBe(false);
    expect(isMemberInModuleAudience(ctx({ memberState: 'active' }), district('Gaya'), statesIn('active'), quiet)).toBe(false);
    expect(isMemberInModuleAudience(ctx({ memberState: 'active' }), district('Patna'), statesIn('active'), quiet)).toBe(true);
  });

  it.each([['withdrawn'], ['anonymized']] as const)('%s never sees an offer — zero clauses included (C9)', (s) => {
    expect(isMemberInModuleAudience(ctx({ memberState: s }), ALL, NO_CLAUSES, quiet)).toBe(false);
  });

  it('every other lifecycle state is admitted by zero clauses (the C9 exclusion is exactly those two)', () => {
    const admitted = MEMBER_LIFECYCLE_STATES.filter((s) => isMemberInModuleAudience(ctx({ memberState: s }), ALL, NO_CLAUSES, quiet));
    expect([...admitted].sort()).toEqual(
      MEMBER_LIFECYCLE_STATES.filter((s: MemberLifecycleState) => s !== 'withdrawn' && s !== 'anonymized').sort(),
    );
  });
});

describe('isMemberInModuleAudience — an unparseable stored filter reaches nobody, with ONE warning and no member id (AC1)', () => {
  it.each([
    ['a two-clause eligibility (v1: each kind once — unparseable, NOT an AND)', ALL, {
      version: 1,
      clauses: [
        { kind: 'member_state_in', states: ['active'] },
        { kind: 'member_state_in', states: ['lock-in'] },
      ],
    }],
    ['an unknown clause kind (age_band)', ALL, { version: 1, clauses: [{ kind: 'age_band', min: 18, max: 60 }] }],
    ['an empty scope value list', { version: 1, scope: 'district', values: [] }, NO_CLAUSES],
    ['a role scope', { version: 1, scope: 'role', values: ['x'] }, NO_CLAUSES],
    ['a version 2 scope', { version: 2, scope: 'members-all' }, NO_CLAUSES],
    ['null', null, NO_CLAUSES],
    ['a string', ALL, 'members-all'],
  ])('%s', (_label, scope, eligibility) => {
    const logger = { warn: vi.fn() };
    const member = ctx({ memberState: 'active' });
    expect(isMemberInModuleAudience(member, scope, eligibility, logger)).toBe(false);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logger.warn.mock.calls)).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
  });

  it('a parseable pair logs nothing', () => {
    const logger = { warn: vi.fn() };
    isMemberInModuleAudience(ctx(), district('Gaya'), statesIn('active'), logger);
    expect(logger.warn).not.toHaveBeenCalled();
  });
});

// Code review P10 / P34 (third pass): the `never`-typed default arms are unreachable through the write-time schemas, but a kind or scope
// that reaches RUNTIME some other way (a schema widened before its arm is written) must reach NOBODY. The schema's parse is stubbed to
// hand the function such a value — the only way to construct it — and `.every` / `inScope` must answer false, ⛔ the truthy kind string
// or scope object the arms used to return.
describe('isMemberInModuleAudience — the fail-closed arms (P10, P34)', () => {
  it('an eligibility clause kind with no arm reaches nobody', () => {
    const spy = vi.spyOn(EligibilityFilterV1Schema, 'safeParse').mockReturnValue({
      success: true,
      data: { version: 1, clauses: [{ kind: 'a_future_kind' }] },
    } as never);
    try {
      expect(isMemberInModuleAudience(ctx(), ALL, { version: 1, clauses: [{ kind: 'a_future_kind' }] }, quiet)).toBe(false);
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
    // Control: the same member, a known clause that admits them — true (the stub, not the member, made the answer false).
    expect(isMemberInModuleAudience(ctx(), ALL, statesIn('active'), quiet)).toBe(true);
  });

  it('a scope with no arm reaches nobody', () => {
    const spy = vi.spyOn(ScopeFilterV1Schema, 'safeParse').mockReturnValue({
      success: true,
      data: { version: 1, scope: 'a_future_scope', values: ['Bihar'] },
    } as never);
    try {
      expect(isMemberInModuleAudience(ctx(), { version: 1, scope: 'a_future_scope', values: ['Bihar'] }, NO_CLAUSES, quiet)).toBe(false);
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
    expect(isMemberInModuleAudience(ctx(), ALL, NO_CLAUSES, quiet)).toBe(true);
  });
});

describe('isOfferForMember — QE25 (a trust_sends offer needs a name on record)', () => {
  const offer = (leadRoute: 'trust_sends' | 'partner_form') => ({ leadRoute, scopeFilter: ALL, eligibilityFilter: NO_CLAUSES });

  it('no name on record: partner_form shown, trust_sends hidden; with a name: both', () => {
    const noName = ctx({ memberState: 'pending-kyc', hasNameOnRecord: false });
    expect(isOfferForMember(noName, offer('partner_form'), quiet)).toBe(true);
    expect(isOfferForMember(noName, offer('trust_sends'), quiet)).toBe(false);
    const named = ctx({ hasNameOnRecord: true });
    expect(isOfferForMember(named, offer('partner_form'), quiet)).toBe(true);
    expect(isOfferForMember(named, offer('trust_sends'), quiet)).toBe(true);
  });

  it('the audience still binds: out of audience is hidden whatever the name', () => {
    expect(isOfferForMember(ctx(), { leadRoute: 'partner_form', scopeFilter: district('Gaya'), eligibilityFilter: NO_CLAUSES }, quiet)).toBe(false);
  });
});

describe('the shelf cursor — strict (QE2)', () => {
  const c: ShelfCursor = {
    position: 10_000,
    validFromExact: '2026-12-01 10:00:00.123456+00',
    moduleId: '0f8fad5b-d9cb-469f-a165-70867728950e' as ShelfCursor['moduleId'],
  };

  it('round-trips, carrying valid_from at microseconds as text', () => {
    expect(decodeShelfCursor(encodeShelfCursor(c))).toEqual(c);
    expect(decodeShelfCursor(encodeShelfCursor({ ...c, position: 1 }))).toEqual({ ...c, position: 1 });
  });

  const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64url');
  it.each([
    ['not a string', 42],
    ['empty', ''],
    ['too long', 'a'.repeat(257)],
    ['padding', `${encodeShelfCursor(c)}=`],
    ['a standard-alphabet character', `${encodeShelfCursor(c).slice(0, -1)}+`],
    ['a slash', `${encodeShelfCursor(c).slice(0, -1)}/`],
    ['not json', b64('nope')],
    ['an array', b64('[]')],
    ['keys out of order', b64(JSON.stringify({ v: c.validFromExact, p: 1, m: c.moduleId }))],
    ['an extra key', b64(JSON.stringify({ p: 1, v: c.validFromExact, m: c.moduleId, x: 1 }))],
    ['whitespace in the json', b64(`{"p": 1,"v":"${c.validFromExact}","m":"${c.moduleId}"}`)],
    ['position 0', b64(JSON.stringify({ p: 0, v: c.validFromExact, m: c.moduleId }))],
    ['position 10001', b64(JSON.stringify({ p: 10_001, v: c.validFromExact, m: c.moduleId }))],
    ['a fractional position', b64(JSON.stringify({ p: 1.5, v: c.validFromExact, m: c.moduleId }))],
    ['a string position', b64(JSON.stringify({ p: '1', v: c.validFromExact, m: c.moduleId }))],
    ['valid_from out of range', b64(JSON.stringify({ p: 1, v: '2026-13-01 00:00:00+00', m: c.moduleId }))],
    ['valid_from infinity', b64(JSON.stringify({ p: 1, v: 'infinity', m: c.moduleId }))],
    ['an upper-case module id', b64(JSON.stringify({ p: 1, v: c.validFromExact, m: c.moduleId.toUpperCase() }))],
    ['a BOM before the json', Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(JSON.stringify({ p: 1, v: c.validFromExact, m: c.moduleId }))]).toString('base64url')],
  ])('refuses %s (ModuleCursorInvalidError)', (_label, input) => {
    expect(() => decodeShelfCursor(input)).toThrow(ModuleCursorInvalidError);
  });
});
