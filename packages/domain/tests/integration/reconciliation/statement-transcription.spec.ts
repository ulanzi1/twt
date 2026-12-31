// Story 7.17 (AC3, AC5, AC6, AC9) — a list for a statement the system could not read: sent, accepted, sent back; a request closed without one. Real
// commits on real connections (READ COMMITTED, as in production); a waiting backend is SEEN waiting, never timed. Own-committing, under a fresh Pariwar.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { closeCycleAlert, openCycleAlert } from '../../../src/alert/index.js';
import { settleCycleIfReconciled } from '../../../src/alert/settle.js';
import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { pariwarId as toPariwarId, statementTranscriptionId as toTranscriptionId, type PoolId } from '../../../src/ids/index.js';
import { listTranscribedStatementEventIds } from '../../../src/reconciliation/matcher-reads.js';
import { appendStatementRead } from '../../../src/reconciliation/statement-read-write.js';
import {
  describeLinesForChecker,
  findStoredStatement,
  getLatestStatementList,
  hasSentStatementList,
} from '../../../src/reconciliation/statement-transcription-read.js';
import {
  acceptStatementList,
  closeTranscriptionRequest,
  sendBackStatementList,
  sendStatementList,
  transcriptionDigest,
  type SendStatementListInput,
} from '../../../src/reconciliation/statement-transcription-write.js';
import type { TranscribedLine, TranscriptionWait } from '../../../src/schema/statement_transcriptions.js';
import { ALL_DAYS } from '../_helpers.js';
import { CLOSE_AT, seedCycleCommit, spawnToFrozen, type SpawnedCycle } from '../pool/_cycle-fixture.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const NOW = new Date('2026-08-05T06:00:00.000Z');
const WINDOW_DAYS = 15;
const LINES: readonly TranscribedLine[] = [
  { date: '2026-07-20', amount_paise: 50_000, payment_number: '512345678901' },
  { date: '2026-07-21', amount_paise: 50_000, payment_number: null },
];
const LAST_DAY = '2026-07-30'; // 15 days after the freeze

describe.skipIf(!DATABASE_URL)('Story 7.17 — a list for a statement (own-committing)', () => {
  const pariwar = randomUUID();
  const pariwarId = toPariwarId(pariwar);
  const asha = { actorId: randomUUID(), actorName: 'Asha' };
  const bina = { actorId: randomUUID(), actorName: 'Bina' };
  let pool: pg.Pool;
  let cycle: SpawnedCycle;
  let poolId: PoolId;

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
    pool.on('error', (err) => console.error('[statement-transcription pool]', err.message));
    cycle = await inTx(async (c) => {
      const spawned = await spawnToFrozen(c, pariwar, await seedCycleCommit(c, pariwar, 2));
      await openCycleAlert(c, { cycleId: spawned.cycleId as never });
      return spawned;
    });
    poolId = cycle.poolIds[0]!;
    // The drive's first day. The fixture freezes in July and would record "went live" at today's clock: a drive whose first day is after its last.
    await asReplica((admin) => admin.query(`UPDATE events_log SET occurred_at = '2026-07-16T06:00:00Z' WHERE pariwar_id = $1 AND event_type = 'alert.live'`, [pariwar]));
  });

  afterAll(async () => {
    if (!pool) return;
    await asReplica(async (admin) => {
      for (const table of ['statement_transcriptions', 'bank_statement_entries', 'events_log', 'alerts', 'pool_snapshots', 'pools', 'cycle_freeze_commits', 'pool_fixed_amount_schedule']) {
        await admin.query(`DELETE FROM ${table} WHERE pariwar_id = $1`, [pariwar]);
      }
    }).catch((e: Error) => console.error('[statement-transcription] cleanup:', e.message));
    await pool.end();
  });

  async function asReplica(work: (admin: pg.PoolClient) => Promise<unknown>): Promise<void> {
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      await work(admin);
      await admin.query('COMMIT');
    } finally {
      await admin.query('ROLLBACK').catch(() => undefined);
      admin.release();
    }
  }
  async function open(scope: string = pariwar): Promise<{ client: pg.PoolClient; pid: number }> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await setPariwarScope(client, scope);
    const { rows } = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
    return { client, pid: rows[0]!.pid };
  }
  async function inTx<T>(fn: (client: pg.PoolClient) => Promise<T>, scope?: string): Promise<T> {
    const { client } = await open(scope);
    try {
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  }
  async function upload({ parsed = false, onPool = poolId }: { parsed?: boolean; onPool?: PoolId } = {}): Promise<string> {
    const id = randomUUID();
    await pool.query(
      `INSERT INTO events_log (event_id, stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       SELECT $1, $2, 'reconciliation.statement-uploaded', $3::jsonb, max(event_version) + 1, NULL, $4 FROM events_log WHERE stream_id = $2`,
      [
        id, onPool,
        JSON.stringify({ poolId: onPool, claimCaseId: cycle.claimIds[0], bankCode: 'Axis Bank', objectKey: `k/${id}`, parsed, parserVersion: parsed ? 'table@1' : null, rowsParsed: parsed ? 1 : 0, rowsRejected: 0, uploadedByRole: 'nominee', ...(parsed ? ALL_DAYS : {}) }),
        pariwar,
      ],
    );
    return id;
  }
  const input = (statementEventId: string, over: Partial<SendStatementListInput> = {}): SendStatementListInput => ({
    pariwarId, statementEventId, transcriptionId: toTranscriptionId(randomUUID()), ...asha, lines: LINES, covers: { from: '2026-07-16', to: LAST_DAY }, coversEntered: false,
    doubts: [], waitsFor: 'always', contentDigest: 'digest', windowDays: WINDOW_DAYS, now: NOW, ...over,
  });
  const send = (id: string, over?: Partial<SendStatementListInput>) => inTx((c) => sendStatementList(c, input(id, over)));
  /** A version that waits, and its id. */
  async function sent(id: string, waitsFor: TranscriptionWait = 'always'): Promise<string> {
    const version = input(id, { waitsFor, coversEntered: ['not_proved', 'not_finished', 'days'].includes(waitsFor), doubts: waitsFor === 'numbers' ? [{ code: 'number_missing', line: 1, date: '2026-07-21' }] : [] });
    expect(await inTx((c) => sendStatementList(c, version))).toMatchObject({ outcome: 'waiting', waitsFor, replayed: false });
    return version.transcriptionId;
  }
  const check = (id: string, transcriptionId: string, who = bina) => ({ pariwarId, statementEventId: id, transcriptionId: toTranscriptionId(transcriptionId), ...who, now: NOW });
  const acceptIn = (c: pg.PoolClient, id: string, version: string, who = bina, depositsCounted: number | null = null) =>
    acceptStatementList(c, { ...check(id, version, who), depositsCounted, windowDays: WINDOW_DAYS });
  const accept = (id: string, version: string, who = bina, depositsCounted: number | null = null) => inTx((c) => acceptIn(c, id, version, who, depositsCounted));
  const sendBack = (id: string, version: string, who = bina) => inTx((c) => sendBackStatementList(c, { ...check(id, version, who), reason: 'line_wrong' }));
  const closeIn = (c: pg.PoolClient, id: string, other: string | null = null) =>
    closeTranscriptionRequest(c, { pariwarId, statementEventId: id, reasonCode: other === null ? 'cannot_be_read' : 'read_in_another_statement', readStatementEventId: other, actorId: bina.actorId, now: NOW });
  const close = (id: string, other: string | null = null) => inTx((c) => closeIn(c, id, other));

  const linesOf = async (id: string) =>
    (await pool.query('SELECT entry_id, pool_id, claim_case_id, bank_code, transaction_id_utr, amount::int, transaction_date, entry_type, parser_version, sender_vpa FROM bank_statement_entries WHERE statement_event_id = $1 ORDER BY transaction_date', [id])).rows;
  const eventsAbout = async (id: string) =>
    (await pool.query<{ event_type: string; actor_id: string | null; stream_id: string; payload: Record<string, unknown> }>(
      `SELECT event_type, actor_id, stream_id, payload FROM events_log WHERE pariwar_id = $1 AND payload ->> 'statementEventId' = $2 ORDER BY event_version`, [pariwar, id])).rows;
  const states = async (id: string) =>
    (await pool.query<{ s: string }>('SELECT state AS s FROM statement_transcriptions WHERE statement_event_id = $1 ORDER BY version_no', [id])).rows.map((r) => r.s);

  async function seenWaiting(waiter: number, holder: number): Promise<void> {
    const deadline = Date.now() + 5000;
    for (;;) {
      const { rows } = await pool.query<{ blocked: boolean }>('SELECT $2 = ANY(pg_blocking_pids($1)) AS blocked', [waiter, holder]);
      if (rows[0]?.blocked) return;
      if (Date.now() > deadline) throw new Error('the second writer never waited on the first');
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  /** `first` holds its transaction open until `second` is seen waiting for it. */
  async function race<A, B>(first: (c: pg.PoolClient) => Promise<A>, second: (c: pg.PoolClient) => Promise<B>): Promise<[A, B]> {
    const [a, b] = [await open(), await open()];
    try {
      const one = await first(a.client);
      const two = second(b.client);
      await seenWaiting(b.pid, a.pid);
      await a.client.query('COMMIT');
      const got = await two;
      await b.client.query('COMMIT');
      return [one, got];
    } finally {
      for (const { client } of [a, b]) {
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      }
    }
  }

  it('⭐ AC6 — accepted by the system: the lines are saved under the ORIGINAL upload, one event says so, and the matcher finds it', async () => {
    const id = await upload();
    const version = input(id, { waitsFor: null });
    expect(await inTx((c) => sendStatementList(c, version))).toEqual({ outcome: 'accepted', poolId, cycleId: cycle.cycleId, lineCount: 2, replayed: false });
    const saved = await linesOf(id);
    expect(saved).toMatchObject([
      { pool_id: poolId, claim_case_id: cycle.claimIds[0], bank_code: 'Axis Bank', transaction_id_utr: '512345678901', amount: 50_000, transaction_date: '2026-07-20', entry_type: 'credit', parser_version: 'list@1', sender_vpa: null },
      { transaction_id_utr: null, transaction_date: '2026-07-21' },
    ]);
    expect(new Set(saved.map((r) => r.entry_id)).size).toBe(2);
    expect(await eventsAbout(id)).toEqual([
      {
        event_type: 'reconciliation.statement-transcribed', actor_id: asha.actorId, stream_id: poolId,
        payload: {
          poolId, statementEventId: id, transcriptionId: version.transcriptionId, lineCount: 2, coversFrom: '2026-07-16', coversTo: LAST_DAY, coversDrive: true, coversClose: true,
          sentByActorId: asha.actorId, checkedBy: 'system', transcribedAt: NOW.toISOString(),
        },
      },
    ]);
    expect((await inTx((c) => listTranscribedStatementEventIds(bindScopedDb(c), { pariwarId, poolIds: [poolId] }))).has(id)).toBe(true);
    expect(await states(id)).toEqual(['accepted']);
  });

  it('⭐ 7.18 (DL11) — whether the file printed the days goes on the event, after a second person too; unknown, the event says nothing', async () => {
    const [bySystem, byPerson, unknown] = [await upload(), await upload(), await upload()];
    await send(bySystem, { waitsFor: null, daysPrinted: false });
    const version = input(byPerson, { daysPrinted: true });
    await inTx((c) => sendStatementList(c, version));
    await accept(byPerson, version.transcriptionId);
    await send(unknown, { waitsFor: null });
    const said = async (id: string) => (await eventsAbout(id))[0]!.payload;
    expect([await said(bySystem), await said(byPerson)]).toMatchObject([{ daysPrinted: false }, { daysPrinted: true }]);
    expect(await said(unknown)).not.toHaveProperty('daysPrinted');
  });

  it('AC6 — two lines that say the same are two lines; no lines at all is accepted too; one day short of the last day does not reach it', async () => {
    const [twin, none, short] = [await upload(), await upload(), await upload()];
    await send(twin, { waitsFor: null, lines: [LINES[1]!, LINES[1]!] });
    expect(await linesOf(twin)).toHaveLength(2);
    expect(await send(none, { waitsFor: null, lines: [] })).toMatchObject({ outcome: 'accepted', lineCount: 0 });
    await send(short, { waitsFor: null, covers: { from: '2026-07-16', to: '2026-07-29' } });
    expect((await eventsAbout(short))[0]!.payload).toMatchObject({ coversClose: false, coversTo: '2026-07-29' });
    expect((await eventsAbout(none))[0]!.payload).toMatchObject({ coversClose: true, lineCount: 0 });
  });

  it('⭐ -694 — a statement holding none of the drive’s days neither covers it nor reaches the last day, after it or before it', async () => {
    const [after, before, over] = [await upload(), await upload(), await upload()];
    await send(after, { waitsFor: null, lines: [], covers: { from: '2026-07-31', to: '2026-08-04' } });
    await send(before, { waitsFor: null, lines: [], covers: { from: '2026-07-01', to: '2026-07-15' } });
    await send(over, { waitsFor: null, lines: [], covers: { from: LAST_DAY, to: '2026-08-04' } }); // the last day alone is a day of the drive
    const said = async (id: string) => (await eventsAbout(id))[0]!.payload;
    expect(await said(after)).toMatchObject({ coversDrive: false, coversClose: false });
    expect(await said(before)).toMatchObject({ coversDrive: false, coversClose: false });
    expect(await said(over)).toMatchObject({ coversDrive: true, coversClose: true });
  });

  it('AC3 — the same act again answers as the first did, whatever has happened since; other content, or another person, is refused', async () => {
    const id = await upload();
    const version = input(id, { waitsFor: null });
    await inTx((c) => sendStatementList(c, version));
    expect(await inTx((c) => sendStatementList(c, version))).toMatchObject({ outcome: 'accepted', lineCount: 2, replayed: true });
    expect(await inTx((c) => sendStatementList(c, { ...version, contentDigest: 'other' }))).toMatchObject({ outcome: 'refused', reason: 'id_used' });
    expect(await inTx((c) => sendStatementList(c, { ...version, ...bina }))).toMatchObject({ reason: 'id_used' });
    expect(await inTx((c) => sendStatementList(c, { ...version, statementEventId: id.toUpperCase() }))).toMatchObject({ outcome: 'accepted', replayed: true }); // P9
    expect(await send(id)).toMatchObject({ reason: 'file_not_waiting' });
    expect(await linesOf(id)).toHaveLength(2);
    expect(await eventsAbout(id)).toHaveLength(1);

    const waits = await upload();
    const second = input(waits);
    await inTx((c) => sendStatementList(c, second));
    await sendBack(waits, second.transcriptionId);
    expect(await inTx((c) => sendStatementList(c, second))).toMatchObject({ outcome: 'waiting', waitsFor: 'always', replayed: true });
  });

  it('AC3 — the digest: lines, days, the request for a second person and the file; ⛔ the case of the file’s id', () => {
    const content = { statementEventId: 'ab', lines: LINES, covers: null, secondPerson: false };
    const digest = transcriptionDigest(content);
    expect(transcriptionDigest({ ...content, statementEventId: 'AB', lines: [...LINES] })).toBe(digest);
    for (const other of [{ statementEventId: 'ac' }, { lines: [LINES[1]!, LINES[0]!] }, { covers: { from: '2026-07-16', to: LAST_DAY } }, { secondPerson: true }]) expect(transcriptionDigest({ ...content, ...other })).not.toBe(digest);
  });

  it('AC5, AC6 — a second person accepts: their name is kept, the lines are saved then and not before, the event names both', async () => {
    const id = await upload();
    const version = await sent(id, 'numbers');
    expect([await linesOf(id), await eventsAbout(id)]).toEqual([[], []]);
    expect(await accept(id, version)).toEqual({ outcome: 'done', poolId, cycleId: cycle.cycleId, lineCount: 2 });
    expect(await linesOf(id)).toHaveLength(2);
    expect(await eventsAbout(id)).toMatchObject([{ actor_id: bina.actorId, payload: { checkedBy: 'person', sentByActorId: asha.actorId } }]);
    expect(await inTx((c) => getLatestStatementList(bindScopedDb(c), { pariwarId, statementEventId: id }))).toMatchObject({ state: 'accepted', checkedBy: 'person', checkedByName: 'Bina', sentByName: 'Asha' });
    expect(await accept(id, version)).toMatchObject({ outcome: 'refused', reason: 'already_accepted' }); // the same person again
    expect(await accept(id, version, { actorId: randomUUID(), actorName: 'Chitra' })).toMatchObject({ reason: 'version_not_waiting' });
    expect(await sendBack(id, version)).toMatchObject({ reason: 'version_not_waiting' });
  });

  it('⭐ DL2 — never by someone who sent ANY version of this file’s list; another file’s sender may', async () => {
    const id = await upload();
    const first = await sent(id);
    expect(await accept(id, first, asha)).toMatchObject({ outcome: 'refused', reason: 'is_sender' });
    expect(await sendBack(id, first, asha)).toMatchObject({ reason: 'is_sender' });
    expect(await sendBack(id, first)).toMatchObject({ outcome: 'done' });
    expect(await sendBack(id, first)).toMatchObject({ reason: 'already_sent_back' });
    const second = input(id, bina); // after "sent back" anyone may send: now the first checker
    expect(await inTx((c) => sendStatementList(c, second))).toMatchObject({ outcome: 'waiting' });
    expect(await accept(id, second.transcriptionId, asha)).toMatchObject({ reason: 'is_sender' }); // she sent version 1
    expect(await accept(id, second.transcriptionId, bina)).toMatchObject({ reason: 'is_sender' });
    expect(await inTx((c) => hasSentStatementList(bindScopedDb(c), { pariwarId, statementEventId: id, actorId: asha.actorId }))).toBe(true);
    expect(await accept(id, second.transcriptionId, { actorId: randomUUID(), actorName: 'Chitra' })).toMatchObject({ outcome: 'done' });
    expect(await states(id)).toEqual(['sent_back', 'accepted']);
  });

  it.each(['not_proved', 'not_finished'] as const)('AC5 — the system proved nothing (%s; 7.27): the count first, and the answer never says the right one', async (waitsFor) => {
    const id = await upload();
    const version = await sent(id, waitsFor);
    expect(await accept(id, version)).toMatchObject({ reason: 'count_required' });
    const wrong = await accept(id, version, bina, 3);
    expect(wrong).toEqual({ outcome: 'refused', reason: 'count_differs', poolId, cycleId: cycle.cycleId });
    expect(await linesOf(id)).toEqual([]);
    expect(await accept(id, version, bina, 2)).toMatchObject({ outcome: 'done' });
  });

  it('unknown, another Pariwar’s, not an upload, or another file’s version: one answer', async () => {
    const [id, other] = [await upload(), await upload()];
    const version = await sent(id);
    const { rows } = await pool.query<{ id: string }>(`SELECT event_id AS id FROM events_log WHERE stream_id = $1 AND event_type = 'pool.spawned'`, [poolId]);
    for (const wrong of [randomUUID(), rows[0]!.id]) {
      expect(await send(wrong)).toEqual({ outcome: 'not_found' });
      expect(await accept(wrong, version)).toEqual({ outcome: 'not_found' });
      expect(await close(wrong)).toEqual({ outcome: 'not_found' });
    }
    expect(await accept(other, version)).toEqual({ outcome: 'not_found' });
    const elsewhere = randomUUID();
    expect(await inTx((c) => sendStatementList(c, { ...input(id), pariwarId: toPariwarId(elsewhere) }), elsewhere)).toEqual({ outcome: 'not_found' });
    expect(await inTx((c) => findStoredStatement(bindScopedDb(c), { pariwarId: toPariwarId(elsewhere), statementEventId: id }), elsewhere)).toBeNull();
    await sendBack(id, version);
  });

  it('AC9 — closing: once, not while a list waits, not a file that was read, and "read in another statement" only when it was', async () => {
    const id = await upload();
    const version = await sent(id);
    expect(await close(id)).toMatchObject({ outcome: 'refused', reason: 'list_waits' });
    await sendBack(id, version);
    const [parsed, elsewhere, empty] = [await upload({ parsed: true }), await upload({ parsed: true, onPool: cycle.poolIds[1]! }), await upload()];
    const read = (statementEventId: string, onPool = poolId) => inTx((c) => appendStatementRead(c, { pariwarId, poolId: onPool, payload: { poolId: onPool, statementEventId, readAt: NOW.toISOString() } }));
    expect(await close(id, parsed)).toMatchObject({ reason: 'other_not_read' }); // not read yet
    await read(parsed);
    await read(elsewhere, cycle.poolIds[1]!);
    await send(empty, { waitsFor: null, lines: [] });
    await read(empty);
    for (const wrong of [id, elsewhere, empty, randomUUID()]) expect(await close(id, wrong)).toMatchObject({ reason: 'other_not_read' });
    expect(await close(id, parsed.toUpperCase())).toMatchObject({ outcome: 'closed' });
    expect(await close(id, parsed)).toMatchObject({ reason: 'already_closed' }); // the same act again: a lost answer
    expect(await close(id)).toMatchObject({ reason: 'file_not_waiting' }); // another reason is not "done"
    const byAnother = await inTx((c) => closeTranscriptionRequest(c, { pariwarId, statementEventId: id, reasonCode: 'read_in_another_statement', readStatementEventId: parsed, actorId: asha.actorId, now: NOW }));
    expect(byAnother).toMatchObject({ reason: 'file_not_waiting' }); // nor is another person's
    expect((await eventsAbout(id)).at(-1)).toEqual({
      event_type: 'reconciliation.transcription-closed', actor_id: bina.actorId, stream_id: poolId,
      payload: { poolId, statementEventId: id, reasonCode: 'read_in_another_statement', readStatementEventId: parsed, closedAt: NOW.toISOString() },
    });
    expect(await send(id)).toMatchObject({ reason: 'file_not_waiting' });
    expect(await close(parsed)).toMatchObject({ reason: 'file_not_waiting' });
    expect(await close(empty)).toMatchObject({ reason: 'already_transcribed' });
  });

  it('⭐ two people send at once; two accept at once; accept against close; send against close: one winner each time', async () => {
    const a = await upload();
    expect(await race((c) => sendStatementList(c, input(a)), (c) => sendStatementList(c, input(a, bina)))).toMatchObject([{ outcome: 'waiting' }, { outcome: 'refused', reason: 'another_waits' }]);
    const b = await upload();
    expect(await race((c) => sendStatementList(c, input(b, { waitsFor: null })), (c) => sendStatementList(c, input(b, { ...bina, waitsFor: null })))).toMatchObject([{ outcome: 'accepted' }, { reason: 'file_not_waiting' }]);
    expect(await linesOf(b)).toHaveLength(2);
    const same = input(await upload()); // the same act twice at once: a double click
    expect(await race((c) => sendStatementList(c, same), (c) => sendStatementList(c, same))).toMatchObject([{ outcome: 'waiting', replayed: false }, { outcome: 'waiting', replayed: true }]);

    const c1 = await upload();
    const version = await sent(c1);
    const chitra = { actorId: randomUUID(), actorName: 'Chitra' };
    expect(await race((c) => acceptIn(c, c1, version), (c) => acceptIn(c, c1, version, chitra))).toMatchObject([{ outcome: 'done' }, { reason: 'version_not_waiting' }]);
    expect(await linesOf(c1)).toHaveLength(2);

    const d = await upload();
    const waiting = await sent(d);
    expect(await race((c) => acceptIn(c, d, waiting), (c) => closeIn(c, d))).toMatchObject([{ outcome: 'done' }, { reason: 'already_transcribed' }]);
    const e = await upload();
    expect(await race((c) => closeIn(c, e), (c) => sendStatementList(c, input(e, { waitsFor: null })))).toMatchObject([{ outcome: 'closed' }, { reason: 'file_not_waiting' }]);
    expect(await linesOf(e)).toEqual([]);
    const f = await upload();
    expect(await race((c) => sendStatementList(c, input(f)), (c) => closeIn(c, f))).toMatchObject([{ outcome: 'waiting' }, { reason: 'list_waits' }]);
  });

  it('PURE — what a checker is told about each line', () => {
    const entered = new Set(['512345678901', '512345678902']);
    const lines = [LINES[0]!, LINES[1]!, { ...LINES[0]!, payment_number: '512345678902', amount_paise: 50_001 }, { ...LINES[0]!, payment_number: '512345678903', amount_paise: 1 }];
    expect(describeLinesForChecker(lines, entered, 500)).toEqual([
      { matchesAMember: true, amountDiffers: false }, { matchesAMember: false, amountDiffers: false }, { matchesAMember: true, amountDiffers: true }, { matchesAMember: false, amountDiffers: false },
    ]);
  });

  it('⭐ a list that waits holds nothing: the drive settles, and then its acceptance, a new list and a close are refused', async () => {
    const [id, other] = [await upload({ onPool: cycle.poolIds[1]! }), await upload({ onPool: cycle.poolIds[1]! })];
    const version = await sent(id);
    await inTx((c) => closeCycleAlert(c, { cycleId: cycle.cycleId as never, closeAt: CLOSE_AT }));
    const late = await upload({ parsed: true, onPool: cycle.poolIds[1]! });
    await inTx((c) => appendStatementRead(c, { pariwarId, poolId: cycle.poolIds[1]!, payload: { poolId: cycle.poolIds[1]!, statementEventId: late, readAt: NOW.toISOString() } }));
    const settle = (c: pg.PoolClient) => settleCycleIfReconciled(c, { cycleId: cycle.cycleId, now: new Date('2027-12-31T00:00:00Z') });
    expect(await race(settle, (c) => acceptIn(c, id, version))).toMatchObject([{ poolsSettled: 1 }, { outcome: 'refused', reason: 'drive_settled' }]);
    expect(await send(other)).toMatchObject({ reason: 'drive_settled' });
    expect(await close(other)).toMatchObject({ reason: 'drive_settled' });
    expect(await linesOf(id)).toEqual([]);
  });
});
