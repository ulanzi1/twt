// packages/contracts/src/sahyog-totals/sahyog-totals.ts
//
// Per-Pariwar SAHYOG TOTALS transport DTO — Story 11b.7 (Task 4; AC7). Decision `2026-12-19-614`.
//
//   · GET /api/v1/p/{pariwarId}/admin/sahyog-totals — `reconciliation.review` (pariwar dimension)
//
// ⭐ ADMIN ONLY. ⛔ Do ⛔ not re-export this from a public or member contract barrel: a public total
// needs a trustee-attested entry (the public-vs-private matrix rule), and C-3 stays open for public
// surfaces. The figures are NON-PERSONAL aggregates.
//
// ⚠ THE MECHANISM IS NOT DEFINED HERE. `packages/domain/src/pool/sahyog-totals.ts` owns every rule
// (the coverage gate, the live set, the reversal rule); this is the WIRE ONLY.
//
// ── Contracts discipline ──────────────────────────────────────────────────────────────────────────
// A contracts SOURCE file MUST NOT import `@twt/domain` (the browser-bundle rule). Plain `z` only.
// ALL objects `.strict()`. camelCase (the 11b-era admin DTO convention of drive-target). Timestamps
// are Iso8601 strings.

import { z } from 'zod';

import { Iso8601Datetime } from '../_common/primitives.js';

/** A non-negative whole count or whole-rupee amount. */
const NonNegativeInt = z.number().int().nonnegative();

/**
 * The two contribution figures — or the honest "we cannot tell yet".
 *
 * ⭐ `unavailable` ⇒ the Pariwar's confirmation history has not been loaded (no coverage watermark,
 * or `asOf` before it). ⛔ It is NEVER sent as `0`: a zero is a real, covered zero.
 */
export const PariwarSahyogContributionTotals = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('counted'),
      /** Distinct members with ≥1 confirmed, un-reversed contribution — PEOPLE, ⛔ not confirmations. */
      membersWithConfirmed: NonNegativeInt,
      /** The confirmed amount, whole INR — Σ over pools of the delivered total. */
      confirmedAmountInr: NonNegativeInt,
    })
    .strict(),
  z.object({ kind: z.literal('unavailable') }).strict(),
]);
export type PariwarSahyogContributionTotals = z.output<typeof PariwarSahyogContributionTotals>;

/** GET the Pariwar's Sahyog totals. */
export const PariwarSahyogTotalsResponse = z
  .object({
    /** The database-clock instant the figures were counted at. */
    asOf: Iso8601Datetime,
    /** Every Sahyog drive (pool) of the Pariwar, all lifecycle states. */
    drives: NonNegativeInt,
    /** Drives live now. */
    liveDrives: NonNegativeInt,
    contributions: PariwarSahyogContributionTotals,
  })
  .strict();
export type PariwarSahyogTotalsResponse = z.output<typeof PariwarSahyogTotalsResponse>;
