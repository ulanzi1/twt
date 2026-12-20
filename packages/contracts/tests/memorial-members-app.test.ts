// Story 11b.5c — Task 4 / AC1 / AC10 (MC1, `2026-12-19-617`): the members' app memorial wire. A NEW route + a NEW contract (the
// drive-detail response is `.strict()` — one added field there blanks the screen on an older build). The memorial value IS the
// public page's schema object (kept in step by construction, `-432` R1 A) — ⛔ never `inPhoto`, ⛔ never an index or a count.
import { describe, expect, it } from 'vitest';

import {
  MemberDriveMemorialParams,
  MemberDriveMemorialPhotoQuery,
  MemberDriveMemorialResponse,
  PublicSahyogVivranFamilyMemorial,
} from '../src/index.js';

const V = '0123456789abcdef';

// The names arrive bidi-isolated per name (FSI … PDI), as the API sends them.
const FSI = String.fromCharCode(0x2068);
const PDI = String.fromCharCode(0x2069);
const MEMORIAL = {
  words: ['पहला अनुच्छेद', 'Second paragraph'],
  photo: { altText: 'A photo of the family' },
  kinship: [{ relation: 'son', names: [`${FSI}Ravi${PDI}`, `${FSI}Mohan${PDI}`] }],
};

describe('MemberDriveMemorialResponse (Story 11b.5c, MC1)', () => {
  it('the memorial value IS the public page’s schema object (identity, ⛔ never a copy)', () => {
    expect(MemberDriveMemorialResponse.shape.familyMemorial.unwrap()).toBe(PublicSahyogVivranFamilyMemorial);
  });

  it('accepts a memorial and `null`; ⛔ never an absent key', () => {
    expect(MemberDriveMemorialResponse.parse({ familyMemorial: MEMORIAL, photoVersion: V })).toEqual({ familyMemorial: MEMORIAL, photoVersion: V });
    expect(MemberDriveMemorialResponse.parse({ familyMemorial: null, photoVersion: null })).toEqual({ familyMemorial: null, photoVersion: null });
    expect(MemberDriveMemorialResponse.safeParse({}).success).toBe(false);
    expect(MemberDriveMemorialResponse.safeParse({ familyMemorial: null }).success).toBe(false);
    // The marker is opaque hex of a fixed length — ⛔ an id, ⛔ a key.
    expect(MemberDriveMemorialResponse.safeParse({ familyMemorial: MEMORIAL, photoVersion: 'pariwar/x/memorial/y.jpg' }).success).toBe(false);
  });

  it('is `.strict()` at every level — an unknown key (an index, a count, `inPhoto`) is a contract violation', () => {
    expect(MemberDriveMemorialResponse.safeParse({ familyMemorial: null, photoVersion: null, poolId: 'x' }).success).toBe(false);
    expect(MemberDriveMemorialResponse.safeParse({ familyMemorial: { ...MEMORIAL, kinshipRemovedIndexes: [1] }, photoVersion: null }).success).toBe(false);
    expect(
      MemberDriveMemorialResponse.safeParse({
        familyMemorial: { ...MEMORIAL, kinship: [{ relation: 'son', names: ['Ravi'], inPhoto: true }] },
        photoVersion: null,
      }).success,
    ).toBe(false);
    expect(
      MemberDriveMemorialResponse.safeParse({ familyMemorial: { ...MEMORIAL, photo: { altText: '', objectKey: 'k' } }, photoVersion: null }).success,
    ).toBe(false);
  });

  it('⛔ no `inPhoto` anywhere in the schema’s keys', () => {
    const keys = (s: unknown): string[] => {
      const shape = (s as { shape?: Record<string, unknown> }).shape;
      return shape === undefined ? [] : Object.keys(shape);
    };
    const m = PublicSahyogVivranFamilyMemorial;
    const all = [
      ...keys(MemberDriveMemorialResponse),
      ...keys(m),
      ...keys(m.shape.photo.unwrap()),
      ...keys(m.shape.kinship.element),
    ];
    expect(all).not.toContain('inPhoto');
    expect(all.sort()).toEqual(['altText', 'familyMemorial', 'kinship', 'names', 'photo', 'photoVersion', 'relation', 'words']);
  });
});

describe('MemberDriveMemorialParams (Story 11b.5c, MC1) — the drive-detail param shape', () => {
  it('a 1..200 character token; `.strict()`; ⛔ no NUL regex (the handler guards it — a 400 would be an oracle)', () => {
    expect(MemberDriveMemorialParams.parse({ driveToken: 'abc' })).toEqual({ driveToken: 'abc' });
    expect(MemberDriveMemorialParams.safeParse({ driveToken: '' }).success).toBe(false);
    expect(MemberDriveMemorialParams.safeParse({ driveToken: 'x'.repeat(201) }).success).toBe(false);
    expect(MemberDriveMemorialParams.safeParse({ driveToken: 'a\u0000b' }).success).toBe(true);
    expect(MemberDriveMemorialParams.safeParse({ driveToken: 'abc', extra: 1 }).success).toBe(false);
  });
});

describe('MemberDriveMemorialPhotoQuery (Story 11b.5c, `-617` notes 11 + 15) — the version marker (an absent one is the route\'s 404, not a 400)', () => {
  it('accepts no query or a 16-hex `v`; ⛔ anything else', () => {
    expect(MemberDriveMemorialPhotoQuery.parse({})).toEqual({});
    expect(MemberDriveMemorialPhotoQuery.parse({ v: V })).toEqual({ v: V });
    expect(MemberDriveMemorialPhotoQuery.safeParse({ v: 'ABC' }).success).toBe(false);
    expect(MemberDriveMemorialPhotoQuery.safeParse({ v: V, x: '1' }).success).toBe(false);
  });
});
