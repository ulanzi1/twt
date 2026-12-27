// Story 7.14 (AC1, AC6, AC7) — the drives list and what the trustee is told, over the live database (rolled back per test, app role).

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import type { Db } from '../../../src/db.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';
import {
  buildCaseKey,
  getReconciliationCaseDetail,
  listOpenReconciliationCases,
} from '../../../src/reconciliation/reconciliation-review-read.js';
import { listStatementDrives } from '../../../src/reconciliation/statement-drives-read.js';
import { bankStatementEntries } from '../../../src/schema/bank_statement_entries.js';
import { eventsLog } from '../../../src/schema/events_log.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedAlert, seedPool } from '../_helpers.js';

const CLOSED = new Date('2026-07-16T06:00:00Z');
const at = (day: number) => new Date(Date.UTC(2026, 6, day, 6));
const NOW = new Date('2026-09-01T00:00:00Z');

describe.skipIf(!hasDatabase)('Story 7.14 — the Bank statements list and the trustee’s facts', { timeout: 20_000 }, () => {
  setupLiveDb();

  async function drive(tx: Db, state: 'spawned' | 'live' | 'closed' | 'settled', opts: { pariwar?: string; closedAt?: Date } = {}) {
    const pariwar = opts.pariwar ?? PARIWAR_A;
    const cycleId = randomUUID();
    const claimCaseId = randomUUID();
    const poolId = await seedPool(tx, pariwar, { cycleId, claimCaseId, currentState: state });
    const alertId = await seedAlert(tx, pariwar, { cycleId, currentState: state === 'spawned' ? 'draft' : state });
    let version = 100;
    const put = async (streamId: string, eventType: string, payload: Record<string, unknown>, occurredAt: Date, actorId: string | null = null) => {
      const eventId = randomUUID();
      await tx.insert(eventsLog).values({ eventId, streamId, eventType, payload, eventVersion: (version += 1), pariwarId: pariwar, occurredAt, actorId } as never);
      return eventId;
    };
    if (state === 'closed') await put(alertId, 'alert.closed', {}, opts.closedAt ?? CLOSED);
    const upload = (day: number, over: Record<string, unknown> = {}) =>
      put(poolId, 'reconciliation.statement-uploaded', {
        poolId, claimCaseId, bankCode: 'sbi', objectKey: 'SECRET-KEY', parsed: true, parserVersion: 'sbi@1', rowsParsed: 3, rowsRejected: 0, uploadedByRole: 'nominee', ...over,
      }, at(day));
    const about = (type: string, statementEventId: string, extra: Record<string, unknown> = {}, actorId: string | null = null) =>
      put(poolId, `reconciliation.statement-${type}`, { poolId, statementEventId, ...extra }, at(28), actorId);
    const failed = async (day: number, over?: Record<string, unknown>) => {
      const id = await upload(day, over);
      await about('read-failed', id, { stage: 'fetch', failedAt: at(20).toISOString() });
      await about('read-failed', id, { stage: 'fetch', failedAt: at(21).toISOString() });
      return id;
    };
    return { poolId, claimCaseId, alertId, put, upload, about, failed };
  }
  const list = async (tx: Db, limit?: number) => listStatementDrives(tx, { pariwarId: toPariwarId(PARIWAR_A), ...(limit ? { limit } : {}) });

  it('AC1 — open and closed drives only, of this Pariwar; every status, newest first; nothing private', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const [spawned, settled, elsewhere] = [await drive(tx, 'spawned'), await drive(tx, 'settled'), await drive(tx, 'live', { pariwar: PARIWAR_B })];
    const read = await d.upload(17);
    await d.about('read', read);
    const empty = await d.upload(18);
    await d.about('read', empty, { empty: true });
    const byHand = await d.upload(19, { parsed: false, rowsParsed: 0, uploadedByRole: 'staff' });
    const failed = await d.failed(20);
    const waiting = await d.upload(21);
    await d.about('read-failed', waiting, { stage: 'parse', failedAt: at(22).toISOString() });
    const aside = await d.failed(22);
    const person = randomUUID();
    await d.about('set-aside', aside, { reasonCode: 'file_unreadable', setAsideAt: at(23).toISOString() }, person);
    const saved = await d.failed(23); // F7: two failed days, but its rows are in the database
    await tx.insert(bankStatementEntries).values({
      entryId: randomUUID() as never, pariwarId: toPariwarId(PARIWAR_A), poolId: d.poolId as never, statementEventId: saved, claimCaseId: d.claimCaseId as never,
      bankCode: 'sbi', transactionIdUtr: '1', senderVpa: null, amount: 1, transactionDate: '2026-07-10', entryType: 'credit', sourceAccount: null, parserVersion: 'sbi@1',
    });
    await enterAppScope(client, PARIWAR_A);
    const { drives } = await list(tx, 200);
    for (const other of [spawned, settled, elsewhere]) expect(drives.some((x) => x.poolId === other.poolId)).toBe(false);
    const mine = drives.find((x) => x.poolId === d.poolId)!;
    expect(mine).toMatchObject({ claimCaseId: d.claimCaseId, state: 'closed', closedAt: CLOSED, missing: 'failed', familyBanks: [], deceasedNameCiphertext: null });
    expect(mine.statements.map((s) => [s.statementEventId, s.status])).toEqual([
      [saved, 'waiting'], [aside, 'set_aside'], [waiting, 'waiting'], [failed, 'failed'], [byHand, 'needs_transcription'], [empty, 'empty'], [read, 'read'],
    ]);
    const of = (id: string) => mine.statements.find((s) => s.statementEventId === id)!;
    expect(of(failed).failures).toEqual({ firstAt: at(20), lastAt: at(21) });
    expect(of(waiting).failures).toEqual({ firstAt: at(22), lastAt: at(22) });
    expect(of(aside)).toMatchObject({ failures: null, setAside: { reasonCode: 'file_unreadable', at: at(23), actorId: person } });
    expect(of(byHand)).toMatchObject({ uploadedByRole: 'staff', rowsRead: 0, failures: null });
    expect(JSON.stringify(mine)).not.toContain('SECRET-KEY');
  });

  it('AC1 — order: closed drives that need something (oldest close first), other closed ones, then open ones; a cut list says so', async () => {
    const { client, tx } = getTx();
    const open = await drive(tx, 'live');
    const later = await drive(tx, 'closed', { closedAt: at(14) });
    const earlier = await drive(tx, 'closed', { closedAt: at(3) });
    const fine = await drive(tx, 'closed', { closedAt: at(1) });
    await fine.about('read', await fine.upload(17));
    await enterAppScope(client, PARIWAR_A);
    const { drives } = await list(tx, 200);
    const order = drives.map((d) => d.poolId).filter((id) => [open, later, earlier, fine].some((d) => d.poolId === id));
    expect(order).toEqual([earlier, later, fine, open].map((d) => d.poolId));
    expect(await list(tx, 1)).toMatchObject({ truncated: true, drives: { length: 1 } });
  });

  it('AC6 — the review list, the case detail and this page give ONE answer, before and after a file is set aside', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    await d.about('read', await d.upload(18));
    const bad = await d.failed(19);
    const key = buildCaseKey('takeover', d.poolId, null);
    const answers = async () => {
      await enterAppScope(client, PARIWAR_A);
      const queue = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW, limit: 200 });
      return {
        row: queue.rows.find((r) => r.caseKey === key)?.missingStatement,
        detail: (await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: key, now: NOW }))?.missingStatement,
        page: (await list(tx, 200)).drives.find((x) => x.poolId === d.poolId)?.missing,
      };
    };
    expect(await answers()).toEqual({ row: 'failed', detail: 'failed', page: 'failed' });
    await d.about('set-aside', bad, { reasonCode: 'stored_file_missing', setAsideAt: at(23).toISOString() }, randomUUID());
    expect(await answers()).toEqual({ row: undefined, detail: null, page: null }); // nothing holds the drive: no row at all
  });

  it('AC5 — once the bad file is set aside, an unmatched member is a case again', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const memberId = randomUUID();
    await d.put(d.alertId, 'contribution.utr-attested', { poolId: d.poolId, memberId, alertId: d.alertId, utr: '1', tr: 't' }, at(10));
    await d.about('read', await d.upload(18));
    const bad = await d.failed(19);
    const listed = async () => {
      await enterAppScope(client, PARIWAR_A);
      const { rows } = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW, limit: 200 });
      return rows.find((r) => r.memberId === memberId)?.mismatchReason;
    };
    expect(await listed()).toBeUndefined();
    await d.about('set-aside', bad, { reasonCode: 'stored_file_missing', setAsideAt: at(23).toISOString() }, randomUUID());
    expect(await listed()).toBe('no_statement_entry');
  });

  it('AC7 — the trustee’s facts: what nobody could check, and which banks were read since the close', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const memberId = randomUUID();
    await d.put(d.alertId, 'contribution.reconciliation-mismatch', { poolId: d.poolId, memberId, alertId: d.alertId, reason: 'wrong_pool' }, at(12));
    const facts = async () => {
      await enterAppScope(client, PARIWAR_A);
      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('mismatch', d.poolId, memberId), now: NOW });
      return { ...detail!.uncheckedStatements, banks: detail!.banksReadSinceClose };
    };
    const ask = () => d.put(d.poolId, 'reconciliation.manual_transcription_requested', { poolId: d.poolId, reason: 'unsupported_file' }, at(24));
    await d.about('read', await d.upload(10, { bankCode: 'bob' })); // read, but uploaded BEFORE the close
    const empty = await d.upload(17);
    await d.about('read', empty, { empty: true });
    await d.about('set-aside', await d.failed(18), { reasonCode: 'file_unreadable', setAsideAt: at(23).toISOString() }, randomUUID());
    await ask();
    expect(await facts()).toEqual({ setAside: 1, empty: 1, awaitingTranscription: 1, notYetRead: 0, banks: [] });

    await d.about('read', empty); // the same file, now read with rows: no longer "empty"
    await d.about('read', await d.upload(26, { bankCode: 'pnb' })); // a LATER statement, read: it answers the request
    expect(await facts()).toEqual({ setAside: 1, empty: 0, awaitingTranscription: 0, notYetRead: 0, banks: ['pnb', 'sbi'] });
    await ask();
    expect((await facts()).awaitingTranscription).toBe(1); // a newer request is not answered by an older statement
  });

  it('review D1 — a file failed or still waiting its turn is counted, until it is read or set aside; one with saved lines is not', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'live');
    const memberId = randomUUID();
    await d.put(d.alertId, 'contribution.reconciliation-mismatch', { poolId: d.poolId, memberId, alertId: d.alertId, reason: 'wrong_pool' }, at(12));
    const notYetRead = async () => {
      await enterAppScope(client, PARIWAR_A);
      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('mismatch', d.poolId, memberId), now: NOW });
      return detail!.uncheckedStatements.notYetRead;
    };
    const bad = await d.failed(10);
    expect(await notYetRead()).toBe(1);
    const waiting = await d.upload(11);
    expect(await notYetRead()).toBe(2);
    await d.upload(12, { parsed: false, rowsParsed: 0 }); // waiting to be read by HAND: the other sentence's
    expect(await notYetRead()).toBe(2);
    await tx.insert(bankStatementEntries).values({
      entryId: randomUUID() as never, pariwarId: toPariwarId(PARIWAR_A), poolId: d.poolId as never, statementEventId: waiting, claimCaseId: d.claimCaseId as never,
      bankCode: 'sbi', transactionIdUtr: '1', senderVpa: null, amount: 1, transactionDate: '2026-07-10', entryType: 'credit', sourceAccount: null, parserVersion: 'sbi@1',
    });
    expect(await notYetRead()).toBe(1);
    await d.about('set-aside', bad, { reasonCode: 'file_unreadable', setAsideAt: at(23).toISOString() }, randomUUID());
    expect(await notYetRead()).toBe(0);
  });

  it('review D2 — a file waiting to be read by hand is answered only by a later statement of the SAME bank', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const memberId = randomUUID();
    await d.put(d.alertId, 'contribution.reconciliation-mismatch', { poolId: d.poolId, memberId, alertId: d.alertId, reason: 'wrong_pool' }, at(12));
    const awaiting = async () => {
      await enterAppScope(client, PARIWAR_A);
      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('mismatch', d.poolId, memberId), now: NOW });
      return detail!.uncheckedStatements.awaitingTranscription;
    };
    await d.put(d.poolId, 'reconciliation.manual_transcription_requested', { poolId: d.poolId, bankCode: 'sbi', reason: 'unsupported_file' }, at(18));
    await d.about('read', await d.upload(19, { bankCode: 'pnb' }));
    expect(await awaiting()).toBe(1); // another bank's statement says nothing about this file
    await d.about('read', await d.upload(20, { bankCode: 'Punjab National Bank' }));
    expect(await awaiting()).toBe(1);
    await d.about('read', await d.upload(21, { bankCode: 'State Bank of  India' })); // 7.19: the request is from before, and names the same bank by its code
    expect(await awaiting()).toBe(0);
  });

  it('a request under a bank name that was corrected since: a later statement answers it; while the name is on the claim, only that bank’s does', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const memberId = randomUUID();
    await d.put(d.alertId, 'contribution.reconciliation-mismatch', { poolId: d.poolId, memberId, alertId: d.alertId, reason: 'wrong_pool' }, at(12));
    const account = (rank: number, bank: string) =>
      client.query(
        `INSERT INTO claim_nominee_bank_accounts
           (claim_case_id, pariwar_id, account_rank, account_holder_name_ciphertext, account_number_ciphertext, ifsc_ciphertext, bank_name, branch)
         VALUES ($1, $2, $3, 'enc', 'enc', 'enc', $4, NULL)`,
        [d.claimCaseId, PARIWAR_A, rank, bank],
      );
    await client.query("SET LOCAL app.claim_state_writer = 'on'");
    await client.query(
      `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
       VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'approved', 1)`,
      [d.claimCaseId, PARIWAR_A, randomUUID()],
    );
    await account(1, 'Canara Bank Ltd');
    await account(2, 'HDFC Bank');
    const awaiting = async () => {
      await enterAppScope(client, PARIWAR_A);
      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('mismatch', d.poolId, memberId), now: NOW });
      return detail!.uncheckedStatements.awaitingTranscription;
    };
    await d.put(d.poolId, 'reconciliation.manual_transcription_requested', { poolId: d.poolId, bankCode: 'HDFC Bank', reason: 'parse_failed' }, at(18));
    await d.about('read', await d.upload(19, { bankCode: 'Canara Bank Ltd' }));
    expect(await awaiting()).toBe(1); // HDFC is still on the claim: Canara's statement says nothing about its file
    await d.put(d.poolId, 'reconciliation.manual_transcription_requested', { poolId: d.poolId, bankCode: 'Canara Bank', reason: 'parse_failed' }, at(20));
    await d.about('read', await d.upload(21, { bankCode: 'Canara Bank Ltd' }));
    expect(await awaiting()).toBe(1); // “Canara Bank” is no longer a name on the claim: answered. HDFC's is not
  });

  it('AC7 — on an open drive the banks line has nothing to say', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'live');
    await enterAppScope(client, PARIWAR_A);
    const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('takeover', d.poolId, null), now: NOW });
    expect(detail).toMatchObject({ banksReadSinceClose: null, familyBanks: [], uncheckedStatements: { setAside: 0, empty: 0, awaitingTranscription: 0, notYetRead: 0 } });
  });
});
