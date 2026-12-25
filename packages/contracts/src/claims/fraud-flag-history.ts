// Story 6.22f (DL4) — the approvers' view of a claim's fraud flag. A LEAF: the five approval surfaces' contracts import it, and
// `fraud-investigation.ts` imports from one of them (`verifier-console.ts`) — kept there it was a runtime init cycle.

import { z } from 'zod';

/**
 * ⭐ DL4 — what every approver sees of a claim's fraud flag, on all five approval surfaces. `available: false` — the read failed: Approve is
 * DISABLED and the surface says it could not be loaded, ⛔ "not flagged". ⛔ A note, ⛔ the flagger's name, ⛔ a finding's outcome.
 * `flagged` with a `reopened_at` — the doubt was opened again, so the claim waits again.
 */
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
    })
    .strict(),
]);
export type FraudFlagHistory = z.output<typeof FraudFlagHistory>;
