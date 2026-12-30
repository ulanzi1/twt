// Story 7.12 (DL11; code review round 1, P2; W1 and F1 of the `-652` dated line) — a trustee's decision over real HTTP:
//   · one deposit confirms one member: a clear 409 while another member's confirmation holds it, accepted once that one is reversed;
//   · what counts is the bank LINE the trustee picks, ⛔ the number the member typed;
//   · only a case that is really there can be decided, and that is asked again when the decision is written.
// The race underneath: `packages/domain/tests/integration/alert/payment-decision-races.spec.ts`.

import { randomUUID } from 'node:crypto';

import { ids, reconciliation } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { seedMemorialWorld } from '../memorial/_fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { staffClient } from './_staff.js';

describe.skipIf(!hasDatabase)('Story 7.12 — what a trustee may decide', { timeout: 60_000 }, () => {
  let app: TestApp;
  const webauthn = new FakeWebAuthnProvider();

  beforeAll(async () => {
    app = await createTestApp({ webauthn });
  });
  afterAll(async () => {
    await teardown(app);
  });

  type World = Awaited<ReturnType<typeof world>>;
  /** A closed drive. `holder` is confirmed on `utr` / `held`; `member` typed the same number and is flagged. */
  async function world() {
    const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: null });
    const [alertId, holder, member, confirmedEventId] = Array.from({ length: 4 }, () => randomUUID()) as [string, string, string, string];
    const line = { held: randomUUID(), again: randomUUID(), own: randomUUID(), blank: randomUUID(), neft: randomUUID() };
    const utr = '900000000002';
    const own = '900000000003';
    const neft = 'SBIN526010123456';
    let version = 0;
    const put = (c: { query: typeof app.pool.query }, type: string, payload: unknown, id: string = randomUUID()) =>
      c.query(
        `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, $2, $3, $4::jsonb, $5, $6)`,
        [id, alertId, type, JSON.stringify(payload), (version += 1), w.pariwarId],
      );
    const c = await app.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.alert_state_writer = 'on'");
      await c.query(
        `INSERT INTO alerts (alert_id, cycle_id, pariwar_id, pool_count, current_state, state_event_version, created_by_actor)
         SELECT $1, cycle_id, pariwar_id, 1, 'closed', 5, 'trustee-1' FROM pools WHERE pool_id = $2`,
        [alertId, w.poolId],
      );
      const who = (memberId: string) => ({ poolId: w.poolId, memberId, alertId, utr });
      await put(c, 'contribution.utr-attested', { ...who(holder), tr: `tr-${randomUUID()}` });
      await put(c, 'contribution.utr-attested', { ...who(member), tr: `tr-${randomUUID()}` });
      await put(c, 'contribution.confirmed', { ...who(holder), matchProvenance: { bankStatementEntryId: line.held } }, confirmedEventId);
      await put(c, 'contribution.reconciliation-mismatch', { ...who(member), reason: 'entry_already_claimed' });
      await put(c, 'alert.closed', {});
      // `again` is the held deposit in a later, overlapping statement: a new id, the same money. `own` is the member's real deposit.
      for (const [entryId, number] of [[line.held, utr], [line.again, utr], [line.own, own], [line.blank, null], [line.neft, neft]]) {
        await c.query(
          `INSERT INTO bank_statement_entries
             (entry_id, pariwar_id, pool_id, statement_event_id, claim_case_id, bank_code, transaction_id_utr, amount, transaction_date, entry_type, parser_version, created_at)
           SELECT $1, pariwar_id, pool_id, $2, claim_case_id, 'sbi', $3, 50000, '2026-07-10', 'credit', 'sbi@1', now() + $5::interval FROM pools WHERE pool_id = $4`,
          [entryId, randomUUID(), number, w.poolId, entryId === line.again ? '1 day' : '0'],
        );
      }
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }
    return { ...w, alertId, holder, member, confirmedEventId, line, utr, own, neft };
  }

  async function trustee(w: World, action: 'confirm' | 'reject' | 'recover' | 'reverse') {
    const client = await staffClient(app, webauthn, {
      pariwarId: w.pariwarId, role: 'pariwar_admin', actionContext: `reconciliation_review_${action}`, displayName: 'Trustee One',
    });
    return (memberId: string, payload: Record<string, unknown>) =>
      client.inject({
        method: 'POST', payload,
        url: `/api/v1/p/${w.pariwarId}/admin/reconciliation-review/cases/${encodeURIComponent(`mismatch:${w.poolId}:${memberId}`)}/${action}`,
      });
  }
  async function decisions(w: World): Promise<{ type: string; member: string; utr: string | null }[]> {
    const { rows } = await app.pool.query<{ type: string; member: string; utr: string | null }>(
      `SELECT event_type AS type, payload ->> 'memberId' AS member, payload ->> 'utr' AS utr FROM events_log
        WHERE stream_id = $1 AND event_type IN ('contribution.confirmed', 'reconciliation.contribution-rejected') ORDER BY event_version`,
      [w.alertId],
    );
    return rows;
  }
  const pick = (entryId: string) => ({ reason_code: 'statement_matched_manually', bank_statement_entry_id: entryId });
  const REJECT = { reason_code: 'no_statement_entry', rationale: 'No line in the statement.' };

  it('one deposit: 409 on the held line, and its copy in a later statement is not offered (Story 7.16); nothing written; 201 once the holder is reversed', async () => {
    const w = await world();
    const confirm = await trustee(w, 'confirm');
    const refused = await confirm(w.member, pick(w.line.held));
    expect(refused.statusCode, refused.body).toBe(409);
    expect(refused.body).toContain('reconciliation_review.payment_already_confirmed');
    for (const secret of [w.utr, w.holder]) expect(refused.body).not.toContain(secret);
    const copy = await confirm(w.member, pick(w.line.again));
    expect([copy.statusCode, copy.body.includes('reconciliation_review.invalid_bank_entry')], copy.body).toEqual([400, true]);
    expect((await decisions(w)).map((d) => d.member)).toEqual([w.holder]);

    const reversed = await (await trustee(w, 'reverse'))(w.holder, {
      reason_code: 'confirmed_in_error', rationale: 'Wrong member.', reversed_confirmed_event_id: w.confirmedEventId,
    });
    expect(reversed.statusCode, reversed.body).toBe(201);
    const accepted = await (await trustee(w, 'confirm'))(w.member, pick(w.line.held));
    expect(accepted.statusCode, accepted.body).toBe(201);
    expect((await decisions(w)).map((d) => d.member)).toEqual([w.holder, w.member]);
  });

  it('F1 — a member who typed someone else’s number but made their OWN deposit is confirmed on it, and that line’s number is recorded', async () => {
    const w = await world();
    const res = await (await trustee(w, 'confirm'))(w.member, pick(w.line.own));
    expect(res.statusCode, res.body).toBe(201);
    expect((await decisions(w)).at(-1)).toEqual({ type: 'contribution.confirmed', member: w.member, utr: w.own });
  });

  it('Story 7.24 (AC8) — a line with a 16-character number: the LINE’s number is recorded, ⛔ as the member’s own typing, so nobody else can be confirmed on that deposit', async () => {
    const w = await world();
    const res = await (await trustee(w, 'confirm'))(w.member, pick(w.line.neft));
    expect(res.statusCode, res.body).toBe(201);
    const { rows } = await app.pool.query<{ utr: string; from_member: string | null }>(
      `SELECT payload ->> 'utr' AS utr, payload -> 'matchProvenance' ->> 'utrFromMember' AS from_member FROM events_log
        WHERE stream_id = $1 AND event_type = 'contribution.confirmed' AND payload ->> 'memberId' = $2`,
      [w.alertId, w.member],
    );
    expect(rows).toEqual([{ utr: w.neft, from_member: null }]);

    const reversed = await (await trustee(w, 'reverse'))(w.holder, {
      reason_code: 'confirmed_in_error', rationale: 'Wrong member.', reversed_confirmed_event_id: w.confirmedEventId,
    });
    expect(reversed.statusCode, reversed.body).toBe(201);
    const second = await (await trustee(w, 'confirm'))(w.holder, pick(w.line.neft));
    expect(second.statusCode, second.body).toBe(409);
    expect(second.body).toContain('reconciliation_review.payment_already_confirmed');
  });

  it('review round 2 — a line with NO number: confirmed, though the member typed a number that backs someone else', async () => {
    const w = await world();
    const res = await (await trustee(w, 'confirm'))(w.member, pick(w.line.blank));
    expect(res.statusCode, res.body).toBe(201);
    const { rows } = await app.pool.query<{ from_member: string | null }>(
      `SELECT payload -> 'matchProvenance' ->> 'utrFromMember' AS from_member FROM events_log
        WHERE stream_id = $1 AND event_type = 'contribution.confirmed' AND payload ->> 'memberId' = $2`,
      [w.alertId, w.member],
    );
    expect(rows).toEqual([{ from_member: 'true' }]);
  });

  it('review round 2 — a payment reversed on a drive already Verified can still be decided, over the real route', async () => {
    const w = await world();
    const c = await app.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.pool_state_writer = 'on'");
      await c.query("UPDATE pools SET current_state = 'settled' WHERE pool_id = $1", [w.poolId]);
      await c.query("SET LOCAL app.alert_state_writer = 'on'");
      await c.query("UPDATE alerts SET current_state = 'settled' WHERE alert_id = $1", [w.alertId]);
      await c.query('COMMIT');
    } finally {
      c.release();
    }
    const reversed = await (await trustee(w, 'reverse'))(w.holder, {
      reason_code: 'confirmed_in_error', rationale: 'Wrong member.', reversed_confirmed_event_id: w.confirmedEventId,
    });
    expect(reversed.statusCode, reversed.body).toBe(201);
    const rejected = await (await trustee(w, 'reject'))(w.holder, REJECT);
    expect(rejected.statusCode, rejected.body).toBe(201);
    expect((await decisions(w)).at(-1)).toMatchObject({ type: 'reconciliation.contribution-rejected', member: w.holder });
  });

  it('W1 — a member with no case in the drive cannot be confirmed, rejected or recovered: 409, nothing written', async () => {
    const w = await world();
    const stranger = randomUUID();
    for (const [action, payload] of [
      ['confirm', pick(w.line.own)], ['reject', REJECT], ['recover', { reason_code: 'member_contacted' }],
    ] as const) {
      const res = await (await trustee(w, action))(stranger, payload);
      expect(res.statusCode, `${action}: ${res.body}`).toBe(409);
      expect(res.body).toContain('reconciliation_review.no_open_case');
    }
    expect((await decisions(w)).map((d) => d.member)).toEqual([w.holder]);
  });

  /** Run `first` in an open transaction, start `second` over HTTP, SEE it wait, commit, and return its answer. */
  async function overtaken(
    w: World,
    first: (client: Parameters<typeof reconciliation.appendConfirmedContribution>[0]) => Promise<unknown>,
    second: () => ReturnType<Awaited<ReturnType<typeof trustee>>>,
  ) {
    const other = await app.pool.connect();
    try {
      await other.query('BEGIN');
      await other.query('SELECT set_config($1, $2, true)', ['app.pariwar_id', w.pariwarId]);
      await first(other);
      const { rows: me } = await other.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
      const waiting = second();
      const deadline = Date.now() + 10_000;
      for (;;) {
        const { rows } = await app.pool.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [me[0]!.pid]);
        if (rows.length > 0) break;
        if (Date.now() > deadline) throw new Error('the second decision never waited');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      await other.query('COMMIT');
      return await waiting;
    } finally {
      await other.query('ROLLBACK').catch(() => undefined);
      other.release();
    }
  }
  const scopeOf = (w: World) => ({ pariwarId: ids.pariwarId(w.pariwarId), alertId: ids.alertId(w.alertId) });

  it('W1 — asked again when it is written: a rejection that waited behind a confirmation of the same case is refused', async () => {
    const w = await world();
    const reject = await trustee(w, 'reject');
    const res = await overtaken(
      w,
      (c) =>
        reconciliation.appendConfirmedContribution(c, {
          ...scopeOf(w),
          payload: {
            poolId: w.poolId, memberId: w.member, alertId: w.alertId, utr: w.own, confirmedAt: '2026-08-01T00:00:00.000Z',
            matchProvenance: {
              bankStatementEntryId: w.line.own, idempotencyKey: 'k', matcherRun: 'r',
              senderVpaCheck: { available: false, reason: 'member_vpa_not_collected' },
            },
          },
        }),
      () => reject(w.member, REJECT),
    );
    expect(res.statusCode, res.body).toBe(409);
    expect(res.body).toContain('reconciliation_review.already_resolved');
    expect((await decisions(w)).map((d) => d.type)).toEqual(['contribution.confirmed', 'contribution.confirmed']);
  });

  it('review round 2 — and a CONFIRM that waited behind another confirm of the same case is refused: one confirmation', async () => {
    const w = await world();
    const confirm = await trustee(w, 'confirm');
    const res = await overtaken(
      w,
      (c) =>
        reconciliation.appendConfirmedContribution(c, {
          ...scopeOf(w),
          payload: {
            poolId: w.poolId, memberId: w.member, alertId: w.alertId, utr: w.own, confirmedAt: '2026-08-01T00:00:00.000Z',
            matchProvenance: {
              bankStatementEntryId: w.line.own, idempotencyKey: 'k', matcherRun: 'r',
              senderVpaCheck: { available: false, reason: 'member_vpa_not_collected' },
            },
          },
        }),
      () => confirm(w.member, pick(w.line.own)),
    );
    expect(res.statusCode, res.body).toBe(409);
    expect(res.body).toContain('reconciliation_review.already_resolved');
    expect((await decisions(w)).map((d) => d.member)).toEqual([w.holder, w.member]);
  });

  it('W1 — and a reversal that waited behind another reversal of the same confirmation is refused: it is walked back once', async () => {
    const w = await world();
    const reverse = await trustee(w, 'reverse');
    const res = await overtaken(
      w,
      (c) =>
        reconciliation.appendConfirmationReversed(c, {
          ...scopeOf(w), actorId: randomUUID(),
          payload: {
            poolId: w.poolId, memberId: w.holder, alertId: w.alertId, reversedConfirmedEventId: w.confirmedEventId,
            reasonCode: 'confirmed_in_error', attestedByActorIds: ['t'], reversedAt: '2026-08-01T00:00:00.000Z',
          },
        }),
      () => reverse(w.holder, { reason_code: 'duplicate', rationale: 'Twice.', reversed_confirmed_event_id: w.confirmedEventId }),
    );
    expect(res.statusCode, res.body).toBe(409);
    expect(res.body).toContain('reconciliation_review.not_reversible');
  });
});
