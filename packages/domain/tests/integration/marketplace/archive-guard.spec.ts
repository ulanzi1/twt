// Story 12.6 — migration 0230 (AC1; Decision `2026-12-04-552` QE3, QE8; 12.1 carried items C2 (d), RVD4). Live DB.
//
// The two partial indexes of the archive sweep's due scan are pinned by DEFINITION (`pg_indexes.indexdef` — TR5: ⛔ an
// EXPLAIN-based proof), and each of the guard's two new rules is proven to be the rule that FIRED: rules (a)–(e) raise
// the same ERRCODE (`P0001`) and the same message prefix, so a leg that asserted only those would pass for the wrong
// reason. Each refusal is asserted by its OWN text, and each has a control — the identical statement on a row the rule
// does not cover PASSES — so the leg can fail. Rolled-back transactions only (`setupLiveDb`); ⛔ ALTER of the table.

import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX } from '../../../src/marketplace/errors.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope } from '../_helpers.js';
import { RAW_INSERT_SQL, rawInsertParams, seedPartner } from './_fixtures.js';

const GUARD_ON = "SET LOCAL app.marketplace_module_state_writer = 'on'";

/** The text only rule (f) carries — ⛔ the shared prefix. */
const RULE_F_TEXT = 'an archived module is terminal (Story 12.6 QE8)';
/** The text only rule (g) carries. */
const RULE_G_TEXT = 'a place is taken only on an active module (Story 12.6 QE8)';

/** Run `text` in a savepoint; return the pg error (or null when it passed). The transaction stays usable either way. */
async function attempt(client: pg.PoolClient, text: string, params: unknown[]): Promise<{ code?: string; message?: string } | null> {
  await client.query('SAVEPOINT archive_guard_attempt');
  let caught: { code?: string; message?: string } | null = null;
  try {
    await client.query(text, params);
  } catch (e) {
    caught = e as { code?: string; message?: string };
  }
  await client.query(caught === null ? 'RELEASE SAVEPOINT archive_guard_attempt' : 'ROLLBACK TO SAVEPOINT archive_guard_attempt');
  return caught;
}

/** Expect `text` to be refused by the guard rule whose own text is `ruleText`. */
async function expectRefusedByRule(client: pg.PoolClient, text: string, params: unknown[], ruleText: string): Promise<void> {
  const err = await attempt(client, text, params);
  expect(err, `expected a refusal from: ${text}`).not.toBeNull();
  expect(err!.code).toBe('P0001');
  expect(err!.message!.startsWith(MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX)).toBe(true);
  expect(err!.message).toContain(ruleText);
}

/** Expect `text` to PASS (the control). */
async function expectPasses(client: pg.PoolClient, text: string, params: unknown[]): Promise<void> {
  const err = await attempt(client, text, params);
  expect(err, `expected to pass: ${text} — got ${err?.code} ${err?.message}`).toBeNull();
}

/** A guarded genesis row (draft, version 1, places = capacity) walked to `state` by guarded state changes. Guard left ON. */
async function seedIn(
  client: pg.PoolClient,
  state: 'draft' | 'scheduled' | 'active' | 'archived',
  capacity: number | null = 5,
): Promise<string> {
  const id = randomUUID();
  await client.query(GUARD_ON);
  await client.query(RAW_INSERT_SQL, rawInsertParams(id, PARIWAR_A, { partnerId: await seedPartner(client, PARIWAR_A), capacity }));
  const step = (to: string, reason: string | null = null): Promise<pg.QueryResult> =>
    client.query(
      `UPDATE marketplace_modules SET current_state = $2, archive_reason = $3,
              state_event_version = state_event_version + 1, updated_at = now() WHERE module_id = $1`,
      [id, to, reason],
    );
  if (state === 'scheduled') await step('scheduled');
  if (state === 'active' || state === 'archived') await step('active');
  if (state === 'archived') await step('archived', 'valid_until_reached');
  return id;
}

/** Every earlier rule allows this: manifest unchanged, version + 1, places and state unchanged. */
const TOUCH = 'UPDATE marketplace_modules SET updated_at = now(), state_event_version = state_event_version + 1 WHERE module_id = $1';
/** Every earlier rule allows this: one place taken, state unchanged, version + 1. */
const TAKE_ONE = `UPDATE marketplace_modules SET slots_remaining = slots_remaining - 1,
                         state_event_version = state_event_version + 1 WHERE module_id = $1`;

describe.skipIf(!hasDatabase)('migration 0230 — the archive sweep’s indexes (AC1; QE3)', () => {
  setupLiveDb();

  it('arm 1: (valid_until) over every NON-archived module; arm 2: (module_id) over active modules at 0 places', async () => {
    const { client } = getTx();
    const r = await client.query<{ indexname: string; indexdef: string }>(
      `SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'marketplace_modules'
          AND indexname IN ('marketplace_modules_unarchived_valid_until_idx', 'marketplace_modules_active_no_places_idx')
        ORDER BY indexname`,
    );
    expect(r.rows.map((x) => x.indexdef)).toEqual([
      'CREATE INDEX marketplace_modules_active_no_places_idx ON public.marketplace_modules USING btree (module_id) ' +
        "WHERE ((current_state = 'active'::marketplace_module_state) AND (slots_remaining = 0))",
      'CREATE INDEX marketplace_modules_unarchived_valid_until_idx ON public.marketplace_modules USING btree (valid_until) ' +
        "WHERE (current_state <> 'archived'::marketplace_module_state)",
    ]);
  });
});

describe.skipIf(!hasDatabase)('migration 0230 — the guard’s rules (f) and (g) (AC1; QE8, RVD4)', () => {
  setupLiveDb();

  it('(f): a guarded touch of an ARCHIVED row that every earlier rule allows is refused by (f)’s own text', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const archived = await seedIn(client, 'archived');
    await expectRefusedByRule(client, TOUCH, [archived], RULE_F_TEXT);
    // Leaving `archived` is refused by (f) too — the state machine's terminality, mirrored in the DB.
    await expectRefusedByRule(
      client,
      `UPDATE marketplace_modules SET current_state = 'active', archive_reason = NULL,
              state_event_version = state_event_version + 1 WHERE module_id = $1`,
      [archived],
      RULE_F_TEXT,
    );
  });

  it('(f) control: the IDENTICAL touch passes on a draft, a scheduled and an active row', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    for (const state of ['draft', 'scheduled', 'active'] as const) {
      await expectPasses(client, TOUCH, [await seedIn(client, state)]);
    }
  });

  it('(g): a one-place drop on a draft row, and on a scheduled row, is refused by (g)’s own text', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await expectRefusedByRule(client, TAKE_ONE, [await seedIn(client, 'draft')], RULE_G_TEXT);
    await expectRefusedByRule(client, TAKE_ONE, [await seedIn(client, 'scheduled')], RULE_G_TEXT);
  });

  it('(g) control: the IDENTICAL one-place drop passes on an active row (and the place is taken)', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const active = await seedIn(client, 'active');
    await expectPasses(client, TAKE_ONE, [active]);
    const r = await client.query('SELECT slots_remaining FROM marketplace_modules WHERE module_id = $1', [active]);
    expect(r.rows[0]).toEqual({ slots_remaining: 4 });
  });

  // What the DEPLOYED function holds — message TEXTS only (seven earlier rules + (f) + (g) = nine). That the earlier rules'
  // CONDITIONS are untouched is the next test's job: a fragment check cannot see a weakened condition (12.6 review R12.6-6).
  it('the deployed function holds all nine message texts (seven earlier rules + (f) and (g)), one ERRCODE and one prefix', async () => {
    const { client } = getTx();
    const fn = await client.query<{ def: string }>(
      `SELECT pg_get_functiondef('marketplace_modules_reject_unguarded_state_write'::regproc) AS def`,
    );
    const def = fn.rows[0]!.def;
    for (const text of [
      'only the event-replay projector may create a module row (Story 12.1 I1); attempted INSERT of module %',
      'a genesis INSERT must be draft / version 1 / slots_remaining = slot_capacity / no archive_reason (Story 12.1 I3)',
      'only the event-replay projector may update a module row (Story 12.1 I1); attempted UPDATE of module %',
      'the module manifest is immutable after module.authored (Story 12.1 I2, QE11); attempted a content-column change on module %',
      'state_event_version must strictly increase (Story 12.1 I3); attempted % -> % on module %',
      'slots_remaining may only stay or drop by 1 (Story 12.1 I3); attempted % -> % on module %',
      'a state change must not move slots_remaining (Story 12.1 I3)',
      RULE_F_TEXT,
      RULE_G_TEXT,
    ]) {
      expect(def).toContain(text);
    }
    // Every RAISE keeps the one ERRCODE and the one prefix the code matches on.
    expect(def.match(/RAISE EXCEPTION/g)).toHaveLength(9);
    expect(def.match(/USING ERRCODE = 'P0001'/g)).toHaveLength(9);
    expect(def.match(/'marketplace_modules direct write rejected — /g)).toHaveLength(9);
  });

});

// TR6, made true — and ⛔ DB-gated: it reads the migration FILES only, so it runs in every lane (a plain `pnpm test` with no
// Postgres too). 0230 REPLACES the guard function, so a weakened earlier CONDITION would pass every message-text check above;
// the files are compared instead — 0193's whole body, minus its closing `RETURN NEW;`, is the exact PREFIX of 0230's body, the
// function header is identical, and what follows is (f), (g) and the same closing. (Files, not the catalog: this proves what
// 0230 SHIPPED to change.)
describe('migration 0230 — the guard function’s lineage (TR6; reads the migration files, no database)', () => {
  const migrationsDir = fileURLToPath(new URL('../../../migrations/', import.meta.url));
  const read = (file: string): string => readFileSync(`${migrationsDir}${file}`, 'utf-8').replace(/\r\n/g, '\n');
  // The DDL in any spelling — case, `OR REPLACE`, a schema qualifier, quotes, an indent — at the START of a line, so a header
  // comment that quotes it (0230's own does, on a `--` line) is not a definition. ⛔ the `EXECUTE FUNCTION` of a trigger, a
  // DROP, or a differently named function (0200's `field_workers_reject_unguarded_state_write`).
  const DDL = /^[ \t]*create\s+(?:or\s+replace\s+)?function\s+(?:"?public"?\s*\.\s*)?"?marketplace_modules_reject_unguarded_state_write"?\s*\(/im;
  const partsOf = (sql: string): { header: string; body: string } => {
    const m = DDL.exec(sql);
    expect(m, 'the migration defines the guard function').not.toBeNull();
    const afterName = m!.index + m![0].length;
    const open = sql.indexOf('AS $$\n', afterName);
    expect(open, 'the function body opens with AS $$').toBeGreaterThan(afterName);
    const from = open + 'AS $$\n'.length;
    const to = sql.indexOf('\n$$;', from);
    expect(to, 'the function body closes with $$;').toBeGreaterThan(from);
    return { header: sql.slice(afterName, open), body: sql.slice(from, to) };
  };

  // A later migration that redefined the function and weakened an earlier CONDITION without changing any message text would
  // pass every check that reads these two files only — so a third definition must fail HERE and be added to the comparison on
  // purpose.
  it('ONLY 0193 and 0230 define the guard function', () => {
    const definers = readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql') && DDL.test(read(f)))
      .sort();
    expect(definers).toEqual(['0193_marketplace-modules.sql', '0230_marketplace-module-archive-sweep.sql']);
  });

  it('every earlier rule is byte-identical to 0193’s (TR6): same header, 0193’s body is the exact prefix of 0230’s, only (f) and (g) follow', () => {
    const closing = '  RETURN NEW;\nEND;';
    const a = partsOf(read('0193_marketplace-modules.sql'));
    const b = partsOf(read('0230_marketplace-module-archive-sweep.sql'));
    expect(b.header).toBe(a.header); // `)` + RETURNS TRIGGER LANGUAGE plpgsql — a SECURITY DEFINER / SET search_path would differ
    expect(a.body.endsWith(closing)).toBe(true);
    const earlier = a.body.slice(0, a.body.length - closing.length);
    expect(b.body.startsWith(earlier)).toBe(true);
    const added = b.body.slice(earlier.length);
    expect(added).toContain(RULE_F_TEXT);
    expect(added).toContain(RULE_G_TEXT);
    expect(added.match(/RAISE EXCEPTION/g)).toHaveLength(2);
    expect(added.endsWith(closing)).toBe(true);
  });
});
