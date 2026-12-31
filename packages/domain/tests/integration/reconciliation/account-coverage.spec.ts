// What a drive's statements prove, over the live database — Story 7.18 (AC3, AC4, AC8; `2026-12-31-745`). Rolled back per test, app role.
//   · which lines are "the same payment" under both accounts (one query);
//   · ⭐ the FIVE readers of the one rule say the same: settling, the review list, the case, the Bank statements page, the family's page;
//   · the sweeps' login may read the accounts exactly when it may read what it reads today.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import type { Db } from '../../../src/db.js';
import { alertId as toAlertId, claimId as toClaimId, cycleFreezeCommitId, pariwarId as toPariwarId, poolId as toPoolId } from '../../../src/ids/index.js';
import { listFamilyAccountNumbers, listFamilyBanks } from '../../../src/reconciliation/family-banks-read.js';
import { readFamilyDriveCoverage } from '../../../src/reconciliation/family-statement-read.js';
import { buildCaseKey, getReconciliationCaseDetail, listOpenReconciliationCases } from '../../../src/reconciliation/reconciliation-review-read.js';
import { STATEMENT_EVENT_COLUMNS, findPoolsWithSamePayments, foldStatementFacts, readPoolSettlement } from '../../../src/reconciliation/settlement-read.js';
import { listStatementDrives } from '../../../src/reconciliation/statement-drives-read.js';
import { bankStatementEntries } from '../../../src/schema/bank_statement_entries.js';
import { eventsLog } from '../../../src/schema/events_log.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { ALL_DAYS, PARIWAR_A, enterAppScope, seedAlert, seedPool } from '../_helpers.js';

const at = (day: number) => new Date(Date.UTC(2026, 6, day, 6));
const day = (n: number) => `2026-07-${String(n).padStart(2, '0')}`;
/** Long after the checking period. */
const NOW = new Date('2026-09-01T00:00:00Z');
const pariwarId = toPariwarId(PARIWAR_A);
type Line = Partial<Pick<typeof bankStatementEntries.$inferInsert, 'transactionIdUtr' | 'amount' | 'transactionDate' | 'entryType'>>;

describe.skipIf(!hasDatabase)('Story 7.18 — what a drive’s statements prove (live DB)', { timeout: 30_000 }, () => {
  setupLiveDb();

  /** A drive of 2 to 16 July, closed on the 16th, whose family has two accounts at one bank. */
  async function drive(tx: Db, banks: readonly string[] = ['Axis Bank', 'Axis Bank']) {
    const { client } = getTx();
    const [cycleId, claimCaseId] = [randomUUID(), randomUUID()];
    const poolId = await seedPool(tx, PARIWAR_A, { cycleId, claimCaseId, currentState: 'closed' });
    const alertId = await seedAlert(tx, PARIWAR_A, { cycleId, currentState: 'closed' });
    await client.query("SET LOCAL app.claim_state_writer = 'on'");
    await client.query(
      `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
       VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'approved', 1)`,
      [claimCaseId, PARIWAR_A, randomUUID()],
    );
    for (const [i, bank] of banks.entries()) {
      await client.query(
        `INSERT INTO claim_nominee_bank_accounts (claim_case_id, pariwar_id, account_rank, account_holder_name_ciphertext, account_number_ciphertext, ifsc_ciphertext, bank_name, branch)
         VALUES ($1, $2, $3, 'enc', $4, 'enc', $5, NULL)`,
        [claimCaseId, PARIWAR_A, i + 1, `enc-${String(i + 1)}`, bank],
      );
    }
    let version = 0;
    const put = async (streamId: string, eventType: string, payload: Record<string, unknown>, occurredAt: Date) => {
      const eventId = randomUUID();
      await tx.insert(eventsLog).values({ eventId, streamId, eventType, payload, eventVersion: (version += 1), pariwarId: PARIWAR_A, occurredAt } as never);
      return eventId;
    };
    await put(alertId, 'alert.live', {}, at(2));
    await put(alertId, 'alert.closed', { close_at: at(16).toISOString() }, at(16));
    /** A statement of this account with these lines, read; `days`: more than the drive's unless it says otherwise. */
    const statement = async (accountRank: 1 | 2, lines: readonly Line[] = [], { read = true, days = ALL_DAYS as object } = {}) => {
      const id = await put(poolId, 'reconciliation.statement-uploaded', { poolId, claimCaseId, bankCode: 'Axis Bank', objectKey: `key-${randomUUID()}`, parsed: true, uploadedByRole: 'staff', accountRank, ...days }, at(18));
      for (const line of lines) {
        await tx.insert(bankStatementEntries).values({
          entryId: randomUUID(), pariwarId, poolId, statementEventId: id, claimCaseId, bankCode: 'Axis Bank', transactionIdUtr: '512345678901', senderVpa: null, amount: 50_000,
          transactionDate: day(5), entryType: 'credit', sourceAccount: null, parserVersion: 'table@2', ...line,
        } as never);
      }
      if (read) await put(poolId, 'reconciliation.statement-read', { poolId, statementEventId: id }, at(19));
      return id;
    };
    const attest = async (memberId = randomUUID()) => (await put(alertId, 'contribution.utr-attested', { poolId, memberId, alertId, utr: '1', tr: randomUUID() }, at(10)), memberId);
    const confirm = (memberId: string) => put(alertId, 'contribution.confirmed', { poolId, memberId, alertId }, at(19));
    const reject = (memberId: string) => put(alertId, 'reconciliation.contribution-rejected', { poolId, memberId, alertId }, at(17));
    const withdraw = (id: string) => put(poolId, 'reconciliation.statement-withdrawn', { poolId, statementEventId: id, reasonCode: 'wrong_account', withdrawnAt: at(20).toISOString() }, at(20));
    return { cycleId, claimCaseId, poolId, alertId, put, statement, attest, confirm, reject, withdraw };
  }
  type Drive = Awaited<ReturnType<typeof drive>>;

  describe('the same payment under both accounts (DL10)', () => {
    const same = async (tx: Db, d: Drive): Promise<boolean> => {
      const { client } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const facts = foldStatementFacts((await tx.select(STATEMENT_EVENT_COLUMNS).from(eventsLog)).filter((e) => e.streamId === d.poolId));
      const accounts = (await listFamilyBanks(tx, { pariwarId, claimCaseIds: [toClaimId(d.claimCaseId)] })).get(d.claimCaseId)!;
      const found = await findPoolsWithSamePayments(tx, { pariwarId, facts, drives: [{ poolId: d.poolId, accounts }] });
      await client.query('RESET ROLE');
      return found.has(d.poolId);
    };
    it.each<[string, Line, Line, boolean]>([
      ['the same number, date, amount and direction', {}, {}, true],
      ['money out too: a line of the same file', { entryType: 'debit' }, { entryType: 'debit' }, true],
      ['another amount', {}, { amount: 50_001 }, false],
      ['another day', {}, { transactionDate: day(6) }, false],
      ['the other direction: one account paid the other', { entryType: 'debit' }, {}, false],
      ['another number', {}, { transactionIdUtr: '512345678902' }, false],
      ['⛔ no number on either', { transactionIdUtr: null }, { transactionIdUtr: null }, false],
      ['⛔ an empty one on both', { transactionIdUtr: '' }, { transactionIdUtr: '' }, false],
    ])('%s', async (_name, one, two, expected) => {
      const { tx } = getTx();
      const d = await drive(tx);
      await d.statement(1, [one]);
      await d.statement(2, [two]);
      expect(await same(tx, d)).toBe(expected);
    });

    it('⛔ twice in ONE account’s files is nothing: daily files overlap', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      await d.statement(1, [{}]);
      await d.statement(1, [{}]);
      await d.statement(2, [{ transactionIdUtr: '512345678902' }]);
      expect(await same(tx, d)).toBe(false);
    });

    it('⛔ a withdrawn file is not compared, nor one not read yet, nor another drive’s', async () => {
      const { tx } = getTx();
      const [d, other] = [await drive(tx), await drive(tx)];
      await d.statement(1, [{}]);
      await other.statement(2, [{}]);
      expect(await same(tx, d)).toBe(false);
      const wrong = await d.statement(2, [{}], { read: false });
      expect(await same(tx, d)).toBe(false);
      await d.put(d.poolId, 'reconciliation.statement-read', { poolId: d.poolId, statementEventId: wrong }, at(19));
      expect(await same(tx, d)).toBe(true);
      await d.withdraw(wrong);
      expect(await same(tx, d)).toBe(false);
    });
  });

  describe('⭐ the five readers say the same (F8: "settling, the list and the case must agree")', () => {
    /** What each of them says. The states are the accounts', in their order. */
    async function everyone(tx: Db, d: Drive, member: string) {
      const { client } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const settle = (await readPoolSettlement(tx, { pariwarId, alertId: toAlertId(d.alertId), poolIds: [toPoolId(d.poolId)], closedAt: at(16), tailDeadlineAt: at(25), now: NOW })).get(toPoolId(d.poolId))!;
      const { rows } = await listOpenReconciliationCases(tx, { pariwarId, now: NOW, limit: 200 });
      const own = rows.filter((r) => r.poolId === d.poolId);
      const detail = (await getReconciliationCaseDetail(tx, { pariwarId, caseKey: buildCaseKey('mismatch', d.poolId, member), now: NOW }))!;
      const page = (await listStatementDrives(tx, { pariwarId, limit: 200 })).drives.find((x) => x.poolId === d.poolId)!;
      const accounts = (await listFamilyBanks(tx, { pariwarId, claimCaseIds: [toClaimId(d.claimCaseId)] })).get(d.claimCaseId)!;
      const family = (await readFamilyDriveCoverage(tx, { pariwarId, pool: { poolId: toPoolId(d.poolId), cycleId: cycleFreezeCommitId(d.cycleId), claimCaseId: toClaimId(d.claimCaseId) }, accounts }))!;
      await client.query('RESET ROLE');
      const takeover = own.find((r) => r.caseType === 'takeover');
      return {
        settles: settle.ready ? 'ready' : settle.reason,
        listed: own.some((r) => r.memberId === member && r.mismatchReason === 'no_statement_entry'),
        missing: [takeover?.missingStatement ?? null, detail.missingStatement, page.missing],
        takeover: takeover !== undefined,
        awaitingStaff: detail.uncheckedStatements.awaitingTranscription,
        checked: detail.statementsChecked,
        states: [detail.statementCoverage?.accounts, page.coverage?.accounts, family.accounts].map((a) => a?.map((x) => x.state) ?? null),
        asked: [page.coverage!.accounts, family.accounts].map((a) => a.map((x) => x.askedFor)),
      };
    }
    const thrice = <T>(x: T): T[] => [x, x, x];

    it('only account 1 was read, and somebody is not confirmed', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      const member = await d.attest();
      await d.statement(1);
      expect(await everyone(tx, d, member)).toEqual({
        settles: 'no_statement', listed: false, missing: thrice('after_close'), takeover: true, awaitingStaff: 0, checked: false, states: thrice(['covered', 'after_close']), asked: [[null, 'none'], [null, 'none']],
      });
    });

    it('… nor is one who was REJECTED before any statement was read', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      const member = await d.attest();
      await d.reject(member);
      await d.statement(1);
      const got = await everyone(tx, d, member);
      expect(got).toMatchObject({ settles: 'no_statement', missing: thrice('after_close'), asked: [[null, 'none'], [null, 'none']] });
      await d.statement(2);
      expect(await everyone(tx, d, member)).toMatchObject({ settles: 'ready', missing: thrice(null), asked: [[null, null], [null, null]] });
    });

    it('everybody is confirmed: account 1’s is enough', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      const member = await d.attest();
      await d.confirm(member);
      await d.statement(1);
      expect(await everyone(tx, d, member)).toEqual({
        settles: 'ready', listed: false, missing: thrice(null), takeover: false, awaitingStaff: 0, checked: false, states: [null, ['covered', 'after_close'], ['covered', 'after_close']], asked: [[null, null], [null, null]],
      });
    });

    it('⭐ everybody is confirmed and account 2’s stops early: the page and the family’s own read ask for that one (`-758`)', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      const member = await d.attest();
      await d.confirm(member);
      await d.statement(2, [], { days: { coversFrom: day(1), coversTo: day(15) } });
      expect(await everyone(tx, d, member)).toMatchObject({ settles: 'no_statement', listed: false, missing: thrice('stops_early'), asked: [[null, 'days'], [null, 'days']] });
    });

    it('both, for every day: the one who did not pay is listed', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      const member = await d.attest();
      await d.statement(1);
      await d.statement(2);
      expect(await everyone(tx, d, member)).toEqual({
        settles: 'unresolved_contributions', listed: true, missing: thrice(null), takeover: false, awaitingStaff: 0, checked: true, states: thrice(['covered', 'covered']), asked: [[null, null], [null, null]],
      });
    });

    it.each<[string, object, string]>([
      ['the last day', { coversFrom: day(1), coversTo: day(15) }, 'stops_early'],
      ['the first day', { coversFrom: day(3), coversTo: day(17) }, 'days_missing'],
      ['no day at all', { coversFrom: day(17), coversTo: day(18) }, 'wrong_days'],
      ['days that nobody knows', {}, 'wrong_days'],
    ])('account 2’s does not show %s', async (_name, days, state) => {
      const { tx } = getTx();
      const d = await drive(tx);
      const member = await d.attest();
      await d.statement(1);
      await d.statement(2, [], { days });
      expect(await everyone(tx, d, member)).toEqual({
        settles: 'no_statement', listed: false, missing: thrice(state), takeover: true, awaitingStaff: 0, checked: false, states: thrice(['covered', state]), asked: [[null, 'days'], [null, 'days']],
      });
    });

    it('⛔ one confirmed and one not, seen on the CONFIRMED one’s case: everybody’s payments count, so both accounts are needed', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      const paid = await d.attest();
      await d.confirm(paid);
      await d.attest();
      await d.statement(1);
      expect(await everyone(tx, d, paid)).toMatchObject({ settles: 'no_statement', missing: thrice('after_close'), asked: [[null, 'none'], [null, 'none']] });
    });

    it('⭐ AC5 — a request to staff is answered only by a later statement of the SAME account', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      const member = await d.attest();
      const objectKey = `key-${randomUUID()}`;
      await d.put(d.poolId, 'reconciliation.statement-uploaded', { poolId: d.poolId, claimCaseId: d.claimCaseId, bankCode: 'Axis Bank', objectKey, parsed: false, uploadedByRole: 'staff', accountRank: 1 }, at(17));
      await d.put(d.poolId, 'reconciliation.manual_transcription_requested', { poolId: d.poolId, claimCaseId: d.claimCaseId, bankCode: 'Axis Bank', objectKey }, at(17));
      /** The review list's own row, and what the Bank statements page says of the file. */
      const staff = async () => {
        const { client } = getTx();
        await enterAppScope(client, PARIWAR_A);
        const { rows } = await listOpenReconciliationCases(tx, { pariwarId, now: NOW, limit: 200 });
        const page = (await listStatementDrives(tx, { pariwarId, limit: 200 })).drives.find((x) => x.poolId === d.poolId)!;
        await client.query('RESET ROLE');
        return {
          row: rows.some((r) => r.poolId === d.poolId && r.caseType === 'manual_transcription'),
          answered: page.statements.flatMap((s) => (s.handReading ? [s.handReading.answered] : [])),
        };
      };
      expect([(await everyone(tx, d, member)).awaitingStaff, await staff()]).toEqual([1, { row: true, answered: [false] }]);
      await d.statement(2);
      // The other account’s statement says nothing about that file: everywhere (`-745`, seventh dated line).
      expect([(await everyone(tx, d, member)).awaitingStaff, await staff()]).toEqual([1, { row: true, answered: [false] }]);
      await d.statement(1);
      expect([(await everyone(tx, d, member)).awaitingStaff, await staff()]).toEqual([0, { row: false, answered: [true] }]);
    });

    it('the same payment under both; and an unread one', async () => {
      const { tx } = getTx();
      const d = await drive(tx);
      const member = await d.attest();
      await d.statement(1, [{}]);
      await d.statement(2, [{}]);
      expect(await everyone(tx, d, member)).toEqual({
        settles: 'no_statement', listed: false, missing: thrice('same_payments'), takeover: true, awaitingStaff: 0, checked: false, states: thrice(['same_payments', 'same_payments']), asked: [[null, null], [null, null]],
      });
      await d.statement(2, [], { read: false });
      expect(await everyone(tx, d, member)).toMatchObject({ settles: 'unread_statement', listed: false, missing: thrice('same_payments'), checked: false });
    });
  });

  it('⛔ staff’s reader takes a number only of a claim whose accounts are at one bank; the family’s own claim always', async () => {
    const { tx, client } = getTx();
    const [one, two] = [await drive(tx), await drive(tx, ['Axis Bank', 'Canara Bank'])];
    await enterAppScope(client, PARIWAR_A);
    const claimCaseIds = [one, two].map((d) => toClaimId(d.claimCaseId));
    const staff = await listFamilyAccountNumbers(tx, { pariwarId, claimCaseIds, only: 'at_one_bank' });
    expect([...staff.keys()]).toEqual([one.claimCaseId]);
    expect(staff.get(one.claimCaseId)!.map((a) => a.accountNumberCiphertext)).toEqual(['enc-1', 'enc-2']);
    expect([...(await listFamilyAccountNumbers(tx, { pariwarId, claimCaseIds, only: 'own_claim' })).keys()]).toEqual([one.claimCaseId, two.claimCaseId]);
  });

  it('⭐ Task 3.2 — the settle read, run as a login of the production jobs’ shape (BYPASSRLS, in `twt_service`), with exactly the grants it needs', async () => {
    const { tx, client } = getTx();
    const d = await drive(tx);
    await d.attest();
    await d.statement(1, [{}]);
    await d.statement(2, [{}]);
    const role = `jobs_shape_${randomUUID().replaceAll('-', '')}`;
    await client.query(`CREATE ROLE ${role} NOLOGIN BYPASSRLS IN ROLE twt_service`); // gone with the test's transaction
    // `twt_service` holds `events_log` alone of these. What the login must be given besides is roster Row 26's to decide: this is the list.
    await client.query(`GRANT SELECT ON pools, alerts, bank_statement_entries TO ${role}`);
    const settle = async () => {
      await client.query('SAVEPOINT jobs');
      await client.query(`SET LOCAL ROLE ${role}`);
      try {
        const got = await readPoolSettlement(tx, { pariwarId, alertId: toAlertId(d.alertId), poolIds: [toPoolId(d.poolId)], closedAt: at(16), tailDeadlineAt: at(25), now: NOW });
        return got.get(toPoolId(d.poolId))!;
      } finally {
        await client.query('ROLLBACK TO SAVEPOINT jobs');
      }
    };
    // Without the accounts it cannot run at all: the read that 7.18 adds.
    await expect(settle()).rejects.toMatchObject({ cause: { code: '42501' } });
    await client.query(`GRANT SELECT ON claim_nominee_bank_accounts TO ${role}`);
    expect(await settle()).toMatchObject({ ready: false, reason: 'no_statement' });
  });
});
