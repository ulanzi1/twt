// ⭐ A family at a bank nobody wrote a parser for — END TO END. Story 7.19 (AC15). Live DB (:5433).
//
//   the spawn saga → the drive opens → members enter their payment numbers → it closes → over real HTTP the family sends a photo (refused), then
//   its LOCKED Excel file, and gives the password once → a second locked file is not asked about → the real matcher, in a process of its own,
//   confirms the payments → the settle sweep makes the drive Verified → the password is gone, and the file can no longer be opened.
//
// ⛔ No seeded drive state and no hand-inserted upload. The members' numbers go in through the domain's own write (Story 8.5's route is a
// device flow of its own). Own-committing, a fresh Pariwar per test; membership, never global counts.

import { randomUUID } from 'node:crypto';

import { csvFile, csvRows, dMonY, lockExcel, pdf, pdfFile, WRAPS_ABOVE, WRAPS_BELOW } from '@twt/bank-parsers/tests/support/files.js';
import { alert as alertDomain, ids, reconciliation, withPariwarScope } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { memberInject } from '../memorial/_fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { BANK, createJourney, logCollector, type Drive, type Journey } from './_journey.js';
import { staffClient } from './_staff.js';

describe.skipIf(!hasDatabase)('a statement from any bank — END TO END (Story 7.19)', { timeout: 60_000 }, () => {
  let app: TestApp;
  let j: Journey;
  let store: Journey['store'];
  const webauthn = new FakeWebAuthnProvider();
  /** Every log line of both processes. */
  const { logs, logStream } = logCollector();
  /** Every password of this suite: searched for at the end. */
  const passwords: string[] = [];
  const newPassword = (): string => {
    const password = `RAME ${randomUUID().slice(0, 8)}`;
    passwords.push(password);
    return password;
  };

  beforeAll(async () => {
    app = await createTestApp({ webauthn, logStream });
    j = createJourney(app, logs);
    ({ store } = j);
  });
  afterAll(async () => {
    await teardown(app);
  });

  it('⭐ a locked Excel file from any bank → the password once → confirmed → Verified → the password is gone', async () => {
    const d = await j.openDrive();
    await j.enterNumber(d, 0, '612345678901');
    await j.enterNumber(d, 1, '612345678902');
    await j.close(d);
    expect(await j.state(d)).toBe('closed/closed');

    // Signed in and stepped up, the family is told what kind of file is needed; nothing is kept of the photo.
    const before = store.size;
    expect(await j.family(d, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toEqual({ status: 422, said: 'reconciliation.not_a_statement_file' });

    const password = newPassword();
    const first = await j.payments([
      [5, 'ATM WDL PATNA', -200],
      [0, 'UPI/CR/612345678901/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog', 500],
      [0, 'UPI/CR/612345678902/SITA DEVI/PUNB/sita@okaxis/Sahyog fee', 500], // DL10: her own word does not make it a charge
    ]);
    const locked = lockExcel(j.excel(first), password);
    expect(await j.family(d, locked)).toEqual({ status: 422, said: 'reconciliation.password_needed' });
    expect(await j.family(d, locked, `${password}x`)).toEqual({ status: 422, said: 'reconciliation.password_wrong' });
    expect([store.size, await j.uploads(d), await j.keptPasswords(d)]).toEqual([before, [], 0]);
    expect(await j.family(d, locked, password)).toEqual({ status: 200, said: 'parsed' });
    expect(await j.keptPasswords(d)).toBe(1);

    // The next file has the same password: nobody is asked again, and it is not kept twice.
    const second = lockExcel(j.excel(await j.payments([[0, 'INTEREST CREDIT', 12.25]])), password);
    expect(await j.family(d, second)).toEqual({ status: 200, said: 'parsed' });
    expect(await j.keptPasswords(d)).toBe(1);
    expect((await j.uploads(d)).map((p) => [p['bankCode'], p['parsed']])).toEqual([[BANK, true], [BANK, true]]);

    expect(await j.match(d)).toMatchObject({ ran: true, confirmed: 2, statementsRead: 2 });
    expect(await j.confirmed(d)).toEqual([...d.contributors].sort());

    expect([await j.settle(d, 'before'), await j.keptPasswords(d)]).toEqual(['closed/closed', 1]);
    expect([await j.settle(d, 'at'), await j.keptPasswords(d)]).toEqual(['settled/settled', 0]);

    // The file is still stored, and the server holds nothing to open it with.
    expect(store.has((await j.uploads(d))[0]!['objectKey'] as string)).toBe(true);
    const passwordsLeft = await withPariwarScope(app.pool, d.pariwarId, (db) =>
      reconciliation.readStatementPasswords(db, app.deps.encryption, { pariwarId: ids.pariwarId(d.pariwarId), poolId: ids.poolId(d.poolId) }),
    );
    expect(passwordsLeft).toEqual([]);
    expect(await j.family(d, second, password)).toEqual({ status: 404, said: 'reconciliation.no_active_pool' });
  });

  it('⭐ Story 7.24 (AC8) — a family with no UPI ID: two members enter their bank’s numbers as they have them, the bank’s file prints them its own way → confirmed → Verified', async () => {
    const d = await j.openDrive();
    const as = (who: number) => ({ token: signAccessToken(app.app, { memberId: d.contributors[who]!, pariwarId: d.pariwarId, deviceId: 'test-device' }, 600_000) });
    const typed = ['  sbin526010123456 ', '0000612345678921'];
    for (const [who, utr] of typed.entries()) {
      // The screen's own two calls: the answer without a UPI ID carries what the number box needs.
      const intent = await memberInject(app, 'POST', '/api/v1/member/contribution/intent', { payload: { account: 1 }, ...as(who) });
      expect(intent.body).toMatchObject({ available: false, reason: 'vpa_not_collected', amountInr: 500, myContribution: 'none' });
      const sent = await memberInject(app, 'POST', '/api/v1/member/contribution/attest', { payload: { tr: intent.body['tr'], utr }, ...as(who) });
      expect([sent.status, sent.body['myContribution']]).toEqual([200, 'attested']);
    }
    expect((await j.eventsOf(d.alertId, 'contribution.utr-attested')).map((p) => p['utr'])).toEqual(['SBIN526010123456', '612345678921']);
    await j.close(d);

    // A CSV: the matcher reads the same file again, with the same rules.
    const csv = csvFile(csvRows(await j.payments([
      [0, 'NEFT CR-SBIN0001234-RAMESH KUMAR-SBIN526010123456-fee', 500],
      [0, 'IMPS/P2A/612345678921/SITA DEVI/HDFC/Sahyog', 500],
    ])));
    expect(await j.family(d, csv)).toEqual({ status: 200, said: 'parsed' });
    expect(await j.match(d)).toMatchObject({ ran: true, confirmed: 2, statementsRead: 1 });
    expect(await j.confirmed(d)).toEqual([...d.contributors].sort());
    expect((await j.eventsOf(d.alertId, 'contribution.confirmed')).map((p) => p['utr']).sort()).toEqual(['612345678921', 'SBIN526010123456']);
    expect(await j.settle(d, 'at')).toBe('settled/settled');
  });

  it('the same payments as CSV and as PDF, text wrapped below or above: the same date, amount and number on every line', async () => {
    const list = await j.payments([
      [6, 'UPI/CR/612345678912/A LONG NAME THAT WRAPS/PUNB/longname@okaxis/Sahyog', 500],
      [5, 'ATM WDL PATNA', -200],
      [3, 'IMPS/P2A/612345678913/MOHAN LAL/HDFC/contribution for the family', 500],
      [1, 'UPI/DR/612345678914/KIRANA STORE/YESB/shop@ybl/milk', -120.5],
      [0, 'UPI/CR/612345678911/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog', 500],
    ]);
    // A drive for each file: within ONE drive, a line whose cells are the same in two files is saved once (Story 9.4).
    // Opened one after the other: a sign-in reads the LAST code that was sent.
    const drives: { readonly d: Drive; readonly bytes: Uint8Array }[] = [];
    for (const bytes of [csvFile(csvRows(list, dMonY)), pdfFile(list, WRAPS_BELOW), pdfFile(list, WRAPS_ABOVE)]) {
      const d = await j.openDrive();
      await j.enterNumber(d, 0, '612345678911');
      drives.push({ d, bytes });
    }
    const read = await Promise.all(
      drives.map(async ({ d, bytes }) => {
        expect(await j.family(d, bytes)).toEqual({ status: 200, said: 'parsed' });
        expect(await j.match(d)).toMatchObject({ confirmed: 1, statementsRead: 1 });
        return (
          await j.rowsOf<{ line: string }>(
            `SELECT concat_ws('|', transaction_date, amount, transaction_id_utr, entry_type) AS line
               FROM bank_statement_entries WHERE pool_id = $1 ORDER BY transaction_date`, d.poolId,
          )
        ).map((r) => r.line);
      }),
    );
    expect(read[0]).toHaveLength(list.length);
    expect(read[1]).toEqual(read[0]);
    expect(read[2]).toEqual(read[0]);
  });

  it('a photo, a scan and a Word file: refused for the family and for staff; nothing stored, no event', async () => {
    const d = await j.openDrive();
    const client = await staffClient(app, webauthn, { pariwarId: d.pariwarId, role: 'helpline_operator', actionContext: 'claim_file' });
    const before = store.size;
    const word = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), Buffer.alloc(40), Buffer.from('word/document.xml')]);
    for (const bytes of [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pdf([[]]), word]) {
      expect(await j.family(d, bytes)).toEqual({ status: 422, said: 'reconciliation.not_a_statement_file' });
      const { body, ct } = j.parts(bytes);
      const res = await client.inject({
        method: 'POST', url: `/api/v1/p/${d.pariwarId}/reconciliation/statements?claim_case_id=${d.claimCaseId}`, payload: body, headers: { 'content-type': ct },
      });
      expect(j.answerOf(res.statusCode, res.json())).toEqual({ status: 422, said: 'reconciliation.not_a_statement_file' });
    }
    expect([store.size, await j.uploads(d)]).toEqual([before, []]);
  });

  it('another drive’s kept password is never tried: not by the upload, not by the matcher', async () => {
    // ⛔ The SAME Pariwar and the SAME cycle: across Pariwars RLS would hide the other's row, and across cycles no run ever holds both.
    const [a, b] = (await j.openDrives(2)) as [Drive, Drive];
    const password = newPassword();
    const locked = lockExcel(j.excel(await j.payments([[0, 'INTEREST CREDIT', 12.25]])), password);
    expect(await j.family(a, locked, password)).toEqual({ status: 200, said: 'parsed' });
    expect(await j.family(b, locked)).toEqual({ status: 422, said: 'reconciliation.password_needed' });
    expect(await j.family(b, locked, password)).toEqual({ status: 200, said: 'parsed' });
    // B's own is lost; A's opens the same file, and is ⛔ B's to use.
    await app.pool.query('DELETE FROM statement_file_passwords WHERE pool_id = $1', [b.poolId]);
    expect(await j.match(b)).toMatchObject({ statementsRead: 1 });
    expect(await j.keptPasswords(a)).toBe(1);
    expect(await j.eventsOf(a.poolId, 'reconciliation.statement-read-failed')).toHaveLength(0);
    expect(await j.eventsOf(b.poolId, 'reconciliation.statement-read-failed')).toHaveLength(1);
  });

  it('a drive that settles while a locked file is on its way: 404, no file, no password left', async () => {
    const d = await j.openDrive();
    await j.close(d);
    const password = newPassword();
    const locked = lockExcel(j.excel(await j.payments([[3, 'INTEREST CREDIT', 12.25]])), password);
    const before = store.size;
    const holder = await app.pool.connect();
    try {
      // What a settle run does: the cycle's payment lock, then the drive's state.
      await holder.query('BEGIN');
      await reconciliation.lockPaymentDecisions(holder, alertDomain.deriveAlertId(d.cycleId));
      await holder.query("SET LOCAL app.pool_state_writer = 'on'");
      await holder.query("UPDATE pools SET current_state = 'settled' WHERE pool_id = $1", [d.poolId]);
      const { rows: me } = await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
      const sending = j.family(d, locked, password);
      for (const deadline = Date.now() + 10_000; ; ) {
        if ((await j.rowsOf('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', me[0]!.pid)).length > 0) break;
        if (Date.now() > deadline) throw new Error('the upload never waited');
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      await holder.query('COMMIT');
      expect(await sending).toEqual({ status: 404, said: 'reconciliation.no_active_pool' });
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
    expect([store.size, await j.uploads(d), await j.keptPasswords(d)]).toEqual([before, [], 0]);
  });

  it('⛔ last: no password of this run is in a log line, an audit row, an event, or any other row of the database', async () => {
    expect(passwords).toHaveLength(3);
    const said = logs.join('\n');
    expect(said).toContain('/member/reconciliation/statements'); // the log WAS captured
    const audits = JSON.stringify(app.auditSink.events);
    expect(audits).toContain('statement_uploaded');
    for (const password of passwords) {
      for (const form of [password, encodeURIComponent(password), password.replace(' ', '+'), Buffer.from(password).toString('base64')]) {
        expect(said.includes(form)).toBe(false);
        expect(audits.includes(form)).toBe(false);
      }
    }
    const tables = await j.rowsOf<{ t: string }>(`SELECT format('%I.%I', schemaname, tablename) AS t FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')`);
    const hits: string[] = [];
    for (const { t } of tables) {
      const found = await j.rowsOf(`SELECT 1 FROM ${t} AS x WHERE EXISTS (SELECT 1 FROM unnest($1::text[]) AS p WHERE position(p IN x::text) > 0) LIMIT 1`, passwords);
      if (found.length > 0) hits.push(t);
    }
    expect(tables.length).toBeGreaterThan(50);
    expect(hits).toEqual([]);
  });
});
