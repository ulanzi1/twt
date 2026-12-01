// `marketplace_module_shelf_positions` table — Story 12.3 (Task 1; Decision `2026-12-01-538` QE3 A), migration 0227.
//
// The curated order of the member's offer shelf, set by the Pariwar's admins (`module.manage`). 12.1's C12: mutable presentation data
// lives in its OWN table — every `marketplace_modules` column is immutable. One row per positioned offer; an offer with no row follows
// every positioned one. UPSERT only (`setModuleShelfPosition`); there is NO delete.

import { sql } from 'drizzle-orm';
import { check, foreignKey, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import type { ModuleId, PariwarId } from '../ids/index.js';
import { marketplaceModules } from './marketplace_modules.js';

/** The smallest stored position. ⚠ LOCKSTEP with 0227's `marketplace_module_shelf_positions_position_check`. */
export const SHELF_POSITION_MIN = 1;
/** The largest stored position — one below the shelf's "no position" sentinel (`SHELF_UNPOSITIONED_SENTINEL`). ⚠ LOCKSTEP with 0227. */
export const SHELF_POSITION_MAX = 9999;
/** What an offer with no position sorts as (`COALESCE(position, 10000)`): above every real position, so unpositioned offers come last. */
export const SHELF_UNPOSITIONED_SENTINEL = 10_000;

export const marketplaceModuleShelfPositions = pgTable(
  'marketplace_module_shelf_positions',
  {
    moduleId: uuid('module_id').primaryKey().notNull().$type<ModuleId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    position: integer('position').notNull(),
    setByActorId: uuid('set_by_actor_id').notNull(),
    auditId: uuid('audit_id').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).default(sql`clock_timestamp()`).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'marketplace_module_shelf_positions_module_fk',
      columns: [t.pariwarId, t.moduleId],
      foreignColumns: [marketplaceModules.pariwarId, marketplaceModules.moduleId],
    }).onDelete('no action'),
    check('marketplace_module_shelf_positions_position_check', sql`${t.position} BETWEEN 1 AND 9999`),
  ],
);

export type MarketplaceModuleShelfPositionRow = typeof marketplaceModuleShelfPositions.$inferSelect;
