// Story 11b.5b code review P2 — the migration's `entry_index` ceiling is the list's own cap. `memorial_kinship_removals` (0236) holds
// `CHECK (entry_index >= 0 AND entry_index < 20)` as a LITERAL: `packages/domain` can NEVER call a contracts helper
// ([[project_contracts_domain_bundle_boundary]]), so nothing in the domain can read `MEMORIAL_KINSHIP_MAX_ENTRIES`. Raise the constant
// and positions at or above the old ceiling would fail on the CHECK as a raw `23514` — so THIS test (contracts reads files, the domain
// does not import contracts) holds the two together. A new migration that moves the ceiling must move the constant, and the reverse.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { MEMORIAL_KINSHIP_MAX_ENTRIES } from '../src/memorial/text-classes.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const domain = path.resolve(here, '../../domain');

const MIGRATION = readFileSync(path.join(domain, 'migrations/0236_memorial-kinship-removals.sql'), 'utf8');
const SCHEMA = readFileSync(path.join(domain, 'src/schema/memorial_kinship_removals.ts'), 'utf8');

/** The migration's CHECK body for a given ceiling — `(?!\d)` so `< 20` never matches `< 200`. */
const migrationCheck = (ceiling: number): RegExp => new RegExp(`entry_index >= 0 AND entry_index < ${ceiling}(?!\\d)`);
/** The Drizzle mirror in the schema file. */
const schemaCheck = (ceiling: number): RegExp =>
  new RegExp(`\\$\\{t\\.entryIndex\\} >= 0 AND \\$\\{t\\.entryIndex\\} < ${ceiling}(?!\\d)`);

describe('0236 — the entry_index CHECK ceiling is MEMORIAL_KINSHIP_MAX_ENTRIES', () => {
  it('the migration CHECK names the constant\'s value', () => {
    expect(MIGRATION).toMatch(migrationCheck(MEMORIAL_KINSHIP_MAX_ENTRIES));
  });

  it('the Drizzle schema mirror names the constant\'s value', () => {
    expect(SCHEMA).toMatch(schemaCheck(MEMORIAL_KINSHIP_MAX_ENTRIES));
  });

  it('positive control — the matchers REFUSE a ceiling that drifted from the constant (either side)', () => {
    // The constant moved up, the files did not: the same matcher no longer finds its value.
    expect(MIGRATION).not.toMatch(migrationCheck(MEMORIAL_KINSHIP_MAX_ENTRIES + 1));
    expect(SCHEMA).not.toMatch(schemaCheck(MEMORIAL_KINSHIP_MAX_ENTRIES + 1));
    // A file that moved, the constant did not: a mutated migration line fails the constant's matcher.
    const drifted = MIGRATION.replace(migrationCheck(MEMORIAL_KINSHIP_MAX_ENTRIES), `entry_index >= 0 AND entry_index < ${MEMORIAL_KINSHIP_MAX_ENTRIES + 5}`);
    expect(drifted).not.toBe(MIGRATION);
    expect(drifted).not.toMatch(migrationCheck(MEMORIAL_KINSHIP_MAX_ENTRIES));
    // `< 20` is not `< 200` — the lookahead holds.
    expect('entry_index >= 0 AND entry_index < 200').not.toMatch(migrationCheck(20));
  });
});
