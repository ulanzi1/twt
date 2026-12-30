// Migrations 0262 and 0274 — `statement_transcriptions` (Story 7.17, AC11; Story 7.27): the four RLS cases, FORCE, the grants, each CHECK by its name, the triggers. Live DB;
// per-test ROLLBACK. ⭐ Every row that must be refused differs in ONE thing from a row that is accepted.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { TRANSCRIPTION_SEND_BACK_REASONS, TRANSCRIPTION_STATES, TRANSCRIPTION_WAITS } from '../../../src/schema/statement_transcriptions.js';
import { MAX_LIST_LINES } from '../../../src/reconciliation/statement-transcription-write.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';

const T = 'statement_transcriptions';
const SENDER = randomUUID();
const CHECKER = randomUUID();
const LINE = { date: '2026-12-02', amount_paise: 50_000, payment_number: '512345678901' };
const DOUBT = [{ code: 'number_missing', line: 0, date: '2026-12-02' }];

type Row = Record<string, unknown>;
/** A version that waits because of a doubt about a number. */
const waiting = (over: Row = {}): Row => ({
  transcription_id: randomUUID(), pariwar_id: PARIWAR_A, pool_id: randomUUID(), statement_event_id: randomUUID(), version_no: 1, lines: JSON.stringify([LINE]), line_count: 1,
  covers_from: '2026-12-01', covers_to: '2026-12-15', covers_entered: false, doubts: JSON.stringify(DOUBT), waits_for: 'numbers', content_digest: 'd', sent_by_actor_id: SENDER,
  sent_by_name: 'Asha', sent_at: new Date(), state: 'submitted', checked_by: null, checked_by_actor_id: null, checked_by_name: null, checked_at: null, send_back_reason: null, ...over,
});
const bySystem = (over: Row = {}): Row => waiting({ doubts: '[]', waits_for: null, state: 'accepted', checked_by: 'system', checked_at: new Date(), ...over });

/** Under a SAVEPOINT: the constraint's name, else the SQLSTATE, or the number of rows. */
async function attempt(text: string, params: unknown[] = []): Promise<string | number> {
  const { client } = getTx();
  await client.query('SAVEPOINT probe');
  try {
    const { rowCount } = await client.query(text, params);
    await client.query('RELEASE SAVEPOINT probe');
    return rowCount ?? 0;
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT probe');
    const { constraint, code } = err as { constraint?: string; code?: string };
    return constraint?.replace(`${T}_`, '') ?? code ?? 'unknown';
  }
}
const insert = (row: Row): Promise<string | number> => {
  const columns = Object.keys(row);
  return attempt(`INSERT INTO ${T} (${columns.join(', ')}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')})`, Object.values(row));
};
const decide = (row: Row, set: Row): Promise<string | number> => {
  const columns = Object.keys(set);
  return attempt(`UPDATE ${T} SET ${columns.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE transcription_id = $1`, [row['transcription_id'], ...Object.values(set)]);
};
const accepted: Row = { state: 'accepted', checked_by: 'person', checked_by_actor_id: CHECKER, checked_by_name: 'Bina', checked_at: new Date() };

describe.skipIf(!hasDatabase)('0262 — statement_transcriptions', () => {
  setupLiveDb();

  it('the four RLS cases: a Pariwar sees, adds and changes only its own', async () => {
    const [a, b] = [waiting(), waiting({ pariwar_id: PARIWAR_B })];
    expect([await insert(a), await insert(b)]).toEqual([1, 1]);
    const { client } = getTx();
    const { rows } = await client.query<{ f: boolean }>(`SELECT relforcerowsecurity AND relrowsecurity AS f FROM pg_class WHERE relname = '${T}'`);
    expect(rows[0]!.f).toBe(true);
    await enterAppScope(client, PARIWAR_A);
    const see = (row: Row) => attempt(`SELECT 1 FROM ${T} WHERE transcription_id = $1`, [row['transcription_id']]);
    expect([await see(a), await see(b)]).toEqual([1, 0]);
    expect(await insert(waiting({ pariwar_id: PARIWAR_B }))).toBe('42501');
    expect(await insert(waiting())).toBe(1);
    expect(await decide(b, accepted)).toBe(0);
    expect(await decide(a, accepted)).toBe(1);
  });

  it('without a scope there is nothing to see', async () => {
    await insert(waiting());
    expect(await attempt(`SELECT 1 FROM ${T}`)).toBeGreaterThan(0);
    await enterAppRoleNoScope(getTx().client);
    expect(await attempt(`SELECT 1 FROM ${T}`)).toBe(0);
  });

  it('the app may change only the check, and may delete nothing; the jobs login has no grant', async () => {
    const row = waiting();
    await insert(row);
    const { client } = getTx();
    const grants = await client.query<{ g: string }>(
      `SELECT grantee || ' ' || privilege_type AS g FROM information_schema.role_table_grants WHERE table_name = '${T}' AND grantee IN ('twt_app', 'twt_service') ORDER BY 1`,
    );
    expect(grants.rows.map((r) => r.g)).toEqual(['twt_app INSERT', 'twt_app SELECT']);
    const columns = await client.query<{ c: string }>(
      `SELECT column_name AS c FROM information_schema.column_privileges WHERE table_name = '${T}' AND grantee = 'twt_app' AND privilege_type = 'UPDATE' ORDER BY 1`,
    );
    expect(columns.rows.map((r) => r.c)).toEqual(['checked_at', 'checked_by', 'checked_by_actor_id', 'checked_by_name', 'send_back_reason', 'state']);
    await enterAppScope(client, PARIWAR_A);
    expect(await decide(row, { lines: '[]' })).toBe('42501');
    expect(await attempt(`DELETE FROM ${T}`)).toBe('42501');
  });

  it('what is accepted: one that waits, one the system accepted, a person’s yes, a person’s "sent back", 0 and 5,000 lines', async () => {
    expect(await insert(bySystem())).toBe(1);
    expect(await insert(bySystem({ lines: '[]', line_count: 0 }))).toBe(1);
    expect(await insert(bySystem({ lines: JSON.stringify(Array(MAX_LIST_LINES).fill(LINE)), line_count: MAX_LIST_LINES }))).toBe(1);
    for (const waits_for of TRANSCRIPTION_WAITS) {
      const row = waiting({ waits_for, doubts: waits_for === 'numbers' ? JSON.stringify(DOUBT) : '[]', covers_entered: ['not_proved', 'not_finished', 'days'].includes(waits_for) });
      expect([waits_for, await insert(row), await decide(row, accepted)]).toEqual([waits_for, 1, 1]);
    }
    for (const send_back_reason of TRANSCRIPTION_SEND_BACK_REASONS) {
      const row = waiting();
      await insert(row);
      expect(await decide(row, { ...accepted, state: 'sent_back', send_back_reason })).toBe(1);
    }
    expect(TRANSCRIPTION_STATES).toEqual(['submitted', 'accepted', 'sent_back']);
  });

  it.each<[string, Row, string]>([
    ['an unknown wait', waiting({ waits_for: 'other' }), 'waits_for_check'],
    ['a waiting row with a check on it', waiting({ checked_at: new Date() }), 'check_shape'],
    ['the system accepting a doubt', bySystem({ waits_for: 'numbers', doubts: JSON.stringify(DOUBT) }), 'system_waits_for_nothing'],
    ['waiting for nothing', waiting({ waits_for: null, doubts: '[]' }), 'system_waits_for_nothing'],
    ['the system with a name', bySystem({ checked_by_name: 'Bina' }), 'check_shape'],
    ['the system, days that staff entered', bySystem({ covers_entered: true }), 'waits_with_cause'],
    ['a doubt under another wait', waiting({ waits_for: 'always' }), 'waits_with_cause'],
    ['"numbers" without a doubt', waiting({ doubts: '[]' }), 'waits_with_cause'],
    ['a file that proves nothing, with days of its own', waiting({ waits_for: 'not_proved', doubts: '[]' }), 'waits_with_cause'],
    ['a check that did not finish, with days of its own (7.27)', waiting({ waits_for: 'not_finished', doubts: '[]' }), 'waits_with_cause'],
    ['a check that did not finish, with a doubt (7.27)', waiting({ waits_for: 'not_finished', covers_entered: true }), 'waits_with_cause'],
    ['"days" with days that nobody entered', waiting({ waits_for: 'days', doubts: '[]', covers_entered: false }), 'waits_with_cause'],
    ['"always" with days that staff entered', waiting({ waits_for: 'always', doubts: '[]', covers_entered: true }), 'waits_with_cause'],
    ['a count that is not the lines’', waiting({ line_count: 2 }), 'line_count_check'],
    ['lines that are no list', waiting({ lines: '{}', line_count: 0 }), 'line_count_check'],
    ['5,001 lines', waiting({ lines: JSON.stringify(Array(MAX_LIST_LINES + 1).fill(LINE)), line_count: MAX_LIST_LINES + 1 }), 'line_count_check'],
    ['days the wrong way round', waiting({ covers_from: '2026-12-16' }), 'covers_check'],
    ['a blank name', waiting({ sent_by_name: '  ' }), 'names_nonblank'],
    ['version 0', waiting({ version_no: 0 }), 'version_no_check'],
  ])('refused: %s', async (_name, row, constraint) => {
    expect(await insert(row)).toBe(constraint);
  });

  it.each<[string, Row, string]>([
    ['by its own sender', { ...accepted, checked_by_actor_id: SENDER }, 'checker_is_not_sender'],
    ['without a name', { ...accepted, checked_by_name: null }, 'check_shape'],
    ['with a blank one', { ...accepted, checked_by_name: ' ' }, 'names_nonblank'],
    ['as the system', { ...accepted, checked_by: 'system', checked_by_actor_id: null, checked_by_name: null }, 'system_waits_for_nothing'],
    ['with a reason to send back', { ...accepted, send_back_reason: 'line_wrong' }, 'check_shape'],
    ['sent back without a reason', { ...accepted, state: 'sent_back' }, 'check_shape'],
    ['sent back for another reason', { ...accepted, state: 'sent_back', send_back_reason: 'other' }, 'send_back_reason_check'],
    ['an unknown state', { ...accepted, state: 'done' }, 'check_shape'],
  ])('a check refused: %s', async (_name, set, constraint) => {
    const row = waiting();
    await insert(row);
    expect(await decide(row, set)).toBe(constraint);
  });

  it('one version waits at a time, a file is accepted once, and a version number is given once', async () => {
    const first = waiting();
    const { statement_event_id } = first;
    await insert(first);
    expect(await insert(waiting({ statement_event_id, version_no: 2 }))).toBe('one_submitted_uq');
    await decide(first, { ...accepted, state: 'sent_back', send_back_reason: 'line_wrong' });
    expect(await insert(waiting({ statement_event_id }))).toBe('version_uq');
    expect(await insert(bySystem({ statement_event_id, version_no: 2 }))).toBe(1);
    expect(await insert(bySystem({ statement_event_id, version_no: 3 }))).toBe('one_accepted_uq');
  });

  it('the triggers hold the OWNER too: a decided list never changes, what was sent never does, nothing is deleted, none is born decided by a person', async () => {
    const [open, done] = [waiting(), waiting()];
    await insert(open);
    await insert(done);
    await decide(done, accepted);
    expect(await decide(done, { state: 'sent_back', send_back_reason: 'line_wrong' })).toBe('P0001');
    expect(await decide(open, { ...accepted, lines: '[]', line_count: 0 })).toBe('P0001');
    expect(await decide(open, { covers_to: '2026-12-20' })).toBe('P0001');
    expect(await attempt(`DELETE FROM ${T} WHERE transcription_id = $1`, [open['transcription_id']])).toBe('P0001');
    expect(await attempt(`TRUNCATE ${T}`)).toBe('P0001');
    expect(await insert(waiting(accepted))).toBe('P0001');
  });
});
