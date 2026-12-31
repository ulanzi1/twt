// Story 7.14 (AC1, AC2, AC4, AC7) — the Bank statements page over real HTTP, for each office: the helpline adds a statement, a reviewer
// sets one aside, and a District Admin does neither. What setting aside DOES to a drive: `apps/jobs/tests/pool-lifecycle-live.test.ts`.

import { randomUUID } from 'node:crypto';

import { StatementDrivesResponse, ReconciliationCaseDetail, type StatementDrive } from '@twt/contracts';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { createTestApp, hasDatabase, teardown, TEST_ORIGIN, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { seedMemorialWorld } from '../memorial/_fixture.js';
import { staffClient } from './_staff.js';

const SET_ASIDE = 'statement_set_aside';

// The stream-busy answer needs the domain write to give up, which no HTTP request can arrange: a flag makes it throw ONCE.
const busy = vi.hoisted(() => ({ once: false }));
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return {
    ...actual,
    reconciliation: {
      ...actual.reconciliation,
      setStatementAside: (...args: Parameters<typeof actual.reconciliation.setStatementAside>) => {
        if (!busy.once) return actual.reconciliation.setStatementAside(...args);
        busy.once = false;
        return Promise.reject(new actual.pool.PoolLifecycleAppendRetryExhaustedError('a-pool', 5));
      },
    },
  };
});

describe.skipIf(!hasDatabase)('Story 7.14 — the Bank statements page', { timeout: 60_000 }, () => {
  let app: TestApp;
  const webauthn = new FakeWebAuthnProvider();

  beforeAll(async () => {
    app = await createTestApp({ webauthn });
  });
  afterAll(async () => {
    await teardown(app);
  });

  type World = Awaited<ReturnType<typeof world>>;
  /** A closed drive with two accounts at one bank, and one statement that failed on two days. */
  async function world() {
    const w = await seedMemorialWorld(app, { poolState: 'closed', legalName: 'Shanti Devi' });
    const alertId = randomUUID();
    const c = await app.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.alert_state_writer = 'on'");
      await c.query(
        `INSERT INTO alerts (alert_id, cycle_id, pariwar_id, pool_count, current_state, state_event_version, created_by_actor)
         SELECT $1, cycle_id, pariwar_id, 1, 'closed', 5, 'trustee-1' FROM pools WHERE pool_id = $2`,
        [alertId, w.poolId],
      );
      for (const rank of [1, 2]) {
        await c.query(
          `INSERT INTO claim_nominee_bank_accounts
             (claim_case_id, pariwar_id, account_rank, account_holder_name_ciphertext, account_number_ciphertext, ifsc_ciphertext, bank_name, branch)
           VALUES ($1, $2, $3, 'PRIVATE-HOLDER', 'PRIVATE-NUMBER', 'PRIVATE-IFSC', 'State Bank of India', $4)`,
          [w.claimCaseId, w.pariwarId, rank, `Branch ${String(rank)}`],
        );
      }
      await c.query('COMMIT');
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
    let version = 0;
    const put = async (streamId: string, type: string, payload: unknown): Promise<string> => {
      const id = randomUUID();
      await app.pool.query(
        `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, $2, $3, $4::jsonb, $5, $6)`,
        [id, streamId, type, JSON.stringify(payload), 50 + (version += 1), w.pariwarId],
      );
      return id;
    };
    await put(alertId, 'alert.live', {});
    await put(alertId, 'alert.closed', {});
    const upload = () =>
      put(w.poolId, 'reconciliation.statement-uploaded', {
        poolId: w.poolId, claimCaseId: w.claimCaseId, bankCode: 'sbi', objectKey: 'PRIVATE-KEY', parsed: true, parserVersion: 'sbi@1', rowsParsed: 4, rowsRejected: 0, uploadedByRole: 'nominee',
      });
    const failOn = (id: string, day: string) =>
      put(w.poolId, 'reconciliation.statement-read-failed', { poolId: w.poolId, statementEventId: id, stage: 'fetch', failedAt: `${day}T06:00:00.000Z` });
    const bad = await upload();
    await failOn(bad, '2026-12-20');
    await failOn(bad, '2026-12-21');
    return { ...w, alertId, put, upload, failOn, bad };
  }

  const staff = (w: World, role: string, actionContext = SET_ASIDE, displayName: string | undefined = 'Asha Reviewer') =>
    staffClient(app, webauthn, { pariwarId: w.pariwarId, role, actionContext, ...(displayName ? { displayName } : {}) });
  type Client = Awaited<ReturnType<typeof staff>>;
  const drivesUrl = (w: World) => `/api/v1/p/${w.pariwarId}/admin/reconciliation/drives`;
  const list = async (client: Client, w: World) => {
    const res = await client.inject({ method: 'GET', url: drivesUrl(w) });
    return { status: res.statusCode, raw: res.body, body: res.statusCode === 200 ? StatementDrivesResponse.parse(res.json()) : null };
  };
  const setAside = (client: Client, w: World, id: string, reason = 'stored_file_missing') =>
    client.inject({ method: 'POST', url: `/api/v1/p/${w.pariwarId}/admin/reconciliation/statements/${id}/set-aside`, payload: { reason_code: reason } });
  const setAsideEvents = async (w: World): Promise<number> => {
    const { rows } = await app.pool.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM events_log WHERE stream_id = $1 AND event_type = 'reconciliation.statement-set-aside'`, [w.poolId],
    );
    return rows[0]!.n;
  };
  const auditOf = (w: World, type: string) => app.auditSink.events.filter((e) => e.type === type && e.pariwarId === w.pariwarId);

  it.each([
    ['helpline_operator', true, false],
    ['finance_officer', false, true],
    ['pariwar_admin', false, true],
  ])('AC1 — %s opens the list; adding: %s, setting aside: %s', async (role, canUpload, canSetAside) => {
    const w = await world();
    const { status, raw, body } = await list(await staff(w, role), w);
    expect(status, raw).toBe(200);
    expect(body).toMatchObject({ truncated: false, can_upload: canUpload, can_set_aside: canSetAside });
    expect(body!.drives).toHaveLength(1);
    expect(body!.drives[0]).toMatchObject({
      pool_id: w.poolId, claim_case_id: w.claimCaseId, deceased_name: 'Shanti Devi', state: 'closed', missing_statement: 'failed',
      family_banks: [{ bank_name: 'State Bank of India', branch: 'Branch 1' }, { bank_name: 'State Bank of India', branch: 'Branch 2' }],
      banks: ['State Bank of India'],
      statements: [{ statement_event_id: w.bad, uploaded_by: 'family', bank_code: 'sbi', rows_read: 4, status: 'failed', set_aside: null }],
    } satisfies Partial<Record<keyof StatementDrive, unknown>>);
    expect(raw).not.toContain('PRIVATE');
    expect(auditOf(w, 'admin_reconciliation.statements_read').map((e) => e.context)).toEqual([{ row_count: 1 }]);
  });

  it('AC1 — a District Admin is refused both, and a name that cannot be decrypted is empty, not an error', async () => {
    const w = await world();
    const district = await staff(w, 'district_admin');
    expect((await list(district, w)).status).toBe(403);
    expect((await setAside(district, w, w.bad)).statusCode).toBe(403);
    await app.pool.query(`UPDATE member_kyc_profiles SET name_ciphertext = 'broken' WHERE member_id = $1`, [w.memberId]);
    expect((await list(await staff(w, 'finance_officer'), w)).body!.drives[0]!.deceased_name).toBeNull();
    expect(await setAsideEvents(w)).toBe(0);
  });

  it('AC4 — a reviewer sets it aside once: recorded with who and why; asked again, it says so', async () => {
    const w = await world();
    const reviewer = await staff(w, 'finance_officer');
    const done = await setAside(reviewer, w, w.bad.toUpperCase(), 'file_unreadable'); // typed in capitals: stored and answered in lower case
    expect(done.statusCode, done.body).toBe(201);
    expect(done.json()).toMatchObject({ statement_event_id: w.bad, pool_id: w.poolId, reason_code: 'file_unreadable', actor_display: 'Asha Reviewer' });
    const again = await setAside(reviewer, w, w.bad);
    expect([again.statusCode, again.json<{ error?: { code?: string } }>().error?.code]).toEqual([409, 'reconciliation.statement_already_set_aside']);
    expect(await setAsideEvents(w)).toBe(1);
    const drive = (await list(reviewer, w)).body!.drives[0]!;
    expect(drive.missing_statement).toBe('after_close'); // it never was the statement from after the close
    expect(drive.statements[0]).toMatchObject({ status: 'set_aside', failures: null, set_aside: { reason_code: 'file_unreadable', by: 'Asha Reviewer' } });
    expect(auditOf(w, 'admin_reconciliation.statement_set_aside').map((e) => e.context)).toEqual([
      { statement_event_id: w.bad, pool_id: w.poolId, reason_code: 'file_unreadable' },
    ]);
    expect(auditOf(w, 'admin_reconciliation.statement_set_aside_rejected').map((e) => (e.context as { reason: string }).reason)).toEqual(['already_set_aside']);
  });

  it('AC4 — the helpline cannot; nor a reviewer without a fresh code, with no display name, or with a reason of their own', async () => {
    const w = await world();
    expect((await setAside(await staff(w, 'helpline_operator'), w, w.bad)).statusCode).toBe(403);
    const stale = await setAside(await staff(w, 'finance_officer', 'claim_file'), w, w.bad);
    expect(stale.statusCode).toBe(403);
    expect(stale.body).toContain('auth.step_up_required');
    const nameless = await staffClient(app, webauthn, { pariwarId: w.pariwarId, role: 'finance_officer', actionContext: SET_ASIDE });
    expect((await setAside(nameless, w, w.bad)).statusCode).toBe(409);
    expect((await setAside(await staff(w, 'finance_officer'), w, w.bad, 'I think it is broken')).statusCode).toBe(400);
    expect(await setAsideEvents(w)).toBe(0);
  });

  it('AC4 — signed out, or signed in as a member: no', async () => {
    const w = await world();
    const url = `/api/v1/p/${w.pariwarId}/admin/reconciliation/statements/${w.bad}/set-aside`;
    const member = signAccessToken(app.app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 60_000);
    for (const authorization of [undefined, `Bearer ${member}`]) {
      const res = await app.app.inject({
        method: 'POST', url, payload: { reason_code: 'stored_file_missing' },
        headers: { origin: TEST_ORIGIN, ...(authorization ? { authorization } : {}) },
      });
      expect([res.statusCode, res.body.includes('auth.session_required')], res.body).toEqual([401, true]);
    }
    expect(await setAsideEvents(w)).toBe(0);
  });

  it('AC9 — saved lines, a settled drive and a busy stream each answer 409 with its own code, and write nothing', async () => {
    const w = await world();
    const reviewer = await staff(w, 'finance_officer');
    const answer = async (id: string) => {
      const res = await setAside(reviewer, w, id);
      return [res.statusCode, res.json<{ error?: { code?: string } }>().error?.code];
    };
    await app.pool.query(
      `INSERT INTO bank_statement_entries
         (entry_id, pariwar_id, pool_id, statement_event_id, claim_case_id, bank_code, transaction_id_utr, amount, transaction_date, entry_type, parser_version)
       VALUES ($1, $2, $3, $4, $5, 'sbi', '1', 1, '2026-12-20', 'credit', 'sbi@1')`,
      [randomUUID(), w.pariwarId, w.poolId, w.bad, w.claimCaseId],
    );
    expect(await answer(w.bad)).toEqual([409, 'reconciliation.statement_rows_saved']);

    const second = await w.upload();
    await w.failOn(second, '2026-12-20');
    await w.failOn(second, '2026-12-21');
    busy.once = true;
    expect(await answer(second)).toEqual([409, 'reconciliation.statement_busy']);
    const c = await app.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'"); // the STATE is the input; the sweep has its own journey test
      await c.query(`UPDATE pools SET current_state = 'settled' WHERE pool_id = $1`, [w.poolId]);
      await c.query('COMMIT');
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
    expect(await answer(second)).toEqual([409, 'reconciliation.statement_drive_settled']);
    expect(await setAsideEvents(w)).toBe(0);
  });

  it('AC4 — a file that failed on one day only, one that was read, and ids that are not a statement of this Pariwar', async () => {
    const w = await world();
    const reviewer = await staff(w, 'pariwar_admin');
    const once = await w.upload();
    await w.failOn(once, '2026-12-20');
    const read = await w.upload();
    await w.put(w.poolId, 'reconciliation.statement-read', { poolId: w.poolId, statementEventId: read, readAt: '2026-12-22T00:00:00.000Z' });
    for (const [id, code] of [[once, 'not_failed'], [read, 'already_read']] as const) {
      const res = await setAside(reviewer, w, id);
      expect([res.statusCode, res.body.includes(`reconciliation.statement_${code}`)], res.body).toEqual([409, true]);
    }
    const other = await world();
    const bodies = await Promise.all([randomUUID(), other.bad].map((id) => setAside(reviewer, w, id)));
    for (const res of bodies) expect([res.statusCode, res.body.includes('reconciliation.statement_not_found')]).toEqual([404, true]);
    expect(await setAsideEvents(w) + (await setAsideEvents(other))).toBe(0);
  });

  it('AC2 — the helpline adds a statement to the drive the list names, over the existing route; the list then shows it as staff’s', async () => {
    const w = await world();
    const helpline = await staff(w, 'helpline_operator', 'claim_file');
    const file = 'Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance\n25/12/2026,25/12/2026,UPI/CR/830000000001/X/x@oksbi/C,830000000001,,500.00,1500.00\n';
    const boundary = 'b714';
    const target = (await list(helpline, w)).body!.drives[0]!;
    const res = await helpline.inject({
      method: 'POST',
      url: `/api/v1/p/${w.pariwarId}/reconciliation/statements?claim_case_id=${target.claim_case_id}&account_rank=2`,
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: `--${boundary}\r\ncontent-disposition: form-data; name="file"; filename="s.csv"\r\ncontent-type: text/csv\r\n\r\n${file}\r\n--${boundary}--\r\n`,
    });
    expect(res.statusCode, res.body).toBe(200);
    expect(res.json()).toMatchObject({ outcome: 'parsed', summary: { rows_parsed: 1 } });
    expect((await list(helpline, w)).body!.drives[0]!.statements[0]).toMatchObject({
      uploaded_by: 'staff', rows_read: 1, status: 'waiting', failures: null, account_label: 'State Bank of India, Branch 2',
    });
  });

  it('AC7 — a file that has failed and is not yet set aside is counted for the trustee', async () => {
    const w = await world();
    const member = randomUUID();
    await w.put(w.alertId, 'contribution.reconciliation-mismatch', { poolId: w.poolId, memberId: member, alertId: w.alertId, reason: 'wrong_pool' });
    const res = await (await staff(w, 'finance_officer')).inject({
      method: 'GET', url: `/api/v1/p/${w.pariwarId}/admin/reconciliation-review/cases/${encodeURIComponent(`mismatch:${w.poolId}:${member}`)}`,
    });
    expect(res.statusCode, res.body).toBe(200);
    expect(ReconciliationCaseDetail.parse(res.json()).unchecked_statements).toEqual({ set_aside: 0, empty: 0, awaiting_transcription: 0, not_yet_read: 1 });
  });

  it('AC7 — a member’s case carries the drive’s facts for the trustee', async () => {
    const w = await world();
    const member = randomUUID();
    await w.put(w.alertId, 'contribution.reconciliation-mismatch', { poolId: w.poolId, memberId: member, alertId: w.alertId, reason: 'wrong_pool' });
    const reviewer = await staff(w, 'finance_officer');
    expect((await setAside(reviewer, w, w.bad)).statusCode).toBe(201);
    const res = await reviewer.inject({
      method: 'GET', url: `/api/v1/p/${w.pariwarId}/admin/reconciliation-review/cases/${encodeURIComponent(`mismatch:${w.poolId}:${member}`)}`,
    });
    expect(res.statusCode, res.body).toBe(200);
    expect(ReconciliationCaseDetail.parse(res.json())).toMatchObject({
      unchecked_statements: { set_aside: 1, empty: 0, awaiting_transcription: 0, not_yet_read: 0 },
      family_banks: [{ bank_name: 'State Bank of India', branch: 'Branch 1' }, { bank_name: 'State Bank of India', branch: 'Branch 2' }],
      // Story 7.18 (AC6): the stored numbers cannot be decrypted here, so the branch tells the two apart. ⛔ Never a 500.
      statement_accounts: [
        { account_rank: 1, label: 'State Bank of India, Branch 1', state: 'after_close' },
        { account_rank: 2, label: 'State Bank of India, Branch 2', state: 'after_close' },
      ],
    });
  });
});
