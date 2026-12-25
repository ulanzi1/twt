// Story 6.22f (DL4) — the approvers' view of a claim's fraud flag. A LEAF: the five approval surfaces' contracts import it, and
// `fraud-investigation.ts` imports from one of them (`verifier-console.ts`) — kept there it was a runtime init cycle.

import { z } from 'zod';

/**
 * ⭐ DL4 — what every approver sees of a claim's fraud flag, on all five approval surfaces. `available: false` — the read failed: Approve is
 * DISABLED and the surface says it could not be loaded, ⛔ "not flagged". ⛔ A note, ⛔ the flagger's name, ⛔ a finding's outcome.
 * `flagged` with a `reopened_at` — the doubt was opened again, so the claim waits again.
 * `waits_on` (review round 2, CR2-D1) — set only while the flag is OPEN (`flagged`): `district_admin`; `pariwar_admin_or_super_admin` — the
 * district's only District Admin raised the doubt or opened it again, so they cannot confirm the death; `nothing` — the claim is ⛔
 * awaiting approval (approved, settled, refused, closed), so the investigation is open and nothing waits on it; `super_admin` — the
 * claim's district has ⛔ active District Admin at all.
 */
export const FRAUD_FLAG_WAITS_ON = ['district_admin', 'pariwar_admin_or_super_admin', 'super_admin', 'nothing'] as const;

export const FraudFlagHistory = z.discriminatedUnion('available', [
  z.object({ available: z.literal(false) }).strict(),
  z
    .object({
      available: z.literal(true),
      status: z.enum(['none', 'flagged', 'closed_death_confirmed', 'found']),
      flagged_at: z.string().datetime().nullable(),
      reopened_at: z.string().datetime().nullable(),
      /** The LATEST close — set only on `closed_death_confirmed`. */
      closed_at: z.string().datetime().nullable(),
      closed_by_display: z.string().nullable(),
      waits_on: z.enum(FRAUD_FLAG_WAITS_ON).nullable(),
    })
    .strict(),
]);
export type FraudFlagHistory = z.output<typeof FraudFlagHistory>;
