// WHO refused a claim, when, why and in what words (Story 6.16a DL4). A LEAF since Story 6.43: the appeal page (`appeal.ts`) and the trustee's lapse page
// (`lapse-exception.ts`) both show it, and the first also shows the second's decision.

import { z } from 'zod';

import { NoteWithheldFlag, refineWithheldPair } from './withheld-note.js';

/** The refusal under appeal. A note is its words beside `…_withheld` (`withheld-note.ts`); `note: null` with no flag ⇒ none was written. */
export const AppealRefusal = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('one_person'),
      office: z.enum(['district_admin', 'escalation', 'final_vote', 'super_admin']),
      by_display: z.string(),
      at: z.string().datetime(),
      reason_code: z.string().nullable(),
      note: z.string().nullable(),
      note_withheld: NoteWithheldFlag,
    })
    .strict(),
  z
    .object({
      kind: z.literal('r9_panel'),
      at: z.string().datetime(),
      approve_count: z.number().int().nonnegative(),
      deny_count: z.number().int().nonnegative(),
      /** Each member who voted to refuse, with their reasons. */
      denials: z.array(
        z
          .object({ by_display: z.string(), note: z.string().nullable(), note_withheld: NoteWithheldFlag })
          .strict()
          .superRefine(refineWithheldPair('note', 'note_withheld', null)),
      ),
    })
    .strict(),
]).superRefine((v, ctx) => {
  if (v.kind === 'one_person') refineWithheldPair('note', 'note_withheld', null)(v, ctx);
});
export type AppealRefusal = z.output<typeof AppealRefusal>;
