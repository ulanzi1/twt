// What the helpline can tell a family whose answer is ⛔ a refusal — Story 6.46 (Task 3.4; `2026-12-30-728` item 2; `2026-12-31-767`).
//
// ⭐ Before a correct code NOTHING here may say, or differ by, which answer it is (DL3): the list carries ids, dates and whether a code is needed.
// ⚠ MIRRORED, ⛔ imported: the domain owns `HELPLINE_ANSWERS`; `helpline-answer.test.ts` (apps/api) pins the pair.

import { z } from 'zod';

import { HelplineCodeLocale } from './helpline-code-locale.js';

/** `GET …/admin/members/:memberId/request-answers`. `needs_code: false` — a won review still being looked at: the review line, for any caller (DL6). */
export const HelplineAnswersResponse = z
  .object({
    member_id: z.string().uuid(),
    requests: z.array(z.object({ claim_case_id: z.string().uuid(), created_at: z.string().datetime(), needs_code: z.boolean() }).strict()),
  })
  .strict();
export type HelplineAnswersResponse = z.output<typeof HelplineAnswersResponse>;

/** The answers told after a code: each has one approved line. */
export const HelplineToldAnswer = z.enum([
  'approved',
  'collection_open',
  'collection_closed',
  'closed_paid_elsewhere',
  'closed_other_goes_ahead',
  'closed_can_file_again',
  'review_won',
]);
export type HelplineToldAnswer = z.output<typeof HelplineToldAnswer>;

/** `POST …/admin/claims/:claimCaseId/request-answer/code`; answered with `HelplineCodeSendResponse`. */
export const RequestAnswerCodeRequest = z.object({ locale: HelplineCodeLocale }).strict();
export type RequestAnswerCodeRequest = z.output<typeof RequestAnswerCodeRequest>;

/** `POST …/admin/claims/:claimCaseId/request-answer/verify`. */
export const RequestAnswerVerifyRequest = z.object({ code: z.string().regex(/^\d{6}$/, 'code must be 6 digits') }).strict();
export type RequestAnswerVerifyRequest = z.output<typeof RequestAnswerVerifyRequest>;

export const RequestAnswerVerifyResponse = z.discriminatedUnion('verified', [
  /** A wrong, expired, used or superseded code, or one minted for somebody else: nothing more is said. */
  z.object({ verified: z.literal(false) }).strict(),
  z.object({ verified: z.literal(true), answer: HelplineToldAnswer }).strict(),
]);
export type RequestAnswerVerifyResponse = z.output<typeof RequestAnswerVerifyResponse>;
