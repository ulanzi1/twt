// Story 7.20 — the bounds that are written twice: the domain's, and the contracts' (contracts never import the domain). The API sees both.

import { POOL_FIXED_AMOUNT_MAX_INR, POOL_FIXED_AMOUNT_MISSING_MAX } from '@twt/contracts';
import { pool } from '@twt/domain';
import { describe, expect, it } from 'vitest';

describe('Story 7.20 — the contribution amount bounds lockstep (contracts === domain)', () => {
  it('the most one answer names, and the highest amount', () => {
    expect(POOL_FIXED_AMOUNT_MISSING_MAX).toBe(pool.PARIWARS_WITHOUT_FIXED_AMOUNT_LIMIT_CAP);
    expect(POOL_FIXED_AMOUNT_MAX_INR).toBe(pool.MAX_POOL_FIXED_AMOUNT_INR);
  });
});
