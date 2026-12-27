// `statement_file_passwords` — Story 7.19 (AC9, AC11; `2026-12-26-663` item 3, `2026-12-27-681` DL4 / DL5). Migration 0261.
//
// The password a family gave for its bank's locked file, one row per password that opened a file of the drive. ⚠ Personal data, often a name
// or a date of birth: Tier-1 ciphertext, ⛔ in an event, an audit line or a log. It is deleted in the transaction that marks the drive
// Verified, or 180 days after it last opened a file. Its one writer and readers: `reconciliation/statement-passwords.ts`.

import { index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import { STATEMENT_PASSWORD_FIELD_CLASS } from '../encryption/field-classes.js';
import type { PariwarId, PoolId, StatementPasswordId } from '../ids/index.js';

export const statementFilePasswords = pgTable(
  'statement_file_passwords',
  {
    passwordId: uuid('password_id').primaryKey().defaultRandom().$type<StatementPasswordId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    /** The drive. ⛔ FK, as on `bank_statement_entries`. */
    poolId: uuid('pool_id').notNull().$type<PoolId>(),
    passwordCiphertext: piiColumn(1, STATEMENT_PASSWORD_FIELD_CLASS)('password_ciphertext').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    /** When it last opened a file. The only column `twt_app` may change. */
    lastUsedAt: timestamp('last_used_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    index('statement_file_passwords_pariwar_pool_idx').on(t.pariwarId, t.poolId),
    index('statement_file_passwords_last_used_at_idx').on(t.lastUsedAt),
  ],
);

export type StatementFilePasswordRow = typeof statementFilePasswords.$inferSelect;
