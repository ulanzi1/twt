// Migrations 0265 and 0276 — Story 13.9's four tables and Story 13.9a's photos: isolation by Pariwar, FORCE, exact grants, exact CHECK vocabularies. Live DB; per-test ROLLBACK.
// What the jobs login can and cannot do is run, statement by statement, in `registration-draft/jobs.spec.ts`.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  REGISTRATION_DRAFT_SMS_DETAIL_PATTERN,
  REGISTRATION_DRAFT_SMS_LOCALES,
  REGISTRATION_DRAFT_SMS_OUTCOMES,
} from '../../../src/schema/registration_draft_sms_sends.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { expectSqlRejected } from '../field-worker/_fixtures.js';
import { enterAppRoleNoScope, enterAppScope, PARIWAR_A, PARIWAR_B, seedRoleGrant } from '../_helpers.js';
import { activeWorker, newNumber, photo, recordCode, signedInPerson, start } from '../registration-draft/_fixtures.js';
import * as drafts from '../../../src/registration-draft/index.js';

const TABLES = ['member_attribution_disowned', 'registration_draft_photos', 'registration_draft_refusals', 'registration_draft_sms_sends', 'registration_drafts'] as const;

describe.skipIf(!hasDatabase)('0265 — registration drafts', { timeout: 20_000 }, () => {
  setupLiveDb();
  const c = () => getTx().client;

  /** One row in every table, in this Pariwar, by the real writers. */
  async function oneOfEach(pariwarId: typeof PARIWAR_A): Promise<void> {
    await c().query('RESET ROLE');
    await seedRoleGrant(getTx().tx, pariwarId, { role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: pariwarId });
    const worker = await activeWorker(c(), pariwarId);
    await enterAppScope(c(), pariwarId);
    const number = newNumber();
    await start(c(), pariwarId, worker, { number });
    const memberId = await signedInPerson(c(), pariwarId, number);
    await drafts.acceptRegistrationDraft(c(), { pariwarId, memberId });
    await recordCode(c(), pariwarId, memberId, '424242');
    expect(await drafts.refuseRegistrationDraft(c(), { pariwarId, memberId }, () => Promise.resolve('424242'))).toMatchObject({ disowned: true });
    const { draft } = await start(c(), pariwarId, worker);
    await photo(c(), { pariwarId, fieldWorkerId: worker, draftId: draft.draftId });
  }

  it('each Pariwar sees its own rows only; with no scope, none; FORCE holds the owner too', async () => {
    await oneOfEach(PARIWAR_A);
    await oneOfEach(PARIWAR_B);
    for (const [scope, other] of [[PARIWAR_A, PARIWAR_B], [PARIWAR_B, PARIWAR_A]] as const) {
      await enterAppScope(c(), scope);
      for (const t of TABLES) {
        const { rows } = await c().query<{ own: boolean; other: boolean }>(`SELECT bool_or(pariwar_id = $1) AS own, bool_or(pariwar_id = $2) AS other FROM ${t}`, [scope, other]);
        expect(rows[0], t).toEqual({ own: true, other: false });
      }
    }
    await enterAppScope(c(), PARIWAR_A);
    expect((await c().query('DELETE FROM registration_drafts WHERE pariwar_id = $1', [PARIWAR_B])).rowCount).toBe(0);
    expect((await c().query('DELETE FROM registration_draft_refusals WHERE pariwar_id = $1', [PARIWAR_B])).rowCount).toBe(0);
    expect((await c().query('DELETE FROM registration_draft_photos WHERE pariwar_id = $1', [PARIWAR_B])).rowCount).toBe(0);
    expect((await c().query('UPDATE registration_draft_photos SET doomed_at = now() WHERE pariwar_id = $1', [PARIWAR_B])).rowCount).toBe(0);
    await expectSqlRejected(c(), `INSERT INTO registration_draft_photos (photo_id, pariwar_id, draft_id, kind, storage_object_key_ciphertext, byte_size) VALUES (gen_random_uuid(), $1, gen_random_uuid(), 'selfie', 'x', 1)`, [PARIWAR_B], '42501');
    await expectSqlRejected(c(), `INSERT INTO registration_draft_sms_sends (pariwar_id, draft_id, field_worker_id, started_audit_id) SELECT $1, gen_random_uuid(), field_worker_id, started_audit_id FROM registration_draft_sms_sends LIMIT 1`, [PARIWAR_B], '42501');
    await enterAppRoleNoScope(c());
    await c().query("SELECT set_config('app.pariwar_id', '', true)");
    for (const t of TABLES) expect((await c().query(`SELECT 1 FROM ${t}`)).rowCount, t).toBe(0);
    const forced = await c().query<{ n: number }>(`SELECT count(*)::int AS n FROM pg_class WHERE relname = ANY($1) AND relrowsecurity AND relforcerowsecurity`, [[...TABLES]]);
    expect(forced.rows[0]!.n).toBe(TABLES.length);
  });

  it('who may do what, exactly', async () => {
    const table = await c().query<{ t: string; r: string; may: string | null }>(
      `SELECT t, r, string_agg(p, ' ' ORDER BY p) FILTER (WHERE has_table_privilege(r, t, p)) AS may
         FROM unnest($1::text[]) t, unnest(ARRAY['twt_app', 'twt_service']) r, unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) p
        GROUP BY t, r ORDER BY t, r`,
      [[...TABLES]],
    );
    expect(table.rows.map((x) => [x.t, x.r, x.may])).toEqual([
      ['member_attribution_disowned', 'twt_app', 'SELECT'],
      ['member_attribution_disowned', 'twt_service', null],
      ['registration_draft_photos', 'twt_app', 'DELETE SELECT'],
      ['registration_draft_photos', 'twt_service', 'DELETE SELECT'],
      ['registration_draft_refusals', 'twt_app', 'DELETE INSERT SELECT'],
      ['registration_draft_refusals', 'twt_service', 'DELETE SELECT'],
      ['registration_draft_sms_sends', 'twt_app', 'SELECT'],
      ['registration_draft_sms_sends', 'twt_service', 'SELECT'],
      ['registration_drafts', 'twt_app', 'DELETE INSERT SELECT'],
      ['registration_drafts', 'twt_service', 'DELETE SELECT'],
    ]);
    const columns = await c().query<{ t: string; r: string; p: string; cs: string }>(
      `SELECT t, r, p, string_agg(a.column_name, ' ' ORDER BY a.column_name) AS cs
         FROM unnest($1::text[]) t, unnest(ARRAY['twt_app', 'twt_service']) r, unnest(ARRAY['INSERT', 'UPDATE']) p, information_schema.columns a
        WHERE a.table_name = t AND has_column_privilege(r, t, a.column_name, p) AND NOT has_table_privilege(r, t, p)
        GROUP BY t, r, p ORDER BY t, r, p`,
      [[...TABLES]],
    );
    expect(columns.rows.map((x) => [x.t, x.r, x.p, x.cs])).toEqual([
      ['member_attribution_disowned', 'twt_app', 'INSERT', 'attribution_id pariwar_id'],
      ['registration_draft_photos', 'twt_app', 'INSERT', 'byte_size draft_id kind pariwar_id photo_id storage_object_key_ciphertext'],
      ['registration_draft_photos', 'twt_app', 'UPDATE', 'doomed_at stored_at'],
      ['registration_draft_photos', 'twt_service', 'UPDATE', 'doomed_at'],
      ['registration_draft_sms_sends', 'twt_app', 'INSERT', 'draft_id field_worker_id pariwar_id started_audit_id'],
      ['registration_draft_sms_sends', 'twt_service', 'UPDATE', 'attempt_count claim_token detail locale outcome provider_message_id updated_at'],
      ['registration_drafts', 'twt_app', 'UPDATE', 'accepted_at accepted_member_id designation_ciphertext details_ciphertext nominees_ciphertext person_name_ciphertext stopped_at updated_at workplace_ciphertext'],
      ['registration_drafts', 'twt_service', 'UPDATE', 'updated_at'],
    ]);
    const worker = await c().query<{ c: string }>(
      `SELECT column_name AS c FROM information_schema.columns WHERE table_name = 'field_workers' AND has_column_privilege('twt_service', 'field_workers', column_name, 'SELECT') ORDER BY 1`,
    );
    expect(worker.rows.map((r) => r.c)).toEqual(['field_worker_id', 'name_ciphertext', 'pariwar_id']);
  });

  it('LOCKSTEP — the text’s outcomes, languages and detail grammar are the TypeScript ones; the grammar admits what the sweep writes', async () => {
    const def = async (name: string): Promise<string> =>
      (await c().query<{ d: string }>('SELECT pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conname = $1', [name])).rows[0]!.d;
    const literals = async (name: string): Promise<string[]> => [...(await def(name)).matchAll(/'([a-z_]+)'::text/g)].map((m) => m[1]!).sort();
    expect(await literals('registration_draft_sms_sends_outcome_check')).toEqual([...REGISTRATION_DRAFT_SMS_OUTCOMES].sort());
    expect(await literals('registration_draft_sms_sends_locale_check')).toEqual([...REGISTRATION_DRAFT_SMS_LOCALES].sort());
    expect(await def('registration_draft_sms_sends_detail_vocabulary_check')).toContain(`'${REGISTRATION_DRAFT_SMS_DETAIL_PATTERN}'`);
    for (const [text, ok] of [
      ['name_too_long', true], ['no_worker', true], ['exhausted:outcome_unknown:unknown:timeout', true], ['config:registration_started', true],
      ['no_code', false], ['Asha Devi', false], ['unknown:9812345678', false],
    ] as const) {
      const r = await c().query<{ ok: boolean }>('SELECT $1 ~ $2 AS ok', [text, REGISTRATION_DRAFT_SMS_DETAIL_PATTERN]);
      expect([text, r.rows[0]!.ok]).toEqual([text, ok]);
    }
  });

  it('no scope writes another Pariwar’s draft, refusal or disowned mark, nor changes its draft', async () => {
    await oneOfEach(PARIWAR_A);
    await oneOfEach(PARIWAR_B);
    const one = async (table: string): Promise<Record<string, unknown>> => {
      await c().query('RESET ROLE');
      return (await c().query<Record<string, unknown>>(`SELECT * FROM ${table} WHERE pariwar_id = $1 LIMIT 1`, [PARIWAR_B])).rows[0]!;
    };
    const draft = await one('registration_drafts');
    const mark = await one('member_attribution_disowned');
    await enterAppScope(c(), PARIWAR_A);
    await expectSqlRejected(
      c(),
      `INSERT INTO registration_drafts (draft_id, pariwar_id, field_worker_id, mobile_ciphertext, mobile_blind_index, person_name_ciphertext, started_at, expires_at)
       SELECT gen_random_uuid(), $1, $2, 'x', gen_random_uuid()::text, 'n', t, t + interval '720 hours' FROM (SELECT now() AS t) s`,
      [PARIWAR_B, draft['field_worker_id']],
      '42501',
    );
    await expectSqlRejected(
      c(),
      `INSERT INTO registration_draft_refusals (draft_id, pariwar_id, field_worker_id, mobile_ciphertext, mobile_blind_index, delete_after) VALUES (gen_random_uuid(), $1, $2, 'x', 'y', now())`,
      [PARIWAR_B, draft['field_worker_id']],
      '42501',
    );
    await expectSqlRejected(c(), `INSERT INTO member_attribution_disowned (attribution_id, pariwar_id) VALUES ($1, $2)`, [mark['attribution_id'], PARIWAR_B], '42501');
    expect((await c().query('UPDATE registration_drafts SET updated_at = now() WHERE draft_id = $1', [draft['draft_id']])).rowCount).toBe(0);
  });

  it('the foreign keys and the indexes, by their definitions', async () => {
    const keys = await c().query<{ n: string; d: string }>(
      `SELECT conname AS n, pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE contype = 'f' AND conrelid = ANY($1::regclass[]) ORDER BY conname`,
      [[...TABLES]],
    );
    const worker = 'FOREIGN KEY (pariwar_id, field_worker_id) REFERENCES field_workers(pariwar_id, field_worker_id)';
    expect(keys.rows.map((k) => [k.n, k.d])).toEqual([
      ['member_attribution_disowned_attribution_fk', 'FOREIGN KEY (attribution_id) REFERENCES member_attribution(attribution_id) ON DELETE CASCADE'],
      ['registration_draft_refusals_worker_fk', worker],
      ['registration_draft_sms_sends_worker_fk', worker],
      ['registration_drafts_accepted_member_fk', 'FOREIGN KEY (accepted_member_id) REFERENCES members(member_id)'],
      ['registration_drafts_worker_fk', worker],
    ]);
    const indexes = await c().query<{ n: string; d: string }>(
      `SELECT indexname AS n, regexp_replace(indexdef, '^CREATE (UNIQUE )?INDEX .* USING btree ', '\\1') AS d FROM pg_indexes
        WHERE tablename = ANY($1) AND indexname NOT LIKE '%_pkey' ORDER BY indexname`,
      [[...TABLES]],
    );
    expect(indexes.rows.map((i) => [i.n, i.d])).toEqual([
      ['registration_draft_photos_doomed_idx', expect.stringMatching(/^\(doomed_at, photo_id\) WHERE \(\(stored_at IS NOT NULL\) AND \(doomed_at IS NOT NULL\)\)$/)],
      ['registration_draft_photos_draft_idx', '(pariwar_id, draft_id)'],
      ['registration_draft_photos_never_stored_idx', expect.stringMatching(/^\(captured_at, photo_id\) WHERE \(stored_at IS NULL\)$/)],
      ['registration_draft_photos_one_held_uq', expect.stringMatching(/^UNIQUE \(draft_id, kind\) WHERE \(\(stored_at IS NOT NULL\) AND \(doomed_at IS NULL\)\)$/)],
      ['registration_draft_refusals_delete_after_idx', '(delete_after)'],
      ['registration_draft_refusals_mobile_idx', '(pariwar_id, mobile_blind_index)'],
      ['registration_draft_sms_sends_draft_uq', 'UNIQUE (draft_id)'],
      ['registration_draft_sms_sends_open_idx', expect.stringMatching(/^\(updated_at, send_id\) WHERE /)],
      ['registration_draft_sms_sends_worker_idx', '(pariwar_id, field_worker_id, created_at)'],
      ['registration_drafts_expires_at_idx', '(expires_at)'],
      ['registration_drafts_pariwar_mobile_uq', 'UNIQUE (pariwar_id, mobile_blind_index)'],
      ['registration_drafts_worker_idx', '(pariwar_id, field_worker_id, started_at DESC, draft_id DESC)'],
    ]);
  });

  it('the text’s row: a due one only to attempting or error, a held one never re-claimed, identity fixed, a finished one never moves (I9)', async () => {
    const worker = await activeWorker(c(), PARIWAR_A);
    await enterAppScope(c(), PARIWAR_A);
    const { draft } = await start(c(), PARIWAR_A, worker);
    // As the owner: no grant stands in the way, only the trigger and the CHECKs.
    await c().query('RESET ROLE');
    const update = (set: string): string => `UPDATE registration_draft_sms_sends SET ${set} WHERE draft_id = $1`;
    const refused = (set: string, code: string, constraint?: string) => expectSqlRejected(c(), update(set), [draft.draftId], code, constraint);
    await refused(`outcome = 'skipped_draft_gone'`, '23000');
    await refused('attempt_count = -1, outcome = \'attempting\', claim_token = \'a\'', '23514', 'registration_draft_sms_sends_attempt_count_check');
    await refused(`outcome = 'attempting'`, '23514', 'registration_draft_sms_sends_attempting_token_check');
    await refused(`outcome = 'attempting', claim_token = ''`, '23514', 'registration_draft_sms_sends_claim_token_check');
    await c().query(update(`outcome = 'attempting', claim_token = 'a'`), [draft.draftId]); // CONTROL
    await refused(`claim_token = 'b'`, '23000');
    for (const column of ['send_id', 'pariwar_id', 'draft_id', 'field_worker_id', 'started_audit_id']) {
      await refused(`outcome = 'due', ${column} = gen_random_uuid()`, '23000');
    }
    await refused(`outcome = 'due', created_at = created_at - interval '1 day'`, '23000');
    await refused(`outcome = 'accepted'`, '23514', 'registration_draft_sms_sends_accepted_provider_id_check');
    await refused(`outcome = 'error', detail = repeat('a', 201)`, '23514', 'registration_draft_sms_sends_detail_length_check');
    await c().query(update(`outcome = 'accepted', provider_message_id = 'm'`), [draft.draftId]); // CONTROL
    for (const set of [`outcome = 'due'`, `outcome = 'attempting', claim_token = 'c'`, 'updated_at = now()']) await refused(set, '23000');
  });

  it('the shapes the database refuses: a stopped row with a name, a live one without, half an acceptance, another length of life', async () => {
    const worker = await activeWorker(c(), PARIWAR_A);
    const insert = `INSERT INTO registration_drafts (draft_id, pariwar_id, field_worker_id, mobile_ciphertext, mobile_blind_index, person_name_ciphertext, started_at, expires_at, accepted_at, stopped_at)
                    VALUES (gen_random_uuid(), $1, $2, 'x', $3, $4, now(), now() + $5::interval, $6, $7)`;
    const row = (name: string | null, life: string, accepted: Date | null, stopped: Date | null) => [PARIWAR_A, worker, randomUUID(), name, life, accepted, stopped];
    await c().query(insert, row('n', '720 hours', null, null)); // CONTROL
    await c().query(insert, row(null, '720 hours', null, new Date())); // CONTROL
    const t = new Date();
    await expectSqlRejected(c(), insert, row('n', '720 hours', null, t), '23514', 'registration_drafts_stopped_bare_check');
    await expectSqlRejected(c(), insert, row(null, '720 hours', null, null), '23514', 'registration_drafts_live_named_check');
    await expectSqlRejected(c(), insert, row('n', '720 hours', t, null), '23514', 'registration_drafts_accepted_pair');
    await expectSqlRejected(c(), insert, row('n', '721 hours', null, null), '23514', 'registration_drafts_expires_check');
  });
});
