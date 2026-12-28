// `member_attribution_disowned` — Story 13.9 (I20; `2026-12-29-709` Q12 A). Migration 0265.
//
// A person continued a registration a field worker started, so the worker's code was recorded, and then pressed "This wasn't me". A recorded
// code can never be removed (3.15 N3; the app role has no DELETE), so this row says it is disowned: the worker's list and counts and the
// officers' "Members brought in" leave the person out, and Story 13.5 never counts them. Ids only. INSERT-ONLY; one writer,
// `registration-draft/commands.ts`.

import { sql } from 'drizzle-orm';
import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import type { MemberAttributionId, PariwarId } from '../ids/index.js';
import { memberAttribution } from './member_attribution.js';

export const memberAttributionDisowned = pgTable('member_attribution_disowned', {
  attributionId: uuid('attribution_id')
    .primaryKey()
    .$type<MemberAttributionId>()
    .references(() => memberAttribution.attributionId, { onDelete: 'cascade' }),
  pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
  disownedAt: timestamp('disowned_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
});

export type MemberAttributionDisownedRow = typeof memberAttributionDisowned.$inferSelect;
