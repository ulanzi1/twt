// The field worker's OWN app — Story 13.3a (`2026-12-06-554`; `2026-12-07-558`): the worker's Pariwar choice, refresh, logout and home.
//
// The worker signs in on the MEMBER login; its verify answers `FieldWorkerFullSession` / `FieldWorkerPariwarSelect`
// (`../members/auth.ts`). Every object `.strict()`. ⛔ Money, ⛔ any other person, ⛔ a state or a reason code (`-555` Q2 A — a refusal is
// the 403 `field_worker.not_active` with the Panel's neutral line on the phone).

import { z } from 'zod';

import { UuidString } from '../_common/primitives.js';
import { FieldWorkerFullSession } from '../members/auth.js';

/** `POST /api/v1/field-worker/auth/otp/select-pariwar` — the select token from the verify and the chosen Pariwar. */
export const FieldWorkerSelectPariwarRequest = z.object({ selectToken: z.string().min(1), pariwarId: UuidString }).strict();
export type FieldWorkerSelectPariwarRequest = z.output<typeof FieldWorkerSelectPariwarRequest>;

/** The choice issues the same full-session shape. */
export const FieldWorkerSelectPariwarResponse = FieldWorkerFullSession;
export type FieldWorkerSelectPariwarResponse = z.output<typeof FieldWorkerSelectPariwarResponse>;

/** `POST /api/v1/field-worker/auth/token/refresh` — rotation on use. */
export const FieldWorkerTokenRefreshRequest = z.object({ refreshToken: z.string().min(1) }).strict();
export type FieldWorkerTokenRefreshRequest = z.output<typeof FieldWorkerTokenRefreshRequest>;

export const FieldWorkerTokenRefreshResponse = FieldWorkerFullSession;
export type FieldWorkerTokenRefreshResponse = z.output<typeof FieldWorkerTokenRefreshResponse>;

/**
 * Story 13.3b — the four counts on the worker's home (`-554` item 7; I9): over EVERY person who entered the worker's code (before Submit
 * included — `usedCode`, the label "Used your code" supersedes `-554` item 7's by name in `-563`), never one page. Numbers only.
 */
export const FieldWorkerSelfCounts = z
  .object({
    usedCode: z.number().int().nonnegative(),
    identityChecked: z.number().int().nonnegative(),
    feePaid: z.number().int().nonnegative(),
    firstContribution: z.number().int().nonnegative(),
  })
  .strict();
export type FieldWorkerSelfCounts = z.output<typeof FieldWorkerSelfCounts>;

/**
 * `GET /api/v1/field-worker/me` — the worker's own district and their 6-digit code, and (Story 13.3b) the four counts — `null` while the
 * Pariwar's `field_worker_people_list` switch is off or cannot be read (QB2 (A); fail closed).
 */
export const FieldWorkerSelfHome = z
  .object({
    district: z.string(),
    code: z.string().regex(/^\d{6}$/),
    counts: FieldWorkerSelfCounts.nullable(),
  })
  .strict();
export type FieldWorkerSelfHome = z.output<typeof FieldWorkerSelfHome>;

/** Story 13.3b — the fee step's three honest states (`-555` item 1; `-564` Q2 A: a payer who has not pressed Submit reads `paid`). */
export const FieldWorkerSelfFeeStep = z.enum(['paid', 'not_paid', 'not_paid_optional']);
export type FieldWorkerSelfFeeStep = z.output<typeof FieldWorkerSelfFeeStep>;

/**
 * Story 13.3b (I2) — ONE line of the worker's people page, EXACTLY these six fields (`-555` item 1, `-556` item 1, `-564` Q1 B):
 *   · `name` — the stored name, whole, only inside its four-month window; `null` otherwise (and always for a person who asked to be
 *     erased). ⛔ `.min(1)` — a response is parsed, and an empty stored name must not become a 500;
 *   · `joinedOn` — the IST day the person pressed Submit; `null` before Submit;
 *   · the three steps.
 * ⛔ A phone, any identity number, a document, a nominee, a health answer, an address, a date of birth, a receipt detail, a member id,
 * the code-entry time, a state or a reason.
 */
export const FieldWorkerSelfPersonLine = z
  .object({
    attributionId: UuidString,
    name: z.string().nullable(),
    joinedOn: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    identityChecked: z.boolean(),
    fee: FieldWorkerSelfFeeStep,
    firstContribution: z.boolean(),
  })
  .strict();
export type FieldWorkerSelfPersonLine = z.output<typeof FieldWorkerSelfPersonLine>;

/** Story 13.3b — `GET /api/v1/field-worker/me/members` — a keyset page, 25 lines at most; `nextCursor` opaque. */
export const FieldWorkerSelfPeoplePage = z
  .object({
    items: z.array(FieldWorkerSelfPersonLine).max(25),
    nextCursor: z.string().nullable(),
  })
  .strict();
export type FieldWorkerSelfPeoplePage = z.output<typeof FieldWorkerSelfPeoplePage>;

/**
 * Story 13.3b — the people page's query (strict keys): `cursor` with ⛔ format check here — the codec alone decides, so a malformed and
 * a foreign cursor get the SAME `field_worker.cursor_invalid` body (AC2 — no oracle); and `limit`, 1–25 (default 25) — the repo's
 * forced-pagination invariant (Story 1.14 AC-3: every collection GET declares a bounded `limit`), a recorded variance from AC2's
 * "cursor only". 25 stays the ceiling (a bulk-PII guard).
 */
export const FieldWorkerSelfPeopleQuery = z
  .object({ cursor: z.string().optional(), limit: z.coerce.number().int().min(1).max(25).optional() })
  .strict();
export type FieldWorkerSelfPeopleQuery = z.output<typeof FieldWorkerSelfPeopleQuery>;
