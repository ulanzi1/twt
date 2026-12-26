// Story 7.12 (DL11; code review round 1, P2) — a trustee's manual confirm obeys "one UTR, one confirmation" too, over real HTTP: refused with a
// clear 409 while another member's confirmation holds the number, accepted once that one is reversed.
// The race underneath: `packages/domain/tests/integration/alert/payment-decision-races.spec.ts`.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { seedMemorialWorld } from '../memorial/_fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { staffClient } from './_staff.js';

describe.skipIf(!hasDatabase)('Story 7.12 — one UTR, one confirmation, for a trustee as well', { timeout: 60_000 }, () => {
  let app: TestApp;
  const webauthn = new FakeWebAuthnProvider();

  beforeAll(async () => {
    app = await createTestApp({ webauthn });
  });
  afterAll(async () => {
    await teardown(app);
  });

  it('409 while another member holds the number, nothing written; 201 once their confirmation is reversed', async () => {
    const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: null });
    const [alertId, holder, member, entryId, confirmedEventId] = Array.from({ length: 5 }, () => randomUUID()) as [string, string, string, string, string];
    const utr = '900000000002';
    const c = await app.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.alert_state_writer = 'on'");
      await c.query(
        `INSERT INTO alerts (alert_id, cycle_id, pariwar_id, pool_count, current_state, state_event_version, created_by_actor)
         SELECT $1, cycle_id, pariwar_id, 1, 'closed', 5, 'trustee-1' FROM pools WHERE pool_id = $2`,
        [alertId, w.poolId],
      );
      const put = (version: number, type: string, payload: unknown, id: string = randomUUID()) =>
        c.query(
          `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, $2, $3, $4::jsonb, $5, $6)`,
          [id, alertId, type, JSON.stringify(payload), version, w.pariwarId],
        );
      await put(1, 'contribution.utr-attested', { poolId: w.poolId, memberId: holder, tr: `tr-${randomUUID()}`, utr });
      await put(2, 'contribution.utr-attested', { poolId: w.poolId, memberId: member, tr: `tr-${randomUUID()}`, utr });
      await put(3, 'contribution.confirmed', { poolId: w.poolId, memberId: holder, alertId, utr }, confirmedEventId);
      await put(4, 'contribution.reconciliation-mismatch', { poolId: w.poolId, memberId: member, alertId, utr, reason: 'entry_already_claimed' });
      await put(5, 'alert.closed', {});
      await c.query(
        `INSERT INTO bank_statement_entries
           (entry_id, pariwar_id, pool_id, statement_event_id, claim_case_id, bank_code, transaction_id_utr, amount, transaction_date, entry_type, parser_version)
         SELECT $1, pariwar_id, pool_id, $2, claim_case_id, 'sbi', $3, 50000, '2026-07-10', 'credit', 'sbi@1' FROM pools WHERE pool_id = $4`,
        [entryId, randomUUID(), utr, w.poolId],
      );
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }

    const act = async (action: 'confirm' | 'reverse', memberId: string, payload: Record<string, unknown>) => {
      const client = await staffClient(app, webauthn, {
        pariwarId: w.pariwarId, role: 'pariwar_admin', actionContext: `reconciliation_review_${action}`, displayName: 'Trustee One',
      });
      const caseKey = encodeURIComponent(`mismatch:${w.poolId}:${memberId}`);
      return client.inject({ method: 'POST', url: `/api/v1/p/${w.pariwarId}/admin/reconciliation-review/cases/${caseKey}/${action}`, payload });
    };
    const confirmations = async (): Promise<string[]> => {
      const { rows } = await app.pool.query<{ m: string }>(
        `SELECT payload ->> 'memberId' AS m FROM events_log WHERE stream_id = $1 AND event_type = 'contribution.confirmed' ORDER BY event_version`,
        [alertId],
      );
      return rows.map((r) => r.m);
    };
    const confirm = { reason_code: 'statement_matched_manually', bank_statement_entry_id: entryId };

    const refused = await act('confirm', member, confirm);
    expect(refused.statusCode, refused.body).toBe(409);
    expect(refused.body).toContain('reconciliation_review.utr_already_confirmed');
    for (const secret of [utr, holder]) expect(refused.body).not.toContain(secret);
    expect(await confirmations()).toEqual([holder]);

    const reversed = await act('reverse', holder, {
      reason_code: 'confirmed_in_error', rationale: 'Wrong member.', reversed_confirmed_event_id: confirmedEventId,
    });
    expect(reversed.statusCode, reversed.body).toBe(201);
    const accepted = await act('confirm', member, confirm);
    expect(accepted.statusCode, accepted.body).toBe(201);
    expect(await confirmations()).toEqual([holder, member]);
  });
});
