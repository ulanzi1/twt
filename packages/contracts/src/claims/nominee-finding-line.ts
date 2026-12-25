// Story 6.22c (AC9; copy 9a–9c) — the final-vote surfaces' ONE line about a finding against a nominee. ⛔ A leaf (it imports zod only): the approval
// surfaces import it, and `nominee-investigation.ts` reaches them through `nominee-name-check.ts` — a cycle that only fails at run time.

import { z } from 'zod';

/** `unavailable` ⛔ "no finding": the read failed. */
export const NomineeFindingLine = z.enum(['none', 'other_nominee_paid', 'nobody_left', 'successor_paid', 'unavailable']);
export type NomineeFindingLine = z.output<typeof NomineeFindingLine>;
