// Story 3.16 (AC 7, Trap 2, F35) — the two pgEnum values 0222 adds are NAMED NOWHERE ELSE in the migration set.
//
// drizzle's migrator applies every pending file in ONE transaction, and a value added by `ALTER TYPE … ADD VALUE` cannot be
// used in the transaction that added it (55P04). On every fresh database 0222 and 0223 (and any later file) run TOGETHER, so a
// CHECK, partial index, DEFAULT, seed or view naming either value would fail the whole run — but only on a FRESH database.
// This test reads the SQL (comments stripped): each value appears exactly once, in 0222's own `ADD VALUE`.

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { consentTypeEnum } from '../../src/schema/consent_records.js';
import { MEMBER_KYC_VERIFICATION_STRENGTHS } from '../../src/schema/member_kyc_profiles.js';

const DIR = fileURLToPath(new URL('../../migrations/', import.meta.url));

/** The SQL of every migration, `--` comments removed (a comment may explain a value; only SQL can use it). */
function migrationSql(): { file: string; sql: string }[] {
  return readdirSync(DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((file) => ({
      file,
      sql: readFileSync(DIR + file, 'utf8')
        .split('\n')
        .map((line) => line.replace(/--.*$/, ''))
        .join('\n'),
    }));
}

function sitesOf(value: string): { file: string; count: number }[] {
  return migrationSql()
    .map(({ file, sql }) => ({ file, count: sql.split(`'${value}'`).length - 1 }))
    .filter((x) => x.count > 0);
}

describe('Story 3.16 — 0222’s pgEnum values are named only by their own ADD VALUE', () => {
  it('the values exist in the TS tuples (the control — the test is about real values)', () => {
    expect(MEMBER_KYC_VERIFICATION_STRENGTHS).toContain('documents_uploaded');
    expect(consentTypeEnum.enumValues).toContain('identity_document_storage');
  });

  for (const value of ['documents_uploaded', 'identity_document_storage']) {
    it(`'${value}' appears exactly once in the whole migration set — in 0222`, () => {
      expect(sitesOf(value)).toEqual([{ file: '0222_identity-documents-enum-values.sql', count: 1 }]);
    });
  }

  it('0222 holds nothing but the two ADD VALUE statements', () => {
    const own = migrationSql().find((m) => m.file.startsWith('0222_'))!;
    const statements = own.sql
      .split('--> statement-breakpoint')
      .join('\n')
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    expect(statements).toEqual([
      `ALTER TYPE "member_kyc_verification_strength" ADD VALUE IF NOT EXISTS 'documents_uploaded'`,
      `ALTER TYPE "consent_type" ADD VALUE IF NOT EXISTS 'identity_document_storage'`,
    ]);
  });

  it('the scan is not vacuous — a value named in a later file would be found', () => {
    // A value 0218 created and 0223 names again (its CHECK rebuild) is found in BOTH files.
    expect(sitesOf('photo_id_in_person').map((x) => x.file)).toEqual([
      '0218_member-identity-validations.sql',
      '0223_member-identity-documents.sql',
    ]);
  });
});
