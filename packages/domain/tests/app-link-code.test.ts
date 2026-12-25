// Story 13.7 (Task 2) — the ONE app-link code generator (moved out of `claim/peer-mesh-request.ts`; its own tests stay there).
import { describe, expect, it } from 'vitest';

import { generateAppLinkCode } from '../src/app-link-code.js';
import { MEMBER_INVITE_LINK_CODE_PATTERN } from '../src/schema/member_invite_links.js';

describe('generateAppLinkCode', () => {
  it('12 base62 characters in 0252\'s form, distinct across draws, from the WHOLE alphabet', () => {
    const pattern = new RegExp(MEMBER_INVITE_LINK_CODE_PATTERN);
    const codes = Array.from({ length: 2000 }, () => generateAppLinkCode());
    for (const code of codes) expect(code).toMatch(pattern);
    expect(new Set(codes).size).toBe(2000);
    expect(new Set(codes.join('')).size).toBe(62);
  });
});
