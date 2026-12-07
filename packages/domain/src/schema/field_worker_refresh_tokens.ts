// `field_worker_refresh_tokens` — a field worker's session refresh tokens (Story 13.3a, Task 1.1; migration 0232; decision
// `2026-12-06-554` item 6: refresh tokens in their OWN table, ⛔ `member_refresh_tokens`).
//
// The `member_refresh_tokens` posture EXACTLY (0019 / 0020): GLOBAL (the refresh route runs pre-scope — the client posts only the opaque
// token), ENABLE + FORCE RLS with a permissive `USING (true)` for `twt_app`. SHA-256 hex of an opaque 32-byte token (never the token);
// rotated on use; a rotated / revoked token presented again ⇒ the (user, device) chain is revoked. `field_worker_id` / `pariwar_id` are
// carried so a rotation re-issues the access token for the SAME worker registration, and so the refresh can re-check the worker's state.
// ⛔ A device cap (a deliberate difference from members — Story 13.3a AC7).

import { index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { FieldWorkerId, PariwarId, UserId } from '../ids/index.js';
import { users } from './users.js';

export const fieldWorkerRefreshTokens = pgTable(
  'field_worker_refresh_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .$type<UserId>()
      .references(() => users.id, { onDelete: 'cascade' }),
    fieldWorkerId: uuid('field_worker_id').notNull().$type<FieldWorkerId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    deviceId: text('device_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    rotatedAt: timestamp('rotated_at', { withTimezone: true, mode: 'date' }),
    revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('field_worker_refresh_tokens_token_hash_uq').on(t.tokenHash),
    index('field_worker_refresh_tokens_user_device_idx').on(t.userId, t.deviceId),
  ],
);

export type FieldWorkerRefreshTokenRow = typeof fieldWorkerRefreshTokens.$inferSelect;
