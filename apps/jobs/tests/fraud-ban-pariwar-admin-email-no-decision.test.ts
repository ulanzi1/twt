// Story 6.22d (AC10; `2026-12-23-622` DL10 A; ADR-0052) — the fraud register ban's Pariwar Admin EMAIL ⛔ never refers, imposes,
// declines or lifts a ban, ⛔ ends or restores a membership, ⛔ writes a ban, a ban step or key, a member, a moderation row, the event log
// or an IDENTITY table. 13.1g's form (`field-worker-notice-email-no-decision.test.ts`): a runtime spy CANNOT see this (an ESM namespace
// export is ⛔ interceptable), so the fence reads the SOURCE of every module of this email — the jobs sweep + child, the domain module and
// Q5 — and refuses any writer's NAME and a WRITE to a forbidden table in every form this codebase writes: raw `INSERT INTO` / `UPDATE
// [ONLY]` / `DELETE FROM [ONLY]` / `MERGE INTO` / `TRUNCATE`, schema-qualified or quoted, a Drizzle `.insert(` / `.update(` / `.delete(`
// through ANY namespace, and ANY write whose table is INTERPOLATED. Its OWN outbox (`fraud_ban_pariwar_admin_emails`) is the one table it
// writes; it READS the ban's keys (the write's precondition) and the identity family (Q5). ⚠ LIMIT: it reads these modules only — ⛔ the
// helpers they call. Comments stripped. ⭐ POSITIVE CONTROL: the claim IS referenced; one plant per form and per name into a copy of each
// REAL module IS caught by its own pattern; a commented plant is ⛔; the writer and table lists are checked against the real exports.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (rel: string) => readFileSync(path.join(repoRoot, rel), 'utf-8');
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');

const BAN_EMAIL_MODULES = [
  'apps/jobs/src/scheduler/fraud-ban-pariwar-admin-emails.ts',
  'packages/domain/src/fraud-register/pariwar-admin-email.ts',
  'packages/domain/src/fraud-register/pariwar-admin-email-read.ts',
] as const;

/**
 * Every writer of a ban, a membership's moderation or the event log: the four ban writers, the member-stream marker writer, the subject
 * lock, the moderation writer and the event append. ⚠ A NAME here must be a REAL export (the guard below reads the source for it).
 */
const FORBIDDEN = [
  'referFraudBan',
  'recordFraudBanImposed',
  'declineFraudBan',
  'liftFraudBan',
  'recordFraudBanMemberEvent',
  'lockFraudBanSubject',
  'moderateMember',
  'appendEvent',
] as const;
/** Where those writers are defined — the guard that every name above is a real export reads these directories. */
const WRITER_SOURCE_DIRS = ['packages/domain/src/fraud-register', 'packages/domain/src/member/moderation', 'packages/events/src'] as const;

/** The tables the email must ⛔ write: the ban, its steps and keys, the member and its moderation, the event log, the identity family. */
const FORBIDDEN_TABLE_NAMES = [
  'fraud_register_bans',
  'fraud_register_ban_steps',
  'fraud_register_ban_keys',
  'members',
  'member_moderation_actions',
  'member_moderation_grounds',
  'events_log',
  'role_grants',
  'users',
  'admin_credentials',
] as const;
const camel = (t: string) => t.replace(/_([a-z0-9])/g, (_m, c: string) => c.toUpperCase());
const TABLES = FORBIDDEN_TABLE_NAMES.join('|');
const TABLES_TS = FORBIDDEN_TABLE_NAMES.map(camel).join('|');
/** `[schema.]table`, either part optionally quoted. ⚠ `\b` after the name: `fraud_register_ban_keys` is ⛔ `fraud_register_bans`. */
const QUALIFIED = `(?:"?\\w+"?\\.)?"?(?:${TABLES})"?\\b`;
const FORBIDDEN_WRITES = {
  insert: new RegExp(`\\bINSERT\\s+INTO\\s+${QUALIFIED}`, 'i'),
  update: new RegExp(`\\bUPDATE\\s+(?:ONLY\\s+)?${QUALIFIED}`, 'i'),
  delete: new RegExp(`\\bDELETE\\s+FROM\\s+(?:ONLY\\s+)?${QUALIFIED}`, 'i'),
  merge: new RegExp(`\\bMERGE\\s+INTO\\s+${QUALIFIED}`, 'i'),
  truncate: new RegExp(`\\bTRUNCATE\\s+(?:TABLE\\s+)?(?:ONLY\\s+)?${QUALIFIED}`, 'i'),
  drizzle: new RegExp(`\\.(?:insert|update|delete)\\(\\s*(?:[\\w$]+\\.)?(?:${TABLES_TS})\\b`),
  interpolated: /\b(?:INSERT\s+INTO|UPDATE(?:\s+ONLY)?|DELETE\s+FROM(?:\s+ONLY)?|MERGE\s+INTO|TRUNCATE(?:\s+TABLE)?)\s+\$\{/i,
} as const;
type WriteForm = keyof typeof FORBIDDEN_WRITES;

/** Every forbidden NAME or WRITE form in `src` (comments stripped) — ONE function for the fence and its positive control. */
function violationsOf(src: string): string[] {
  const code = stripComments(src);
  const forms = (Object.keys(FORBIDDEN_WRITES) as WriteForm[]).filter((k) => FORBIDDEN_WRITES[k].test(code));
  // A whole identifier (⛔ a substring).
  return [...FORBIDDEN.filter((name) => new RegExp(`\\b${name}\\b`).test(code)), ...forms];
}

describe('⛔ AC10 — the ban email writes ⛔ ban, member, moderation, event or identity row, and calls ⛔ ban or moderation writer', () => {
  for (const rel of BAN_EMAIL_MODULES) {
    it(`${rel} names ⛔ writer and WRITES ⛔ forbidden table (comments stripped)`, () => {
      expect(violationsOf(read(rel)), `${rel} must not write`).toEqual([]);
    });
  }

  it('⭐ POSITIVE CONTROL — ⛔ vacuous: the child calls its claim, the domain WRITES its own outbox, and a plant in each REAL module IS caught', () => {
    expect(stripComments(read('apps/jobs/src/scheduler/fraud-ban-pariwar-admin-emails.ts'))).toContain('beginFraudBanPariwarAdminEmail(');
    const domain = stripComments(read('packages/domain/src/fraud-register/pariwar-admin-email.ts'));
    expect(domain).toContain('export async function beginFraudBanPariwarAdminEmail(');
    expect(domain).toMatch(/INSERT INTO fraud_ban_pariwar_admin_emails/); // its OWN table is written — and is ⛔ a match below
    expect(domain).toMatch(/UPDATE fraud_ban_pariwar_admin_emails/);
    expect(domain).toMatch(/FROM fraud_register_ban_keys/); // the precondition READS the keys — a read is ⛔ a match below
    const plants: readonly (readonly [string, string])[] = [
      ['insert', 'await client.query(`INSERT INTO fraud_register_ban_steps (step_id) VALUES ($1)`, [id]);'],
      ['insert', 'await client.query(`INSERT INTO public.fraud_register_ban_keys (ban_id) VALUES ($1)`, [id]);'],
      ['update', "await client.query(`UPDATE ONLY \"public\".\"fraud_register_bans\" SET subject_member_id = $1`, [x]);"],
      ['update', "await client.query(`UPDATE members SET state = 'terminated' WHERE member_id = $1`, [id]);"],
      ['insert', 'await client.query(`INSERT INTO member_moderation_actions (member_id) VALUES ($1)`, [id]);'],
      ['insert', 'await client.query(`INSERT INTO public.events_log (stream_id) VALUES ($1)`, [id]);'],
      ['delete', 'await client.query(`DELETE FROM role_grants WHERE user_id = $1`, [id]);'],
      ['merge', 'await client.query(`MERGE INTO member_moderation_grounds g USING x ON true WHEN MATCHED THEN DO NOTHING`);'],
      ['truncate', 'await client.query(`TRUNCATE TABLE fraud_register_ban_keys`);'],
      ['insert', 'await client.query(`INSERT INTO admin_credentials (user_id) VALUES ($1)`, [id]);'],
      ['update', "await client.query(`UPDATE users SET status = 'active' WHERE id = $1`, [id]);"],
      ['drizzle', 'await db.insert(schema.fraudRegisterBanSteps).values(row);'],
      ['drizzle', 'await tx.update(members).set({ state: "terminated" });'],
      ['drizzle', 'await db.delete(schema.eventsLog);'],
      ['interpolated', 'await db.execute(sql`UPDATE ${schema.members} SET state = ${s}`);'],
    ];
    // ONE plant per forbidden NAME (derived from the list, so a name added to it is planted too).
    const namePlants: readonly (readonly [string, string])[] = FORBIDDEN.map((name) => [name, `await fraudRegister.${name}(client, input);`] as const);
    for (const rel of BAN_EMAIL_MODULES) {
      for (const [form, plant] of [...plants, ...namePlants]) {
        expect(violationsOf(`${read(rel)}\n${plant}\n`), `${rel} + ${plant}`).toContain(form);
      }
      expect(violationsOf(`${read(rel)}\n// ${plants[3]![1]}\n`)).toEqual([]);
    }
  });

  it('⭐ the writer list is REAL — every forbidden NAME is a function or constant the domain / events source exports (an invented or renamed entry is red)', () => {
    const files = (dir: string): string[] =>
      readdirSync(path.join(repoRoot, dir), { withFileTypes: true }).flatMap((e) => {
        const rel = path.join(dir, e.name);
        return e.isDirectory() ? files(rel) : e.name.endsWith('.ts') ? [rel] : [];
      });
    const exported = new Set<string>();
    for (const rel of WRITER_SOURCE_DIRS.flatMap(files)) {
      for (const m of read(rel).matchAll(/^export\s+(?:async\s+)?(?:function|const)\s+(\w+)/gm)) exported.add(m[1]!);
    }
    for (const name of FORBIDDEN) expect(exported, name).toContain(name);
  });

  it('⭐ the table list is REAL — every name is a table the schema exports', () => {
    for (const t of FORBIDDEN_TABLE_NAMES) expect(Object.keys(schema), t).toContain(camel(t));
  });
});
