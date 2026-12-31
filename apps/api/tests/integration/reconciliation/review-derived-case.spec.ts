// Story 7.12 (AC6) — a payment number no statement line matches, through the EXISTING review routes over real HTTP: it is in the queue, it
// opens with the same reason and date, a trustee rejects it with `no_statement_entry`, and it is gone. What is derived, and when:
// `packages/domain/tests/integration/reconciliation/review-queue-read.spec.ts`.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { seedMemorialWorld } from '../memorial/_fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { staffClient } from './_staff.js';

describe.skipIf(!hasDatabase)('Story 7.12 — a derived no_statement_entry case over HTTP', { timeout: 60_000 }, () => {
  let app: TestApp;
  const webauthn = new FakeWebAuthnProvider();

  beforeAll(async () => {
    app = await createTestApp({ webauthn });
  });
  afterAll(async () => {
    await teardown(app);
  });

  it('queue → detail → reject 201 → gone', async () => {
    const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: null });
    const alertId = randomUUID();
    const memberId = randomUUID();
    const statementEventId = randomUUID();
    const c = await app.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.alert_state_writer = 'on'");
      await c.query(
        `INSERT INTO alerts (alert_id, cycle_id, pariwar_id, pool_count, current_state, state_event_version, created_by_actor)
         SELECT $1, cycle_id, pariwar_id, 1, 'closed', 4, 'trustee-1' FROM pools WHERE pool_id = $2`,
        [alertId, w.poolId],
      );
      // Closed twenty days ago (the checking period is at most seven); the statement came, and was read, after it.
      const put = (stream: string, version: number, type: string, payload: unknown, daysAgo: number, id: string = randomUUID()) =>
        c.query(
          `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
           VALUES ($1, $2, $3, $4::jsonb, $5, $6, now() - make_interval(days => $7))`,
          [id, stream, type, JSON.stringify(payload), version, w.pariwarId, daysAgo],
        );
      await put(alertId, 1, 'contribution.utr-attested', { poolId: w.poolId, memberId, tr: `tr-${randomUUID()}`, utr: '900000000001' }, 21);
      await put(alertId, 2, 'alert.live', {}, 35);
      await put(alertId, 3, 'alert.closed', {}, 20);
      await put(w.poolId, 1, 'reconciliation.statement-uploaded', { poolId: w.poolId, uploadedByRole: 'staff', coversFrom: '2000-01-01', coversTo: '2099-12-31' }, 19, statementEventId);
      await put(w.poolId, 2, 'reconciliation.statement-read', { poolId: w.poolId, statementEventId }, 19);
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }

    const client = await staffClient(app, webauthn, {
      pariwarId: w.pariwarId, role: 'pariwar_admin', actionContext: 'reconciliation_review_reject', displayName: 'Trustee One',
    });
    const base = `/api/v1/p/${w.pariwarId}/admin/reconciliation-review`;
    const caseKey = `mismatch:${w.poolId}:${memberId}`;
    type Row = { case_key: string; case_type: string; mismatch_reason: string | null; raised_at: string };
    const queue = async (): Promise<Row[]> => {
      const res = await client.inject({ method: 'GET', url: `${base}/queue` });
      expect(res.statusCode, res.body).toBe(200);
      return res.json<{ rows: Row[] }>().rows;
    };

    const rows = await queue();
    expect(rows).toEqual([expect.objectContaining({ case_key: caseKey, case_type: 'mismatch', mismatch_reason: 'no_statement_entry' })]);

    const url = `${base}/cases/${encodeURIComponent(caseKey)}`;
    const detail = await client.inject({ method: 'GET', url });
    expect(detail.statusCode, detail.body).toBe(200);
    expect(detail.json()).toMatchObject({
      status: 'open', mismatch_reason: 'no_statement_entry', raised_at: rows[0]!.raised_at, attestation: { utr: '900000000001' },
    });

    const rejected = await client.inject({
      method: 'POST', url: `${url}/reject`, payload: { reason_code: 'no_statement_entry', rationale: 'No line in the statement.' },
    });
    expect(rejected.statusCode, rejected.body).toBe(201);
    expect(await queue()).toEqual([]);
    expect((await client.inject({ method: 'GET', url })).json()).toMatchObject({ status: 'rejected' });
  });
});
