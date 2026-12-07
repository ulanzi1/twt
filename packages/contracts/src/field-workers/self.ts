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

/** `GET /api/v1/field-worker/me` — the worker's own district and their 6-digit code. */
export const FieldWorkerSelfHome = z
  .object({
    district: z.string(),
    code: z.string().regex(/^\d{6}$/),
  })
  .strict();
export type FieldWorkerSelfHome = z.output<typeof FieldWorkerSelfHome>;
