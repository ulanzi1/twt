// Story 12.3 (Task 5; QE5, QE7, QE10, I2; G8b, TR30, TR33) — the member offer module's pure parts, and the I2 fence.
//   · the lead id is a deterministic UUIDv5 of (pariwar, member, module, key): the same four give the same id; any one changed gives
//     another; the RFC 4122 version / variant bits are set;
//   · a stream drift that escapes the lead command's own three attempts is 503 `module.offer_busy` (QE10 — ⛔ an outer retry); the
//     offerable refusals are the ONE 404; `already_submitted` is 409; `duplicate_lead` is an internal 500;
//   · I2 — the audience and offerable rules live in `@twt/domain` ONLY: no file of the API module spells a filter column, a window or
//     a place count, or re-implements the predicate.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { MEMBER_OFFERS_ERROR_CODES as CODES } from '@twt/contracts';
import { marketplace } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { OffersInternalError, mapLeadCommandError, mapLeadRefusal } from '../../src/modules/modules-shelf/errors.js';
import { deriveLeadId } from '../../src/modules/modules-shelf/lead-id.js';

const P = '3f0d5b2e-8c1a-4e6b-9a7d-2c4b6e8f1a30';
const M = '0f8fad5b-d9cb-469f-a165-70867728950e';
const MOD = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('deriveLeadId (QE5)', () => {
  it('is deterministic, lower-case, a version-5 RFC 4122 UUID', () => {
    const id = deriveLeadId(P, M, MOD, 'key-1');
    expect(id).toBe(deriveLeadId(P.toUpperCase(), M.toUpperCase(), MOD.toUpperCase(), 'key-1'));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('GOLDEN VECTOR (code review P13): the id is pinned to a literal worked out by hand — a change of namespace, separator, casing or hash would pass every other leg here and break the replay of an in-flight key', () => {
    // sha1(namespace || "<pariwar>:<member>:<module>:<key>"), version 5, RFC 4122 variant — computed independently of `lead-id.ts`.
    expect(deriveLeadId(P, M, MOD, 'key-1')).toBe('e6fdfc19-b8b2-5b70-b2ce-ecd669a99457');
  });

  it('differs when ANY of the four differs (another Pariwar, member, offer or key)', () => {
    const base = deriveLeadId(P, M, MOD, 'key-1');
    const others = [
      deriveLeadId(MOD, M, MOD, 'key-1'),
      deriveLeadId(P, MOD, MOD, 'key-1'),
      deriveLeadId(P, M, M, 'key-1'),
      deriveLeadId(P, M, MOD, 'key-2'),
    ];
    expect(new Set([base, ...others]).size).toBe(5);
  });
});

describe('the lead command errors (QE7, QE10)', () => {
  it('a stream drift past the command\'s own attempts is 503 module.offer_busy', () => {
    const e = mapLeadCommandError(new marketplace.ModuleStreamConcurrencyError(MOD as never, 3));
    expect([e?.statusCode, e?.code]).toEqual([503, CODES.offerBusy]);
  });

  it('the offerable refusals are the ONE 404; already_submitted 409; partner_form 409; an unknown error is not mapped', () => {
    expect(mapLeadCommandError(new marketplace.ModuleSlotsExhaustedError(MOD))?.code).toBe(CODES.offerNotFound);
    expect(mapLeadCommandError(new marketplace.ModuleGenesisMissingError(MOD))?.code).toBe(CODES.offerNotFound);
    expect(mapLeadCommandError(new marketplace.ModuleLeadAlreadySubmittedError(MOD, M))?.code).toBe(CODES.interestAlreadyShown);
    expect(mapLeadCommandError(new marketplace.ModuleLeadRouteRefusedError(MOD, 'lead'))?.code).toBe(CODES.offerRouteMismatch);
    expect(mapLeadCommandError(new Error('x'))).toBeNull();
    for (const r of ['not_found', 'not_active', 'outside_window', 'slots_exhausted'] as const) expect(mapLeadRefusal(r).code).toBe(CODES.offerNotFound);
    expect(mapLeadRefusal('already_submitted').code).toBe(CODES.interestAlreadyShown);
    expect(mapLeadRefusal('partner_form_route').code).toBe(CODES.offerRouteMismatch);
    expect(mapLeadRefusal('duplicate_lead')).toBeInstanceOf(OffersInternalError);
  });

  it('the internal 500 carries ⛔ cause and ⛔ parameters (QE13)', () => {
    const e = new OffersInternalError();
    expect([e.statusCode, e.code, e.message, e.details, (e as { cause?: unknown }).cause]).toEqual([500, 'module.offers_internal', 'Something went wrong', undefined, undefined]);
  });
});

describe('I2 — one audience rule: the API module re-implements none of it', () => {
  const dir = join(__dirname, '../../src/modules/modules-shelf');
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts'));

  it('scans the module (not vacuous)', () => {
    expect(files.sort()).toEqual(['errors.ts', 'handlers.ts', 'index.ts', 'lead-id.ts', 'routes.ts']);
  });

  it.each(['scope_filter', 'eligibility_filter', 'valid_from', 'valid_until', 'slots_remaining', 'current_state', 'member_state_in', 'members-all', 'FROM marketplace_'])(
    'no file spells %s',
    (word) => {
      for (const f of files) expect(readFileSync(join(dir, f), 'utf-8'), f).not.toContain(word);
    },
  );
});

// Story 12.4 (AC8; Decision `2026-12-02-542` QE2, I2) — the home-sections gate lives in `member-home/` (⛔ in `modules-shelf/`, whose
// file list is pinned above), so the same token scan is widened to it: the gate handler holds ⛔ offer rule and ⛔ standing rule of its
// own — it makes ONE domain call (`marketplace.readOfferSectionPresence`) and nothing else about offers or a death report.
describe('Story 12.4 — I2 widened: the member-home module re-implements no offer rule and no standing rule', () => {
  const dir = join(__dirname, '../../src/modules/member-home');
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts'));

  it('scans the module (not vacuous) and the gate makes exactly ONE marketplace call — readOfferSectionPresence', () => {
    expect(files.sort()).toEqual(['handlers.ts', 'index.ts', 'routes.ts']);
    const handlers = readFileSync(join(dir, 'handlers.ts'), 'utf-8');
    expect(handlers.match(/marketplace\.[A-Za-z]+/g)).toEqual(['marketplace.readOfferSectionPresence']);
  });

  it.each([
    'scope_filter',
    'eligibility_filter',
    'valid_from',
    'valid_until',
    'slots_remaining',
    'current_state',
    'member_state_in',
    'members-all',
    'marketplace_',
    'listShelfModulesForMember',
    'readMemberStandingP2toP5',
    'isDeathReportStanding',
    'listAccountFrozenMemberIds',
    'getMemberAccountOverlay',
    'deceased_member_id',
    'intake_initiated',
  ])('no file spells %s', (word) => {
    for (const f of files) expect(readFileSync(join(dir, f), 'utf-8'), f).not.toContain(word);
  });
});
