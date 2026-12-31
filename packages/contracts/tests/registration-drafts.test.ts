// Story 13.9 — the wire of a registration draft: what a worker may never be answered, what is refused, and the tuples it shares with the domain.

import { registrationDraft as domain, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import * as c from '../src/index.js';

const ID = '3f1b9d3e-6a53-4a8e-9d53-0a5e2f0c1b22';
const AT = '2026-12-29T10:00:00.000Z';
const sections = { details: true, workplace: false, designation: false, nominees: false, pan_card: true, aadhaar_masked: false, selfie: false };
const write = { draftId: ID, startedAt: AT, expiresAt: AT, sections, existing: false };
const line = { draftId: ID, state: 'undecided', personName: 'Asha Devi', startedAt: AT, expiresAt: AT, sections, text: 'sent' };
const ok = (s: z.ZodTypeAny, v: unknown): boolean => s.safeParse(v).success;

describe('registration drafts — the wire', () => {
  it('LOCKSTEP — the states, the text states, the sections and the photos are the domain’s', () => {
    expect(c.REGISTRATION_DRAFT_STATES).toEqual(domain.REGISTRATION_DRAFT_STATES);
    expect(c.REGISTRATION_DRAFT_TEXT_STATES).toEqual(domain.REGISTRATION_DRAFT_TEXT_STATES);
    expect(Object.keys(c.RegistrationDraftSections.shape)).toEqual([...domain.REGISTRATION_DRAFT_SECTIONS, ...schema.IDENTITY_DOCUMENT_KINDS]);
    expect(c.REGISTRATION_DRAFT_LIST_MAX_LIMIT).toBe(domain.LIST_DRAFTS_MAX_LIMIT);
    const told: Record<domain.DraftRefusalTold, true> = { district_admin: true, pariwar_admin: true, none: true };
    expect([...c.REGISTRATION_DRAFT_TOLD]).toEqual(Object.keys(told));
    expect(schema.REGISTRATION_DRAFT_LIFETIME_HOURS).toBe(720);
  });

  it('a worker’s write answers no name and no content; the list answers a name and flags, nothing else (I5, I15)', () => {
    expect(Object.keys(c.RegistrationDraftWriteResponse.shape).sort()).toEqual(['draftId', 'existing', 'expiresAt', 'sections', 'startedAt']);
    expect(Object.keys(c.RegistrationDraftLine.shape).sort()).toEqual(['draftId', 'expiresAt', 'personName', 'sections', 'startedAt', 'state', 'text']);
    expect(ok(c.RegistrationDraftWriteResponse, write)).toBe(true);
    expect(ok(c.RegistrationDraftLine, line)).toBe(true);
    for (const extra of [{ personName: 'x' }, { mobile: 'x' }, { workplace: 'x' }, { nominees: [] }]) {
      expect(ok(c.RegistrationDraftWriteResponse, { ...write, ...extra }), JSON.stringify(extra)).toBe(false);
      if (!('personName' in extra)) expect(ok(c.RegistrationDraftLine, { ...line, ...extra }), JSON.stringify(extra)).toBe(false);
    }
  });

  it('the list says whether photos can be added; an answer to the worker has no place for a photo, a link, a key or a size (Story 13.9a, P1)', () => {
    const page = { items: [line], nextCursor: null, photosOpen: true };
    expect(ok(c.RegistrationDraftsPage, page)).toBe(true);
    expect(ok(c.RegistrationDraftsPage, { items: [line], nextCursor: null })).toBe(false);
    for (const extra of [{ url: 'x' }, { photos: ['pan_card'] }, { byteSize: 1 }, { key: 'x' }]) {
      expect(ok(c.RegistrationDraftWriteResponse, { ...write, ...extra }), JSON.stringify(extra)).toBe(false);
      expect(ok(c.RegistrationDraftLine, { ...line, ...extra }), JSON.stringify(extra)).toBe(false);
      expect(ok(c.RegistrationDraftsPage, { ...page, ...extra }), JSON.stringify(extra)).toBe(false);
    }
    expect(ok(c.RegistrationDraftPhotoQuery, { kind: 'selfie' })).toBe(true);
    expect(ok(c.RegistrationDraftPhotoQuery, { kind: 'passport' })).toBe(false);
  });

  it('the start takes an English name and a number, and nothing more', () => {
    const start = { mobile: '98765 43210', personName: 'Asha Devi' };
    expect(ok(c.RegistrationDraftStartBody, start)).toBe(true);
    expect(ok(c.RegistrationDraftStartBody, { ...start, personName: 'आशा देवी' })).toBe(false);
    expect(ok(c.RegistrationDraftStartBody, { ...start, health: 'x' })).toBe(false);
  });

  it.each([['1980-02-29', true], ['1981-02-29', false], ['1899-12-31', false], ['29-02-1980', false], ['', false], ['31 Feb', false]])('a date of birth of %s: %s', (dateOfBirth, expected) => {
    expect(ok(c.RegistrationDraftDetailsBody, { personName: 'Asha', dateOfBirth })).toBe(expected);
  });

  it('a nominee cannot be marked as a member, and there are one or two', () => {
    const nominee = { name: 'Ravi Kumar', relationship: 'son', mobile: '9876543210' };
    expect(ok(c.RegistrationDraftNomineesBody, { nominees: [nominee, nominee] })).toBe(true);
    expect(ok(c.RegistrationDraftNomineesBody, { nominees: [] })).toBe(false);
    expect(ok(c.RegistrationDraftNomineesBody, { nominees: [nominee, nominee, nominee] })).toBe(false);
    expect(ok(c.RegistrationDraftNomineesBody, { nominees: [{ ...nominee, memberLink: { kind: 'keep', linkId: ID } }] })).toBe(false);
  });

  it('before Continue the person’s read has no place for contents', () => {
    const undecided = { status: 'undecided', workerName: 'W', personName: 'P', startedAt: AT, expiresAt: AT, sections, otherCodeRecorded: false, told: 'none' };
    expect(ok(c.MemberRegistrationDraft, undecided)).toBe(true);
    expect(ok(c.MemberRegistrationDraft, { ...undecided, contents: {} })).toBe(false);
    expect(ok(c.MemberRegistrationDraft, { status: 'stopped', workerName: 'W', personName: 'P', startedAt: AT, expiresAt: AT, told: 'none' })).toBe(false);
  });
});
