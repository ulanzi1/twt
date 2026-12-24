// packages/contracts/src/members/designation.ts
//
// A member's DESIGNATION — Story 3.20 (Task 2; AC3; Decision `2026-12-24-632` DL8 A). Backs `GET` / `POST
// /api/v1/member/life-events/designation` (member-session-gated; the POST carries a REQUIRED `Idempotency-Key` header).
//
// The request's `designation` is bounded by SIZE only (`z.string().max(1000)` — the `TypedText` precedent, `workplace.ts`); the
// RULE (2–80 code points, a visible letter, ⛔ a seven-digit run, ⛔ a URL, ⛔ an email) is the server's — a failure is the 422
// `life_events.designation_invalid` (the domain's `isValidDesignationText`; the app mirrors it).
//
// ── Contracts discipline ──────────────────────────────────────────────────────────────
// ⛔ import `@twt/domain` (the browser-bundle rule). camelCase, every object `.strict()`.

import { z } from 'zod';

/** The 422 code a designation that fails the rule answers (minted by `-632`). */
export const DESIGNATION_INVALID_CODE = 'life_events.designation_invalid' as const;

/** `POST /api/v1/member/life-events/designation` — the designation as the member typed it (the server normalises and checks it). */
export const MemberDesignationRequest = z
  .object({
    designation: z.string().max(1000),
  })
  .strict();
export type MemberDesignationRequest = z.output<typeof MemberDesignationRequest>;

/**
 * The response of BOTH routes: the member's CURRENT designation as stored (normalised) — `null` when none was given (or it was
 * erased). The POST answers the value it stored; a replay with the same `Idempotency-Key` answers the first answer.
 */
export const MemberDesignationResponse = z
  .object({
    designation: z.string().nullable(),
  })
  .strict();
export type MemberDesignationResponse = z.output<typeof MemberDesignationResponse>;
