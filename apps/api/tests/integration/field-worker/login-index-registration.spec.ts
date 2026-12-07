// Story 13.3a (Task 1.4; AC8; `2026-12-07-557` item 1; TR37) — every registration through the route writes the worker's LOGIN index row
// in its own transaction: ONE row per worker id, the worker's Pariwar, and a hash that is the SAME for every way of typing the number
// (`98765 43210`, `+91 9876543210`, `09876543210` — one normalisation for every hash). Live DB, own-committing (the harness).

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { fieldWorkerLoginIndexFor } from '../../../src/modules/field-worker/field-worker-crypto.js';
import { hasDatabase } from '../_setup.js';
import { createHarness, type Harness } from './_registration-harness.js';

describe.skipIf(!hasDatabase)('Story 13.3a — the login index is written at REGISTRATION', { timeout: 60_000 }, () => {
  let h: Harness;

  beforeAll(async () => {
    h = await createHarness();
  });
  afterAll(async () => {
    await h.cleanup();
  });

  it('TR37: three spellings of one number in three Pariwars ⇒ one row each, the worker’s own Pariwar, ONE hash = fieldWorkerLoginIndexFor(E.164)', async () => {
    const expected = await fieldWorkerLoginIndexFor('+919876543210', h.deps.encryption);
    const seen: string[] = [];
    for (const mobile of ['98765 43210', '+91 9876543210', '09876543210']) {
      const p = h.freshPariwar();
      await h.listDistrict(p, 'Patna');
      const { client } = await h.actor(p, 'pariwar_admin', 'pariwar', p);
      const id = await h.registered(client, p, { name: 'Login Index Worker', mobile, district: 'Patna' });
      const { rows } = await h.td.pool.query<{ field_worker_id: string; pariwar_id: string; blind_index: string }>(
        'SELECT field_worker_id, pariwar_id, blind_index FROM field_worker_login_index WHERE field_worker_id = $1',
        [id],
      );
      expect(rows).toEqual([{ field_worker_id: id, pariwar_id: p, blind_index: expected }]);
      seen.push(rows[0]!.blind_index);
    }
    expect(new Set(seen).size).toBe(1);
  });

  it('the login hash differs from the worker’s per-Pariwar mobile index (two hash spaces)', async () => {
    const p = h.freshPariwar();
    await h.listDistrict(p, 'Patna');
    const { client } = await h.actor(p, 'pariwar_admin', 'pariwar', p);
    const id = await h.registered(client, p, { name: 'Two Hashes Worker', mobile: '9812300001', district: 'Patna' });
    const { rows } = await h.td.pool.query<{ a: string; b: string }>(
      'SELECT i.blind_index AS a, w.mobile_blind_index AS b FROM field_worker_login_index i JOIN field_workers w USING (pariwar_id, field_worker_id) WHERE i.field_worker_id = $1',
      [id],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.a).not.toBe(rows[0]!.b);
  });
});
