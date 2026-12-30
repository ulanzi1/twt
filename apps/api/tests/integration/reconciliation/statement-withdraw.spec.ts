// Story 7.16 (AC2, AC3, AC7) — withdrawing a bank statement over real HTTP: who may, with what, and what each refusal says. What it does to a drive and to its
// members: `statement-withdraw-end-to-end.spec.ts`. The races underneath: `packages/domain/tests/integration/reconciliation/statement-withdraw.spec.ts`.

import { randomUUID } from 'node:crypto';

import { StatementDrivesResponse, StatementWithdrawResponse } from '@twt/contracts';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { createTestApp, hasDatabase, teardown, TEST_ORIGIN, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { createJourney, logCollector, type Drive, type Journey } from './_journey.js';
import { officeWorker, said } from './_office.js';

// The stream-busy answer needs the domain write to give up, which no HTTP request can arrange: a flag makes it throw ONCE.
const busy = vi.hoisted(() => ({ once: false }));
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return {
    ...actual,
    reconciliation: {
      ...actual.reconciliation,
      withdrawStatement: (...args: Parameters<typeof actual.reconciliation.withdrawStatement>) => {
        if (!busy.once) return actual.reconciliation.withdrawStatement(...args);
        busy.once = false;
        return Promise.reject(new actual.pool.PoolLifecycleAppendRetryExhaustedError('a-pool', 5));
      },
    },
  };
});

describe.skipIf(!hasDatabase)('Story 7.16 — withdrawing a statement over HTTP', { timeout: 60_000 }, () => {
  let app: TestApp;
  let j: Journey;
  let d: Drive;
  const webauthn = new FakeWebAuthnProvider();
  const { logs, logStream } = logCollector();
  const matcherTold: unknown[] = [];

  beforeAll(async () => {
    app = await createTestApp({ webauthn, logStream });
    j = createJourney(app, logs);
    Object.assign(app.deps, { reconciliationMatchQueue: { enqueueMatch: async (input: unknown) => void matcherTold.push(input), close: async () => undefined } });
    d = await j.openDrive();
    await j.enterNumber(d, 0, '914000000001');
  });
  afterAll(async () => {
    await teardown(app);
  });

  async function add(...utrs: readonly string[]): Promise<string> {
    expect(await j.family(d, j.excel(await j.payments(utrs.map((u) => [0, `UPI/CR/${u}/A PAYER/SBIN/p@oksbi/Sahyog`, 500] as const))))).toEqual({ status: 200, said: 'parsed' });
    const rows = await j.rowsOf<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded' ORDER BY event_version DESC LIMIT 1`, d.poolId);
    return rows[0]!.id;
  }
  const office = (role: string, name: string | undefined = 'Bina Officer') => officeWorker(app, webauthn, d.pariwarId, role, name);
  const audits = (id: string) =>
    app.auditSink.events
      .filter((e) => e.type.startsWith('admin_reconciliation.statement_withdraw') && (e.context as { statement_event_id?: string }).statement_event_id === id)
      .map((e) => [e.type.replace('admin_reconciliation.', ''), (e.context as { reason?: string }).reason ?? null]);
  const written = async (id: string) => (await j.eventsOf(d.poolId, 'reconciliation.statement-withdrawn')).filter((p) => p['statementEventId'] === id);

  it.each([['finance_officer'], ['pariwar_admin']])('%s withdraws it once, with a fresh code; the matcher is told; asked again, it says so; the page says who and why', async (role) => {
    const id = await add('914000000009');
    const who = await office(role);
    expect(StatementDrivesResponse.parse((await who.drives()).json())).toMatchObject({ can_withdraw: true });
    const told = matcherTold.length;
    const done = await who.withdraw(id.toUpperCase(), 'other_drive'); // typed in capitals: stored and answered in lower case
    expect(done.statusCode, done.body).toBe(201);
    expect(StatementWithdrawResponse.parse(done.json())).toMatchObject({ statement_event_id: id, pool_id: d.poolId, reason_code: 'other_drive', actor_display: 'Bina Officer' });
    await vi.waitFor(() => expect(matcherTold.length).toBe(told + 1)); // after the answer
    expect(matcherTold.at(-1)).toMatchObject({ cycleId: d.cycleId, pariwarId: d.pariwarId });
    expect(said(await who.withdraw(id, 'not_family_account'))).toBe('409 statement_already_withdrawn');
    expect(matcherTold.length).toBe(told + 1);
    expect(await written(id)).toEqual([{ poolId: d.poolId, statementEventId: id, reasonCode: 'other_drive', withdrawnAt: expect.any(String) as string }]);
    const page = StatementDrivesResponse.parse((await who.drives()).json()).drives[0]!.statements.find((s) => s.statement_event_id === id);
    expect(page).toMatchObject({ status: 'withdrawn', withdrawn: { reason_code: 'other_drive', by: 'Bina Officer' } });
    expect(audits(id)).toEqual([['statement_withdrawn', null], ['statement_withdraw_rejected', 'already_withdrawn']]);
  });

  it('nobody else: not the helpline, nor a District Admin; not without a fresh code; not without a display name; not with a reason of one’s own; not signed out or as a member', async () => {
    const id = await add('914000000019');
    const url = `/api/v1/p/${d.pariwarId}/admin/reconciliation/statements/${id}`;
    for (const role of ['helpline_operator', 'district_admin']) {
      const who = await office(role);
      await who.confirm('statement_withdraw');
      expect([(await who.withdraw(id)).statusCode, (await who.withdrawal(id)).statusCode], role).toEqual([403, 403]);
      if (role === 'helpline_operator') expect(StatementDrivesResponse.parse((await who.drives()).json())).toMatchObject({ can_withdraw: false, can_upload: true });
    }
    const bina = await office('finance_officer');
    const stale = await bina.client.inject({ method: 'POST', url: `${url}/withdraw`, payload: { reason_code: 'other_drive' } }); // the code was for another act
    expect([stale.statusCode, stale.body.includes('auth.step_up_required')]).toEqual([403, true]);
    expect((await bina.withdrawal(id)).statusCode).toBe(200); // the count needs none
    for (const payload of ['I think it is wrong', 'file_unreadable']) expect((await bina.withdraw(id, payload)).statusCode).toBe(400);
    const nameless = await officeWorker(app, webauthn, d.pariwarId, 'finance_officer', undefined);
    expect(said(await nameless.withdraw(id))).toBe('409 admin.display_name_missing');
    const member = signAccessToken(app.app, { memberId: d.memberId, pariwarId: d.pariwarId, deviceId: 'test-device' }, 60_000);
    for (const authorization of [undefined, `Bearer ${member}`]) {
      for (const [method, path] of [['POST', 'withdraw'], ['GET', 'withdrawal']] as const) {
        const res = await app.app.inject({
          method, url: `${url}/${path}`, headers: { origin: TEST_ORIGIN, ...(authorization ? { authorization } : {}) }, ...(method === 'POST' ? { payload: { reason_code: 'other_drive' } } : {}),
        });
        expect(res.statusCode).toBe(401);
      }
    }
    expect(await written(id)).toEqual([]);
  });

  it('each refusal has a code of its own and is audited; unknown, another Pariwar’s and no statement at all are ONE answer', async () => {
    const id = await add('914000000029');
    const bina = await office('finance_officer');
    expect(said(await bina.withdraw(id, 'list_line_wrong'))).toBe('409 statement_not_from_list');
    busy.once = true;
    expect(said(await bina.withdraw(id))).toBe('409 statement_busy');
    expect(audits(id)).toEqual([['statement_withdraw_rejected', 'not_from_list'], ['statement_withdraw_rejected', 'stream_busy']]);
    const stranger = await j.openDrive();
    expect(await j.family(stranger, j.excel(await j.payments([[0, 'INTEREST CREDIT', 12.25]])))).toEqual({ status: 200, said: 'parsed' });
    const [theirs] = await j.rowsOf<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-uploaded'`, stranger.poolId);
    const [noUpload] = await j.rowsOf<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type <> 'reconciliation.statement-uploaded' LIMIT 1`, d.poolId);
    const answers = new Set<string>();
    for (const other of [randomUUID(), theirs!.id, noUpload!.id]) {
      for (const res of [await bina.withdraw(other), await bina.withdrawal(other)]) {
        const { error } = res.json<{ error: { code: string; message: string } }>();
        answers.add(`${String(res.statusCode)} ${error.code} ${error.message}`);
      }
      expect(audits(other)).toEqual([['statement_withdraw_rejected', 'not_found']]);
    }
    expect([...answers]).toEqual(['404 reconciliation.statement_not_found No such statement']);
    expect(await written(id)).toEqual([]);
  });

  it('⭐ AC7 — a page opened before the withdrawal and used after it: 409 with its own words, not "does not belong to this case"; AC3 — the count is a number, audited', async () => {
    const [mine, other] = ['914000000031', '914000000032'];
    await j.enterNumber(d, 1, other);
    const id = await add(mine);
    await add('914000000033');
    await j.match(d);
    // Member 1's number is in no statement; a wrong amount elsewhere would do as well. The trustee sees the drive's deposits.
    await app.pool.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id)
       SELECT $1, 'contribution.reconciliation-mismatch', $2::jsonb, max(event_version) + 1, $3 FROM events_log WHERE stream_id = $1`,
      [d.alertId, JSON.stringify({ poolId: d.poolId, memberId: d.contributors[1], alertId: d.alertId, utr: other, reason: 'entry_already_claimed', bankStatementEntryId: null }), d.pariwarId],
    );
    const bina = await office('finance_officer');
    const caseKey = `mismatch:${d.poolId}:${d.contributors[1]!}`;
    const lines = (await bina.caseOf(caseKey)).json<{ bank_entries: { entry_id: string; description: string }[] }>().bank_entries;
    const seen = lines.find((e) => e.description === mine)!.entry_id;
    const counted = await bina.withdrawal(id);
    expect(counted.json()).toEqual({ confirmed_payments: 0 });
    expect(app.auditSink.events.filter((e) => e.type === 'admin_reconciliation.statement_withdrawal_read').at(-1)?.context).toEqual({ statement_event_id: id, pool_id: d.poolId, confirmed_payments: 0 });
    expect(said(await bina.withdraw(id))).toBe('201');
    for (const entryId of [seen, seen.toUpperCase()]) {
      const late = await bina.confirmOn(caseKey, entryId);
      expect(late.statusCode, late.body).toBe(409);
      expect(late.json()).toMatchObject({ error: { code: 'reconciliation_review.statement_withdrawn', message: 'That deposit is in a statement that has been withdrawn. Reload and choose again.' } });
    }
    const unknown = await bina.confirmOn(caseKey, randomUUID());
    expect([unknown.statusCode, unknown.body.includes('invalid_bank_entry')]).toEqual([400, true]);
    expect(await j.confirmed(d)).toEqual([]);
  });
});
