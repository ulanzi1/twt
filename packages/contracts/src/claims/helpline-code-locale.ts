// The language of the helpline's code text — a LEAF (Story 6.43): `helpline-caller-code.ts` imports `appeal.ts`, which imports `appeal-family.ts`, which needs this.

import { z } from 'zod';

/** The text's language: the operator picks it, Hindi first (Story 6.41 DL12). */
export const HelplineCodeLocale = z.enum(['hi', 'en']);
export type HelplineCodeLocale = z.output<typeof HelplineCodeLocale>;
