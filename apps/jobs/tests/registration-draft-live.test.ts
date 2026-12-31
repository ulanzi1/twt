// Story 13.9 and 13.9a — the two draft jobs, LIVE (AC5, AC12; the photos, AC10): the real domain, real audit lines, the fake KMS, a RECORDING gateway in place of MSG91 (no real SMS
// can run here). Own-committing; `apps/jobs` runs one file at a time. A tick sweeps the whole database, so every assertion names its own rows.
// The same statements under the production login's exact grants: `packages/domain/tests/integration/registration-draft/jobs.spec.ts`.

import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

import type { SmsAppClient, SmsGatewayMessage } from '@twt/channels';
import { SmsSendError } from '@twt/channels';
import { encryption, ids, registrationDraft as drafts, withPariwarScope } from '@twt/domain';
import { QUEUE_NAMES } from '@twt/queue';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildJobsEncryptionDeps } from '../src/deps.js';
import { registerRegistrationDraftPurgeCron, runRegistrationDraftPurge } from '../src/scheduler/registration-draft-purge.js';
import { REGISTRATION_DRAFT_SMS_TEMPLATES, renderRegistrationDraftSms } from '../src/scheduler/registration-draft-sms-templates.js';
import { registerRegistrationDraftSmsCron, type RegistrationDraftSmsDeps, runRegistrationDraftSmsTick } from '../src/scheduler/registration-draft-sms.js';
import { smsMemberName } from '../src/scheduler/sms-member-name.js';
import { captureLogs } from './_captured-logs.js';
import { codeOnly } from './_code-only.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const enc = buildJobsEncryptionDeps('registration-draft-live-pepper');
const TEMPLATE_ID = { hi: '64b0c0ffee0123456789abd1', en: '64b0c0ffee0123456789abd2' } as const;
const MOBILE = '+919812345678';

function gateway(answer: () => Promise<string> = () => Promise.resolve('req1')) {
  const calls: SmsGatewayMessage[] = [];
  const client: SmsAppClient = {
    isConfigured: () => true,
    messaging: () => ({
      send: (m) => {
        calls.push(m);
        return answer();
      },
    }),
  };
  return { client, calls };
}

describe.skipIf(!DATABASE_URL)('Story 13.9 — the draft jobs (live DB, own-committing)', { timeout: 60_000 }, () => {
  let pool: pg.Pool;
  const pariwars: ids.PariwarId[] = [];
  let alarms: string[];

  const clearQueue = () => pool.query(`UPDATE registration_draft_sms_sends SET outcome = 'error', detail = 'exhausted:expired' WHERE outcome IN ('due', 'attempting')`);
  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
  });
  beforeEach(async () => {
    alarms = [];
    await clearQueue();
  });
  afterAll(async () => {
    const c = await pool.connect();
    await c.query('BEGIN');
    await c.query("SET LOCAL session_replication_role = 'replica'");
    for (const t of ['registration_draft_photos', 'registration_draft_refusals', 'registration_draft_sms_sends', 'registration_drafts', 'field_workers', 'pariwar_passport']) {
      await c.query(`DELETE FROM ${t} WHERE pariwar_id = ANY($1::uuid[])`, [pariwars]);
    }
    await c.query('COMMIT');
    c.release();
    await pool.end();
  });

  async function started(o: { locale?: 'hi' | 'en' | null; workerName?: string; nameSealedFor?: string } = {}) {
    const pariwarId = ids.pariwarId(randomUUID());
    pariwars.push(pariwarId);
    const locale = o.locale === undefined ? 'en' : o.locale;
    if (locale !== null) {
      await pool.query(
        `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default) VALUES ($1, 'T', 'T', 'T', $2, $3)`,
        [pariwarId, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' }), locale],
      );
    }
    const fieldWorkerId = ids.fieldWorkerId(randomUUID());
    const name = encryption.serializeEnvelope(
      await encryption.encryptTier1(Buffer.from(o.workerName ?? 'Ramesh Kumar Sharma', 'utf-8'), { pariwarId: o.nameSealedFor ?? pariwarId, fieldClass: 'field_worker' }, enc.kms, enc.kekRef),
    );
    const c = await pool.connect();
    await c.query('BEGIN');
    await c.query("SET LOCAL session_replication_role = 'replica'");
    await c.query(
      `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id, registered_by_display,
                                  current_state, state_event_version, kyc_status, district, audit_id, approved_by_display)
       VALUES ($1, $2, $3, 'enc:v1:m', $4, $5, 'Seed', 'active', 1, 'completed', 'Patna', $6, 'Seed')`,
      [fieldWorkerId, pariwarId, name, `s-${fieldWorkerId}`, randomUUID(), randomUUID()],
    );
    await c.query('COMMIT');
    c.release();
    const draftId = ids.registrationDraftId(randomUUID());
    const scope = { pariwarId, fieldWorkerId, mobileBlindIndex: `idx-${draftId}` };
    const seal = (v: string) => drafts.sealDraftValue(v, { pariwarId, draftId }, enc);
    await withPariwarScope(pool, pariwarId, async (_db, client) => {
      const plan = await drafts.checkDraftStart(client, { ...scope, numberHeldByMember: false, numberHeldByWorker: false });
      if (plan.kind === 'existing') throw new Error('unreachable');
      await drafts.applyDraftStart(client, plan, { ...scope, sealedFor: draftId, personNameCiphertext: await seal('Asha Devi'), mobileCiphertext: await seal(MOBILE), auditId: randomUUID() });
    });
    return { pariwarId, fieldWorkerId, draftId };
  }

  const deps = (g: { client: SmsAppClient }, o: Partial<RegistrationDraftSmsDeps> = {}): RegistrationDraftSmsDeps => ({
    pool,
    encryption: enc,
    smsAppClient: g.client,
    resolveConfig: (key) => Promise.resolve(key.endsWith('.hi') ? TEMPLATE_ID.hi : key.endsWith('.en') ? TEMPLATE_ID.en : null),
    onAlarm: (m) => alarms.push(m),
    finaliseBackoffMs: [0, 0],
    ...o,
  });
  const send = async (draftId: string) => (await pool.query('SELECT send_id, outcome, detail, locale, attempt_count FROM registration_draft_sms_sends WHERE draft_id = $1', [draftId])).rows[0];
  const audits = async (draftId: string) =>
    (await pool.query<{ action: string }>('SELECT action FROM audit_log_entries WHERE resource_locator LIKE $1 ORDER BY seq', [`%/registration_draft/${draftId}`])).rows.map((r) => r.action);

  it.each(['hi', 'en'] as const)('sends one text in the Pariwar’s language (%s), naming the worker; one audit line for each value opened; never a second', async (locale) => {
    const d = await started({ locale });
    const g = gateway();
    expect(await runRegistrationDraftSmsTick(deps(g))).toEqual({ refused: false, lapsed: 0, claimed: 1 });
    await runRegistrationDraftSmsTick(deps(g));
    const row = await send(d.draftId);
    expect(row).toMatchObject({ outcome: 'accepted', detail: null, locale, attempt_count: 1 });
    const name = smsMemberName('Ramesh Kumar Sharma') as { boxes: readonly [string, string] };
    expect(g.calls).toHaveLength(1);
    expect(g.calls[0]).toMatchObject({ correlationId: `rd${String(row.send_id).replaceAll('-', '')}`, body: renderRegistrationDraftSms(locale, name.boxes) });
    expect(JSON.stringify(g.calls[0])).toContain('9812345678');
    expect(JSON.stringify(g.calls[0])).not.toContain('Asha'); // ⛔ the name typed for the person
    expect(await audits(d.draftId)).toEqual(['registration_draft.sms_worker_name_decrypted', 'registration_draft.sms_mobile_decrypted']);
    expect(alarms).toEqual([]);
  });

  it('two sweeps running together send each text once, whichever takes it (AC5)', async () => {
    const made = [await started(), await started(), await started(), await started()];
    const g = gateway(() => new Promise((resolve) => setTimeout(() => resolve('req1'), 50)));
    await Promise.all([runRegistrationDraftSmsTick(deps(g)), runRegistrationDraftSmsTick(deps(g))]);
    const rows = await Promise.all(made.map((m) => send(m.draftId)));
    for (const row of rows) expect(row).toMatchObject({ outcome: 'accepted', attempt_count: 1 });
    // A tick sweeps every Pariwar: only this test's own rows are counted. The forced overlap of two claims is in the domain's two-connection spec.
    const ours = rows.map((r) => `rd${String(r.send_id).replaceAll('-', '')}`);
    expect(g.calls.map((x) => x.correlationId).filter((id) => ours.includes(id as string)).sort()).toEqual([...ours].sort());
    expect(alarms.filter((a) => rows.some((r) => a.includes(String(r.send_id))))).toEqual([]);
  });

  it('a template id that is not set: the row ends there, the alarm says the person was not told, and nothing was opened', async () => {
    const d = await started();
    const g = gateway();
    await runRegistrationDraftSmsTick(deps(g, { resolveConfig: () => Promise.resolve(null) }));
    expect(await send(d.draftId)).toMatchObject({ outcome: 'error', detail: 'config:dlt_template_id_missing' });
    expect(alarms).toEqual([expect.stringContaining('the person was not told: error (config:dlt_template_id_missing)')]);
    expect(await audits(d.draftId)).toEqual([]);
    expect(g.calls).toEqual([]);
  });

  it('a draft refused, expired or stopped before the tick: skipped, no alarm, nothing opened; a suspended worker’s is sent', async () => {
    const gone = await started();
    await withPariwarScope(pool, gone.pariwarId, (db) => drafts.removeRegistrationDrafts(db, gone.pariwarId, [gone.draftId]));
    const suspended = await started();
    const c = await pool.connect();
    await c.query('BEGIN');
    await c.query("SET LOCAL session_replication_role = 'replica'");
    await c.query(`UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'under_review' WHERE field_worker_id = $1`, [suspended.fieldWorkerId]);
    await c.query('COMMIT');
    c.release();
    const g = gateway();
    await runRegistrationDraftSmsTick(deps(g));
    expect(await send(gone.draftId)).toMatchObject({ outcome: 'skipped_draft_gone', detail: null });
    expect(await audits(gone.draftId)).toEqual([]);
    expect(await send(suspended.draftId)).toMatchObject({ outcome: 'accepted' });
    expect(g.calls).toHaveLength(1);
    expect(alarms).toEqual([]);
  });

  it.each([
    ['a refused number', () => Promise.reject(new SmsSendError('x', null, -1, { errorClass: 'invalid_number', code: 'format' })), 'rejected_invalid_number', /^invalid_number:/, 'the person was not told', 'not_sent'],
    ['an answer that never came', () => Promise.reject(new SmsSendError('x', null, 503)), 'error', /^exhausted:outcome_unknown:api_unavailable:/, 'it is not known whether', 'unsure'],
  ] as const)('%s: final, alarmed, and the worker’s list then says so', async (_t, answer, outcome, detail, words, state) => {
    const d = await started();
    await runRegistrationDraftSmsTick(deps(gateway(answer)));
    const row = await send(d.draftId);
    expect(row.outcome).toBe(outcome);
    expect(row.detail).toMatch(detail);
    expect(alarms).toEqual([expect.stringContaining(words)]);
    const page = await withPariwarScope(pool, d.pariwarId, (_db, client) => drafts.pageOwnDrafts(client, d));
    expect(page.lines[0]!.text).toBe(state);
  });

  it('a throttled gateway: back to due, sent by a later tick; ten times, then final', async () => {
    const d = await started();
    const busy = () => Promise.reject(new SmsSendError('x', null, 429));
    await runRegistrationDraftSmsTick(deps(gateway(busy)));
    expect(await send(d.draftId)).toMatchObject({ outcome: 'due', detail: expect.stringMatching(/^rate_limited:/) as string, attempt_count: 1 });
    expect(alarms).toEqual([]);
    const again = async (attempts: number) => {
      const c = await pool.connect();
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(`UPDATE registration_draft_sms_sends SET attempt_count = $2, updated_at = now() - interval '1 day' WHERE draft_id = $1`, [d.draftId, attempts]);
      await c.query('COMMIT');
      c.release();
    };
    await again(drafts.REGISTRATION_DRAFT_SMS_MAX_ATTEMPTS - 1);
    await runRegistrationDraftSmsTick(deps(gateway(busy)));
    expect(await send(d.draftId)).toMatchObject({ outcome: 'error', detail: 'exhausted:attempts' });
    expect(alarms).toHaveLength(1);
  });

  it('a name too long for the two boxes even when shortened, one that cannot be read, a Pariwar with no language: not sent, each with its word', async () => {
    const words: [Awaited<ReturnType<typeof started>>, string][] = [
      [await started({ workerName: 'a'.repeat(61) }), 'name_too_long'],
      [await started({ nameSealedFor: randomUUID() }), 'identity_unreadable:key_rejected'],
      [await started({ locale: null }), 'config:pariwar_locale_missing'],
    ];
    const g = gateway();
    for (let n = 0; n < words.length; n += 1) await runRegistrationDraftSmsTick(deps(g));
    for (const [d, detail] of words) expect(await send(d.draftId)).toMatchObject({ outcome: 'error', detail });
    expect(g.calls).toEqual([]);
    expect(alarms).toHaveLength(3);
  });

  it('a crash after the claim: the lease ends it as unknown, never sent again; one due too long ends expired', async () => {
    const crashed = await started();
    await pool.query(`UPDATE registration_draft_sms_sends SET outcome = 'attempting', claim_token = 'dead' WHERE draft_id = $1`, [crashed.draftId]);
    const g = gateway();
    expect((await runRegistrationDraftSmsTick(deps(g, { leaseMs: -1000 }))).lapsed).toBe(1);
    expect(await send(crashed.draftId)).toMatchObject({ outcome: 'error', detail: 'exhausted:outcome_unknown' });
    const old = await started();
    await runRegistrationDraftSmsTick(deps(g, { maxAgeMs: -1000 }));
    expect(await send(old.draftId)).toMatchObject({ outcome: 'error', detail: 'exhausted:expired' });
    expect(g.calls).toEqual([]);
  });

  it('no number, name or template id in any alarm or log line', async () => {
    const logs = captureLogs();
    try {
      await started();
      await runRegistrationDraftSmsTick(deps(gateway(() => Promise.reject(new SmsSendError('Ramesh 9812345678', '9812345678', -1, { errorClass: 'invalid_number', code: '9812345678' })))));
      const all = [...alarms, logs.text()].join('\n');
      expect(all).toContain('the person was not told');
      for (const secret of ['9812345678', 'Ramesh', 'Asha', TEMPLATE_ID.en]) expect(all).not.toContain(secret);
    } finally {
      logs.restore();
    }
  });

  /** The bucket, in memory: `down` makes every delete fail, a name in `broken` only that one's. */
  function bucket() {
    const objects = new Set<string>();
    const asked: string[] = [];
    const state = { down: false, broken: new Set<string>() };
    const storage = {
      delete: (key: string) => {
        asked.push(key);
        if (state.down || state.broken.has(key)) return Promise.reject(new Error(`cannot delete ${key}`));
        objects.delete(key);
        return Promise.resolve();
      },
    };
    return { objects, asked, state, storage };
  }
  const purge = (o: { pool?: pg.Pool; storage?: ReturnType<typeof bucket>['storage']; onAlarm?: (m: string) => void } = {}) =>
    runRegistrationDraftPurge({ pool: o.pool ?? pool, storage: o.storage ?? bucket().storage, encryption: enc, onAlarm: o.onAlarm ?? ((m) => alarms.push(m)) });

  describe('the hourly deletion', () => {
    async function age(draftId: string, hours: number): Promise<void> {
      const c = await pool.connect();
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(`UPDATE registration_drafts SET started_at = started_at - $2 * interval '1 hour', expires_at = expires_at - $2 * interval '1 hour' WHERE draft_id = $1`, [draftId, hours]);
      await c.query('COMMIT');
      c.release();
    }
    const exists = async (table: string, draftId: string) => ((await pool.query(`SELECT 1 FROM ${table} WHERE draft_id = $1`, [draftId])).rowCount ?? 0) > 0;

    it('deletes what is past day 30, in every Pariwar, and what a refusal kept; one Pariwar’s failure stops no other and is tried again', async () => {
      const [old, stuck, young] = [await started(), await started(), await started()];
      await age(old.draftId, 721);
      await age(stuck.draftId, 721);
      await age(young.draftId, 719);
      await pool.query(
        `INSERT INTO registration_draft_refusals (draft_id, pariwar_id, field_worker_id, mobile_ciphertext, mobile_blind_index, delete_after)
         VALUES ($1, $2, $3, 'x', 'x', now() - interval '1 second'), ($4, $5, $6, 'x', 'x', now() + interval '1 day')`,
        [old.draftId, old.pariwarId, old.fieldWorkerId, young.draftId, young.pariwarId, young.fieldWorkerId],
      );
      // A Pariwar whose deletion fails: another transaction holds its row past this pool's patience.
      const impatient = new pg.Pool({ connectionString: DATABASE_URL, max: 3, options: '-c lock_timeout=200' });
      const holder = await pool.connect();
      await holder.query('BEGIN');
      await holder.query('SELECT 1 FROM registration_drafts WHERE draft_id = $1 FOR UPDATE', [stuck.draftId]);
      try {
        const run = await purge({ pool: impatient });
        expect(run.failed).toBe(1);
        expect(run.refusals).toBeGreaterThanOrEqual(1);
      } finally {
        await holder.query('ROLLBACK');
        holder.release();
        await impatient.end();
      }
      expect(alarms).toEqual([expect.stringContaining(`could not be deleted [code:55P03]; the next run tries again — pariwar ${stuck.pariwarId}`)]);
      expect([await exists('registration_drafts', old.draftId), await exists('registration_drafts', stuck.draftId), await exists('registration_drafts', young.draftId)]).toEqual([false, true, true]);
      expect([await exists('registration_draft_refusals', old.draftId), await exists('registration_draft_refusals', young.draftId)]).toEqual([false, true]);
      // The text's record outlives the draft: a late delivery report must find it (TR7).
      expect(await exists('registration_draft_sms_sends', old.draftId)).toBe(true);
      await purge();
      expect(await exists('registration_drafts', stuck.draftId)).toBe(false);
    });

    it('both jobs refuse a login that cannot see every row, and say so', async () => {
      const bound = new pg.Pool({ connectionString: DATABASE_URL, max: 3, options: '-c role=twt_app' });
      try {
        const old = await started();
        await age(old.draftId, 721);
        expect(await purge({ pool: bound })).toMatchObject({ refused: true, photos: 0 });
        expect(await runRegistrationDraftSmsTick(deps(gateway(), { pool: bound }))).toMatchObject({ refused: true });
        expect(alarms).toEqual([expect.stringContaining('rls_bound_role'), expect.stringContaining('rls_bound_role')]);
        expect(await exists('registration_drafts', old.draftId)).toBe(true);
      } finally {
        await bound.end();
      }
    });

    // ── Story 13.9a (AC10) — the photos ──
    type Draft = Awaited<ReturnType<typeof started>>;
    const keyOf = (d: Draft, photoId: string): string => `pariwar/${d.pariwarId}/registration-drafts/${photoId}`;
    /** As the API does it: the pending row, committed; then the object; then, unless it is left pending, held. */
    async function photo(b: ReturnType<typeof bucket>, d: Draft, kind: 'pan_card' | 'selfie', o: { pending?: boolean } = {}): Promise<ids.RegistrationDraftPhotoId> {
      const photoId = ids.registrationDraftPhotoId(randomUUID());
      const storageObjectKeyCiphertext = await drafts.sealDraftValue(keyOf(d, photoId), d, enc);
      await withPariwarScope(pool, d.pariwarId, async (_db, client) => {
        await drafts.checkDraftSave(client, d);
        await drafts.insertPendingDraftPhoto(client, { ...d, photoId, kind, storageObjectKeyCiphertext, byteSize: 9 });
      });
      b.objects.add(keyOf(d, photoId));
      if (o.pending !== true) {
        await withPariwarScope(pool, d.pariwarId, async (_db, client) => {
          await drafts.checkDraftSave(client, d);
          await drafts.applyDraftPhoto(client, d, { photoId, kind });
        });
      }
      return photoId;
    }
    async function agePhoto(photoId: string, minutes: number): Promise<void> {
      const c = await pool.connect();
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `UPDATE registration_draft_photos SET captured_at = captured_at - $2 * interval '1 minute', doomed_at = doomed_at - $2 * interval '1 minute' WHERE photo_id = $1`,
        [photoId, minutes],
      );
      await c.query('COMMIT');
      c.release();
    }
    /** What the run asked the store to delete of THIS draft's Pariwar: a run takes every Pariwar's, other files' included. */
    const askedOf = (b: ReturnType<typeof bucket>, ...ds: Draft[]): string[] => b.asked.filter((k) => ds.some((d) => k.includes(d.pariwarId)));
    const left = async (...photoIds: string[]): Promise<string[]> => {
      const { rows } = await pool.query<{ photo_id: string }>('SELECT photo_id FROM registration_draft_photos WHERE photo_id = ANY($1::uuid[])', [photoIds]);
      return photoIds.filter((id) => rows.some((r) => r.photo_id === id));
    };

    it('the photos of an expired draft go with it, a replaced one too; a held one of a live draft stays; the object before the row', async () => {
      const b = bucket();
      const [old, live] = [await started(), await started()];
      const [a, z] = [await photo(b, old, 'pan_card'), await photo(b, old, 'selfie')];
      const [replaced, held] = [await photo(b, live, 'pan_card'), await photo(b, live, 'pan_card')];
      await age(old.draftId, 721);
      const run = await purge({ storage: b.storage });
      expect(run.photos).toBeGreaterThanOrEqual(3);
      expect(await left(a, z, replaced, held)).toEqual([held]);
      expect([...b.objects]).toEqual([keyOf(live, held)]);
    });

    it('a delete that fails keeps the row and is tried again; one that always fails does not stop the others; after a day it is reported', async () => {
      const b = bucket();
      const d = await started();
      const [stuck, other] = [await photo(b, d, 'pan_card'), await photo(b, d, 'selfie')];
      await withPariwarScope(pool, d.pariwarId, (db) => drafts.removeRegistrationDrafts(db, d.pariwarId, [d.draftId]));
      b.state.broken.add(keyOf(d, stuck));
      const logs = captureLogs();
      try {
        expect((await purge({ storage: b.storage })).photosFailed).toBeGreaterThanOrEqual(1);
        expect(alarms.filter((a) => a.includes(stuck))).toEqual([]);
        expect(await left(stuck, other)).toEqual([stuck]);
        expect(b.asked.filter((k) => k === keyOf(d, stuck))).toHaveLength(1); // once a run
        await agePhoto(stuck, 24 * 60 + 1);
        expect((await purge({ storage: b.storage })).photosStuck).toBeGreaterThanOrEqual(1);
        expect(alarms.filter((a) => a.includes(stuck))).toEqual([expect.stringContaining(`photo ${stuck} should have been deleted over a day ago`)]);
        expect([...alarms, logs.text()].join('\n')).not.toContain('registration-drafts/'); // ⛔ the key, which the store's own error quotes
      } finally {
        logs.restore();
      }
      b.state.broken.clear();
      await purge({ storage: b.storage });
      expect([await left(stuck), [...b.objects]]).toEqual([[], []]);
    });

    it('one never confirmed stored is left alone for an hour, its draft refused or not; then its object goes and a late upload is refused', async () => {
      const b = bucket();
      const [refused, open] = [await started(), await started()];
      const [mid, abandoned] = [await photo(b, refused, 'pan_card', { pending: true }), await photo(b, open, 'pan_card', { pending: true })];
      await withPariwarScope(pool, refused.pariwarId, (db) => drafts.removeRegistrationDrafts(db, refused.pariwarId, [refused.draftId]));
      await purge({ storage: b.storage });
      expect([await left(mid, abandoned), askedOf(b, refused, open)]).toEqual([[mid, abandoned], []]);
      for (const id of [mid, abandoned]) await agePhoto(id, 61);
      b.state.down = true;
      await purge({ storage: b.storage });
      // Its object may or may not be there now. So the upload that comes back is refused, and no draft shows a photo that is gone.
      await expect(
        withPariwarScope(pool, open.pariwarId, async (_db, client) => {
          await drafts.checkDraftSave(client, open);
          await drafts.applyDraftPhoto(client, open, { photoId: abandoned, kind: 'pan_card' });
        }),
      ).rejects.toBeInstanceOf(drafts.RegistrationDraftChangedMeanwhileError);
      b.state.down = false;
      await purge({ storage: b.storage });
      expect([await left(mid, abandoned), [...b.objects]]).toEqual([[], []]);
    });

    it.each([
      ['the expired drafts cannot be read', 'FROM registration_drafts WHERE expires_at', 'the expired registrations could not be read'],
      ['the old refusals cannot be deleted', 'DELETE FROM registration_draft_refusals', 'what old refusals kept could not be deleted'],
    ])('%s: the run says so, and the photos are deleted all the same', async (_what, sql, words) => {
      const b = bucket();
      const d = await started();
      const doomed = await photo(b, d, 'pan_card');
      await withPariwarScope(pool, d.pariwarId, (db) => drafts.removeRegistrationDrafts(db, d.pariwarId, [d.draftId]));
      const faulty = new Proxy(pool, {
        get(target, prop) {
          if (prop === 'query') {
            return (text: unknown, ...rest: unknown[]) =>
              typeof text === 'string' && text.includes(sql)
                ? Promise.reject(Object.assign(new Error('planted'), { code: '57014' }))
                : (target.query as (...a: unknown[]) => unknown).call(target, text, ...rest);
          }
          const value = Reflect.get(target, prop, target) as unknown;
          return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
        },
      }) as pg.Pool;
      const run = await purge({ pool: faulty, storage: b.storage });
      expect(run.failed).toBeGreaterThanOrEqual(1);
      expect(alarms).toEqual(expect.arrayContaining([expect.stringContaining(`${words} [code:57014]`)]));
      expect([await left(doomed), [...b.objects]]).toEqual([[], []]);
    });

    it('a used photo is the person’s: its row has gone, and no run touches its object (P4)', async () => {
      const b = bucket();
      const d = await started();
      const used = await photo(b, d, 'pan_card');
      await withPariwarScope(pool, d.pariwarId, (_db, client) => drafts.deleteUsedDraftPhoto(client, { pariwarId: d.pariwarId, photoId: used }));
      await age(d.draftId, 721);
      await purge({ storage: b.storage });
      expect([askedOf(b, d), [...b.objects]]).toEqual([[], [keyOf(d, used)]]);
    });
  });

  it('registration and boot: each queue, its cron, one at a time; one pool of their own, ended at both shutdown sites', async () => {
    const boss = { createQueue: vi.fn(async () => undefined), work: vi.fn(async () => 'w'), schedule: vi.fn(async () => undefined) };
    await registerRegistrationDraftSmsCron(boss as never, deps(gateway()), { tz: 'Asia/Kolkata' });
    await registerRegistrationDraftPurgeCron(boss as never, { pool, storage: bucket().storage, encryption: enc });
    expect(boss.schedule.mock.calls).toEqual([
      [QUEUE_NAMES.REGISTRATION_DRAFT_SMS, '* * * * *', {}, { tz: 'Asia/Kolkata' }],
      [QUEUE_NAMES.REGISTRATION_DRAFT_PURGE, '17 * * * *', {}, { tz: 'Asia/Kolkata' }],
    ]);
    for (const call of boss.work.mock.calls as unknown[][]) expect(call[1]).toEqual({ localConcurrency: 1 });
    const boot = codeOnly(readFileSync(new URL('../src/boot.ts', import.meta.url), 'utf8')).replace(/\s+/g, ' ');
    expect(boot).toMatch(/const \{ pool: registrationDraftPool \} = createDb\(connectionString, \{ max: 3, logger: false \}\)/);
    expect(boot.match(/registrationDraftPool\.end\(\)/g)).toHaveLength(2);
    expect(boot).toMatch(/registerRegistrationDraftSmsCron\(boss, \{ pool: registrationDraftPool, encryption: jobsEncryption, smsAppClient: contributionProviders\.smsAppClient, resolveConfig: resolveSmsDltConfig,/);
    expect(boot).toMatch(/registerRegistrationDraftPurgeCron\(boss, \{ pool: registrationDraftPool, storage: resolveIdentityDocumentStorage\(process\.env\), encryption: jobsEncryption \}, \{ cron: REGISTRATION_DRAFT_PURGE_CRON/);
    expect(REGISTRATION_DRAFT_SMS_TEMPLATES.en.dltTemplateIdConfigKey).toBe('sms.dlt.template_id.field_worker.registration_started.en');
  });
});
