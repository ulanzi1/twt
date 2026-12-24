// Story 13.6 (Task 2.4; AC1, AC3, AC6 (c); I3, I4, I6) — the pattern STORE (`field-worker/signals.ts`), live. Per-test ROLLBACK. The
// sweep's write (`openSignal`) runs on the OWNER posture (the jobs login is BYPASSRLS); the officers' reads and review run as `twt_app`
// under the Pariwar's scope (RLS on), as the API makes them.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { FieldWorkerCursorInvalidError } from '../../../src/field-worker/errors.js';
import {
  FieldWorkerSignalAlreadyOpenError,
  FieldWorkerSignalAlreadyReviewedError,
  FieldWorkerSignalNotFoundError,
  FieldWorkerSignalScopeMismatchError,
  countOpenSignals,
  listSignals,
  openSignal,
  reviewSignal,
} from '../../../src/field-worker/signals.js';
import { fieldWorkerId as toFieldWorkerId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { caught } from '../attribution-code/_fixtures.js';
import { ownerScope, workerWithCode } from '../attribution-code/_signal-fixtures.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope } from '../_helpers.js';

const A = toPariwarId(PARIWAR_A);
const B = toPariwarId(PARIWAR_B);
const code = (): string => String(100000 + Math.floor(Math.random() * 899999));

describe.skipIf(!hasDatabase)('Story 13.6 — the pattern store (live)', () => {
  setupLiveDb();

  /** Open a pattern as the sweep does (owner posture, scoped) — `observed` doubles as an order marker. */
  async function open(p: typeof A, w: string, kind: 'many_signups' | 'few_identity_checked' = 'many_signups', observed = 25): Promise<string> {
    const { client } = getTx();
    await ownerScope(client, p);
    const now = (await client.query<{ n: Date }>('SELECT now() AS n')).rows[0]!.n;
    const r = await openSignal(client, {
      pariwarId: p,
      signalId: randomUUID(),
      fieldWorkerId: toFieldWorkerId(w),
      kind,
      windowFrom: new Date(now.getTime() - 86_400_000),
      windowTo: now,
      observed,
      checked: kind === 'few_identity_checked' ? 1 : null,
      thresholdCount: 20,
      thresholdPercent: kind === 'few_identity_checked' ? 25 : null,
    });
    return r.signalId;
  }
  const review = (p: typeof A, w: string, signalId: string, outcome: 'has_reason' | 'partly_explained' | 'concern_confirmed' = 'partly_explained') =>
    reviewSignal(getTx().client, {
      pariwarId: p,
      fieldWorkerId: toFieldWorkerId(w),
      signalId,
      outcome,
      context: null,
      noteCiphertext: 'enc:v1:sealed-note',
      reviewedBy: randomUUID(),
      reviewedByDisplay: 'Meera Pariwar-Admin',
    });

  it('openSignal snapshots the numbers and thresholds; a second OPEN of the same (worker, kind) throws AlreadyOpen; the other kind opens', async () => {
    const { client } = getTx();
    const w = await workerWithCode(client, A, code());
    const id = await open(A, w);
    const row = (await client.query('SELECT kind, observed, checked, threshold_count, threshold_percent, status FROM field_worker_signals WHERE signal_id = $1', [id])).rows[0];
    expect(row).toEqual({ kind: 'many_signups', observed: 25, checked: null, threshold_count: 20, threshold_percent: null, status: 'open' });
    await client.query('SAVEPOINT again');
    expect(await caught(() => open(A, w))).toBeInstanceOf(FieldWorkerSignalAlreadyOpenError);
    await client.query('ROLLBACK TO SAVEPOINT again');
    expect(await open(A, w, 'few_identity_checked')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('I4 — openSignal on the OWNER posture: a worker of ANOTHER Pariwar is refused by the composite FK; a scope mismatch is refused before SQL', async () => {
    const { client } = getTx();
    const inB = await workerWithCode(client, B, code());
    await client.query('SAVEPOINT cross_tenant');
    const e = (await caught(() => open(A, inB))) as { code?: string; cause?: { code?: string } };
    await client.query('ROLLBACK TO SAVEPOINT cross_tenant');
    expect(e.code ?? e.cause?.code).toBe('23503');
    await ownerScope(client, B);
    expect(
      await caught(() =>
        openSignal(client, {
          pariwarId: A,
          signalId: randomUUID(),
          fieldWorkerId: toFieldWorkerId(inB),
          kind: 'many_signups',
          windowFrom: new Date(Date.now() - 1000),
          windowTo: new Date(),
          observed: 1,
          checked: null,
          thresholdCount: 1,
          thresholdPercent: null,
        }),
      ),
    ).toBeInstanceOf(FieldWorkerSignalScopeMismatchError);
  });

  it('listSignals (as twt_app): the worker’s CURRENT name ciphertext / state / district; opened_at DESC, signal_id DESC; keyset pages; open by default', async () => {
    const { client } = getTx();
    const ws = [await workerWithCode(client, A, code()), await workerWithCode(client, A, code(), { district: 'Gaya' }), await workerWithCode(client, A, code())];
    const ids: string[] = [];
    for (const w of ws) ids.push(await open(A, w));
    ids.push(await open(A, ws[0]!, 'few_identity_checked'));
    await enterAppScope(client, A);
    const all = await listSignals(client, { pariwarId: A, limit: 25 });
    const mine = all.items.filter((r) => ids.includes(r.signalId));
    expect(mine).toHaveLength(4);
    // One transaction ⇒ one `now()` ⇒ every opened_at ties; the order falls to signal_id DESC.
    expect(mine.map((r) => r.signalId)).toEqual([...ids].sort().reverse());
    const r0 = mine.find((r) => r.fieldWorkerId === ws[1])!;
    expect(r0).toMatchObject({ nameCiphertext: 'enc:v1:seed-name', fieldWorkerState: 'active', district: 'Gaya', status: 'open', review: null });
    const p1 = await listSignals(client, { pariwarId: A, limit: 2 });
    expect(p1.items).toHaveLength(2);
    expect(p1.nextCursor).not.toBeNull();
    const p2 = await listSignals(client, { pariwarId: A, limit: 25, cursor: p1.nextCursor! });
    expect(p2.items.map((r) => r.signalId)).not.toContain(p1.items[0]!.signalId);
    expect([...p1.items, ...p2.items].map((r) => r.signalId)).toEqual(all.items.map((r) => r.signalId));
    expect(await caught(() => listSignals(client, { pariwarId: A, cursor: 'not-a-cursor' }))).toBeInstanceOf(FieldWorkerCursorInvalidError);
  });

  it('listSignals filters: the CURRENT district, one worker, status open / reviewed / all; countOpenSignals scoped the same', async () => {
    const { client } = getTx();
    const patna = await workerWithCode(client, A, code());
    const gaya = await workerWithCode(client, A, code(), { district: 'Gaya' });
    const s1 = await open(A, patna);
    const s2 = await open(A, gaya);
    const s3 = await open(A, gaya, 'few_identity_checked');
    await enterAppScope(client, A);
    await review(A, gaya, s3);
    const ids = async (o: Parameters<typeof listSignals>[1]) => (await listSignals(client, o)).items.map((r) => r.signalId).filter((x) => [s1, s2, s3].includes(x)).sort();
    expect(await ids({ pariwarId: A, district: 'Gaya' })).toEqual([s2]);
    expect(await ids({ pariwarId: A, district: 'Gaya', status: 'all' })).toEqual([s2, s3].sort());
    expect(await ids({ pariwarId: A, status: 'reviewed' })).toEqual([s3]);
    expect(await ids({ pariwarId: A, fieldWorkerId: toFieldWorkerId(patna) })).toEqual([s1]);
    expect(await ids({ pariwarId: A, district: 'Ga\u0000ya' })).toEqual([]);
    const before = await countOpenSignals(client, { pariwarId: A, district: 'Gaya' });
    expect(before).toBeGreaterThanOrEqual(1);
    // The CURRENT district: move the Gaya worker to Patna (guarded column) — its open pattern now counts in Patna, ⛔ Gaya.
    await client.query('RESET ROLE');
    await client.query("SET LOCAL app.field_worker_state_writer = 'on'");
    await client.query("UPDATE field_workers SET district = 'Patna', state_event_version = state_event_version + 1 WHERE field_worker_id = $1", [gaya]);
    await client.query("SET LOCAL app.field_worker_state_writer = 'off'");
    await enterAppScope(client, A);
    expect(await countOpenSignals(client, { pariwarId: A, district: 'Gaya' })).toBe(before - 1);
    expect(await ids({ pariwarId: A, district: 'Patna' })).toEqual([s1, s2].sort());
  });

  it('I4 — as twt_app, another Pariwar’s patterns are invisible (RLS) and the read refuses a scope mismatch', async () => {
    const { client } = getTx();
    const inB = await workerWithCode(client, B, code());
    const sB = await open(B, inB);
    await enterAppScope(client, A);
    expect((await listSignals(client, { pariwarId: A, status: 'all' })).items.map((r) => r.signalId)).not.toContain(sB);
    expect(await caught(() => listSignals(client, { pariwarId: B }))).toBeInstanceOf(FieldWorkerSignalScopeMismatchError);
    expect(await caught(() => countOpenSignals(client, { pariwarId: B }))).toBeInstanceOf(FieldWorkerSignalScopeMismatchError);
  });

  it('I6 — reviewSignal records ONCE (outcome, reviewer name, the sealed note); a second review → AlreadyReviewed; another worker’s id → NotFound; the review then reads back', async () => {
    const { client } = getTx();
    const w = await workerWithCode(client, A, code());
    const other = await workerWithCode(client, A, code());
    const s = await open(A, w);
    await enterAppScope(client, A);
    expect(await caught(() => review(A, other, s))).toBeInstanceOf(FieldWorkerSignalNotFoundError);
    expect(await caught(() => review(A, w, randomUUID()))).toBeInstanceOf(FieldWorkerSignalNotFoundError);
    const done = await review(A, w, s, 'concern_confirmed');
    expect(done.reviewedAt).toBeInstanceOf(Date);
    expect(await caught(() => review(A, w, s, 'has_reason'))).toBeInstanceOf(FieldWorkerSignalAlreadyReviewedError);
    const row = (await listSignals(client, { pariwarId: A, status: 'reviewed', fieldWorkerId: toFieldWorkerId(w) })).items[0]!;
    expect(row.review).toEqual({
      outcome: 'concern_confirmed',
      context: null,
      noteCiphertext: 'enc:v1:sealed-note',
      reviewedAt: done.reviewedAt,
      reviewedByDisplay: 'Meera Pariwar-Admin',
    });
    // The review changed NOTHING about the worker (I1): still active, same version.
    const fw = (await client.query('SELECT current_state, state_event_version::int AS v FROM field_workers WHERE field_worker_id = $1', [w])).rows[0];
    expect(fw).toEqual({ current_state: 'active', v: 3 });
  });

  it('I7 (0247) — reviewSignal stamps the DATABASE clock (reviewedAt = the transaction’s now(), ≥ opened_at); a hand-written future or pre-opening stamp, as twt_app, is refused by the guard and the pattern stays reviewable', async () => {
    const { client } = getTx();
    const w = await workerWithCode(client, A, code());
    const s = await open(A, w);
    await enterAppScope(client, A);
    for (const stamp of ["now() + interval '1 hour'", "now() - interval '1 hour'"]) {
      await client.query('SAVEPOINT stamp');
      const err = (await caught(() =>
        client.query(
          `UPDATE field_worker_signals SET status = 'reviewed', reviewed_at = ${stamp}, reviewed_by = gen_random_uuid(), reviewed_by_display = 'X', outcome = 'has_reason', note_ciphertext = 'v1:x' WHERE signal_id = $1`,
          [s],
        ),
      )) as { code?: string; message: string };
      await client.query('ROLLBACK TO SAVEPOINT stamp');
      expect(err.code, stamp).toBe('P0001');
      expect(err.message, stamp).toContain('a review is stamped by the database clock');
    }
    const done = await review(A, w, s); // CONTROL — the domain's own write is admitted by the same guard
    const clock = (await client.query<{ n: Date; opened: Date }>('SELECT now() AS n, (SELECT opened_at FROM field_worker_signals WHERE signal_id = $1) AS opened', [s])).rows[0]!;
    expect(done.reviewedAt.getTime()).toBe(clock.n.getTime());
    expect(done.reviewedAt.getTime()).toBeGreaterThanOrEqual(clock.opened.getTime());
  });

  it('a scrubbed review (row 13-1e’s shape — owner, triggers off) reads back with a NULL note', async () => {
    const { client } = getTx();
    const w = await workerWithCode(client, A, code());
    const s = await open(A, w);
    await enterAppScope(client, A);
    await review(A, w, s);
    await client.query('RESET ROLE');
    await client.query("SET LOCAL session_replication_role = 'replica'");
    await client.query('UPDATE field_worker_signals SET note_ciphertext = NULL, note_scrubbed_at = now() WHERE signal_id = $1', [s]);
    await client.query("SET LOCAL session_replication_role = 'origin'");
    await enterAppScope(client, A);
    expect((await listSignals(client, { pariwarId: A, status: 'reviewed', fieldWorkerId: toFieldWorkerId(w) })).items[0]!.review?.noteCiphertext).toBeNull();
  });
});
