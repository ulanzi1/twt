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
import { statementTranscriptions } from '../../../src/schema/statement_transcriptions.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { ALL_DAYS, PARIWAR_A, PARIWAR_B, enterAppScope, seedAlert, seedPool } from '../_helpers.js';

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
    if (state === 'closed') {
      await put(alertId, 'alert.live', {}, at(2));
      await put(alertId, 'alert.closed', {}, opts.closedAt ?? CLOSED);
    }
    const upload = (day: number, over: Record<string, unknown> = {}) =>
      put(poolId, 'reconciliation.statement-uploaded', {
        poolId, claimCaseId, bankCode: 'sbi', objectKey: 'SECRET-KEY', parsed: true, parserVersion: 'sbi@1', rowsParsed: 3, rowsRejected: 0, uploadedByRole: 'nominee', ...(over['parsed'] === false ? {} : ALL_DAYS), ...over,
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

  it('AC7 — the trustee’s facts: what nobody could check, and what the statements show', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const memberId = randomUUID();
    await d.put(d.alertId, 'contribution.reconciliation-mismatch', { poolId: d.poolId, memberId, alertId: d.alertId, reason: 'wrong_pool' }, at(12));
    const facts = async () => {
      await enterAppScope(client, PARIWAR_A);
      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('mismatch', d.poolId, memberId), now: NOW });
      return { ...detail!.uncheckedStatements, shows: detail!.statementCoverage?.accounts.map((a) => a.state) };
    };
    const ask = () => d.put(d.poolId, 'reconciliation.manual_transcription_requested', { poolId: d.poolId, reason: 'unsupported_file' }, at(24));
    await d.about('read', await d.upload(10, { bankCode: 'bob' })); // read, but uploaded BEFORE the close
    const empty = await d.upload(17);
    await d.about('read', empty, { empty: true });
    await d.about('set-aside', await d.failed(18), { reasonCode: 'file_unreadable', setAsideAt: at(23).toISOString() }, randomUUID());
    await ask();
    expect(await facts()).toEqual({ setAside: 1, empty: 1, awaitingTranscription: 1, notYetRead: 0, shows: ['after_close'] });

    await d.about('read', empty); // the same file, now read with rows: no longer "empty"
    await d.about('read', await d.upload(26, { bankCode: 'pnb' })); // a LATER statement, read: it answers the request
    expect(await facts()).toEqual({ setAside: 1, empty: 0, awaitingTranscription: 0, notYetRead: 0, shows: ['covered'] });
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
    const awaiting = async () => {
      await enterAppScope(client, PARIWAR_A);
      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('mismatch', d.poolId, memberId), now: NOW });
      return detail!.uncheckedStatements.awaitingTranscription;
    };
    await d.put(d.poolId, 'reconciliation.manual_transcription_requested', { poolId: d.poolId, bankCode: 'Canara Bank', reason: 'parse_failed' }, at(18));
    await d.about('read', await d.upload(19, { bankCode: 'Canara Bank Ltd' }));
    expect(await awaiting()).toBe(0); // one bank on the claim: “Canara Bank” was its earlier name
    await client.query('RESET ROLE');
    await account(2, 'HDFC Bank');
    expect(await awaiting()).toBe(1); // two banks: nothing says which of them the old name was
  });

  it('7.18 AC6 — on an open drive there is nothing to say of its accounts', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'live');
    await enterAppScope(client, PARIWAR_A);
    const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('takeover', d.poolId, null), now: NOW });
    expect(detail).toMatchObject({ statementCoverage: null, familyBanks: [], uncheckedStatements: { setAside: 0, empty: 0, awaitingTranscription: 0, notYetRead: 0 } });
  });

  // ── Story 7.17 ─────────────────────────────────────────────────────

  /** A file staff must read, and the request that stands right after it. */
  async function byHand(d: Awaited<ReturnType<typeof drive>>, day: number, bankCode = 'sbi') {
    const objectKey = `key-${randomUUID()}`;
    const id = await d.upload(day, { parsed: false, parserVersion: null, rowsParsed: 0, bankCode, objectKey });
    await d.put(d.poolId, 'reconciliation.manual_transcription_requested', { poolId: d.poolId, bankCode, objectKey, reason: 'parse_failed', slaHours: 48 }, at(day));
    return id;
  }
  const listFor = (d: Awaited<ReturnType<typeof drive>>, id: string, over: Record<string, unknown> = {}) =>
    about(d, 'reconciliation.statement-transcribed', id, { lineCount: 2, coversFrom: '2026-07-01', coversTo: '2026-07-16', coversClose: true, ...over });
  const about = (d: Awaited<ReturnType<typeof drive>>, type: string, id: string, extra: Record<string, unknown>, actorId: string | null = null) =>
    d.put(d.poolId, type, { poolId: d.poolId, statementEventId: id, ...extra }, at(28), actorId);
  const PERSON = randomUUID();
  async function version(tx: Db, d: Awaited<ReturnType<typeof drive>>, id: string, versionNo: number, over: Record<string, unknown> = {}) {
    await tx.insert(statementTranscriptions).values({
      transcriptionId: randomUUID() as never, pariwarId: toPariwarId(PARIWAR_A), poolId: d.poolId as never, statementEventId: id, versionNo, lines: [], lineCount: 0, coversFrom: '2026-07-01',
      coversTo: '2026-07-16', coversEntered: true, doubts: [], waitsFor: 'days', contentDigest: 'd', sentByActorId: PERSON, sentByName: 'Asha', sentAt: at(20 + versionNo), state: 'submitted', ...over,
    } as never);
  }

  it('7.17 AC1 — a file waiting for staff: to add, to check, sent back; when it is due, and when a later statement has answered', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const [toAdd, toCheck, back] = [await byHand(d, 17), await byHand(d, 18), await byHand(d, 19)];
    await version(tx, d, toCheck, 1);
    await version(tx, d, back, 1);
    await client.query(`UPDATE statement_transcriptions SET state = 'sent_back', checked_by = 'person', checked_by_actor_id = $1, checked_by_name = 'Bina', checked_at = now(), send_back_reason = 'line_missing' WHERE statement_event_id = $2`, [randomUUID(), back]);
    const read = async () => {
      await enterAppScope(client, PARIWAR_A);
      const mine = (await listStatementDrives(tx, { pariwarId: toPariwarId(PARIWAR_A), limit: 200 })).drives.find((x) => x.poolId === d.poolId)!;
      await client.query('RESET ROLE');
      return { mine, of: (id: string) => mine.statements.find((s) => s.statementEventId === id)! };
    };
    const { mine, of } = await read();
    expect(mine.missing).toBe('by_hand');
    expect(of(toAdd).handReading).toEqual({ state: 'to_add', dueAt: at(19), answered: false, sent: null, sendBackReason: null });
    expect(of(toCheck).handReading).toMatchObject({ state: 'to_check', sent: { byName: 'Asha', lineCount: 0, waitsFor: 'days', at: at(21) }, sendBackReason: null });
    expect(of(back).handReading).toMatchObject({ state: 'sent_back', sendBackReason: 'line_missing' });
    expect(JSON.stringify(mine)).not.toContain(PERSON);
    expect(JSON.stringify(mine)).not.toContain('key-');

    await d.about('read', await d.upload(20)); // later than all three
    expect((await read()).of(toAdd).handReading).toMatchObject({ answered: true });
  });

  it('7.17 AC1, AC9 — finished with a list: its deposits and days, never 0; closed: why, when and who', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const [done, closed] = [await byHand(d, 17), await byHand(d, 18)];
    await listFor(d, done);
    await d.about('read', done);
    await about(d, 'reconciliation.transcription-closed', closed, { reasonCode: 'not_a_statement', readStatementEventId: null }, PERSON);
    await enterAppScope(client, PARIWAR_A);
    const mine = (await listStatementDrives(tx, { pariwarId: toPariwarId(PARIWAR_A), limit: 200 })).drives.find((x) => x.poolId === d.poolId)!;
    const of = (id: string) => mine.statements.find((s) => s.statementEventId === id)!;
    expect(mine.missing).toBeNull();
    expect(of(done)).toMatchObject({ status: 'read', rowsRead: 2, fromList: { coversFrom: '2026-07-01', coversTo: '2026-07-16' }, handReading: null });
    expect(of(closed)).toMatchObject({ status: 'closed_by_staff', closedByStaff: { reasonCode: 'not_a_statement', at: at(28), actorId: PERSON }, fromList: null, handReading: null });
  });

  it('⭐ 7.17 AC10 — an older open request does not vanish behind a finished newer one; the row is dated by the oldest open one, here and in the case', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const [older, newer] = [await byHand(d, 17), await byHand(d, 19)];
    const key = buildCaseKey('manual_transcription', d.poolId, null);
    const raised = async () => {
      await enterAppScope(client, PARIWAR_A);
      const { rows } = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW, limit: 200 });
      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: key, now: NOW });
      return [rows.find((r) => r.caseKey === key)?.raisedAt, detail?.raisedAt];
    };
    expect(await raised()).toEqual([at(17), at(17)]);
    await listFor(d, newer);
    expect(await raised()).toEqual([at(17), at(17)]);
    await listFor(d, older); // F2: each file answers its OWN request, before the matcher has finished
    expect((await raised())[0]).toBeUndefined();
  });

  it('⭐ 7.17 AC10 — the trustee’s warnings at each hand-over: waiting, accepted, read, with no deposits too; and by why it was closed', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const memberId = randomUUID();
    await d.put(d.alertId, 'contribution.reconciliation-mismatch', { poolId: d.poolId, memberId, alertId: d.alertId, reason: 'wrong_pool' }, at(12));
    const facts = async () => {
      await enterAppScope(client, PARIWAR_A);
      return (await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('mismatch', d.poolId, memberId), now: NOW }))!.uncheckedStatements;
    };
    const none = { setAside: 0, empty: 0, awaitingTranscription: 0, notYetRead: 0 };
    const id = await byHand(d, 17);
    expect(await facts()).toEqual({ ...none, awaitingTranscription: 1 });
    await listFor(d, id, { lineCount: 0 }); // saves no line, and is not "not read yet" for that
    expect(await facts()).toEqual(none);
    await d.about('read', id);
    expect(await facts()).toEqual(none);
    for (const [reasonCode, setAside] of [['read_in_another_statement', 0], ['not_a_statement', 0], ['cannot_be_read', 1], ['stored_file_missing', 2]] as const) {
      await about(d, 'reconciliation.transcription-closed', await byHand(d, 18), { reasonCode, readStatementEventId: reasonCode === 'read_in_another_statement' ? randomUUID() : null });
      expect([reasonCode, await facts()]).toEqual([reasonCode, { ...none, setAside }]);
    }
  });

  it('⭐ 7.17 -694 — a late list holding none of the drive’s days has its own word, on the drives list and in the case', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const id = await byHand(d, 17);
    await listFor(d, id, { lineCount: 0, coversFrom: '2026-07-17', coversTo: '2026-07-27', coversDrive: false, coversClose: false });
    await d.about('read', id);
    await enterAppScope(client, PARIWAR_A);
    const mine = (await listStatementDrives(tx, { pariwarId: toPariwarId(PARIWAR_A), limit: 200 })).drives.find((x) => x.poolId === d.poolId)!;
    const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: buildCaseKey('takeover', d.poolId, null), now: NOW });
    expect([mine.missing, detail?.missingStatement]).toEqual(['wrong_days', 'wrong_days']);
  });

  it('7.17 AC8 — what the trustee reads about a statement from a list: its bank and days, and whether it starts late; it blocks nothing', async () => {
    const { client, tx } = getTx();
    const d = await drive(tx, 'closed');
    const memberId = randomUUID();
    await d.put(d.alertId, 'contribution.utr-attested', { poolId: d.poolId, memberId, alertId: d.alertId, utr: '1', tr: 't' }, at(10));
    await listFor(d, await byHand(d, 10)); // added before the close: not one of these
    const [whole, late, short] = [await byHand(d, 17, 'Axis Bank'), await byHand(d, 18, 'unknown'), await byHand(d, 19, 'Canara Bank')];
    await listFor(d, whole, { coversFrom: '2026-07-02' });
    await listFor(d, late, { coversFrom: '2026-07-12' });
    await listFor(d, short, { coversTo: '2026-07-10', coversClose: false });
    for (const id of [whole, late, short]) await d.about('read', id);
    await enterAppScope(client, PARIWAR_A);
    const detail = (caseKey: string) => getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey, now: NOW });
    const got = (await detail(buildCaseKey('mismatch', d.poolId, memberId)))!;
    expect(got.missingStatement).toBe('unread'); // the file from before the close is accepted and not read yet: it holds the drive
    expect(got.handReadStatements).toEqual([
      { bankCode: 'Axis Bank', accountRank: null, coversFrom: '2026-07-02', coversTo: '2026-07-16', startsLate: false },
      { bankCode: null, accountRank: null, coversFrom: '2026-07-12', coversTo: '2026-07-16', startsLate: true },
      { bankCode: 'Canara Bank', accountRank: null, coversFrom: '2026-07-01', coversTo: '2026-07-10', startsLate: false },
    ]);
    expect(got.statementCoverage?.accounts).toMatchObject([{ state: 'unread' }]); // Story 7.18: the claim has no account, so all of them are taken together
    expect((await detail(buildCaseKey('takeover', d.poolId, null)))!.handReadStatements).toEqual([]);

    // Story 7.16 (AC4) — a withdrawn one is no longer read from a list: `handReadStatements` asks only whether a list was accepted.
    await d.about('withdrawn', whole, { reasonCode: 'other_drive', withdrawnAt: at(28).toISOString() });
    const after = (await detail(buildCaseKey('mismatch', d.poolId, memberId)))!;
    expect(after.handReadStatements.map((s) => s.bankCode)).toEqual([null, 'Canara Bank']);
  });
});
