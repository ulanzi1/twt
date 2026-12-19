// Story 11b.5c — AC9 / MC2 (`2026-12-19-617`): "v4+ only" is a per-version FLAG in the permission registry, read on the
// version SHOWN (`-432` R1 A: "memorials sent earlier … never appear in the app"). The flag must agree with the words the
// family was shown, in BOTH locales, so a later version cannot set one without the other — and an id the registry does not
// know is `false` (fail closed).
import { describe, expect, it } from 'vitest';

import {
  MEMORIAL_SUBMISSION_AUTHORISATION_COPY_VERSION,
  MEMORIAL_SUBMISSION_AUTHORISATION_VERSIONS,
  memorialVersionNamesMembersApp,
} from '../../src/memorial/index.js';

describe('namesMembersApp — the permission names the members’ app (Story 11b.5c, MC2)', () => {
  it('every version declares the flag as a boolean', () => {
    for (const [id, v] of Object.entries(MEMORIAL_SUBMISSION_AUTHORISATION_VERSIONS)) {
      expect(typeof v.namesMembersApp, id).toBe('boolean');
    }
  });

  it('the flag agrees with the English AND the Hindi words of every version (two expects — never a chained ===)', () => {
    for (const [id, v] of Object.entries(MEMORIAL_SUBMISSION_AUTHORISATION_VERSIONS)) {
      // ⚠ a bare /app/ would hit "approval" — the English clause is "members in the app".
      expect(/\bmembers in the app\b/.test(v.en), `${id} en`).toBe(v.namesMembersApp);
      expect(/ऐप/.test(v.hi), `${id} hi`).toBe(v.namesMembersApp);
    }
  });

  it('v1–v3 are false and v4 (the current id) is true', () => {
    const flags = Object.fromEntries(
      Object.entries(MEMORIAL_SUBMISSION_AUTHORISATION_VERSIONS).map(([id, v]) => [id, v.namesMembersApp]),
    );
    expect(flags).toEqual({
      '2026-10-23.v1-pending-hi-review': false,
      '2026-10-24.v2-pending-hi-review': false,
      '2026-10-25.v3-pending-hi-review': false,
      '2026-10-31.v4-pending-hi-review': true,
    });
    expect(memorialVersionNamesMembersApp(MEMORIAL_SUBMISSION_AUTHORISATION_COPY_VERSION)).toBe(true);
  });

  it('the helper reads the registry, and is false for an unknown or non-string id (fail closed)', () => {
    for (const [id, v] of Object.entries(MEMORIAL_SUBMISSION_AUTHORISATION_VERSIONS)) {
      expect(memorialVersionNamesMembersApp(id), id).toBe(v.namesMembersApp);
    }
    for (const bad of ['2026-12-31.v5-pending-hi-review', '', 'toString', '__proto__', null, undefined, 4, {}]) {
      expect(memorialVersionNamesMembersApp(bad), String(bad)).toBe(false);
    }
  });
});
