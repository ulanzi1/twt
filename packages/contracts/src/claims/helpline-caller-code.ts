// The helpline's code — Story 6.41 (Task 3.8; `2026-12-28-698` items 1 and 3; `2026-12-30-726`). An operator sends a code to the claimant (after a refusal) or to
// the nominee (before filing); the caller reads it back, and only then does the operator see what to read out.
//
// ⭐ Before a correct code NOTHING here may say, or differ by, the reason for a refusal or the problem in the records (DL6): `sent` is about the person's number.
// ⛔ The date of death is in a POST body, ⛔ in a URL (URLs are logged), and its messages are static: they never quote what was typed.
// ⚠ MIRRORED, ⛔ imported: the domain owns `PREFILE_PROBLEMS`; `helpline-caller-code.test.ts` (apps/api) pins the pair.

import { z } from 'zod';

import { ToldRefusalReason } from './appeal.js';
import { isRealCalendarDate } from './contact-ladder.js';
import { ClaimLifecycleState } from './filing.js';

/** The text's language: the operator picks it, Hindi first (DL12). */
export const HelplineCodeLocale = z.enum(['hi', 'en']);
export type HelplineCodeLocale = z.output<typeof HelplineCodeLocale>;

const Code = z.string().regex(/^\d{6}$/, 'code must be 6 digits');
/** ⛔ "Not after today" here: the server's clock says what today is in India. */
const DateOfDeath = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'a YYYY-MM-DD calendar date')
  .refine(isRealCalendarDate, 'not a real calendar date');

/** `sent: false` — nobody can be sent a code, whatever the reason: one staff sentence for all. `mobile_masked` shows the last four digits (DL13). */
export const HelplineCodeSendResponse = z.object({ sent: z.boolean(), mobile_masked: z.string().nullable() }).strict();
export type HelplineCodeSendResponse = z.output<typeof HelplineCodeSendResponse>;

/** A wrong, expired, used or superseded code, or one minted for somebody else: 200, and nothing more is said. */
const NotVerified = z.object({ verified: z.literal(false) }).strict();

// ── After a refusal ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** `POST …/admin/claims/:claimCaseId/refusal-reason/code`. */
export const RefusalReasonCodeRequest = z.object({ locale: HelplineCodeLocale }).strict();
export type RefusalReasonCodeRequest = z.output<typeof RefusalReasonCodeRequest>;

/** `POST …/admin/claims/:claimCaseId/refusal-reason/verify`. */
export const RefusalReasonVerifyRequest = z.object({ code: Code }).strict();
export type RefusalReasonVerifyRequest = z.output<typeof RefusalReasonVerifyRequest>;

export const RefusalReasonVerifyResponse = z.discriminatedUnion('verified', [
  NotVerified,
  /** `refusal_reason: null` — a refusal whose reason a family is ⛔ told. */
  z.object({ verified: z.literal(true), refusal_reason: ToldRefusalReason.nullable(), claim_state: ClaimLifecycleState }).strict(),
]);
export type RefusalReasonVerifyResponse = z.output<typeof RefusalReasonVerifyResponse>;

// ── Before filing ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The three approved lines, `prefile_helpline.<problem>`. */
export const PrefileProblem = z.enum(['joining_fee', 'joining_wait', 'lapse']);
export type PrefileProblem = z.output<typeof PrefileProblem>;

/** `POST …/admin/members/:memberId/prefile-check`. */
export const PrefileCheckRequest = z.object({ date_of_death: DateOfDeath }).strict();
export type PrefileCheckRequest = z.output<typeof PrefileCheckRequest>;

/** ⛔ Which problem, ⛔ why nothing is said, ⛔ whether the nominee can be reached. `code_useful` — an approved line says what the problem is. */
export const PrefileCheckResponse = z.object({ needs_checking: z.boolean(), code_useful: z.boolean() }).strict();
export type PrefileCheckResponse = z.output<typeof PrefileCheckResponse>;

/** `POST …/admin/members/:memberId/prefile-check/code`. */
export const PrefileCodeRequest = z.object({ date_of_death: DateOfDeath, locale: HelplineCodeLocale }).strict();
export type PrefileCodeRequest = z.output<typeof PrefileCodeRequest>;

/** `POST …/admin/members/:memberId/prefile-check/verify`. */
export const PrefileVerifyRequest = z.object({ date_of_death: DateOfDeath, code: Code }).strict();
export type PrefileVerifyRequest = z.output<typeof PrefileVerifyRequest>;

export const PrefileVerifyResponse = z.discriminatedUnion('verified', [
  NotVerified,
  z.object({ verified: z.literal(true), problem: PrefileProblem }).strict(),
]);
export type PrefileVerifyResponse = z.output<typeof PrefileVerifyResponse>;

// ── The refusals ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** 503 — the text's template id is ⛔ set: trying again is ⛔ use. */
export const HELPLINE_CODE_NOT_AVAILABLE = 'helpline_code.not_available';
/** 503 — the send failed: the operator can try again. */
export const HELPLINE_CODE_SEND_FAILED = 'helpline_code.send_failed';
/** 409 — this claim (or these records) has nothing a code would open. */
export const HELPLINE_CODE_NOTHING_TO_TELL = 'helpline_code.nothing_to_tell';
/** 400 — the date of death is after today, Indian calendar. */
export const HELPLINE_CODE_DATE_IN_FUTURE = 'helpline_code.date_in_future';
