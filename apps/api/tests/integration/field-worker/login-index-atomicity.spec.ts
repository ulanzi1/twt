// Story 13.3a (Task 1.4; AC8 — "both or neither") — if the login index row cannot be written, the registration rolls back WHOLE: ⛔ worker
// row, ⛔ event, ⛔ code, ⛔ index row; the `field_worker.registered` intent gets its `_rolled_back` line. Its own file: the `vi.mock` of
// `@twt/domain` (the writer rejects ONCE) is FILE-WIDE. Live DB, own-committing (the harness).

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { fieldWorker } from '@twt/domain';

import { hasDatabase } from '../_setup.js';
import { createHarness, type Harness } from './_registration-harness.js';

vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return { ...actual, fieldWorker: { ...actual.fieldWorker, insertLoginIndex: vi.fn(actual.fieldWorker.insertLoginIndex) } };
});

describe.skipIf(!hasDatabase)('Story 13.3a — the login index and the registration are both-or-neither', { timeout: 60_000 }, () => {
  let h: Harness;

  beforeAll(async () => {
    h = await createHarness();
  });
  afterAll(async () => {
    await h.cleanup();
  });

  it('the index insert fails ⇒ 500, nothing of the registration survives, and the intent has its _rolled_back line; the next one registers', async () => {
    const p = h.freshPariwar();
    await h.listDistrict(p, 'Patna');
    const { client } = await h.actor(p, 'pariwar_admin', 'pariwar', p);
    vi.mocked(fieldWorker.insertLoginIndex).mockRejectedValueOnce(new Error('forced login index failure'));
    const r = await h.register(client, p, { name: 'Atomic Worker', mobile: '9812300002', district: 'Patna' });
    expect(r.statusCode, r.body).toBe(500);
    const n = async (sql: string) => (await h.td.pool.query(sql, [p])).rows;
    expect(await n('SELECT 1 FROM field_workers WHERE pariwar_id = $1')).toHaveLength(0);
    expect(await n("SELECT 1 FROM events_log WHERE pariwar_id = $1 AND event_type LIKE 'field_worker.%'")).toHaveLength(0);
    expect(await n('SELECT 1 FROM field_worker_attribution_codes WHERE pariwar_id = $1')).toHaveLength(0);
    expect(await n('SELECT 1 FROM field_worker_login_index WHERE pariwar_id = $1')).toHaveLength(0);
    const audit = (await n("SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'field_worker.registered%' ORDER BY seq")) as {
      action: string;
    }[];
    expect(audit.map((a) => a.action)).toEqual(['field_worker.registered', 'field_worker.registered_rolled_back']);

    // CONTROL: the real writer (the once-rejection is spent) — the same Pariwar registers and the index row exists.
    const ok = await h.register(client, p, { name: 'Atomic Worker', mobile: '9812300002', district: 'Patna' }, 'second-key-13-3a');
    expect(ok.statusCode, ok.body).toBe(201);
    expect(await n('SELECT 1 FROM field_worker_login_index WHERE pariwar_id = $1')).toHaveLength(1);
  });
});
