// The per-Pariwar DRIVE TARGET — the PURE bounds + predicate (Story 11b.13, Task 5; AC1, AC4).
//
// ⚠ No database. The live-DB behaviour (the kept table, who may reveal, RLS) lives in `tests/integration/pool/drive-target.spec.ts` and
// `tests/integration/rls/drive-target-policy-regression.spec.ts`. ⛔ Nothing is duplicated here.

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_DRIVE_TARGET_VISIBILITY,
  MAX_DRIVE_TARGET_INR,
  isRevealCombinationAllowed,
} from '../../src/pool/drive-target.js';
import { DRIVE_TARGET_VISIBILITY_PERMISSION_KEY } from '../../src/pool/drive-target-policy.js';
import { MAX_POOL_FIXED_AMOUNT_INR } from '../../src/pool/fixed-amount.js';
import { isCatalogKey } from '../../src/rbac/permissions.js';

describe('MAX_DRIVE_TARGET_INR — the bound in the kept table\'s CHECK', () => {
  it('⭐ the ceiling is DISTINCT from MAX_POOL_FIXED_AMOUNT_INR — ⛔ do not "align" them', () => {
    // ⚠ They bound DIFFERENT quantities: `MAX_POOL_FIXED_AMOUNT_INR` caps what ONE member
    // contributes; this caps what a WHOLE DRIVE was typed as aiming to raise. ⛔ A future "consistency" pass that
    // makes them equal is making a meaningless coincidence, not a fix.
    expect(MAX_DRIVE_TARGET_INR).not.toBe(MAX_POOL_FIXED_AMOUNT_INR);
    expect(MAX_DRIVE_TARGET_INR).toBeGreaterThan(MAX_POOL_FIXED_AMOUNT_INR);
  });
});

describe('isRevealCombinationAllowed — `member ≥ public` (2026-09-04-189 cl.3)', () => {
  it.each([
    ['both hidden', false, false],
    ['members only', true, false],
    ['both revealed', true, true],
  ])('allows %s', (_l, revealToMembers, revealToPublic) => {
    expect(isRevealCombinationAllowed({ revealToMembers, revealToPublic })).toBe(true);
  });

  it('⛔⛔ REFUSES public-revealed-while-member-hidden — the ONE forbidden combination', () => {
    // It would show the unauthenticated public MORE than a member of the Pariwar the figure belongs
    // to. ⚠ ENFORCED at the write path AND by a DB CHECK — ⛔ not documented.
    expect(isRevealCombinationAllowed({ revealToMembers: false, revealToPublic: true })).toBe(false);
  });

  it('⭐ the ordering is ONE-WAY — members-without-public is the ordinary case, ⛔ never refused', () => {
    expect(isRevealCombinationAllowed({ revealToMembers: true, revealToPublic: false })).toBe(true);
  });
});

describe('DEFAULT_DRIVE_TARGET_VISIBILITY', () => {
  it('⭐⭐ is HIDDEN FROM EVERYONE — cl.7(b), FAIL-CLOSED', () => {
    // ⚠⛔ Deliberately the OPPOSITE of the nominee-bank masking schedule's `D8-default`, which the
    // Panel ruled FAIL-OPEN (`2026-09-02-179` cl.1). ⛔ Do not "align" the two on the strength of
    // their shared shape: there an absent row governed data already lawfully published; here cl.7(b)
    // makes invisibility the ruled state and a reveal an affirmative act of the Trust.
    expect(DEFAULT_DRIVE_TARGET_VISIBILITY).toEqual({
      revealToMembers: false,
      revealToPublic: false,
    });
  });

  it('is itself a LEGAL combination — the default can never trip the member ≥ public guard', () => {
    expect(isRevealCombinationAllowed(DEFAULT_DRIVE_TARGET_VISIBILITY)).toBe(true);
  });

  it('⭐⭐ is FROZEN — the fail-closed default cannot be flipped process-wide by a mutating caller', () => {
    // ⚠⛔ `resolveDriveTargetVisibility` returns THIS OBJECT on the zero-row path, ⛔ not a copy, and
    // `readonly` on the interface is compile-time only. Unfrozen, one `vis.revealToPublic = true`
    // anywhere in the process makes every Pariwar with no visibility row resolve to REVEALED, until
    // restart — the fail-closed property inverted silently, with ⛔ no row anywhere to explain it.
    expect(Object.isFrozen(DEFAULT_DRIVE_TARGET_VISIBILITY)).toBe(true);
    expect(() => {
      (DEFAULT_DRIVE_TARGET_VISIBILITY as { revealToPublic: boolean }).revealToPublic = true;
    }).toThrow();
    expect(DEFAULT_DRIVE_TARGET_VISIBILITY.revealToPublic).toBe(false);
  });
});

describe('the drive-target permission-key constant', () => {
  // ⭐ MOVED HERE from `tests/integration/pool/drive-target.spec.ts` (code review Pass 2). It asserted
  // the OPPOSITE of its own name — the constant compared to a HAND-TYPED LITERAL, i.e. exactly the
  // "re-typed literal" the title disclaimed, so renaming a catalog key left it green while every
  // `hasPermission` check silently denied. ⚠ And being DB-free it still sat inside that file's
  // `describe.skipIf(!hasDatabase)`, so it did not run at all without a live database.
  it('⭐ is a REAL CATALOG KEY, ⛔ not a re-typed literal', () => {
    expect(isCatalogKey(DRIVE_TARGET_VISIBILITY_PERMISSION_KEY)).toBe(true);
  });
});
